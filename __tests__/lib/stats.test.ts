// Statistika, datumi in mentalni nasveti

import type { MatchRecord, TrainingSession } from "@/context/types";
import { getCoachAdvice } from "@/lib/coach";
import { addDays, formatDate, isValidDate, isValidTime, startOfWeek } from "@/lib/date";
import {
  computeSeasonStats,
  matchResult,
  recentMatchSeries,
  trainingThisWeek,
  weeklyTrainingMinutes,
} from "@/lib/stats";

function m(
  id: number,
  date: string,
  scoreFor: number,
  scoreAgainst: number,
  goals: number,
  shots: number,
): MatchRecord {
  return {
    id,
    opponent: "X",
    date,
    isHome: true,
    competition: "",
    scoreFor,
    scoreAgainst,
    notes: "",
    stats: {
      minutes: 60,
      goals,
      assists: 1,
      shots,
      saves: 0,
      yellowCards: 0,
      suspensions: 0,
      rating: 7,
    },
  };
}

function t(date: string, durationMin: number): TrainingSession {
  return {
    id: Math.random(),
    title: "T",
    type: "team",
    date,
    durationMin,
    intensity: 3,
    notes: "",
  };
}

describe("date helpers", () => {
  it("validates dates and times", () => {
    expect(isValidDate("2026-12-15")).toBe(true);
    expect(isValidDate("2026-13-01")).toBe(false);
    expect(isValidDate("15.12.2026")).toBe(false);
    expect(isValidTime("09:30")).toBe(true);
    expect(isValidTime("9:30")).toBe(false);
  });
  it("calculates weeks and days", () => {
    expect(startOfWeek("2026-12-17")).toBe("2026-12-14"); // četrtek -> ponedeljek
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(formatDate("2026-12-15")).toBe("Tue, 15 Dec");
  });
});

describe("season stats", () => {
  const matches = [
    m(1, "2026-12-01", 30, 25, 5, 8),
    m(2, "2026-12-08", 25, 25, 3, 6),
    m(3, "2026-12-12", 20, 28, 2, 6),
  ];

  it("counts results and totals", () => {
    expect(matchResult(matches[0])).toBe("W");
    const s = computeSeasonStats(matches);
    expect(s).toMatchObject({
      matches: 3,
      wins: 1,
      draws: 1,
      losses: 1,
      goals: 10,
      assists: 3,
      shots: 20,
    });
    expect(s.shootingPct).toBe(50);
    expect(s.goalsPerMatch).toBe(3.3);
    expect(s.avgRating).toBe(7);
  });

  it("handles no matches", () => {
    expect(computeSeasonStats([])).toMatchObject({ matches: 0, goalsPerMatch: 0, shootingPct: 0 });
  });

  it("builds chart series oldest to newest", () => {
    const series = recentMatchSeries([...matches].reverse(), 2);
    expect(series.goals.map((p) => p.value)).toEqual([3, 2]);
  });
});

describe("training stats", () => {
  const sessions = [t("2026-12-14", 90), t("2026-12-16", 60), t("2026-12-08", 45)];
  it("sums the current week", () => {
    expect(trainingThisWeek(sessions, "2026-12-17")).toEqual({ count: 2, minutes: 150 });
  });
  it("groups minutes per week", () => {
    const points = weeklyTrainingMinutes(sessions, "2026-12-17", 2);
    expect(points.map((p) => p.value)).toEqual([45, 150]);
  });
});

describe("mindset coach", () => {
  it("asks for a first check-in", () => {
    expect(getCoachAdvice([]).headline).toMatch(/first check-in/);
  });
  it("targets the weakest area", () => {
    const advice = getCoachAdvice([
      { id: 1, date: "2026-12-15", confidence: 2, focus: 4, motivation: 5, notes: "" },
    ]);
    expect(advice.focusArea).toBe("confidence");
    expect(advice.tips.length).toBeGreaterThan(0);
  });
  it("adds a shooting tip after a poor shooting match", () => {
    const advice = getCoachAdvice(
      [{ id: 1, date: "2026-12-15", confidence: 4, focus: 4, motivation: 4, notes: "" }],
      [m(1, "2026-12-12", 20, 28, 2, 8)],
    );
    expect(advice.focusArea).toBe("balanced");
    expect(advice.tips.some((tip) => tip.includes("2/8"))).toBe(true);
  });
});
