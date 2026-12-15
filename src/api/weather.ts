// src/api/weather.ts
// Vreme iz Open-Meteo (https://open-meteo.com/en/docs), brez API-ključa.
//   Geocoding: geocoding-api.open-meteo.com/v1/search?name=&count=1
//   Napoved:   api.open-meteo.com/v1/forecast?latitude=&longitude=&current=&daily=

import type { Db } from "@/db/types";

import { cachedFetch, CachedResult, DAY, MINUTE } from "./cache";
import { OPEN_METEO_FORECAST_URL, OPEN_METEO_GEOCODING_URL } from "./config";
import { ApiError, fetchJson } from "./http";

export type Place = {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
};

export type DailyForecast = {
  date: string;
  code: number;
  tempMax: number;
  tempMin: number;
  rainChance: number | null;
};

export type Weather = {
  place: Place;
  current: { temperature: number; code: number; windSpeed: number; time: string };
  daily: DailyForecast[];
};

type GeocodingResponse = {
  results?: {
    name: string;
    country?: string;
    latitude: number;
    longitude: number;
  }[];
};

type ForecastResponse = {
  current: {
    time: string;
    temperature_2m: number;
    weather_code: number;
    wind_speed_10m: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max?: (number | null)[];
  };
};

// Opis WMO kod vremena (iz dokumentacije Open-Meteo)
export function describeWeatherCode(code: number): { label: string; icon: string } {
  if (code === 0) return { label: "Clear sky", icon: "sunny" };
  if (code <= 2) return { label: "Partly cloudy", icon: "partly-sunny" };
  if (code === 3) return { label: "Overcast", icon: "cloudy" };
  if (code === 45 || code === 48) return { label: "Fog", icon: "cloudy" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", icon: "rainy" };
  if (code >= 61 && code <= 67) return { label: "Rain", icon: "rainy" };
  if (code >= 71 && code <= 77) return { label: "Snow", icon: "snow" };
  if (code >= 80 && code <= 82) return { label: "Rain showers", icon: "rainy" };
  if (code === 85 || code === 86) return { label: "Snow showers", icon: "snow" };
  if (code >= 95) return { label: "Thunderstorm", icon: "thunderstorm" };
  return { label: "Unknown", icon: "cloud" };
}

// Nasvet za trening na prostem glede na vreme
export function outdoorAdvice(w: Weather["current"]): string {
  if (w.code >= 95) return "Thunderstorm – train indoors today.";
  if (w.code >= 51) return "Wet conditions – prefer the gym or hall.";
  if (w.temperature < 3) return "Cold – warm up longer before running outside.";
  if (w.temperature > 28) return "Hot – hydrate well and avoid midday runs.";
  return "Good conditions for an outdoor run.";
}

export async function geocodeCity(db: Db, city: string): Promise<Place> {
  const name = city.trim();
  const result = await cachedFetch(
    db,
    `meteo:geo:${name.toLowerCase()}`,
    30 * DAY, // koordinate mest se ne spreminjajo
    async () => {
      const raw = await fetchJson<GeocodingResponse>(
        `${OPEN_METEO_GEOCODING_URL}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`,
      );
      const r = raw.results?.[0];
      if (!r) throw new ApiError("parse", `City "${name}" was not found.`);
      return {
        name: r.name,
        country: r.country ?? "",
        latitude: r.latitude,
        longitude: r.longitude,
      };
    },
  );
  return result.data;
}

export function mapForecast(place: Place, raw: ForecastResponse): Weather {
  return {
    place,
    current: {
      temperature: raw.current.temperature_2m,
      code: raw.current.weather_code,
      windSpeed: raw.current.wind_speed_10m,
      time: raw.current.time,
    },
    daily: raw.daily.time.map((date, i) => ({
      date,
      code: raw.daily.weather_code[i],
      tempMax: raw.daily.temperature_2m_max[i],
      tempMin: raw.daily.temperature_2m_min[i],
      rainChance: raw.daily.precipitation_probability_max?.[i] ?? null,
    })),
  };
}

export async function getWeather(
  db: Db,
  city: string,
  force = false,
): Promise<CachedResult<Weather>> {
  const cityName = city.trim() || "Velenje";
  return cachedFetch(
    db,
    `meteo:forecast:${cityName.toLowerCase()}`,
    30 * MINUTE, // napoved se posodablja večkrat na uro
    async () => {
      const place = await geocodeCity(db, cityName);
      const params = new URLSearchParams({
        latitude: String(place.latitude),
        longitude: String(place.longitude),
        current: "temperature_2m,weather_code,wind_speed_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        timezone: "auto",
        forecast_days: "5",
      });
      const raw = await fetchJson<ForecastResponse>(
        `${OPEN_METEO_FORECAST_URL}?${params.toString()}`,
      );
      return mapForecast(place, raw);
    },
    { force },
  );
}
