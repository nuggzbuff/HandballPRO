// src/api/http.ts
// GET zahteva z JSON odgovorom, časovno omejitvijo in jasnimi napakami.

export type ApiErrorKind = "offline" | "timeout" | "http" | "parse";

export class ApiError extends Error {
  constructor(
    public kind: ApiErrorKind,
    message: string,
    public status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const DEFAULT_TIMEOUT_MS = 10_000;

export async function fetchJson<T>(
  url: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
  } catch (e) {
    if (controller.signal.aborted) {
      throw new ApiError("timeout", `Request timed out after ${timeoutMs / 1000} s.`);
    }
    // fetch vrže TypeError, kadar ni povezave ali strežnik ni dosegljiv
    throw new ApiError(
      "offline",
      `No internet connection or server unreachable (${e instanceof Error ? e.message : e}).`,
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new ApiError("http", `Server responded with status ${response.status}.`, response.status);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError("parse", "Server returned invalid data.");
  }
}

export function describeError(e: unknown): string {
  if (e instanceof ApiError) {
    switch (e.kind) {
      case "offline":
        return "You are offline.";
      case "timeout":
        return "The server is not responding.";
      case "http":
        return e.status === 429
          ? "Too many requests – try again in a minute."
          : `Server error (${e.status}).`;
      case "parse":
        return "Unexpected data from server.";
    }
  }
  return e instanceof Error ? e.message : "Unknown error.";
}
