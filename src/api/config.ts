// src/api/config.ts
// Nastavitve zunanjih API-jev. Ključ se prebere iz okoljske spremenljivke
// (datoteka .env, ki NI v GitHubu). Brez nje se uporabi javni testni ključ
// TheSportsDB "123", ki je objavljen v njihovi dokumentaciji.
//
// Opomba: spremenljivke EXPO_PUBLIC_* se vgradijo v aplikacijo. Primerne so
// za javne/brezplačne ključe; plačljivih skrivnih ključev ne dajemo v mobilno
// aplikacijo, ampak na lasten strežnik.

export const SPORTSDB_BASE_URL = "https://www.thesportsdb.com/api/v1/json";
export const SPORTSDB_API_KEY = process.env.EXPO_PUBLIC_SPORTSDB_API_KEY || "123";

export const OPEN_METEO_FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
export const OPEN_METEO_GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
