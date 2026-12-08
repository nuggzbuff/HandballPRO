// src/context/AppDataContext.tsx
// Hrani vse podatke aplikacije, jih ob zagonu prebere iz telefona
// in ob vsaki spremembi samodejno shrani.

import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

import { loadData, saveData } from "@/storage/storage";
import {
  AppData,
  EventItem,
  Goal,
  MatchRecord,
  MindsetCheckIn,
  Profile,
  TrainingSession,
} from "./types";

const STORAGE_KEY = "appData";

// Začetno stanje, ko aplikacijo odpremo prvič
const defaultData: AppData = {
  profile: {
    name: "",
    position: "",
    hand: "",
    jerseyNumber: "",
    team: "",
    heightCm: "",
    weightKg: "",
    bio: "",
  },
  events: [],
  matches: [],
  sessions: [],
  checkIns: [],
  goals: [],
};

// ---------- Pomožne funkcije ----------

// Naredi enolično oznako za nov zapis
function createId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Doda nov zapis na konec seznama
function addTo<T extends { id: string }>(list: T[], item: Omit<T, "id">): T[] {
  const newItem = { ...item, id: createId() } as unknown as T;
  return [...list, newItem];
}

// Spremeni zapis z danim id-jem
function updateIn<T extends { id: string }>(
  list: T[],
  id: string,
  changes: Partial<Omit<T, "id">>,
): T[] {
  return list.map((entry) =>
    entry.id === id ? { ...entry, ...changes } : entry,
  );
}

// Izbriše zapis z danim id-jem
function removeFrom<T extends { id: string }>(list: T[], id: string): T[] {
  return list.filter((entry) => entry.id !== id);
}

// ---------- Kaj kontekst ponuja zaslonom ----------

type AppDataContextValue = {
  data: AppData;
  loaded: boolean; // true, ko so podatki prebrani iz telefona

  updateProfile: (changes: Partial<Profile>) => void;

  addEvent: (item: Omit<EventItem, "id">) => void;
  updateEvent: (id: string, changes: Partial<Omit<EventItem, "id">>) => void;
  deleteEvent: (id: string) => void;

  addMatch: (item: Omit<MatchRecord, "id">) => void;
  updateMatch: (id: string, changes: Partial<Omit<MatchRecord, "id">>) => void;
  deleteMatch: (id: string) => void;

  addSession: (item: Omit<TrainingSession, "id">) => void;
  updateSession: (
    id: string,
    changes: Partial<Omit<TrainingSession, "id">>,
  ) => void;
  deleteSession: (id: string) => void;

  addCheckIn: (item: Omit<MindsetCheckIn, "id">) => void;
  updateCheckIn: (
    id: string,
    changes: Partial<Omit<MindsetCheckIn, "id">>,
  ) => void;
  deleteCheckIn: (id: string) => void;

  addGoal: (item: Omit<Goal, "id">) => void;
  updateGoal: (id: string, changes: Partial<Omit<Goal, "id">>) => void;
  deleteGoal: (id: string) => void;

  resetAllData: () => void;
};

const AppDataContext = createContext<AppDataContextValue | null>(null);

// ---------- Provider: ovije celotno aplikacijo ----------

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(defaultData);
  const [loaded, setLoaded] = useState(false);

  // 1) Ob zagonu preberemo shranjene podatke
  useEffect(() => {
    let cancelled = false;

    async function load() {
      const stored = await loadData<Partial<AppData>>(STORAGE_KEY, {});
      if (cancelled) return;
      // Združimo s privzetimi vrednostmi, da nič ne manjka
      setData({
        ...defaultData,
        ...stored,
        profile: { ...defaultData.profile, ...stored.profile },
      });
      setLoaded(true);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2) Ob vsaki spremembi podatke shranimo
  useEffect(() => {
    if (loaded) {
      saveData(STORAGE_KEY, data);
    }
  }, [data, loaded]);

  const value: AppDataContextValue = {
    data,
    loaded,

    updateProfile: (changes) =>
      setData((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...changes },
      })),

    addEvent: (item) =>
      setData((prev) => ({ ...prev, events: addTo(prev.events, item) })),
    updateEvent: (id, changes) =>
      setData((prev) => ({
        ...prev,
        events: updateIn(prev.events, id, changes),
      })),
    deleteEvent: (id) =>
      setData((prev) => ({ ...prev, events: removeFrom(prev.events, id) })),

    addMatch: (item) =>
      setData((prev) => ({ ...prev, matches: addTo(prev.matches, item) })),
    updateMatch: (id, changes) =>
      setData((prev) => ({
        ...prev,
        matches: updateIn(prev.matches, id, changes),
      })),
    deleteMatch: (id) =>
      setData((prev) => ({ ...prev, matches: removeFrom(prev.matches, id) })),

    addSession: (item) =>
      setData((prev) => ({ ...prev, sessions: addTo(prev.sessions, item) })),
    updateSession: (id, changes) =>
      setData((prev) => ({
        ...prev,
        sessions: updateIn(prev.sessions, id, changes),
      })),
    deleteSession: (id) =>
      setData((prev) => ({ ...prev, sessions: removeFrom(prev.sessions, id) })),

    addCheckIn: (item) =>
      setData((prev) => ({ ...prev, checkIns: addTo(prev.checkIns, item) })),
    updateCheckIn: (id, changes) =>
      setData((prev) => ({
        ...prev,
        checkIns: updateIn(prev.checkIns, id, changes),
      })),
    deleteCheckIn: (id) =>
      setData((prev) => ({ ...prev, checkIns: removeFrom(prev.checkIns, id) })),

    addGoal: (item) =>
      setData((prev) => ({ ...prev, goals: addTo(prev.goals, item) })),
    updateGoal: (id, changes) =>
      setData((prev) => ({
        ...prev,
        goals: updateIn(prev.goals, id, changes),
      })),
    deleteGoal: (id) =>
      setData((prev) => ({ ...prev, goals: removeFrom(prev.goals, id) })),

    resetAllData: () => setData(defaultData),
  };

  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  );
}

// ---------- Kako zasloni dobijo podatke ----------

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (context === null) {
    throw new Error("useAppData mora biti uporabljen znotraj AppDataProvider");
  }
  return context;
}
