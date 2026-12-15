// Zunanja API-ja z mock odgovori: TheSportsDB (rokomet) in Open-Meteo (vreme),
// predpomnjenje v api_cache, časovna omejitev in delovanje brez povezave.

import { cachedFetch, HOUR, readCache } from "@/api/cache";
import { ApiError, describeError, fetchJson } from "@/api/http";
import { FALLBACK_LEAGUES, getHandballLeagues, getLeagueOverview, mapEvent } from "@/api/sportsdb";
import { describeWeatherCode, getWeather } from "@/api/weather";

import { createTestDb } from "../helpers/testDb";

// ---- Mock odgovori (skrajšani dejanski odgovori API-jev) ----

const leaguesResponse = {
  countries: [
    {
      idLeague: "4980",
      strLeague: "EHF Champions League",
      strSport: "Handball",
      strCountry: "Europe",
      strCurrentSeason: "2026-2027",
      strBadge: null,
    },
  ],
};

const rawEvent = (id: string, date: string, home: string | null, away: string | null) => ({
  idEvent: id,
  idLeague: "4980",
  strHomeTeam: "Veszprém KC",
  strAwayTeam: "Paris Saint-Germain Handball",
  intHomeScore: home,
  intAwayScore: away,
  dateEvent: date,
  strTime: "19:45:00",
  strTimeLocal: "20:45:00",
  strVenue: "Veszprém Aréna",
  strStatus: home === null ? "NS" : "FT",
});

const geocodingResponse = {
  results: [{ name: "Velenje", country: "Slovenia", latitude: 46.35719, longitude: 15.11277 }],
};

const forecastResponse = {
  current: { time: "2026-12-15T11:30", temperature_2m: 3.3, weather_code: 2, wind_speed_10m: 2.2 },
  daily: {
    time: ["2026-12-15", "2026-12-16"],
    weather_code: [45, 1],
    temperature_2m_max: [4.4, 5.9],
    temperature_2m_min: [-0.1, 0.8],
    precipitation_probability_max: [10, 0],
  },
};

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as Response);
}

// Počaka na zavrnjeno obljubo in vrne napako
async function getError(p: Promise<unknown>): Promise<ApiError> {
  try {
    await p;
  } catch (e) {
    return e as ApiError;
  }
  throw new Error("Expected the request to fail");
}

const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

// Usmeri mock fetch glede na URL
function routeFetch(routes: Record<string, () => Promise<Response>>) {
  fetchMock.mockImplementation((url: string) => {
    const key = Object.keys(routes).find((k) => url.includes(k));
    if (!key) throw new Error(`Unexpected URL ${url}`);
    return routes[key]();
  });
}

describe("fetchJson", () => {
  it("returns parsed JSON", async () => {
    routeFetch({ "example.com": () => jsonResponse({ a: 1 }) });
    await expect(fetchJson("https://example.com")).resolves.toEqual({ a: 1 });
  });

  it("throws an http error for non-2xx status", async () => {
    routeFetch({ "example.com": () => jsonResponse({}, 429) });
    const err = await getError(fetchJson("https://example.com"));
    expect(err).toBeInstanceOf(ApiError);
    expect(err.kind).toBe("http");
    expect(describeError(err)).toMatch(/Too many requests/);
  });

  it("throws offline error when the network fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));
    const err = await getError(fetchJson("https://example.com"));
    expect(err.kind).toBe("offline");
    expect(describeError(err)).toBe("You are offline.");
  });

  it("aborts after the timeout", async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    );
    const promise = getError(fetchJson("https://example.com", 1000));
    jest.advanceTimersByTime(1000);
    const err = await promise;
    expect(err.kind).toBe("timeout");
    jest.useRealTimers();
  });
});

describe("cachedFetch (api_cache table)", () => {
  it("uses the cache while valid and refetches after expiry", async () => {
    const db = await createTestDb();
    const fetcher = jest.fn().mockResolvedValueOnce("v1").mockResolvedValueOnce("v2");

    const a = await cachedFetch(db, "k", HOUR, fetcher, { now: 0 });
    const b = await cachedFetch(db, "k", HOUR, fetcher, { now: HOUR / 2 });
    const c = await cachedFetch(db, "k", HOUR, fetcher, { now: HOUR + 1 });

    expect([a.source, b.source, c.source]).toEqual(["network", "cache", "network"]);
    expect(c.data).toBe("v2");
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect((await readCache(db, "k"))?.expiresAt).toBe(2 * HOUR + 1);
  });

  it("returns stale data when the API is unreachable", async () => {
    const db = await createTestDb();
    await cachedFetch(db, "k", HOUR, async () => "saved", { now: 0 });
    const r = await cachedFetch(
      db,
      "k",
      HOUR,
      async () => {
        throw new ApiError("offline", "no net");
      },
      { now: 2 * HOUR },
    );
    expect(r).toMatchObject({ data: "saved", source: "stale-cache", error: "You are offline." });
  });

  it("throws when there is no cache and the API fails", async () => {
    const db = await createTestDb();
    await expect(
      cachedFetch(db, "k", HOUR, async () => {
        throw new ApiError("timeout", "slow");
      }),
    ).rejects.toThrow("slow");
  });
});

describe("TheSportsDB handball API", () => {
  it("maps events and scores", () => {
    expect(mapEvent(rawEvent("1", "2026-12-10", "38", "29"))).toMatchObject({
      homeScore: 38,
      awayScore: 29,
      time: "20:45",
      status: "FT",
    });
  });

  it("loads leagues and caches them", async () => {
    const db = await createTestDb();
    routeFetch({ "search_all_leagues.php?s=Handball": () => jsonResponse(leaguesResponse) });
    const r = await getHandballLeagues(db);
    expect(r.data).toEqual([
      {
        id: "4980",
        name: "EHF Champions League",
        country: "Europe",
        currentSeason: "2026-2027",
        badge: null,
      },
    ]);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://www.thesportsdb.com/api/v1/json/123/search_all_leagues.php?s=Handball",
    );
    // drugi klic pride iz predpomnilnika
    await getHandballLeagues(db);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("splits results and upcoming matches without duplicates", async () => {
    const db = await createTestDb();
    routeFetch({
      "eventsseason.php": () =>
        jsonResponse({
          events: [
            rawEvent("1", "2026-09-09", "33", "33"),
            rawEvent("2", "2026-12-10", "38", "29"),
          ],
        }),
      "eventspastleague.php": () =>
        jsonResponse({ events: [rawEvent("2", "2026-12-10", "38", "29")] }),
      "eventsnextleague.php": () =>
        jsonResponse({ events: [rawEvent("3", "2027-02-10", null, null)] }),
    });
    const r = await getLeagueOverview(db, FALLBACK_LEAGUES[0]);
    expect(r.data.results.map((e) => e.id)).toEqual(["2", "1"]);
    expect(r.data.upcoming.map((e) => e.id)).toEqual(["3"]);
  });

  it("handles a null events list", async () => {
    const db = await createTestDb();
    routeFetch({
      "eventsseason.php": () => jsonResponse({ events: null }),
      "eventspastleague.php": () => jsonResponse({ events: null }),
      "eventsnextleague.php": () => jsonResponse({ events: null }),
    });
    const r = await getLeagueOverview(db, FALLBACK_LEAGUES[0]);
    expect(r.data).toEqual({ results: [], upcoming: [] });
  });
});

describe("Open-Meteo weather API", () => {
  it("geocodes the city and loads the forecast", async () => {
    const db = await createTestDb();
    routeFetch({
      "geocoding-api.open-meteo.com": () => jsonResponse(geocodingResponse),
      "api.open-meteo.com/v1/forecast": () => jsonResponse(forecastResponse),
    });
    const r = await getWeather(db, "Velenje");
    expect(r.source).toBe("network");
    expect(r.data.place.name).toBe("Velenje");
    expect(r.data.current).toMatchObject({ temperature: 3.3, code: 2 });
    expect(r.data.daily[1]).toEqual({
      date: "2026-12-16",
      code: 1,
      tempMax: 5.9,
      tempMin: 0.8,
      rainChance: 0,
    });

    const forecastUrl = fetchMock.mock.calls
      .map((c) => c[0])
      .find((u: string) => u.includes("forecast"));
    expect(forecastUrl).toContain("latitude=46.35719");
    expect(forecastUrl).toContain("timezone=auto");
  });

  it("reports an unknown city", async () => {
    const db = await createTestDb();
    routeFetch({ "geocoding-api.open-meteo.com": () => jsonResponse({}) });
    await expect(getWeather(db, "Nowhereville")).rejects.toThrow(/not found/);
  });

  it("shows the last saved forecast when offline", async () => {
    const db = await createTestDb();
    routeFetch({
      "geocoding-api.open-meteo.com": () => jsonResponse(geocodingResponse),
      "api.open-meteo.com/v1/forecast": () => jsonResponse(forecastResponse),
    });
    await getWeather(db, "Velenje");
    fetchMock.mockReset();
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));
    const r = await getWeather(db, "Velenje", true); // ročna osvežitev
    expect(r.source).toBe("stale-cache");
    expect(r.data.current.temperature).toBe(3.3);
  });

  it("describes WMO weather codes", () => {
    expect(describeWeatherCode(0).label).toBe("Clear sky");
    expect(describeWeatherCode(63).label).toBe("Rain");
    expect(describeWeatherCode(95).label).toBe("Thunderstorm");
  });
});
