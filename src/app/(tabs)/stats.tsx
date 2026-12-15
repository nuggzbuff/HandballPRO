// src/app/(tabs)/stats.tsx
// Statistika sezone in grafi napredka (iz tabel matches, match_statistics, training_sessions).

import React from "react";
import { StyleSheet, Text, View } from "react-native";

import BarChart from "@/components/BarChart";
import { Card, Row, Screen, StatTile } from "@/components/ui";
import { colors, fontSize, fontWeight, spacing } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { todayISO } from "@/lib/date";
import { computeSeasonStats, recentMatchSeries, weeklyTrainingMinutes } from "@/lib/stats";

export default function StatsScreen() {
  const { data } = useAppData();
  const s = computeSeasonStats(data.matches);
  const series = recentMatchSeries(data.matches, 8);
  const weekly = weeklyTrainingMinutes(data.sessions, todayISO(), 6);
  const winPct = s.matches ? Math.round((s.wins / s.matches) * 100) : 0;

  return (
    <Screen title="Stats" subtitle="Your season in numbers">
      <Card title="Season overview">
        <Row>
          <StatTile label="Matches" value={s.matches} icon="trophy" />
          <StatTile label="Goals" value={s.goals} icon="flash" />
          <StatTile label="Assists" value={s.assists} icon="git-network" tint={colors.blue} />
        </Row>
        <Row>
          <StatTile label="Goals / match" value={s.goalsPerMatch} />
          <StatTile label="Shooting %" value={`${s.shootingPct}%`} />
          <StatTile label="Avg rating" value={s.avgRating} tint={colors.warning} icon="star" />
        </Row>
        <View style={styles.record}>
          <Text style={[styles.recordText, { color: colors.success }]}>{s.wins} W</Text>
          <Text style={[styles.recordText, { color: colors.warning }]}>{s.draws} D</Text>
          <Text style={[styles.recordText, { color: colors.danger }]}>{s.losses} L</Text>
          <Text style={styles.muted}>Win rate {winPct}%</Text>
        </View>
      </Card>

      <Card title="Goals & assists – last 8 matches">
        <BarChart
          series={[
            { name: "Goals", color: colors.accent, points: series.goals },
            { name: "Assists", color: colors.blue, points: series.assists },
          ]}
          emptyText="Add matches to see your scoring trend."
        />
      </Card>

      <Card title="Training minutes per week">
        <BarChart
          series={[{ name: "Minutes", color: colors.success, points: weekly }]}
          emptyText="Log trainings to see your weekly load."
        />
      </Card>

      <Card title="Totals">
        <Text style={styles.muted}>
          Minutes played: {s.minutes} · Shots: {s.shots} · Saves: {s.saves}
        </Text>
        <Text style={styles.muted}>
          Trainings: {data.sessions.length} · Training time:{" "}
          {Math.round(data.sessions.reduce((a, t) => a + t.durationMin, 0) / 60)} h
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  record: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  recordText: { fontSize: fontSize.lg, fontWeight: fontWeight.heavy },
  muted: { color: colors.textMuted, fontSize: fontSize.sm },
});
