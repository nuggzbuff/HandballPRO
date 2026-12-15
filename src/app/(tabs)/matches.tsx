// src/app/(tabs)/matches.tsx
// Tekme: lastne tekme z rezultatom, goli in asistencami (matches + match_statistics)
// ter zavihek "Pro handball" z rezultati iz zunanjega API-ja.

import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import ProHandball from "@/components/ProHandball";
import {
  AddButton,
  Badge,
  Card,
  ChipGroup,
  EmptyState,
  Field,
  FormModal,
  IconButton,
  Row,
  Screen,
} from "@/components/ui";
import { colors, fontSize, fontWeight, spacing } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import type { MatchRecord } from "@/context/types";
import { confirmDelete } from "@/lib/confirm";
import { formatDate, todayISO } from "@/lib/date";
import { computeSeasonStats, matchResult } from "@/lib/stats";
import { Errors, MatchForm, validateMatch } from "@/lib/validation";

const RESULT_COLOR = { W: colors.success, D: colors.warning, L: colors.danger };

function emptyForm(): MatchForm {
  return {
    opponent: "",
    date: todayISO(),
    isHome: true,
    competition: "",
    scoreFor: "0",
    scoreAgainst: "0",
    minutes: "60",
    goals: "0",
    assists: "0",
    shots: "0",
    saves: "0",
    yellowCards: "0",
    suspensions: "0",
    rating: "6",
    notes: "",
  };
}

function toForm(m: MatchRecord): MatchForm {
  return {
    opponent: m.opponent,
    date: m.date,
    isHome: m.isHome,
    competition: m.competition,
    scoreFor: String(m.scoreFor),
    scoreAgainst: String(m.scoreAgainst),
    minutes: String(m.stats.minutes),
    goals: String(m.stats.goals),
    assists: String(m.stats.assists),
    shots: String(m.stats.shots),
    saves: String(m.stats.saves),
    yellowCards: String(m.stats.yellowCards),
    suspensions: String(m.stats.suspensions),
    rating: String(m.stats.rating),
    notes: m.notes,
  };
}

type Tab = "mine" | "pro";

export default function MatchesScreen() {
  const { data, addMatch, updateMatch, deleteMatch } = useAppData();
  const [tab, setTab] = useState<Tab>("mine");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<MatchForm>(emptyForm);
  const [errors, setErrors] = useState<Errors<keyof MatchForm>>({});

  const season = computeSeasonStats(data.matches);

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
  };
  const openEdit = (m: MatchRecord) => {
    setEditingId(m.id);
    setForm(toForm(m));
    setErrors({});
    setModalOpen(true);
  };

  const save = async () => {
    const result = validateMatch(form);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (editingId === null) await addMatch(result.value);
    else await updateMatch(editingId, result.value);
    setModalOpen(false);
  };

  const set = <K extends keyof MatchForm>(key: K, value: MatchForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const numField = (key: keyof MatchForm, label: string) => (
    <Field
      label={label}
      value={String(form[key])}
      onChangeText={(v) => set(key, v as never)}
      keyboardType="number-pad"
      error={errors[key]}
    />
  );

  return (
    <Screen
      title="Matches"
      subtitle={`${season.wins}W · ${season.draws}D · ${season.losses}L · ${season.goals} goals · ${season.assists} assists`}
      right={tab === "mine" ? <AddButton label="Add match" onPress={openNew} /> : undefined}
    >
      <ChipGroup<Tab>
        options={["mine", "pro"]}
        value={tab}
        onChange={setTab}
        format={(v) => (v === "mine" ? "My matches" : "Pro handball")}
      />

      {tab === "pro" ? (
        <ProHandball />
      ) : data.matches.length === 0 ? (
        <Card>
          <EmptyState
            icon="trophy-outline"
            text="No matches yet. Add your first match and your stats."
            actionLabel="Add first match"
            onAction={openNew}
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.md }}>
          {data.matches.map((m) => {
            const r = matchResult(m);
            return (
              <Pressable
                key={m.id}
                onPress={() => openEdit(m)}
                accessibilityRole="button"
                accessibilityLabel={`Edit match vs ${m.opponent}`}
              >
                <Card>
                  <View style={styles.top}>
                    <View style={[styles.result, { backgroundColor: RESULT_COLOR[r] }]}>
                      <Text style={styles.resultText}>{r}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.opponent}>
                        {m.isHome ? "vs" : "@"} {m.opponent}
                      </Text>
                      <Text style={styles.meta}>
                        {formatDate(m.date)}
                        {m.competition ? ` · ${m.competition}` : ""}
                      </Text>
                    </View>
                    <Text style={styles.score}>
                      {m.scoreFor}:{m.scoreAgainst}
                    </Text>
                    <IconButton
                      icon="trash-outline"
                      label={`Delete match vs ${m.opponent}`}
                      color={colors.danger}
                      onPress={() => confirmDelete("match", () => deleteMatch(m.id))}
                    />
                  </View>
                  <View style={styles.statsRow}>
                    <Badge text={`${m.stats.goals} goals`} />
                    <Badge text={`${m.stats.assists} assists`} color={colors.blue} />
                    <Badge
                      text={`${m.stats.goals}/${m.stats.shots} shots`}
                      color={colors.textMuted}
                    />
                    <Badge text={`★ ${m.stats.rating}/10`} color={colors.warning} />
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </View>
      )}

      <FormModal
        visible={modalOpen}
        title={editingId === null ? "New match" : "Edit match"}
        onClose={() => setModalOpen(false)}
        onSave={save}
      >
        <Field
          label="Opponent"
          value={form.opponent}
          onChangeText={(v) => set("opponent", v)}
          placeholder="e.g. RK Celje"
          error={errors.opponent}
        />
        <Row>
          <Field
            label="Date"
            value={form.date}
            onChangeText={(v) => set("date", v)}
            placeholder="YYYY-MM-DD"
            error={errors.date}
          />
          <Field
            label="Competition"
            value={form.competition}
            onChangeText={(v) => set("competition", v)}
            placeholder="League, cup…"
          />
        </Row>
        <ChipGroup
          label="Venue"
          options={["home", "away"] as const}
          value={form.isHome ? "home" : "away"}
          onChange={(v) => set("isHome", v === "home")}
          format={(v) => (v === "home" ? "Home" : "Away")}
        />
        <Row>
          {numField("scoreFor", "Our score")}
          {numField("scoreAgainst", "Their score")}
        </Row>
        <Text style={styles.section}>My statistics</Text>
        <Row>
          {numField("goals", "Goals")}
          {numField("assists", "Assists")}
          {numField("shots", "Shots")}
        </Row>
        <Row>
          {numField("minutes", "Minutes")}
          {numField("saves", "Saves (GK)")}
          {numField("rating", "Rating 1–10")}
        </Row>
        <Row>
          {numField("yellowCards", "Yellow cards")}
          {numField("suspensions", "2-min susp.")}
        </Row>
        <Field label="Notes" value={form.notes} onChangeText={(v) => set("notes", v)} multiline />
      </FormModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  result: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  resultText: { color: colors.textOnAccent, fontWeight: fontWeight.heavy },
  opponent: { color: colors.text, fontSize: fontSize.md, fontWeight: fontWeight.bold },
  meta: { color: colors.textMuted, fontSize: fontSize.sm },
  score: { color: colors.text, fontSize: fontSize.xl, fontWeight: fontWeight.heavy },
  statsRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  section: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    marginTop: spacing.sm,
  },
});
