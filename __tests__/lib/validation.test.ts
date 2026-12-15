// Validacija obrazcev

import {
  MatchForm,
  parseIntInRange,
  validateCheckIn,
  validateEvent,
  validateGoal,
  validateMatch,
  validateTraining,
} from "@/lib/validation";

const matchForm: MatchForm = {
  opponent: "RK Celje",
  date: "2026-12-12",
  isHome: true,
  competition: "",
  scoreFor: "30",
  scoreAgainst: "28",
  minutes: "50",
  goals: "6",
  assists: "3",
  shots: "9",
  saves: "0",
  yellowCards: "0",
  suspensions: "1",
  rating: "8",
  notes: "",
};

describe("parseIntInRange", () => {
  it.each([
    ["5", 5],
    [" 12 ", 12],
    ["0", 0],
  ])("parses %p", (text, expected) => {
    expect(parseIntInRange(text, 0, 20)).toBe(expected);
  });
  it.each(["", "abc", "1.5", "21", "-1"])("rejects %p", (text) => {
    expect(parseIntInRange(text, 0, 20)).toBeNull();
  });
});

describe("validateTraining", () => {
  const ok = {
    title: "Gym",
    type: "gym" as const,
    date: "2026-12-15",
    durationMin: "60",
    intensity: 3,
    notes: " x ",
  };

  it("returns parsed values for a valid form", () => {
    expect(validateTraining(ok)).toEqual({
      ok: true,
      value: {
        title: "Gym",
        type: "gym",
        date: "2026-12-15",
        durationMin: 60,
        intensity: 3,
        notes: "x",
      },
    });
  });

  it("returns errors for empty title, bad date and duration", () => {
    const r = validateTraining({ ...ok, title: " ", date: "2026-02-30", durationMin: "0" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.errors).sort()).toEqual(["date", "durationMin", "title"]);
    }
  });
});

describe("validateMatch", () => {
  it("accepts a valid match", () => {
    const r = validateMatch(matchForm);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.stats).toMatchObject({ goals: 6, assists: 3, rating: 8 });
  });

  it("rejects more goals than shots", () => {
    const r = validateMatch({ ...matchForm, goals: "10", shots: "5" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.goals).toMatch(/shots/);
  });

  it("rejects player goals above team score", () => {
    const r = validateMatch({ ...matchForm, scoreFor: "4", goals: "6" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.goals).toMatch(/team score/);
  });

  it("rejects missing opponent and invalid rating", () => {
    const r = validateMatch({ ...matchForm, opponent: "", rating: "11" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.opponent).toBeDefined();
      expect(r.errors.rating).toBeDefined();
    }
  });
});

describe("validateEvent / validateGoal / validateCheckIn", () => {
  it("validates event time format", () => {
    const base = {
      type: "training" as const,
      title: "Practice",
      date: "2026-12-16",
      time: "18:00",
      location: "",
      notes: "",
    };
    expect(validateEvent(base).ok).toBe(true);
    expect(validateEvent({ ...base, time: "" }).ok).toBe(true);
    const r = validateEvent({ ...base, time: "25:00" });
    expect(r.ok).toBe(false);
  });

  it("validates goals", () => {
    expect(
      validateGoal({ title: "Goals", target: "50", current: "", unit: "", deadline: "" }),
    ).toEqual({
      ok: true,
      value: { title: "Goals", target: 50, current: 0, unit: "", deadline: "" },
    });
    const r = validateGoal({ title: "G", target: "0", current: "-1", unit: "", deadline: "soon" });
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(Object.keys(r.errors).sort()).toEqual(["current", "deadline", "target", "title"]);
  });

  it("validates check-in scores", () => {
    const c = { date: "2026-12-15", confidence: 3, focus: 4, motivation: 5, notes: "" };
    expect(validateCheckIn(c).ok).toBe(true);
    expect(validateCheckIn({ ...c, focus: 6 }).ok).toBe(false);
  });
});
