// src/app/(tabs)/index.tsx
// Domači zaslon: pregled statistike, naslednje aktivnosti, vreme in bližnjice.

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import WeatherCard from "@/components/WeatherCard";
import { Button, Card, ProgressBar, Row, Screen, StatTile } from "@/components/ui";
import { EVENT_META } from "@/constants/events";
import { colors, fontSize, fontWeight, radius, spacing } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { formatDate, todayISO } from "@/lib/date";
import { computeSeasonStats, matchResult, trainingThisWeek } from "@/lib/stats";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 11) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function HomeScreen() {
  const { data, refresh } = useAppData();
  const today = todayISO();
  const season = computeSeasonStats(data.matches);
  const week = trainingThisWeek(data.sessions, today);
  const upcoming = data.events.filter((e) => e.date >= today && !e.done).slice(0, 3);
  const lastMatch = data.matches[0];
  const name = data.profile.name.split(" ")[0];

  return (
    <Screen
      title={`${greeting()}${name ? `, ${name}` : ""}!`}
      subtitle={formatDate(today)}
      onRefresh={refresh}
      right={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          onPress={() => router.push("/profile")}
          style={styles.avatar}
        >
          <Text style={styles.avatarText}>
            {data.profile.jerseyNumber || (name ? name[0].toUpperCase() : "?")}
          </Text>
        </Pressable>
      }
    >
      {!data.profile.name ? (
        <Card style={{ borderColor: colors.accent }}>
          <Text style={styles.body}>Welcome to HandballPRO! Set up your player profile first.</Text>
          <Button label="Create profile" icon="person" onPress={() => router.push("/profile")} />
        </Card>
      ) : null}

      <Row>
        <StatTile label="Goals" value={season.goals} icon="flash" />
        <StatTile label="Assists" value={season.assists} icon="git-network" tint={colors.blue} />
        <StatTile label="Trainings / wk" value={week.count} icon="barbell" tint={colors.success} />
      </Row>

      <Card
        title="Next activities"
        action={
          <Button label="Schedule" small variant="ghost" onPress={() => router.push("/schedule")} />
        }
      >
        {upcoming.length === 0 ? (
          <Text style={styles.muted}>Nothing planned yet.</Text>
        ) : (
          upcoming.map((e) => {
            const meta = EVENT_META[e.type];
            return (
              <View key={e.id} style={styles.event}>
                <View style={[styles.eventIcon, { backgroundColor: meta.color }]}>
                  <Ionicons name={meta.icon} size={16} color={colors.textOnAccent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.body}>{e.title}</Text>
                  <Text style={styles.muted}>
                    {e.date === today ? "Today" : formatDate(e.date)}
                    {e.time ? ` · ${e.time}` : ""}
                    {e.location ? ` · ${e.location}` : ""}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </Card>

      <WeatherCard />

      {lastMatch ? (
        <Card
          title="Last match"
          action={
            <Button label="All" small variant="ghost" onPress={() => router.push("/matches")} />
          }
        >
          <Text style={styles.body}>
            {matchResult(lastMatch)} {lastMatch.scoreFor}:{lastMatch.scoreAgainst}{" "}
            {lastMatch.isHome ? "vs" : "@"} {lastMatch.opponent}
          </Text>
          <Text style={styles.muted}>
            {formatDate(lastMatch.date)} · {lastMatch.stats.goals} goals · {lastMatch.stats.assists}{" "}
            assists · rating {lastMatch.stats.rating}/10
          </Text>
        </Card>
      ) : null}

      {data.goals.length > 0 ? (
        <Card
          title="Goals"
          action={
            <Button label="Edit" small variant="ghost" onPress={() => router.push("/profile")} />
          }
        >
          {data.goals.slice(0, 3).map((g) => (
            <View key={g.id} style={{ gap: 4 }}>
              <Text style={styles.body}>
                {g.title}{" "}
                <Text style={styles.muted}>
                  ({g.current}/{g.target} {g.unit})
                </Text>
              </Text>
              <ProgressBar value={g.current / g.target} />
            </View>
          ))}
        </Card>
      ) : null}

      <Row>
        <Pressable
          style={styles.shortcut}
          accessibilityRole="button"
          accessibilityLabel="Open mindset"
          onPress={() => router.push("/mindset")}
        >
          <Ionicons name="bulb" size={22} color={colors.accent} />
          <Text style={styles.body}>Mindset</Text>
          <Text style={styles.muted}>Check-in & mental tips</Text>
        </Pressable>
        <Pressable
          style={styles.shortcut}
          accessibilityRole="button"
          accessibilityLabel="Open profile and goals"
          onPress={() => router.push("/profile")}
        >
          <Ionicons name="person-circle" size={22} color={colors.blue} />
          <Text style={styles.body}>Profile</Text>
          <Text style={styles.muted}>Player info & goals</Text>
        </Pressable>
      </Row>
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: colors.textOnAccent, fontWeight: fontWeight.heavy, fontSize: fontSize.lg },
  body: { color: colors.text, fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  muted: { color: colors.textMuted, fontSize: fontSize.sm },
  event: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  eventIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  shortcut: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 4,
  },
});
