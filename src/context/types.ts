// src/context/types.ts
// Opis vseh podatkov, ki jih aplikacija shranjuje.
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

export type Hand = "" | "right" | "left";

// Profil igralca (samo en na napravo)
export type Profile = {
  name: string;
  position: Position;
  hand: Hand;
  jerseyNumber: string;
  team: string;
  heightCm: string;
  weightKg: string;
  bio: string;
};

// Dogodek v urniku
export type EventType = "training" | "match" | "other";

export type EventItem = {
  id: string;
  type: EventType;
  title: string;
  date: string;
  time: string;
  location: string;
  notes: string;
};

// Zapis tekme
export type MatchRecord = {
  id: string;
  opponent: string;
  date: string;
  isHome: boolean;
  scoreFor: number;
  scoreAgainst: number;
  minutes: number;
  goals: number;
  assists: number;
  shots: number;
  saves: number;
  yellowCards: number;
  suspensions: number; // 2-minutne izključitve
  rating: number; // lastna ocena 1-10
  notes: string;
};

// Opravljen trening
export type TrainingSession = {
  id: string;
  title: string;
  date: string;
  durationMin: number;
  feeling: number; // počutje 1-5
  notes: string;
};

// Dnevni vnos v razdelku Mindset
export type MindsetCheckIn = {
  id: string;
  date: string;
  confidence: number; // 1-5
  focus: number; // 1-5
  motivation: number; // 1-5
  notes: string;
};

// Cilj igralca
export type Goal = {
  id: string;
  title: string;
  target: number;
  current: number;
  unit: string;
  deadline: string;
};

// Vsi podatki aplikacije skupaj
export type AppData = {
  profile: Profile;
  events: EventItem[];
  matches: MatchRecord[];
  sessions: TrainingSession[];
  checkIns: MindsetCheckIn[];
  goals: Goal[];
};
