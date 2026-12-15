// src/components/ProHandball.tsx
// Rezultati in prihajajoče tekme profesionalnih rokometnih lig (TheSportsDB).

import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  getHandballLeagues,
  getLeagueOverview,
  HandballEvent,
  HandballLeague,
} from "@/api/sportsdb";
import { Button, Card, ChipGroup, DataSourceNote, Loading } from "@/components/ui";
import { colors, fontSize, fontWeight, spacing } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { useCachedApi } from "@/hooks/useCachedApi";
import { formatDate } from "@/lib/date";

function EventRow({ e }: { e: HandballEvent }) {
  const played = e.homeScore !== null && e.awayScore !== null;
  return (
    <View style={styles.event} accessibilityLabel={`${e.homeTeam} vs ${e.awayTeam}`}>
      <Text style={styles.eventDate}>
        {formatDate(e.date)}
        {e.time ? ` · ${e.time}` : ""}
        {e.venue ? ` · ${e.venue}` : ""}
      </Text>
      <View style={styles.teamRow}>
        <Text style={styles.team} numberOfLines={1}>
          {e.homeTeam}
        </Text>
        <Text style={styles.score}>{played ? e.homeScore : ""}</Text>
      </View>
      <View style={styles.teamRow}>
        <Text style={styles.team} numberOfLines={1}>
          {e.awayTeam}
        </Text>
        <Text style={styles.score}>{played ? e.awayScore : ""}</Text>
      </View>
    </View>
  );
}

export default function ProHandball() {
  const { db } = useAppData();
  const leagues = useCachedApi("leagues", (force) => getHandballLeagues(db, force));
  const [leagueId, setLeagueId] = useState<string>("4980");

  const leagueList = leagues.result?.data ?? [];
  const league: HandballLeague | undefined =
    leagueList.find((l) => l.id === leagueId) ?? leagueList[0];

  const overview = useCachedApi(
    `overview:${league?.id ?? "none"}:${league?.currentSeason ?? ""}`,
    async (force) => {
      if (!league) throw new Error("No league selected.");
      return getLeagueOverview(db, league, force);
    },
  );

  if (leagues.loading && !leagues.result) return <Loading text="Loading leagues…" />;
  if (!league) {
    return (
      <Card>
        <Text style={styles.muted}>Could not load handball leagues. {leagues.error}</Text>
        <Button label="Try again" onPress={leagues.reload} icon="refresh" small />
      </Card>
    );
  }

  const data = overview.result?.data;
  return (
    <View style={{ gap: spacing.lg }}>
      <ChipGroup
        options={leagueList.map((l) => l.id)}
        value={league.id}
        onChange={setLeagueId}
        format={(id) => leagueList.find((l) => l.id === id)?.name ?? id}
      />

      <Card
        title={league.name}
        action={
          <Button
            label="Refresh"
            small
            variant="secondary"
            icon="refresh"
            onPress={overview.reload}
          />
        }
      >
        <Text style={styles.muted}>
          {league.country} · Season {league.currentSeason}
        </Text>
        <DataSourceNote
          source={overview.result?.source}
          fetchedAt={overview.result?.fetchedAt}
          error={overview.result?.error ?? overview.error}
        />
        {overview.loading && !data ? <Loading text="Loading matches…" /> : null}
      </Card>

      {data ? (
        <>
          <Card title="Upcoming">
            {data.upcoming.length === 0 ? (
              <Text style={styles.muted}>No upcoming matches announced.</Text>
            ) : (
              data.upcoming.slice(0, 5).map((e) => <EventRow key={e.id} e={e} />)
            )}
          </Card>
          <Card title="Latest results">
            {data.results.length === 0 ? (
              <Text style={styles.muted}>No results yet.</Text>
            ) : (
              data.results.slice(0, 15).map((e) => <EventRow key={e.id} e={e} />)
            )}
          </Card>
        </>
      ) : null}
      <Text style={styles.credit}>Data: TheSportsDB.com (free API)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  muted: { color: colors.textMuted, fontSize: fontSize.sm },
  event: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: 2,
  },
  eventDate: { color: colors.textMuted, fontSize: fontSize.xs },
  teamRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  team: { color: colors.text, fontSize: fontSize.md, flex: 1 },
  score: { color: colors.text, fontSize: fontSize.md, fontWeight: fontWeight.heavy },
  credit: { color: colors.textMuted, fontSize: fontSize.xs, textAlign: "center" },
});
