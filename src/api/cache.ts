// src/api/cache.ts
// Predpomnilnik odgovorov API-jev v SQLite tabeli api_cache.
// Vsak zapis ima čas pridobitve in čas poteka (TTL).

import type { Db } from "@/db/types";

import { describeError } from "./http";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

type CacheRow = { data: string; fetched_at: number; expires_at: number };

export type CacheEntry<T> = { data: T; fetchedAt: number; expiresAt: number };

export async function readCache<T>(db: Db, key: string): Promise<CacheEntry<T> | null> {
  const row = await db.getFirstAsync<CacheRow>(
    "SELECT data, fetched_at, expires_at FROM api_cache WHERE cache_key = ?",
    key,
  );
  if (!row) return null;
  try {
    return {
      data: JSON.parse(row.data) as T,
      fetchedAt: row.fetched_at,
      expiresAt: row.expires_at,
    };
  } catch {
    return null;
  }
}

export async function writeCache<T>(
  db: Db,
  key: string,
  data: T,
  ttlMs: number,
  now: number = Date.now(),
): Promise<void> {
  await db.runAsync(
    `INSERT INTO api_cache (cache_key, data, fetched_at, expires_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET
       data = excluded.data, fetched_at = excluded.fetched_at, expires_at = excluded.expires_at`,
    key,
    JSON.stringify(data),
    now,
    now + ttlMs,
  );
}

export async function clearCache(db: Db): Promise<void> {
  await db.runAsync("DELETE FROM api_cache");
}

export type CachedResult<T> = {
  data: T;
  source: "network" | "cache" | "stale-cache";
  fetchedAt: number;
  error?: string; // sporočilo, kadar prikazujemo stare podatke
};

// 1) Veljaven zapis v predpomnilniku -> vrni ga brez klica API-ja.
// 2) Sicer pokliči API in shrani odgovor.
// 3) Če klic ne uspe, vrni zadnje shranjene (zastarele) podatke.
// 4) Če jih ni, vrzi napako.
export async function cachedFetch<T>(
  db: Db,
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
  options: { force?: boolean; now?: number } = {},
): Promise<CachedResult<T>> {
  const now = options.now ?? Date.now();
  const cached = await readCache<T>(db, key);

  if (cached && !options.force && cached.expiresAt > now) {
    return { data: cached.data, source: "cache", fetchedAt: cached.fetchedAt };
  }

  try {
    const fresh = await fetcher();
    await writeCache(db, key, fresh, ttlMs, now);
    return { data: fresh, source: "network", fetchedAt: now };
  } catch (e) {
    if (cached) {
      return {
        data: cached.data,
        source: "stale-cache",
        fetchedAt: cached.fetchedAt,
        error: describeError(e),
      };
    }
    throw e;
  }
}
