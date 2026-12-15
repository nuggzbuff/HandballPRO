// src/context/types.ts
// Opis vseh podatkov, ki jih aplikacija shranjuje v SQLite.
// Datume hranimo kot besedilo "LLLL-MM-DD" (npr. "2026-12-08"),
// čas pa kot "HH:MM" (npr. "18:30").

export type Position =
  | ""
  | "Goalkeeper"
  | "Left wing"
  | "Left back"
  | "Center back"
  | "Right back"
  | "Right wing"
  | "Pivot";

export const POSITIONS: Exclude<Position, "">[] = [
  "Goalkeeper",
  "Left wing",
  "Left back",
  "Center back",
  "Right back",
  "Right wing",
  "Pivot",
];

export type Hand = "" | "right" | "left";

// Profil igralca (tabela players, en zapis na napravo)
export type Profile = {
  id: number;
  name: string;
  position: Position;
  hand: Hand;
  jerseyNumber: string;
  team: string;
  heightCm: string;
  weightKg: string;
  city: string; // za vremensko napoved
  bio: string;
};

// Dogodek v urniku (tabela schedule_events)
export type EventType = "training" | "match" | "gym" | "other";
export const EVENT_TYPES: EventType[] = ["training", "match", "gym", "other"];

export type EventItem = {
  id: number;
  type: EventType;
  title: string;
  date: string;
  time: string;
  location: string;
  notes: string;
  done: boolean;
};

// Osebna statistika na tekmi (tabela match_statistics, 1:1 s tekmo)
export type MatchStats = {
  minutes: number;
  goals: number;
  assists: number;
  shots: number;
  saves: number;
  yellowCards: number;
  suspensions: number; // 2-minutne izključitve
  rating: number; // lastna ocena 1-10
};

// Tekma (tabela matches + match_statistics)
export type MatchRecord = {
  id: number;
  opponent: string;
  date: string;
  isHome: boolean;
  competition: string;
  scoreFor: number;
  scoreAgainst: number;
  notes: string;
  stats: MatchStats;
};

// Trening (tabela training_sessions)
export type TrainingType = "team" | "shooting" | "gym" | "running" | "tactics";
export const TRAINING_TYPES: TrainingType[] = ["team", "shooting", "gym", "running", "tactics"];

export type TrainingSession = {
  id: number;
  title: string;
  type: TrainingType;
  date: string;
  durationMin: number;
  intensity: number; // 1-5
  notes: string;
};

// Dnevni vnos v razdelku Mindset (tabela mindset_entries)
export type MindsetCheckIn = {
  id: number;
  date: string;
  confidence: number; // 1-5
  focus: number; // 1-5
  motivation: number; // 1-5
  notes: string;
};

// Cilj igralca (tabela goals)
export type Goal = {
  id: number;
  title: string;
  target: number;
  current: number;
  unit: string;
  deadline: string;
};

// Vnos brez id-ja (za dodajanje)
export type NewItem<T extends { id: number }> = Omit<T, "id">;

// Vsi podatki aplikacije skupaj
export type AppData = {
  profile: Profile;
  events: EventItem[];
  matches: MatchRecord[];
  sessions: TrainingSession[];
  checkIns: MindsetCheckIn[];
  goals: Goal[];
};
