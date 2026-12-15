// src/db/schema.ts
// Shema SQLite baze. Vsaka nova različica sheme dobi svoj korak migracije,
// trenutna različica pa je shranjena v PRAGMA user_version.

import type { Db } from "./types";

export const DATABASE_NAME = "handballpro.db";

// Seznam migracij. Indeks + 1 = različica sheme.
// Obstoječih korakov nikoli ne spreminjamo, nove samo dodajamo na konec.
export const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS players (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL DEFAULT '',
    position      TEXT    NOT NULL DEFAULT '',
    hand          TEXT    NOT NULL DEFAULT '',
    jersey_number TEXT    NOT NULL DEFAULT '',
    team          TEXT    NOT NULL DEFAULT '',
    height_cm     TEXT    NOT NULL DEFAULT '',
    weight_kg     TEXT    NOT NULL DEFAULT '',
    city          TEXT    NOT NULL DEFAULT 'Velenje',
    bio           TEXT    NOT NULL DEFAULT '',
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS training_sessions (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id    INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    title        TEXT    NOT NULL,
    type         TEXT    NOT NULL DEFAULT 'team',
    date         TEXT    NOT NULL,
    duration_min INTEGER NOT NULL CHECK (duration_min > 0),
    intensity    INTEGER NOT NULL DEFAULT 3 CHECK (intensity BETWEEN 1 AND 5),
    notes        TEXT    NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS idx_training_player_date
    ON training_sessions(player_id, date);

  CREATE TABLE IF NOT EXISTS matches (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id     INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    opponent      TEXT    NOT NULL,
    date          TEXT    NOT NULL,
    is_home       INTEGER NOT NULL DEFAULT 1,
    competition   TEXT    NOT NULL DEFAULT '',
    score_for     INTEGER NOT NULL DEFAULT 0 CHECK (score_for >= 0),
    score_against INTEGER NOT NULL DEFAULT 0 CHECK (score_against >= 0),
    notes         TEXT    NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS idx_matches_player_date ON matches(player_id, date);

  CREATE TABLE IF NOT EXISTS match_statistics (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id    INTEGER NOT NULL UNIQUE REFERENCES matches(id) ON DELETE CASCADE,
    minutes     INTEGER NOT NULL DEFAULT 0,
    goals       INTEGER NOT NULL DEFAULT 0,
    assists     INTEGER NOT NULL DEFAULT 0,
    shots       INTEGER NOT NULL DEFAULT 0,
    saves       INTEGER NOT NULL DEFAULT 0,
    yellow_cards INTEGER NOT NULL DEFAULT 0,
    suspensions INTEGER NOT NULL DEFAULT 0,
    rating      INTEGER NOT NULL DEFAULT 6 CHECK (rating BETWEEN 1 AND 10)
  );

  CREATE TABLE IF NOT EXISTS schedule_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id   INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    type        TEXT    NOT NULL DEFAULT 'other',
    title       TEXT    NOT NULL,
    date        TEXT    NOT NULL,
    time        TEXT    NOT NULL DEFAULT '',
    location    TEXT    NOT NULL DEFAULT '',
    notes       TEXT    NOT NULL DEFAULT '',
    done        INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS idx_events_player_date
    ON schedule_events(player_id, date);

  CREATE TABLE IF NOT EXISTS mindset_entries (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id   INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    date        TEXT    NOT NULL,
    confidence  INTEGER NOT NULL CHECK (confidence BETWEEN 1 AND 5),
    focus       INTEGER NOT NULL CHECK (focus BETWEEN 1 AND 5),
    motivation  INTEGER NOT NULL CHECK (motivation BETWEEN 1 AND 5),
    notes       TEXT    NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS goals (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id   INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    title       TEXT    NOT NULL,
    target      REAL    NOT NULL CHECK (target > 0),
    current     REAL    NOT NULL DEFAULT 0,
    unit        TEXT    NOT NULL DEFAULT '',
    deadline    TEXT    NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS api_cache (
    cache_key   TEXT    PRIMARY KEY,
    data        TEXT    NOT NULL,
    fetched_at  INTEGER NOT NULL,
    expires_at  INTEGER NOT NULL
  );
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

// Ustvari ali posodobi bazo. Kliče se ob vsakem zagonu aplikacije.
export async function migrateDb(db: Db): Promise<void> {
  // Tuji ključi so v SQLite privzeto izklopljeni in veljajo za posamezno povezavo.
  await db.execAsync("PRAGMA foreign_keys = ON;");
  await db.execAsync("PRAGMA journal_mode = WAL;").catch(() => undefined);

  const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  let version = row?.user_version ?? 0;

  while (version < SCHEMA_VERSION) {
    await db.execAsync(MIGRATIONS[version]);
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }

  // Aplikacija ima enega igralca na napravo; ustvarimo ga ob prvem zagonu.
  const player = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM players ORDER BY id LIMIT 1",
  );
  if (!player) {
    await db.runAsync("INSERT INTO players (name) VALUES (?)", "");
  }
}
