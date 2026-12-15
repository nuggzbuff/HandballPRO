# HandballPRO 🤾

Mobilna aplikacija za rokometaše: urnik, treningi, tekme s statistiko, grafi napredka,
mentalna priprava in profil z osebnimi cilji. Podatki so shranjeni lokalno v SQLite,
rokometni rezultati prihajajo iz TheSportsDB, vreme pa iz Open-Meteo.

Podrobna zgradba: **[ARCHITECTURE.md](ARCHITECTURE.md)**.

## Zahteve

- Node.js 22.13+ (ali 24 / 26)
- Android telefon z aplikacijo **Expo Go** (za razvoj) ali Android emulator

## Zagon med razvojem

```bash
npm install
cp .env.example .env      # neobvezno – privzeto se uporabi javni ključ "123"
npm start                 # skeniraj QR kodo z Expo Go
npm run android           # ali odpri na priključenem telefonu / emulatorju
```

## Preverjanje kode

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm run format      # Prettier (popravi) | npm run format:check (samo preveri)
npm test            # Jest + React Native Testing Library
npm run check       # vse zgoraj naenkrat (enako kot GitHub Actions)
```

## Android APK (EAS Build)

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npm run build:apk          # = eas build --platform android --profile preview
```

Povezavo do `.apk` odpri na telefonu in ga namesti. Več v razdelku _Android build_ v
[ARCHITECTURE.md](ARCHITECTURE.md#8-android-build).

## Viri podatkov

- [TheSportsDB](https://www.thesportsdb.com/) – rokometne lige, rezultati in tekme (brezplačni ključ)
- [Open-Meteo](https://open-meteo.com/) – vremenska napoved (brez ključa, nekomercialna raba)
