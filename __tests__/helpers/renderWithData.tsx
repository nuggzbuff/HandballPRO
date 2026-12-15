// __tests__/helpers/renderWithData.tsx
// Izriše zaslon znotraj AppDataProvider s pravo testno SQLite bazo.
// Z argumentom seed lahko bazo napolnimo, preden se zaslon izriše.

import { render, screen } from "@testing-library/react-native";
import React, { ReactElement } from "react";

import { AppDataProvider } from "@/context/AppDataContext";

import { createTestDb } from "./testDb";

type TestDb = Awaited<ReturnType<typeof createTestDb>>;

export async function renderWithData(ui: ReactElement, seed?: (db: TestDb) => Promise<void>) {
  const db = await createTestDb();
  if (seed) await seed(db);
  await render(<AppDataProvider db={db}>{ui}</AppDataProvider>);
  return { db, screen };
}
