// src/lib/stats.ts
// Izračuni statistike iz tekem in treningov (čiste funkcije, enostavno testiranje).

import type { MatchRecord, TrainingSession } from "@/context/types";

import { addDays, startOfWeek } from "./date";

export type SeasonStats = {
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  goals: number;
  assists: number;
  shots: number;
  saves: number;
  minutes: number;
  goalsPerMatch: number;
  assistsPerMatch: number;
  shootingPct: number; // 0-100
  avgRating: number;
};

export function matchResult(m: Pick<MatchRecord, "scoreFor" | "scoreAgainst">) {
  if (m.scoreFor > m.scoreAgainst) return "W" as const;
  if (m.scoreFor < m.scoreAgainst) return "L" as const;
  return "D" as const;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function computeSeasonStats(matches: MatchRecord[]): SeasonStats {
  const total = matches.reduce(
    (acc, m) => {
      const r = matchResult(m);
      acc.wins += r === "W" ? 1 : 0;
      acc.draws += r === "D" ? 1 : 0;
      acc.losses += r === "L" ? 1 : 0;
      acc.goals += m.stats.goals;
      acc.assists += m.stats.assists;
      acc.shots += m.stats.shots;
      acc.saves += m.stats.saves;
      acc.minutes += m.stats.minutes;
      acc.rating += m.stats.rating;
      return acc;
    },
    {
      wins: 0,
      draws: 0,
      losses: 0,
      goals: 0,
      assists: 0,
      shots: 0,
      saves: 0,
      minutes: 0,
      rating: 0,
    },
  );
  const n = matches.length;
  return {
    matches: n,
    wins: total.wins,
    draws: total.draws,
    losses: total.losses,
    goals: total.goals,
    assists: total.assists,
    shots: total.shots,
    saves: total.saves,
    minutes: total.minutes,
    goalsPerMatch: n ? round1(total.goals / n) : 0,
    assistsPerMatch: n ? round1(total.assists / n) : 0,
    shootingPct: total.shots ? Math.round((total.goals / total.shots) * 100) : 0,
    avgRating: n ? round1(total.rating / n) : 0,
  };
}

export type ChartPoint = { label: string; value: number };

// Goli in asistence na zadnjih N tekmah (od najstarejše do najnovejše)
export function recentMatchSeries(
  matches: MatchRecord[],
  count = 8,
): { goals: ChartPoint[]; assists: ChartPoint[] } {
  const recent = [...matches]
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
    .slice(-count);
  return {
    goals: recent.map((m) => ({ label: m.date.slice(5), value: m.stats.goals })),
    assists: recent.map((m) => ({
      label: m.date.slice(5),
      value: m.stats.assists,
    })),
  };
}

// Minute treninga po tednih (zadnjih N tednov, vključno s trenutnim)
export function weeklyTrainingMinutes(
  sessions: TrainingSession[],
  today: string,
  weeks = 6,
): ChartPoint[] {
  const thisWeek = startOfWeek(today);
  const points: ChartPoint[] = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const from = addDays(thisWeek, -7 * i);
    const to = addDays(from, 7);
    const minutes = sessions
      .filter((s) => s.date >= from && s.date < to)
      .reduce((sum, s) => sum + s.durationMin, 0);
    points.push({ label: from.slice(5), value: minutes });
  }
  return points;
}

// Treningi v tekočem tednu
export function trainingThisWeek(sessions: TrainingSession[], today: string) {
  const from = startOfWeek(today);
  const to = addDays(from, 7);
  const list = sessions.filter((s) => s.date >= from && s.date < to);
  return {
    count: list.length,
    minutes: list.reduce((sum, s) => sum + s.durationMin, 0),
  };
}
