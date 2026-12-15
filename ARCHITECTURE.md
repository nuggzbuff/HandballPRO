# HandballPRO – arhitektura

Mobilna aplikacija za rokometaše (Android), narejena z **Expo SDK 58**, **React Native 0.88**,
**Expo Router** in **TypeScript**. Vsi osebni podatki so shranjeni lokalno v **SQLite** bazi,
zunanja podatka (rokometni rezultati in vreme) pa prihajata iz dveh javnih API-jev in se
predpomnita v isti bazi.

---

## 1. Struktura projekta

```
HandballPRO/
├── src/
│   ├── app/                    # Zasloni (Expo Router – vsaka datoteka je pot)
│   │   ├── _layout.tsx         # Koren: SQLiteProvider → AppDataProvider → Stack
│   │   ├── (tabs)/             # Spodnja vrstica z zavihki
│   │   │   ├── _layout.tsx     # Definicija zavihkov
│   │   │   ├── index.tsx       # Home
│   │   │   ├── schedule.tsx    # Schedule
│   │   │   ├── training.tsx    # Training
│   │   │   ├── matches.tsx     # Matches (+ Pro handball)
│   │   │   └── stats.tsx       # Stats
│   │   ├── mindset.tsx         # Mindset (Stack zaslon)
│   │   └── profile.tsx         # Profile (Stack zaslon)
│   ├── api/                    # Zunanji API-ji
│   │   ├── http.ts             # fetchJson: timeout, vrste napak
│   │   ├── cache.ts            # api_cache: branje/pisanje, cachedFetch
│   │   ├── config.ts           # URL-ji in API ključ (iz .env)
│   │   ├── sportsdb.ts         # TheSportsDB – rokomet
│   │   └── weather.ts          # Open-Meteo – vreme
│   ├── components/             # Skupni UI gradniki
│   │   ├── ui.tsx              # Screen, Card, Button, Field, FormModal, ...
│   │   ├── BarChart.tsx        # Graf (react-native-svg)
│   │   ├── WeatherCard.tsx     # Vreme na Home
│   │   └── ProHandball.tsx     # Rezultati lig na Matches
│   ├── constants/              # Tema (barve, razmiki) in oznake dogodkov
│   ├── context/
│   │   ├── AppDataContext.tsx  # Stanje aplikacije, povezano z bazo
│   │   └── types.ts            # Domenski tipi
│   ├── db/
│   │   ├── schema.ts           # Tabele, migracije, PRAGMA
│   │   ├── repositories.ts     # Vse SQL poizvedbe (CRUD)
│   │   └── types.ts            # Vmesnik Db (podmnožica expo-sqlite)
│   ├── hooks/useCachedApi.ts   # Hook za API klice s predpomnjenjem
│   └── lib/                    # Čista logika (brez UI)
│       ├── validation.ts       # Validacija obrazcev
│       ├── stats.ts            # Izračun statistike in podatkov za grafe
│       ├── coach.ts            # Mentalni nasveti
│       ├── date.ts             # Datumi
│       └── confirm.ts          # Potrditev brisanja
├── __tests__/                  # Jest + React Native Testing Library
├── .github/workflows/ci.yml    # GitHub Actions
├── app.json / eas.json         # Expo in EAS Build nastavitve
└── eslint.config.js / .prettierrc.json / jest.config.js / tsconfig.json
```

**Plasti:** zasloni (`app/`) → kontekst (`AppDataContext`) → repozitoriji (`db/repositories.ts`)
→ SQLite. Zasloni nikoli ne pišejo SQL-a; vsa logika, ki jo je mogoče testirati brez UI
(validacija, statistika, nasveti), je v `lib/`.

## 2. Zasloni

| Zaslon       | Pot         | Vsebina                                                                                                                | Tabele                                             |
| ------------ | ----------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **Home**     | `/`         | Pozdrav, ključna statistika, naslednje 3 aktivnosti, vreme (Open-Meteo), zadnja tekma, cilji, bližnjice                | vse + `api_cache`                                  |
| **Schedule** | `/schedule` | Prihajajoči/pretekli dogodki po dnevih; dodaj, uredi, izbriši, označi kot opravljeno                                   | `schedule_events`                                  |
| **Training** | `/training` | Seznam treningov s filtrom po tipu, tedenski povzetek; dodaj, uredi, izbriši                                           | `training_sessions`                                |
| **Matches**  | `/matches`  | _My matches_: tekme z rezultatom, goli, asistencami, streli…; _Pro handball_: rezultati in prihajajoče tekme lig (API) | `matches`, `match_statistics`, `api_cache`         |
| **Stats**    | `/stats`    | Statistika sezone (W/D/L, goli/tekmo, % strelov, ocena), grafa golov/asistenc in minut treninga po tednih              | `matches`, `match_statistics`, `training_sessions` |
| **Mindset**  | `/mindset`  | Dnevni vnos (samozavest, fokus, motivacija), nasveti pomočnika, graf zadnjih 7 vnosov, dihalna vaja                    | `mindset_entries`                                  |
| **Profile**  | `/profile`  | Podatki igralca (pozicija, roka, ekipa, mesto za vreme), osebni cilji z napredkom, ponastavitev podatkov               | `players`, `goals`                                 |

**Mentalni pomočnik (Mindset):** nasveti se sestavijo na napravi (`lib/coach.ts`) iz zadnjih
treh vnosov in zadnje tekme (npr. nizek odstotek strelov → vaja streljanja pod pritiskom).
Za pravi jezikovni model bi potrebovali lasten strežnik, ker API ključa za LLM ne smemo
vgraditi v mobilno aplikacijo.

## 3. Navigacija

```
RootLayout (Stack)
├── (tabs)  ── Tabs: Home | Schedule | Training | Matches | Stats
├── mindset ── odpre se z Home (bližnjica)
└── profile ── odpre se z Home (avatar, kartica "Create profile", bližnjica, Goals → Edit)
```

- Uporabljen je **Expo Router** (datotečno usmerjanje) z vklopljenimi `typedRoutes`, zato
  TypeScript preveri vse poti v `router.push()`.
- Pet najpogosteje uporabljenih zaslonov je v zavihkih; Mindset in Profile sta Stack zaslona z
  gumbom nazaj, da spodnja vrstica ostane pregledna na telefonu.
- Obrazci so modalna okna (`FormModal`), zato uporabnik ne izgubi konteksta seznama.

## 4. SQLite baza

Knjižnica: **expo-sqlite** (`SQLiteProvider` + `useSQLiteContext`). Datoteka: `handballpro.db`.

### Inicializacija

`migrateDb()` v `src/db/schema.ts` se izvede ob vsakem zagonu (`onInit` v `SQLiteProvider`):

1. `PRAGMA foreign_keys = ON` (SQLite jih ima privzeto izklopljene, veljajo na povezavo),
2. `PRAGMA journal_mode = WAL`,
3. prebere `PRAGMA user_version` in izvede manjkajoče korake iz `MIGRATIONS`,
4. ob prvem zagonu ustvari zapis igralca.

Nove spremembe sheme se dodajo kot nov element v `MIGRATIONS`, zato obstoječi podatki
uporabnika ostanejo ohranjeni.

### Tabele in povezave

```
players (1) ──┬──< training_sessions   (player_id → players.id, ON DELETE CASCADE)
              ├──< matches (1) ──── (1) match_statistics  (match_id UNIQUE → matches.id, CASCADE)
              ├──< schedule_events
              ├──< mindset_entries
              └──< goals

api_cache (samostojna: cache_key PK, data JSON, fetched_at, expires_at)
```

| Tabela              | Ključni stolpci                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `players`           | `id` PK, name, position, hand, jersey_number, team, height_cm, weight_kg, city, bio                                  |
| `training_sessions` | `id` PK, `player_id` FK, title, type, date, duration_min (CHECK > 0), intensity (CHECK 1–5), notes                   |
| `matches`           | `id` PK, `player_id` FK, opponent, date, is_home, competition, score_for, score_against, notes                       |
| `match_statistics`  | `id` PK, `match_id` FK UNIQUE, minutes, goals, assists, shots, saves, yellow_cards, suspensions, rating (CHECK 1–10) |
| `schedule_events`   | `id` PK, `player_id` FK, type, title, date, time, location, notes, done                                              |
| `mindset_entries`   | `id` PK, `player_id` FK, date, confidence/focus/motivation (CHECK 1–5), notes                                        |
| `goals`             | `id` PK, `player_id` FK, title, target (CHECK > 0), current, unit, deadline                                          |
| `api_cache`         | `cache_key` PK, data, fetched_at, expires_at                                                                         |

- Tekme se berejo z `LEFT JOIN match_statistics`; statistika se shranjuje z
  `INSERT … ON CONFLICT(match_id) DO UPDATE` (upsert).
- Brisanje tekme samodejno izbriše njeno statistiko (`ON DELETE CASCADE`).
- Indeksi: `(player_id, date)` na treningih, tekmah in dogodkih.

### Tok podatkov

`AppDataProvider` ob zagonu prebere vse tabele (`loadAllData`). Vsaka akcija (npr.
`addSession`) najprej zapiše v bazo prek repozitorija, nato ponovno prebere podatke. Baza je
edini vir resnice, zato podatki ostanejo po zaprtju in ponovnem zagonu aplikacije.
AsyncStorage ni več uporabljen.

## 5. Zunanja API-ja

Oba sta bila pred implementacijo preverjena z dejanskimi klici.

### TheSportsDB – rokomet

- Dokumentacija: <https://www.thesportsdb.com/documentation>
- Osnova: `https://www.thesportsdb.com/api/v1/json/{KEY}/`
- Ključ: `EXPO_PUBLIC_SPORTSDB_API_KEY` iz `.env` (privzeto javni testni ključ `123`).
- Končne točke:

| Klic                                    | Namen                                   | Omejitev brezplačnega ključa |
| --------------------------------------- | --------------------------------------- | ---------------------------- |
| `search_all_leagues.php?s=Handball`     | rokometne lige (EHF CL, EHF EL, LNH, …) | 10 zapisov                   |
| `eventsseason.php?id={liga}&s={sezona}` | tekme sezone                            | 15 zapisov                   |
| `eventspastleague.php?id={liga}`        | zadnja odigrana tekma                   | 1 zapis                      |
| `eventsnextleague.php?id={liga}`        | naslednja tekma                         | 1 zapis                      |

Zaradi omejitev se trije klici združijo in podvojeni dogodki odstranijo (`getLeagueOverview`).
**API-Sports Handball** je bil preverjen in zavrnjen, ker brez registracije in ključa vrača 403.

### Open-Meteo – vreme

- Dokumentacija: <https://open-meteo.com/en/docs>, brez ključa za nekomercialno rabo.
- `geocoding-api.open-meteo.com/v1/search?name={mesto}&count=1` → koordinate mesta iz profila
- `api.open-meteo.com/v1/forecast?latitude&longitude&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5`
- WMO kode vremena se pretvorijo v opis in ikono; aplikacija svetuje, ali je primerno teči zunaj.

### Obravnava napak (`src/api/http.ts`)

| Vrsta     | Kdaj                                        | Sporočilo uporabniku            |
| --------- | ------------------------------------------- | ------------------------------- |
| `offline` | `fetch` vrže napako (ni povezave, DNS)      | "You are offline."              |
| `timeout` | ni odgovora v 10 s (`AbortController`)      | "The server is not responding." |
| `http`    | status ni 2xx (429 → "Too many requests")   | "Server error (…)"              |
| `parse`   | odgovor ni veljaven JSON / mesto ne obstaja | "Unexpected data from server."  |

## 6. Predpomnjenje

`cachedFetch(db, key, ttl, fetcher)` v `src/api/cache.ts`:

1. Če je v `api_cache` veljaven zapis (`expires_at > zdaj`) → vrne ga brez omrežja (`source: "cache"`).
2. Sicer pokliče API in shrani odgovor (`source: "network"`).
3. Če klic ne uspe in obstaja star zapis → vrne zadnje shranjene podatke (`source: "stale-cache"`)
   in UI prikaže opozorilo z razlogom in časom shranjevanja.
4. Če zapisa ni → napaka in gumb za ponovni poskus.

| Podatek           | Ključ                             | TTL      |
| ----------------- | --------------------------------- | -------- |
| Seznam lig        | `sportsdb:leagues`                | 7 dni    |
| Rezultati lige    | `sportsdb:overview:{id}:{sezona}` | 2 uri    |
| Koordinate mesta  | `meteo:geo:{mesto}`               | 30 dni   |
| Vremenska napoved | `meteo:forecast:{mesto}`          | 30 minut |

Gumb **Refresh** in poteg navzdol (Home) obideta predpomnilnik (`force`).

## 7. Testiranje

- **Jest** (`jest-expo` preset) + **React Native Testing Library 14** (`userEvent`).
- **SQLite testi** tečejo na pravi SQLite bazi v pomnilniku (**sql.js**, SQLite v WebAssembly) prek
  adapterja z enakim vmesnikom kot expo-sqlite (`__tests__/helpers/testDb.ts`). Tako se preverijo
  pravi SQL, tuji ključi, CHECK omejitve in CASCADE.
- **API testi** zamenjajo `fetch` z mock odgovori (oblika iz dejanskih odgovorov) in preverijo
  predpomnjenje, potek TTL, timeout, offline in prikaz zastarelih podatkov.

| Datoteka                                   | Kaj testira                                                                               |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `__tests__/db/database.test.ts`            | migracije, FK, CHECK, CRUD treningov, tekme + statistika, CASCADE, profil, dogodki, cilji |
| `__tests__/lib/validation.test.ts`         | validacija vseh obrazcev                                                                  |
| `__tests__/lib/stats.test.ts`              | statistika sezone, grafi, tedenski treningi, datumi, mentalni nasveti                     |
| `__tests__/api/api.test.ts`                | fetchJson, cachedFetch, TheSportsDB, Open-Meteo                                           |
| `__tests__/screens/training.test.tsx`      | zaslon Training: prikaz, validacija, dodaj → uredi → izbriši                              |
| `__tests__/screens/matches-stats.test.tsx` | dodajanje tekme z goli/asistencami, validacija, zaslon Stats                              |

Ukazi: `npm test`, `npm run test:coverage`, vse preverbe naenkrat: `npm run check`.

### Kakovost kode in CI

- **TypeScript** (strict), **ESLint** (`eslint-config-expo` + React Compiler pravila),
  **Prettier** (`.prettierrc.json`).
- **GitHub Actions** (`.github/workflows/ci.yml`) ob vsakem pushu in pull requestu: `npm ci` →
  `typecheck` → `lint` → `format:check` → `jest --coverage`.
- `.env`, ključi za podpisovanje, `credentials.json`, APK/AAB in `coverage/` so v `.gitignore`.

## 8. Android build

Expo Go se uporablja samo med razvojem (`npx expo start`, skeniranje QR kode). Končna
različica se zgradi z **EAS Build**. Profili v `eas.json`:

| Profil        | Rezultat                       | Uporaba                       |
| ------------- | ------------------------------ | ----------------------------- |
| `development` | APK z development clientom     | razvoj z nativnimi moduli     |
| `preview`     | **APK** (interna distribucija) | namestitev na telefon, oddaja |
| `production`  | AAB (Google Play)              | objava v trgovini             |

Android paket: `com.nuggzbuff.handballpro`.

### Navodila za izdelavo APK

```bash
npm install -g eas-cli          # ali: npx eas-cli@latest <ukaz>
eas login                       # prijava v Expo račun
eas init                        # poveže projekt z Expo računom (doda projectId v app.json)
npm run check                   # tsc + eslint + prettier + jest
eas build --platform android --profile preview
```

Ko je build končan, EAS izpiše povezavo in QR kodo. Na telefonu odpri povezavo, prenesi
`.apk`, dovoli namestitev iz neznanih virov in ga namesti. Ob prvem zagonu se ustvari baza;
za preverjanje dodaj trening, zapri aplikacijo (tudi iz seznama nedavnih) in jo znova odpri.
Podatki morajo ostati.

Če uporabljaš lasten (npr. premium) TheSportsDB ključ, ga ne piši v `eas.json`, ampak ga shrani
kot skrivnost: `eas env:create --name EXPO_PUBLIC_SPORTSDB_API_KEY --value <ključ> --environment preview`.
