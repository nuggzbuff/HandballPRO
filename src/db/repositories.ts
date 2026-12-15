// src/db/repositories.ts
// Vse SQL poizvedbe na enem mestu: branje, dodajanje, urejanje in brisanje.
// Zasloni nikoli ne pišejo SQL-a neposredno, ampak kličejo te funkcije.

import type {
  EventItem,
  Goal,
  MatchRecord,
  MindsetCheckIn,
  NewItem,
  Profile,
  TrainingSession,
} from "@/context/types";

import type { Db } from "./types";

// ---------- Igralec (players) ----------

type PlayerRow = {
  id: number;
  name: string;
  position: string;
  hand: string;
  jersey_number: string;
  team: string;
  height_cm: string;
  weight_kg: string;
  city: string;
  bio: string;
};

export async function getPlayer(db: Db): Promise<Profile> {
  const row = await db.getFirstAsync<PlayerRow>("SELECT * FROM players ORDER BY id LIMIT 1");
  if (!row) throw new Error("Igralec ne obstaja – baza ni inicializirana.");
  return {
    id: row.id,
    name: row.name,
    position: row.position as Profile["position"],
    hand: row.hand as Profile["hand"],
    jerseyNumber: row.jersey_number,
    team: row.team,
    heightCm: row.height_cm,
    weightKg: row.weight_kg,
    city: row.city,
    bio: row.bio,
  };
}

export async function updatePlayer(db: Db, id: number, p: Omit<Profile, "id">): Promise<void> {
  await db.runAsync(
    `UPDATE players SET name = ?, position = ?, hand = ?, jersey_number = ?,
       team = ?, height_cm = ?, weight_kg = ?, city = ?, bio = ? WHERE id = ?`,
    p.name.trim(),
    p.position,
    p.hand,
    p.jerseyNumber.trim(),
    p.team.trim(),
    p.heightCm.trim(),
    p.weightKg.trim(),
    p.city.trim(),
    p.bio.trim(),
    id,
  );
}

// ---------- Treningi (training_sessions) ----------

type TrainingRow = {
  id: number;
  title: string;
  type: string;
  date: string;
  duration_min: number;
  intensity: number;
  notes: string;
};

function toTraining(r: TrainingRow): TrainingSession {
  return {
    id: r.id,
    title: r.title,
    type: r.type as TrainingSession["type"],
    date: r.date,
    durationMin: r.duration_min,
    intensity: r.intensity,
    notes: r.notes,
  };
}

export async function listTrainings(db: Db, playerId: number): Promise<TrainingSession[]> {
  const rows = await db.getAllAsync<TrainingRow>(
    "SELECT * FROM training_sessions WHERE player_id = ? ORDER BY date DESC, id DESC",
    playerId,
  );
  return rows.map(toTraining);
}

export async function addTraining(
  db: Db,
  playerId: number,
  t: NewItem<TrainingSession>,
): Promise<number> {
  const res = await db.runAsync(
    `INSERT INTO training_sessions (player_id, title, type, date, duration_min, intensity, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    playerId,
    t.title.trim(),
    t.type,
    t.date,
    t.durationMin,
    t.intensity,
    t.notes.trim(),
  );
  return res.lastInsertRowId;
}

export async function updateTraining(
  db: Db,
  id: number,
  t: NewItem<TrainingSession>,
): Promise<void> {
  await db.runAsync(
    `UPDATE training_sessions SET title = ?, type = ?, date = ?, duration_min = ?,
       intensity = ?, notes = ? WHERE id = ?`,
    t.title.trim(),
    t.type,
    t.date,
    t.durationMin,
    t.intensity,
    t.notes.trim(),
    id,
  );
}

export async function deleteTraining(db: Db, id: number): Promise<void> {
  await db.runAsync("DELETE FROM training_sessions WHERE id = ?", id);
}

// ---------- Tekme (matches + match_statistics) ----------

type MatchRow = {
  id: number;
  opponent: string;
  date: string;
  is_home: number;
  competition: string;
  score_for: number;
  score_against: number;
  notes: string;
  minutes: number | null;
  goals: number | null;
  assists: number | null;
  shots: number | null;
  saves: number | null;
  yellow_cards: number | null;
  suspensions: number | null;
  rating: number | null;
};

function toMatch(r: MatchRow): MatchRecord {
  return {
    id: r.id,
    opponent: r.opponent,
    date: r.date,
    isHome: r.is_home === 1,
    competition: r.competition,
    scoreFor: r.score_for,
    scoreAgainst: r.score_against,
    notes: r.notes,
    stats: {
      minutes: r.minutes ?? 0,
      goals: r.goals ?? 0,
      assists: r.assists ?? 0,
      shots: r.shots ?? 0,
      saves: r.saves ?? 0,
      yellowCards: r.yellow_cards ?? 0,
      suspensions: r.suspensions ?? 0,
      rating: r.rating ?? 6,
    },
  };
}

export async function listMatches(db: Db, playerId: number): Promise<MatchRecord[]> {
  // LEFT JOIN: tekma se prikaže tudi, če statistika manjka.
  const rows = await db.getAllAsync<MatchRow>(
    `SELECT m.*, s.minutes, s.goals, s.assists, s.shots, s.saves,
            s.yellow_cards, s.suspensions, s.rating
       FROM matches m
       LEFT JOIN match_statistics s ON s.match_id = m.id
      WHERE m.player_id = ?
      ORDER BY m.date DESC, m.id DESC`,
    playerId,
  );
  return rows.map(toMatch);
}

async function saveStats(db: Db, matchId: number, s: MatchRecord["stats"]): Promise<void> {
  // UPSERT: ustvari ali posodobi statistiko za tekmo
  await db.runAsync(
    `INSERT INTO match_statistics
       (match_id, minutes, goals, assists, shots, saves, yellow_cards, suspensions, rating)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(match_id) DO UPDATE SET
       minutes = excluded.minutes, goals = excluded.goals, assists = excluded.assists,
       shots = excluded.shots, saves = excluded.saves, yellow_cards = excluded.yellow_cards,
       suspensions = excluded.suspensions, rating = excluded.rating`,
    matchId,
    s.minutes,
    s.goals,
    s.assists,
    s.shots,
    s.saves,
    s.yellowCards,
    s.suspensions,
    s.rating,
  );
}

export async function addMatch(db: Db, playerId: number, m: NewItem<MatchRecord>): Promise<number> {
  const res = await db.runAsync(
    `INSERT INTO matches (player_id, opponent, date, is_home, competition, score_for, score_against, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    playerId,
    m.opponent.trim(),
    m.date,
    m.isHome ? 1 : 0,
    m.competition.trim(),
    m.scoreFor,
    m.scoreAgainst,
    m.notes.trim(),
  );
  await saveStats(db, res.lastInsertRowId, m.stats);
  return res.lastInsertRowId;
}

export async function updateMatch(db: Db, id: number, m: NewItem<MatchRecord>): Promise<void> {
  await db.runAsync(
    `UPDATE matches SET opponent = ?, date = ?, is_home = ?, competition = ?,
       score_for = ?, score_against = ?, notes = ? WHERE id = ?`,
    m.opponent.trim(),
    m.date,
    m.isHome ? 1 : 0,
    m.competition.trim(),
    m.scoreFor,
    m.scoreAgainst,
    m.notes.trim(),
    id,
  );
  await saveStats(db, id, m.stats);
}

export async function deleteMatch(db: Db, id: number): Promise<void> {
  // match_statistics se izbriše samodejno (ON DELETE CASCADE)
  await db.runAsync("DELETE FROM matches WHERE id = ?", id);
}

// ---------- Urnik (schedule_events) ----------

type EventRow = {
  id: number;
  type: string;
  title: string;
  date: string;
  time: string;
  location: string;
  notes: string;
  done: number;
};

export async function listEvents(db: Db, playerId: number): Promise<EventItem[]> {
  const rows = await db.getAllAsync<EventRow>(
    "SELECT * FROM schedule_events WHERE player_id = ? ORDER BY date ASC, time ASC, id ASC",
    playerId,
  );
  return rows.map((r) => ({
    id: r.id,
    type: r.type as EventItem["type"],
    title: r.title,
    date: r.date,
    time: r.time,
    location: r.location,
    notes: r.notes,
    done: r.done === 1,
  }));
}

export async function addEvent(db: Db, playerId: number, e: NewItem<EventItem>): Promise<number> {
  const res = await db.runAsync(
    `INSERT INTO schedule_events (player_id, type, title, date, time, location, notes, done)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    playerId,
    e.type,
    e.title.trim(),
    e.date,
    e.time,
    e.location.trim(),
    e.notes.trim(),
    e.done ? 1 : 0,
  );
  return res.lastInsertRowId;
}

export async function updateEvent(db: Db, id: number, e: NewItem<EventItem>): Promise<void> {
  await db.runAsync(
    `UPDATE schedule_events SET type = ?, title = ?, date = ?, time = ?,
       location = ?, notes = ?, done = ? WHERE id = ?`,
    e.type,
    e.title.trim(),
    e.date,
    e.time,
    e.location.trim(),
    e.notes.trim(),
    e.done ? 1 : 0,
    id,
  );
}

export async function deleteEvent(db: Db, id: number): Promise<void> {
  await db.runAsync("DELETE FROM schedule_events WHERE id = ?", id);
}

// ---------- Mindset (mindset_entries) ----------

export async function listCheckIns(db: Db, playerId: number): Promise<MindsetCheckIn[]> {
  return db.getAllAsync<MindsetCheckIn>(
    `SELECT id, date, confidence, focus, motivation, notes
       FROM mindset_entries WHERE player_id = ? ORDER BY date DESC, id DESC`,
    playerId,
  );
}

export async function addCheckIn(
  db: Db,
  playerId: number,
  c: NewItem<MindsetCheckIn>,
): Promise<number> {
  const res = await db.runAsync(
    `INSERT INTO mindset_entries (player_id, date, confidence, focus, motivation, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    playerId,
    c.date,
    c.confidence,
    c.focus,
    c.motivation,
    c.notes.trim(),
  );
  return res.lastInsertRowId;
}

export async function deleteCheckIn(db: Db, id: number): Promise<void> {
  await db.runAsync("DELETE FROM mindset_entries WHERE id = ?", id);
}

// ---------- Cilji (goals) ----------

export async function listGoals(db: Db, playerId: number): Promise<Goal[]> {
  return db.getAllAsync<Goal>(
    `SELECT id, title, target, current, unit, deadline
       FROM goals WHERE player_id = ? ORDER BY id ASC`,
    playerId,
  );
}

export async function addGoal(db: Db, playerId: number, g: NewItem<Goal>): Promise<number> {
  const res = await db.runAsync(
    `INSERT INTO goals (player_id, title, target, current, unit, deadline)
     VALUES (?, ?, ?, ?, ?, ?)`,
    playerId,
    g.title.trim(),
    g.target,
    g.current,
    g.unit.trim(),
    g.deadline,
  );
  return res.lastInsertRowId;
}

export async function updateGoal(db: Db, id: number, g: NewItem<Goal>): Promise<void> {
  await db.runAsync(
    `UPDATE goals SET title = ?, target = ?, current = ?, unit = ?, deadline = ? WHERE id = ?`,
    g.title.trim(),
    g.target,
    g.current,
    g.unit.trim(),
    g.deadline,
    id,
  );
}

export async function deleteGoal(db: Db, id: number): Promise<void> {
  await db.runAsync("DELETE FROM goals WHERE id = ?", id);
}

// ---------- Ponastavitev ----------

// Izbriše vse osebne podatke (predpomnilnik API-jev ostane).
export async function resetPlayerData(db: Db, playerId: number): Promise<void> {
  for (const table of [
    "training_sessions",
    "matches",
    "schedule_events",
    "mindset_entries",
    "goals",
  ]) {
    await db.runAsync(`DELETE FROM ${table} WHERE player_id = ?`, playerId);
  }
  await db.runAsync(
    `UPDATE players SET name = '', position = '', hand = '', jersey_number = '',
       team = '', height_cm = '', weight_kg = '', bio = '' WHERE id = ?`,
    playerId,
  );
}
