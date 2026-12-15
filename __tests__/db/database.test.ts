// SQLite: migracija, tuji ključi in CRUD operacije (prava SQL baza prek sql.js)

import * as repo from "@/db/repositories";
import { migrateDb, SCHEMA_VERSION } from "@/db/schema";
import type { NewItem, MatchRecord, TrainingSession } from "@/context/types";

import { createTestDb } from "../helpers/testDb";

const training: NewItem<TrainingSession> = {
  title: "Shooting 9m",
  type: "shooting",
  date: "2026-12-10",
  durationMin: 75,
  intensity: 4,
  notes: "",
};

const match: NewItem<MatchRecord> = {
  opponent: "RK Celje",
  date: "2026-12-12",
  isHome: true,
  competition: "1. NLB liga",
  scoreFor: 30,
  scoreAgainst: 28,
  notes: "",
  stats: {
    minutes: 50,
    goals: 6,
    assists: 3,
    shots: 9,
    saves: 0,
    yellowCards: 0,
    suspensions: 1,
    rating: 8,
  },
};

describe("schema & migrations", () => {
  it("creates all tables, sets the version and one player", async () => {
    const db = await createTestDb();
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    );
    expect(tables.map((t) => t.name)).toEqual([
      "api_cache",
      "goals",
      "match_statistics",
      "matches",
      "mindset_entries",
      "players",
      "schedule_events",
      "training_sessions",
    ]);
    const v = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
    expect(v?.user_version).toBe(SCHEMA_VERSION);
    const players = await db.getAllAsync("SELECT * FROM players");
    expect(players).toHaveLength(1);
  });

  it("is safe to run the migration twice (app restart)", async () => {
    const db = await createTestDb();
    await migrateDb(db);
    expect(await db.getAllAsync("SELECT * FROM players")).toHaveLength(1);
  });

  it("enforces foreign keys", async () => {
    const db = await createTestDb();
    await expect(repo.addTraining(db, 999, training)).rejects.toThrow(/FOREIGN KEY/);
  });

  it("enforces CHECK constraints", async () => {
    const db = await createTestDb();
    const { id } = await repo.getPlayer(db);
    await expect(repo.addTraining(db, id, { ...training, intensity: 9 })).rejects.toThrow(/CHECK/);
  });
});

describe("training CRUD", () => {
  it("adds, reads, updates and deletes a training", async () => {
    const db = await createTestDb();
    const { id: playerId } = await repo.getPlayer(db);

    const id = await repo.addTraining(db, playerId, training);
    let list = await repo.listTrainings(db, playerId);
    expect(list).toEqual([{ id, ...training }]);

    await repo.updateTraining(db, id, { ...training, title: "Gym", durationMin: 60 });
    list = await repo.listTrainings(db, playerId);
    expect(list[0]).toMatchObject({ title: "Gym", durationMin: 60 });

    await repo.deleteTraining(db, id);
    expect(await repo.listTrainings(db, playerId)).toHaveLength(0);
  });

  it("orders trainings newest first", async () => {
    const db = await createTestDb();
    const { id: p } = await repo.getPlayer(db);
    await repo.addTraining(db, p, { ...training, date: "2026-12-01" });
    await repo.addTraining(db, p, { ...training, date: "2026-12-14" });
    const list = await repo.listTrainings(db, p);
    expect(list.map((t) => t.date)).toEqual(["2026-12-14", "2026-12-01"]);
  });
});

describe("matches + match_statistics", () => {
  it("stores a match with its statistics (JOIN)", async () => {
    const db = await createTestDb();
    const { id: p } = await repo.getPlayer(db);
    const id = await repo.addMatch(db, p, match);
    const [saved] = await repo.listMatches(db, p);
    expect(saved).toEqual({ id, ...match });
  });

  it("updates statistics with UPSERT (still one stats row)", async () => {
    const db = await createTestDb();
    const { id: p } = await repo.getPlayer(db);
    const id = await repo.addMatch(db, p, match);
    await repo.updateMatch(db, id, { ...match, stats: { ...match.stats, goals: 8, shots: 10 } });
    const [saved] = await repo.listMatches(db, p);
    expect(saved.stats.goals).toBe(8);
    expect(await db.getAllAsync("SELECT * FROM match_statistics")).toHaveLength(1);
  });

  it("deletes statistics together with the match (ON DELETE CASCADE)", async () => {
    const db = await createTestDb();
    const { id: p } = await repo.getPlayer(db);
    const id = await repo.addMatch(db, p, match);
    await repo.deleteMatch(db, id);
    expect(await repo.listMatches(db, p)).toHaveLength(0);
    expect(await db.getAllAsync("SELECT * FROM match_statistics")).toHaveLength(0);
  });
});

describe("profile, events, goals, check-ins", () => {
  it("updates the player profile", async () => {
    const db = await createTestDb();
    const p = await repo.getPlayer(db);
    const { id, ...rest } = p;
    await repo.updatePlayer(db, id, {
      ...rest,
      name: " Juš ",
      position: "Left back",
      city: "Celje",
    });
    expect(await repo.getPlayer(db)).toMatchObject({
      name: "Juš",
      position: "Left back",
      city: "Celje",
    });
  });

  it("handles schedule events, goals and check-ins", async () => {
    const db = await createTestDb();
    const { id: p } = await repo.getPlayer(db);

    const eId = await repo.addEvent(db, p, {
      type: "match",
      title: "Derby",
      date: "2026-12-20",
      time: "19:00",
      location: "Velenje",
      notes: "",
      done: false,
    });
    await repo.updateEvent(db, eId, {
      type: "match",
      title: "Derby",
      date: "2026-12-20",
      time: "19:30",
      location: "Velenje",
      notes: "",
      done: true,
    });
    expect((await repo.listEvents(db, p))[0]).toMatchObject({ time: "19:30", done: true });

    const gId = await repo.addGoal(db, p, {
      title: "Goals",
      target: 50,
      current: 10,
      unit: "goals",
      deadline: "",
    });
    await repo.updateGoal(db, gId, {
      title: "Goals",
      target: 50,
      current: 11,
      unit: "goals",
      deadline: "",
    });
    expect((await repo.listGoals(db, p))[0].current).toBe(11);

    await repo.addCheckIn(db, p, {
      date: "2026-12-15",
      confidence: 4,
      focus: 3,
      motivation: 5,
      notes: "",
    });
    expect(await repo.listCheckIns(db, p)).toHaveLength(1);

    await repo.resetPlayerData(db, p);
    expect(await repo.listEvents(db, p)).toHaveLength(0);
    expect(await repo.listGoals(db, p)).toHaveLength(0);
    expect(await repo.listCheckIns(db, p)).toHaveLength(0);
  });
});
