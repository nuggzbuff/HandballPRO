// __tests__/helpers/testDb.ts
// Prava SQLite baza v pomnilniku (sql.js = SQLite, preveden v WebAssembly).
// Ima enak vmesnik kot expo-sqlite (execAsync, runAsync, getFirstAsync, getAllAsync),
// zato testi izvajajo pravi SQL, tuje ključe in omejitve CHECK.

import initSqlJs, { Database, SqlValue as SqlJsValue } from "sql.js";

import { migrateDb } from "@/db/schema";
import type { Db, RunResult, SqlValue } from "@/db/types";

let SQL: Awaited<ReturnType<typeof initSqlJs>> | null = null;

class SqlJsDb implements Db {
  constructor(private db: Database) {}

  async execAsync(source: string): Promise<void> {
    this.db.exec(source);
  }

  async runAsync(source: string, ...params: SqlValue[]): Promise<RunResult> {
    this.db.run(source, params as SqlJsValue[]);
    const id = this.db.exec("SELECT last_insert_rowid() AS id")[0].values[0][0];
    return { lastInsertRowId: Number(id), changes: this.db.getRowsModified() };
  }

  async getAllAsync<T>(source: string, ...params: SqlValue[]): Promise<T[]> {
    const stmt = this.db.prepare(source);
    stmt.bind(params as SqlJsValue[]);
    const rows: T[] = [];
    while (stmt.step()) rows.push(stmt.getAsObject() as T);
    stmt.free();
    return rows;
  }

  async getFirstAsync<T>(source: string, ...params: SqlValue[]): Promise<T | null> {
    const rows = await this.getAllAsync<T>(source, ...params);
    return rows[0] ?? null;
  }

  close() {
    this.db.close();
  }
}

export async function createTestDb(): Promise<SqlJsDb> {
  SQL ??= await initSqlJs();
  const db = new SqlJsDb(new SQL.Database());
  await migrateDb(db);
  return db;
}
