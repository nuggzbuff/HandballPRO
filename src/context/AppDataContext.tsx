// src/context/AppDataContext.tsx
// Most med SQLite bazo in zasloni. Ob zagonu prebere vse podatke iz baze,
// vsaka sprememba (dodaj/uredi/izbriši) se najprej zapiše v bazo,
// nato pa se podatki ponovno preberejo. Tako je baza vedno vir resnice.

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import * as repo from "@/db/repositories";
import type { Db } from "@/db/types";

import type {
  AppData,
  EventItem,
  Goal,
  MatchRecord,
  MindsetCheckIn,
  NewItem,
  Profile,
  TrainingSession,
} from "./types";

type AppDataContextValue = {
  db: Db;
  data: AppData;
  loaded: boolean;
  error: string | null;
  refresh: () => Promise<void>;

  updateProfile: (changes: Omit<Profile, "id">) => Promise<void>;

  addEvent: (item: NewItem<EventItem>) => Promise<void>;
  updateEvent: (id: number, item: NewItem<EventItem>) => Promise<void>;
  deleteEvent: (id: number) => Promise<void>;

  addMatch: (item: NewItem<MatchRecord>) => Promise<void>;
  updateMatch: (id: number, item: NewItem<MatchRecord>) => Promise<void>;
  deleteMatch: (id: number) => Promise<void>;

  addSession: (item: NewItem<TrainingSession>) => Promise<void>;
  updateSession: (id: number, item: NewItem<TrainingSession>) => Promise<void>;
  deleteSession: (id: number) => Promise<void>;

  addCheckIn: (item: NewItem<MindsetCheckIn>) => Promise<void>;
  deleteCheckIn: (id: number) => Promise<void>;

  addGoal: (item: NewItem<Goal>) => Promise<void>;
  updateGoal: (id: number, item: NewItem<Goal>) => Promise<void>;
  deleteGoal: (id: number) => Promise<void>;

  resetAllData: () => Promise<void>;
};

const emptyProfile: Profile = {
  id: 0,
  name: "",
  position: "",
  hand: "",
  jerseyNumber: "",
  team: "",
  heightCm: "",
  weightKg: "",
  city: "Velenje",
  bio: "",
};

const emptyData: AppData = {
  profile: emptyProfile,
  events: [],
  matches: [],
  sessions: [],
  checkIns: [],
  goals: [],
};

// Prebere vse podatke igralca iz baze
export async function loadAllData(db: Db): Promise<AppData> {
  const profile = await repo.getPlayer(db);
  const [events, matches, sessions, checkIns, goals] = await Promise.all([
    repo.listEvents(db, profile.id),
    repo.listMatches(db, profile.id),
    repo.listTrainings(db, profile.id),
    repo.listCheckIns(db, profile.id),
    repo.listGoals(db, profile.id),
  ]);
  return { profile, events, matches, sessions, checkIns, goals };
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ db, children }: { db: Db; children: ReactNode }) {
  const [data, setData] = useState<AppData>(emptyData);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Prebere podatke iz baze in posodobi stanje
  const applyLoad = useCallback(
    (isCancelled: () => boolean = () => false) =>
      loadAllData(db).then(
        (next) => {
          if (isCancelled()) return;
          setData(next);
          setError(null);
          setLoaded(true);
        },
        (e: unknown) => {
          if (isCancelled()) return;
          setError(e instanceof Error ? e.message : String(e));
          setLoaded(true);
        },
      ),
    [db],
  );

  const refresh = useCallback(() => applyLoad(), [applyLoad]);

  // Prvo branje ob zagonu
  useEffect(() => {
    let cancelled = false;
    applyLoad(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [applyLoad]);

  const value = useMemo<AppDataContextValue>(() => {
    const playerId = data.profile.id;

    // Izvede spremembo v bazi in nato osveži stanje
    const mutate =
      <A extends unknown[]>(fn: (...args: A) => Promise<unknown>) =>
      async (...args: A) => {
        await fn(...args);
        await refresh();
      };

    return {
      db,
      data,
      loaded,
      error,
      refresh,

      updateProfile: mutate((p: Omit<Profile, "id">) => repo.updatePlayer(db, playerId, p)),

      addEvent: mutate((e: NewItem<EventItem>) => repo.addEvent(db, playerId, e)),
      updateEvent: mutate((id: number, e: NewItem<EventItem>) => repo.updateEvent(db, id, e)),
      deleteEvent: mutate((id: number) => repo.deleteEvent(db, id)),

      addMatch: mutate((m: NewItem<MatchRecord>) => repo.addMatch(db, playerId, m)),
      updateMatch: mutate((id: number, m: NewItem<MatchRecord>) => repo.updateMatch(db, id, m)),
      deleteMatch: mutate((id: number) => repo.deleteMatch(db, id)),

      addSession: mutate((t: NewItem<TrainingSession>) => repo.addTraining(db, playerId, t)),
      updateSession: mutate((id: number, t: NewItem<TrainingSession>) =>
        repo.updateTraining(db, id, t),
      ),
      deleteSession: mutate((id: number) => repo.deleteTraining(db, id)),

      addCheckIn: mutate((c: NewItem<MindsetCheckIn>) => repo.addCheckIn(db, playerId, c)),
      deleteCheckIn: mutate((id: number) => repo.deleteCheckIn(db, id)),

      addGoal: mutate((g: NewItem<Goal>) => repo.addGoal(db, playerId, g)),
      updateGoal: mutate((id: number, g: NewItem<Goal>) => repo.updateGoal(db, id, g)),
      deleteGoal: mutate((id: number) => repo.deleteGoal(db, id)),

      resetAllData: mutate(() => repo.resetPlayerData(db, playerId)),
    };
  }, [db, data, loaded, error, refresh]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (context === null) {
    throw new Error("useAppData mora biti uporabljen znotraj AppDataProvider");
  }
  return context;
}
