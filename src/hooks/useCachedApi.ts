// src/hooks/useCachedApi.ts
// Hook za klic API-ja s predpomnjenjem: vrne podatke, stanje nalaganja,
// napako in funkcijo za ročno osvežitev (ki obide predpomnilnik).
// `key` določa, kdaj je treba podatke naložiti znova (npr. drugo mesto ali liga).

import { useCallback, useEffect, useRef, useState } from "react";

import type { CachedResult } from "@/api/cache";
import { describeError } from "@/api/http";

export type ApiState<T> = {
  result: CachedResult<T> | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
};

type Loaded<T> = { key: string; result: CachedResult<T> | null; error: string | null };

export function useCachedApi<T>(
  key: string,
  load: (force: boolean) => Promise<CachedResult<T>>,
): ApiState<T> {
  const loadRef = useRef(load);
  const forceRef = useRef(false);
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [reloading, setReloading] = useState(false);

  // Vedno uporabimo zadnjo različico funkcije load
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    let cancelled = false;
    const force = forceRef.current;
    forceRef.current = false;

    loadRef
      .current(force)
      .then(
        (result) => ({ key, result, error: null }),
        (e: unknown) => ({ key, result: null, error: describeError(e) }),
      )
      .then((next) => {
        if (cancelled) return;
        // Ob napaki obdržimo prejšnje podatke za isti ključ
        setLoaded((prev) =>
          next.result === null && prev?.key === key ? { ...prev, error: next.error } : next,
        );
        setReloading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [key, reloadCount]);

  const reload = useCallback(() => {
    forceRef.current = true;
    setReloading(true);
    setReloadCount((c) => c + 1);
  }, []);

  const current = loaded?.key === key ? loaded : null;
  return {
    result: current?.result ?? null,
    error: current?.error ?? null,
    loading: current === null || reloading,
    reload,
  };
}
