// src/app/(tabs)/schedule.tsx
// Osebni urnik: dogodki po dnevih (tabela schedule_events).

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
  Row,
  Screen,
} from "@/components/ui";
import { EVENT_META } from "@/constants/events";
import { colors, fontSize, fontWeight, spacing } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { EVENT_TYPES, EventItem } from "@/context/types";
import { confirmDelete } from "@/lib/confirm";
import { formatDate, todayISO } from "@/lib/date";
import { Errors, EventForm, validateEvent } from "@/lib/validation";

function emptyForm(): EventForm {
  return { type: "training", title: "", date: todayISO(), time: "18:00", location: "", notes: "" };
}

type View_ = "upcoming" | "past";

export default function ScheduleScreen() {
  const { data, addEvent, updateEvent, deleteEvent } = useAppData();
  const [view, setView] = useState<View_>("upcoming");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm);
  const [errors, setErrors] = useState<Errors<keyof EventForm>>({});

  const today = todayISO();

  // Dogodki, razvrščeni po dnevih
  const groups = useMemo(() => {
    const filtered = data.events.filter((e) =>
      view === "upcoming" ? e.date >= today : e.date < today,
    );
    if (view === "past") filtered.reverse();
    const map = new Map<string, EventItem[]>();
    for (const e of filtered) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return [...map.entries()];
  }, [data.events, view, today]);

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
  };
  const openEdit = (e: EventItem) => {
    setEditing(e);
    setForm({
      type: e.type,
      title: e.title,
      date: e.date,
      time: e.time,
      location: e.location,
      notes: e.notes,
    });
    setErrors({});
    setModalOpen(true);
  };

  const save = async () => {
    const result = validateEvent(form);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (editing === null) await addEvent(result.value);
    else await updateEvent(editing.id, { ...result.value, done: editing.done });
    setModalOpen(false);
  };

  const toggleDone = (e: EventItem) => {
    const { id, ...rest } = e;
    updateEvent(id, { ...rest, done: !e.done });
  };

  const set = <K extends keyof EventForm>(key: K, value: EventForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Screen
      title="Schedule"
      subtitle="Your trainings, matches and other activities"
      right={<AddButton label="Add event" onPress={openNew} />}
    >
      <ChipGroup<View_>
        options={["upcoming", "past"]}
        value={view}
        onChange={setView}
        format={(v) => (v === "upcoming" ? "Upcoming" : "Past")}
      />

      {groups.length === 0 ? (
        <Card>
          <EmptyState
            icon="calendar-outline"
            text={
              view === "upcoming"
                ? "Nothing planned. Add your next training or match."
                : "No past events."
            }
            actionLabel={view === "upcoming" ? "Plan an event" : undefined}
            onAction={openNew}
          />
        </Card>
      ) : (
        groups.map(([date, events]) => (
          <View key={date} style={{ gap: spacing.sm }}>
            <Text style={styles.day}>{date === today ? "Today" : formatDate(date)}</Text>
            {events.map((e) => {
              const meta = EVENT_META[e.type];
              return (
                <Pressable
                  key={e.id}
                  onPress={() => openEdit(e)}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${e.title}`}
                >
                  <Card style={[styles.item, e.done && { opacity: 0.55 }]}>
                    <View style={[styles.bar, { backgroundColor: meta.color }]} />
                    <Ionicons name={meta.icon} size={20} color={meta.color} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.title, e.done && styles.doneText]}>{e.title}</Text>
                      <Text style={styles.meta}>
                        {e.time || "All day"}
                        {e.location ? ` · ${e.location}` : ""} · {meta.label}
                      </Text>
                      {e.notes ? <Text style={styles.meta}>{e.notes}</Text> : null}
                    </View>
                    <IconButton
                      icon={e.done ? "checkmark-circle" : "ellipse-outline"}
                      label={e.done ? `Mark ${e.title} not done` : `Mark ${e.title} done`}
                      color={e.done ? colors.success : colors.textMuted}
                      onPress={() => toggleDone(e)}
                    />
                    <IconButton
                      icon="trash-outline"
                      label={`Delete ${e.title}`}
                      color={colors.danger}
                      onPress={() => confirmDelete("event", () => deleteEvent(e.id))}
                    />
                  </Card>
                </Pressable>
              );
            })}
          </View>
        ))
      )}

      <FormModal
        visible={modalOpen}
        title={editing === null ? "New event" : "Edit event"}
        onClose={() => setModalOpen(false)}
        onSave={save}
      >
        <ChipGroup
          label="Type"
          options={EVENT_TYPES}
          value={form.type}
          onChange={(v) => set("type", v)}
          format={(v) => EVENT_META[v].label}
        />
        <Field
          label="Title"
          value={form.title}
          onChangeText={(v) => set("title", v)}
          placeholder="e.g. Team practice"
          error={errors.title}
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
            label="Time"
            value={form.time}
            onChangeText={(v) => set("time", v)}
            placeholder="HH:MM"
            error={errors.time}
          />
        </Row>
        <Field
          label="Location"
          value={form.location}
          onChangeText={(v) => set("location", v)}
          placeholder="e.g. Rdeča dvorana Velenje"
        />
        <Field label="Notes" value={form.notes} onChangeText={(v) => set("notes", v)} multiline />
      </FormModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  day: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    textTransform: "uppercase",
  },
  item: { flexDirection: "row", alignItems: "center", gap: spacing.md, overflow: "hidden" },
  bar: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },
  title: { color: colors.text, fontSize: fontSize.md, fontWeight: fontWeight.bold },
  doneText: { textDecorationLine: "line-through" },
  meta: { color: colors.textMuted, fontSize: fontSize.sm },
});
