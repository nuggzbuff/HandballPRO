// src/components/WeatherCard.tsx
// Vreme za mesto igralca (Open-Meteo), s predpomnjenjem in prikazom brez povezave.

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { describeWeatherCode, getWeather, outdoorAdvice } from "@/api/weather";
import { Card, DataSourceNote, IconButton, Loading } from "@/components/ui";
import { colors, fontSize, fontWeight, spacing } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { useCachedApi } from "@/hooks/useCachedApi";
import { shortWeekday } from "@/lib/date";

export default function WeatherCard() {
  const { db, data } = useAppData();
  const city = data.profile.city || "Velenje";
  const { result, loading, error, reload } = useCachedApi(`weather:${city}`, (force) =>
    getWeather(db, city, force),
  );
  const w = result?.data;

  return (
    <Card
      title={w ? `Weather · ${w.place.name}` : `Weather · ${city}`}
      action={<IconButton icon="refresh" label="Refresh weather" onPress={reload} />}
    >
      {loading && !w ? <Loading text="Loading forecast…" /> : null}
      {!w && error ? <Text style={styles.error}>⚠ {error}</Text> : null}
      {w ? (
        <>
          <View style={styles.now}>
            <Ionicons
              name={describeWeatherCode(w.current.code).icon as never}
              size={40}
              color={colors.warning}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.temp}>{Math.round(w.current.temperature)}°C</Text>
              <Text style={styles.muted}>
                {describeWeatherCode(w.current.code).label} · wind {Math.round(w.current.windSpeed)}{" "}
                km/h
              </Text>
            </View>
          </View>
          <Text style={styles.advice}>{outdoorAdvice(w.current)}</Text>
          <View style={styles.days}>
            {w.daily.map((d) => (
              <View key={d.date} style={styles.day}>
                <Text style={styles.muted}>{shortWeekday(d.date)}</Text>
                <Ionicons
                  name={describeWeatherCode(d.code).icon as never}
                  size={18}
                  color={colors.text}
                />
                <Text style={styles.dayTemp}>
                  {Math.round(d.tempMax)}° / {Math.round(d.tempMin)}°
                </Text>
                {d.rainChance !== null ? <Text style={styles.rain}>{d.rainChance}%</Text> : null}
              </View>
            ))}
          </View>
          <DataSourceNote
            source={result?.source}
            fetchedAt={result?.fetchedAt}
            error={result?.error}
          />
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  now: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  temp: { color: colors.text, fontSize: fontSize.xxl, fontWeight: fontWeight.heavy },
  muted: { color: colors.textMuted, fontSize: fontSize.xs },
  advice: { color: colors.text, fontSize: fontSize.sm },
  error: { color: colors.danger, fontSize: fontSize.sm },
  days: { flexDirection: "row", justifyContent: "space-between" },
  day: { alignItems: "center", gap: 2 },
  dayTemp: { color: colors.text, fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
  rain: { color: colors.blue, fontSize: fontSize.xs },
});
