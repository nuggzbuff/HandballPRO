// src/lib/validation.ts
// Preverjanje obrazcev. Obrazci hranijo vrednosti kot besedilo (TextInput),
// funkcije tukaj pa vrnejo napake po poljih ali pa pretvorjene vrednosti.

import type {
  EventItem,
  Goal,
  MatchRecord,
  MindsetCheckIn,
  NewItem,
  TrainingSession,
} from "@/context/types";

import { isValidDate, isValidTime } from "./date";

export type Errors<K extends string> = Partial<Record<K, string>>;

export type ValidationResult<T, K extends string> =
  { ok: true; value: T } | { ok: false; errors: Errors<K> };

// Pretvori besedilo v celo število v danem razponu; vrne null, če ni veljavno.
export function parseIntInRange(text: string, min: number, max: number): number | null {
  const trimmed = text.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n >= min && n <= max ? n : null;
}

function parseNumber(text: string): number | null {
  const trimmed = text.trim().replace(",", ".");
  if (trimmed === "" || Number.isNaN(Number(trimmed))) return null;
  return Number(trimmed);
}

// ---------- Trening ----------

export type TrainingForm = {
  title: string;
  type: TrainingSession["type"];
  date: string;
  durationMin: string;
  intensity: number;
  notes: string;
};

export function validateTraining(
  f: TrainingForm,
): ValidationResult<NewItem<TrainingSession>, keyof TrainingForm> {
  const errors: Errors<keyof TrainingForm> = {};
  if (f.title.trim().length < 2) errors.title = "Enter a title (min. 2 characters).";
  if (!isValidDate(f.date)) errors.date = "Use date format YYYY-MM-DD.";
  const duration = parseIntInRange(f.durationMin, 1, 600);
  if (duration === null) errors.durationMin = "Duration must be 1–600 minutes.";
  if (f.intensity < 1 || f.intensity > 5) errors.intensity = "Pick intensity 1–5.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title: f.title.trim(),
      type: f.type,
      date: f.date,
      durationMin: duration as number,
      intensity: f.intensity,
      notes: f.notes.trim(),
    },
  };
}

// ---------- Tekma ----------

export type MatchForm = {
  opponent: string;
  date: string;
  isHome: boolean;
  competition: string;
  scoreFor: string;
  scoreAgainst: string;
  minutes: string;
  goals: string;
  assists: string;
  shots: string;
  saves: string;
  yellowCards: string;
  suspensions: string;
  rating: string;
  notes: string;
};

export function validateMatch(
  f: MatchForm,
): ValidationResult<NewItem<MatchRecord>, keyof MatchForm> {
  const errors: Errors<keyof MatchForm> = {};
  if (f.opponent.trim().length < 2) errors.opponent = "Enter the opponent.";
  if (!isValidDate(f.date)) errors.date = "Use date format YYYY-MM-DD.";

  const num = (key: keyof MatchForm, max: number, label: string) => {
    const v = parseIntInRange(String(f[key]), 0, max);
    if (v === null) errors[key] = `${label} must be 0–${max}.`;
    return v ?? 0;
  };

  const scoreFor = num("scoreFor", 99, "Score");
  const scoreAgainst = num("scoreAgainst", 99, "Score");
  const minutes = num("minutes", 90, "Minutes");
  const goals = num("goals", 50, "Goals");
  const assists = num("assists", 50, "Assists");
  const shots = num("shots", 80, "Shots");
  const saves = num("saves", 80, "Saves");
  const yellowCards = num("yellowCards", 1, "Yellow cards");
  const suspensions = num("suspensions", 3, "Suspensions");
  const rating = parseIntInRange(f.rating, 1, 10);
  if (rating === null) errors.rating = "Rating must be 1–10.";

  if (!errors.goals && !errors.shots && goals > shots) {
    errors.goals = "Goals cannot be higher than shots.";
  }
  if (!errors.goals && !errors.scoreFor && goals > scoreFor) {
    errors.goals = "Your goals cannot exceed the team score.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      opponent: f.opponent.trim(),
      date: f.date,
      isHome: f.isHome,
      competition: f.competition.trim(),
      scoreFor,
      scoreAgainst,
      notes: f.notes.trim(),
      stats: {
        minutes,
        goals,
        assists,
        shots,
        saves,
        yellowCards,
        suspensions,
        rating: rating as number,
      },
    },
  };
}

// ---------- Dogodek v urniku ----------

export type EventForm = {
  type: EventItem["type"];
  title: string;
  date: string;
  time: string;
  location: string;
  notes: string;
};

export function validateEvent(f: EventForm): ValidationResult<NewItem<EventItem>, keyof EventForm> {
  const errors: Errors<keyof EventForm> = {};
  if (f.title.trim().length < 2) errors.title = "Enter a title (min. 2 characters).";
  if (!isValidDate(f.date)) errors.date = "Use date format YYYY-MM-DD.";
  if (f.time.trim() !== "" && !isValidTime(f.time.trim())) {
    errors.time = "Use time format HH:MM.";
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      type: f.type,
      title: f.title.trim(),
      date: f.date,
      time: f.time.trim(),
      location: f.location.trim(),
      notes: f.notes.trim(),
      done: false,
    },
  };
}

// ---------- Cilj ----------

export type GoalForm = {
  title: string;
  target: string;
  current: string;
  unit: string;
  deadline: string;
};

export function validateGoal(f: GoalForm): ValidationResult<NewItem<Goal>, keyof GoalForm> {
  const errors: Errors<keyof GoalForm> = {};
  if (f.title.trim().length < 2) errors.title = "Enter a goal title.";
  const target = parseNumber(f.target);
  if (target === null || target <= 0) errors.target = "Target must be above 0.";
  const current = f.current.trim() === "" ? 0 : parseNumber(f.current);
  if (current === null || current < 0) errors.current = "Progress must be 0 or more.";
  if (f.deadline.trim() !== "" && !isValidDate(f.deadline.trim())) {
    errors.deadline = "Use date format YYYY-MM-DD.";
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title: f.title.trim(),
      target: target as number,
      current: current as number,
      unit: f.unit.trim(),
      deadline: f.deadline.trim(),
    },
  };
}

// ---------- Mindset ----------

export function validateCheckIn(
  c: NewItem<MindsetCheckIn>,
): ValidationResult<NewItem<MindsetCheckIn>, "date" | "scores"> {
  const errors: Errors<"date" | "scores"> = {};
  if (!isValidDate(c.date)) errors.date = "Use date format YYYY-MM-DD.";
  const inRange = [c.confidence, c.focus, c.motivation].every(
    (v) => Number.isInteger(v) && v >= 1 && v <= 5,
  );
  if (!inRange) errors.scores = "Rate every area from 1 to 5.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { ...c, notes: c.notes.trim() } };
}
