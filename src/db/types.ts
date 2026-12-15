// src/db/types.ts
// Najmanjši del vmesnika expo-sqlite, ki ga uporablja naša koda.
// Zaradi tega lahko v testih namesto prave baze uporabimo sql.js.

export type SqlValue = string | number | null;

export type RunResult = { lastInsertRowId: number; changes: number };

export interface Db {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: SqlValue[]): Promise<RunResult>;
  getFirstAsync<T>(source: string, ...params: SqlValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: SqlValue[]): Promise<T[]>;
}
