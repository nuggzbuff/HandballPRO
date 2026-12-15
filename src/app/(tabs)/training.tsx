// src/app/(tabs)/training.tsx
// Treningi: seznam, dodajanje, urejanje in brisanje (tabela training_sessions).

import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  AddButton,
  Card,
  ChipGroup,
  EmptyState,
  Field,
  FormModal,
  IconButton,
  RatingPicker,
  Row,
  Screen,
  StatTile,
} from "@/components/ui";
import { colors, fontSize, fontWeight, spacing } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { TRAINING_TYPES, TrainingSession, TrainingType } from "@/context/types";
import { confirmDelete } from "@/lib/confirm";
import { formatDate, todayISO } from "@/lib/date";
import { trainingThisWeek } from "@/lib/stats";
import { Errors, TrainingForm, validateTraining } from "@/lib/validation";

const TYPE_LABEL: Record<TrainingType, string> = {
  team: "Team",
  shooting: "Shooting",
  gym: "Gym",
  running: "Running",
  tactics: "Tactics",
};

const TYPE_ICON: Record<TrainingType, React.ComponentProps<typeof Ionicons>["name"]> = {
  team: "people",
  shooting: "locate",
  gym: "barbell",
  running: "walk",
  tactics: "easel",
};

function emptyForm(): TrainingForm {
  return { title: "", type: "team", date: todayISO(), durationMin: "90", intensity: 3, notes: "" };
}

function toForm(s: TrainingSession): TrainingForm {
  return {
    title: s.title,
    type: s.type,
    date: s.date,
    durationMin: String(s.durationMin),
    intensity: s.intensity,
    notes: s.notes,
  };
}

type Filter = "all" | TrainingType;

export default function TrainingScreen() {
  const { data, addSession, updateSession, deleteSession } = useAppData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<TrainingForm>(emptyForm);
  const [errors, setErrors] = useState<Errors<keyof TrainingForm>>({});
  const [filter, setFilter] = useState<Filter>("all");

  const week = trainingThisWeek(data.sessions, todayISO());
  const list = useMemo(
    () => data.sessions.filter((s) => filter === "all" || s.type === filter),
    [data.sessions, filter],
  );
  const totalMinutes = data.sessions.reduce((sum, s) => sum + s.durationMin, 0);

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (s: TrainingSession) => {
    setEditingId(s.id);
    setForm(toForm(s));
    setErrors({});
    setModalOpen(true);
  };

  const save = async () => {
    const result = validateTraining(form);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (editingId === null) await addSession(result.value);
    else await updateSession(editingId, result.value);
    setModalOpen(false);
  };

  const set = <K extends keyof TrainingForm>(key: K, value: TrainingForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Screen
      title="Training"
      subtitle="Log every session and track your load"
      right={<AddButton label="Add training" onPress={openNew} />}
    >
      <Row>
        <StatTile label="This week" value={week.count} icon="calendar" />
        <StatTile label="Minutes / week" value={week.minutes} icon="time" />
        <StatTile
          label="All sessions"
          value={data.sessions.length}
          icon="fitness"
          tint={colors.blue}
        />
      </Row>

      <ChipGroup<Filter>
        options={["all", ...TRAINING_TYPES]}
        value={filter}
        onChange={setFilter}
        format={(v) => (v === "all" ? "All" : TYPE_LABEL[v])}
      />

      {list.length === 0 ? (
        <Card>
          <EmptyState
            icon="barbell-outline"
            text={
              data.sessions.length === 0
                ? "No trainings yet. Add your first session!"
                : "No sessions of this type."
            }
            actionLabel={data.sessions.length === 0 ? "Add first training" : undefined}
            onAction={openNew}
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.md }}>
          {list.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => openEdit(s)}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${s.title}`}
            >
              <Card style={styles.item}>
                <View style={styles.icon}>
                  <Ionicons name={TYPE_ICON[s.type]} size={20} color={colors.accent} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.itemTitle}>{s.title}</Text>
                  <Text style={styles.itemMeta}>
                    {formatDate(s.date)} · {s.durationMin} min · {TYPE_LABEL[s.type]}
                  </Text>
                  <Text style={styles.itemMeta}>
                    Intensity {"●".repeat(s.intensity)}
                    {"○".repeat(5 - s.intensity)}
                  </Text>
                  {s.notes ? <Text style={styles.notes}>{s.notes}</Text> : null}
                </View>
                <IconButton
                  icon="trash-outline"
                  label={`Delete ${s.title}`}
                  color={colors.danger}
                  onPress={() => confirmDelete("training", () => deleteSession(s.id))}
                />
              </Card>
            </Pressable>
          ))}
          <Text style={styles.footer}>Total: {totalMinutes} minutes of training logged</Text>
        </View>
      )}

      <FormModal
        visible={modalOpen}
        title={editingId === null ? "New training" : "Edit training"}
        onClose={() => setModalOpen(false)}
        onSave={save}
      >
        <Field
          label="Title"
          value={form.title}
          onChangeText={(v) => set("title", v)}
          placeholder="e.g. Shooting from 9 m"
          error={errors.title}
        />
        <ChipGroup
          label="Type"
          options={TRAINING_TYPES}
          value={form.type}
          onChange={(v) => set("type", v)}
          format={(v) => TYPE_LABEL[v]}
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
            label="Duration (min)"
            value={form.durationMin}
            onChangeText={(v) => set("durationMin", v)}
            keyboardType="number-pad"
            error={errors.durationMin}
          />
        </Row>
        <RatingPicker
          label="Intensity"
          value={form.intensity}
          onChange={(v) => set("intensity", v)}
        />
        <Field
          label="Notes"
          value={form.notes}
          onChangeText={(v) => set("notes", v)}
          multiline
          placeholder="What did you work on?"
        />
      </FormModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  itemTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: fontWeight.bold },
  itemMeta: { color: colors.textMuted, fontSize: fontSize.sm },
  notes: { color: colors.text, fontSize: fontSize.sm, marginTop: spacing.xs },
  footer: { color: colors.textMuted, fontSize: fontSize.xs, textAlign: "center" },
});
