// src/api/sportsdb.ts
// Rokometni rezultati in tekme iz TheSportsDB (https://www.thesportsdb.com/documentation).
// Uporabljene končne točke (v1, brezplačni ključ):
//   search_all_leagues.php?s=Handball  – seznam rokometnih lig
//   eventsseason.php?id=&s=            – tekme sezone (brezplačno: 15 zapisov)
//   eventspastleague.php?id=           – zadnja odigrana tekma lige
//   eventsnextleague.php?id=           – naslednja tekma lige

import type { Db } from "@/db/types";

import { cachedFetch, CachedResult, DAY, HOUR } from "./cache";
import { SPORTSDB_API_KEY, SPORTSDB_BASE_URL } from "./config";
import { fetchJson } from "./http";

export type HandballLeague = {
  id: string;
  name: string;
  country: string;
  currentSeason: string;
  badge: string | null;
};

export type HandballEvent = {
  id: string;
  leagueId: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
  date: string; // LLLL-MM-DD
  time: string; // HH:MM (lokalni čas prizorišča)
  venue: string;
  status: string; // npr. "FT", "NS"
};

// Surovi tipi odgovora (samo polja, ki jih uporabljamo)
type RawLeague = {
  idLeague: string;
  strLeague: string;
  strSport: string;
  strCountry: string | null;
  strCurrentSeason: string | null;
  strBadge: string | null;
};
type RawEvent = {
  idEvent: string;
  idLeague: string;
  strHomeTeam: string;
  strAwayTeam: string;
  intHomeScore: string | null;
  intAwayScore: string | null;
  dateEvent: string;
  strTime: string | null;
  strTimeLocal: string | null;
  strVenue: string | null;
  strStatus: string | null;
};

// Rezervni seznam (preverjeni id-ji), če iskanje lig ni na voljo
export const FALLBACK_LEAGUES: HandballLeague[] = [
  {
    id: "4980",
    name: "EHF Champions League",
    country: "Europe",
    currentSeason: "2026-2027",
    badge: null,
  },
  {
    id: "5275",
    name: "EHF European League",
    country: "Europe",
    currentSeason: "2026-2027",
    badge: null,
  },
  {
    id: "4536",
    name: "French LNH Division 1",
    country: "France",
    currentSeason: "2026-2027",
    badge: null,
  },
  {
    id: "5135",
    name: "Danish Mens Handball League",
    country: "Denmark",
    currentSeason: "2026-2027",
    badge: null,
  },
];

function url(path: string): string {
  return `${SPORTSDB_BASE_URL}/${SPORTSDB_API_KEY}/${path}`;
}

function toScore(v: string | null): number | null {
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function mapEvent(e: RawEvent): HandballEvent {
  return {
    id: e.idEvent,
    leagueId: e.idLeague,
    homeTeam: e.strHomeTeam,
    awayTeam: e.strAwayTeam,
    homeScore: toScore(e.intHomeScore),
    awayScore: toScore(e.intAwayScore),
    date: e.dateEvent,
    time: (e.strTimeLocal || e.strTime || "").slice(0, 5),
    venue: e.strVenue ?? "",
    status: e.strStatus ?? "",
  };
}

export function mapLeagues(raw: { countries?: RawLeague[] | null }): HandballLeague[] {
  return (raw.countries ?? [])
    .filter((l) => l.strSport === "Handball")
    .map((l) => ({
      id: l.idLeague,
      name: l.strLeague,
      country: l.strCountry ?? "",
      currentSeason: l.strCurrentSeason ?? "",
      badge: l.strBadge,
    }));
}

export async function getHandballLeagues(
  db: Db,
  force = false,
): Promise<CachedResult<HandballLeague[]>> {
  return cachedFetch(
    db,
    "sportsdb:leagues",
    7 * DAY, // seznam lig se redko spreminja
    async () => {
      const raw = await fetchJson<{ countries?: RawLeague[] | null }>(
        url("search_all_leagues.php?s=Handball"),
      );
      const leagues = mapLeagues(raw);
      return leagues.length > 0 ? leagues : FALLBACK_LEAGUES;
    },
    { force },
  );
}

export type LeagueOverview = {
  results: HandballEvent[]; // odigrane tekme, najnovejše najprej
  upcoming: HandballEvent[]; // prihajajoče tekme
};

export async function getLeagueOverview(
  db: Db,
  league: HandballLeague,
  force = false,
): Promise<CachedResult<LeagueOverview>> {
  return cachedFetch(
    db,
    `sportsdb:overview:${league.id}:${league.currentSeason}`,
    2 * HOUR, // rezultati se osvežijo po tekmah
    async () => {
      const [season, past, next] = await Promise.all([
        fetchJson<{ events: RawEvent[] | null }>(
          url(`eventsseason.php?id=${league.id}&s=${encodeURIComponent(league.currentSeason)}`),
        ),
        fetchJson<{ events: RawEvent[] | null }>(url(`eventspastleague.php?id=${league.id}`)),
        fetchJson<{ events: RawEvent[] | null }>(url(`eventsnextleague.php?id=${league.id}`)),
      ]);

      // Združi in odstrani podvojene dogodke
      const all = new Map<string, HandballEvent>();
      for (const e of [...(season.events ?? []), ...(past.events ?? []), ...(next.events ?? [])]) {
        all.set(e.idEvent, mapEvent(e));
      }
      const events = [...all.values()];
      const played = (e: HandballEvent) => e.homeScore !== null && e.awayScore !== null;

      return {
        results: events
          .filter(played)
          .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
        upcoming: events
          .filter((e) => !played(e))
          .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
      };
    },
    { force },
  );
}
