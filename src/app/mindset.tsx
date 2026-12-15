// src/app/mindset.tsx
// Mentalna priprava: dnevni vnos (samozavest, fokus, motivacija), zgodovina
// in pomočnik, ki iz vnosov in zadnjih tekem predlaga konkretne vaje.

import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import BarChart from "@/components/BarChart";
import { Button, Card, Field, IconButton, RatingPicker, Row, Screen } from "@/components/ui";
import { colors, fontSize, fontWeight, spacing } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { getCoachAdvice } from "@/lib/coach";
import { confirmDelete } from "@/lib/confirm";
import { formatDate, todayISO } from "@/lib/date";
import { validateCheckIn } from "@/lib/validation";

const BREATHING = [
  "Sit or stand tall, shoulders relaxed.",
  "Inhale through the nose for 4 seconds.",
  "Hold for 4 seconds.",
  "Exhale slowly for 6 seconds.",
  "Repeat 5 times before the match or a penalty.",
];

export default function MindsetScreen() {
  const { data, addCheckIn, deleteCheckIn } = useAppData();
  const [confidence, setConfidence] = useState(3);
  const [focus, setFocus] = useState(3);
  const [motivation, setMotivation] = useState(3);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const advice = getCoachAdvice(data.checkIns, data.matches);
  const history = [...data.checkIns].reverse().slice(-7);

  const save = async () => {
    const result = validateCheckIn({ date: todayISO(), confidence, focus, motivation, notes });
    if (!result.ok) {
      setError(Object.values(result.errors).join(" "));
      return;
    }
    await addCheckIn(result.value);
    setNotes("");
    setError(null);
    setSaved(true);
  };

  return (
    <Screen title="Mindset" subtitle="Mental preparation for training and matches">
      <Card title="Coach advice">
        <View style={styles.coachHead}>
          <Ionicons name="sparkles" size={20} color={colors.accent} />
          <Text style={styles.headline}>{advice.headline}</Text>
        </View>
        {advice.tips.map((t) => (
          <Text key={t} style={styles.tip}>
            • {t}
          </Text>
        ))}
        <Text style={styles.note}>
          Advice is generated on your phone from your check-ins and match stats.
        </Text>
      </Card>

      <Card title="Today's check-in">
        <RatingPicker label="Confidence" value={confidence} onChange={setConfidence} />
        <RatingPicker label="Focus" value={focus} onChange={setFocus} />
        <RatingPicker label="Motivation" value={motivation} onChange={setMotivation} />
        <Field
          label="How do you feel?"
          value={notes}
          onChangeText={(v) => {
            setNotes(v);
            setSaved(false);
          }}
          multiline
          placeholder="Nervous before Saturday's match…"
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {saved ? <Text style={styles.success}>Check-in saved ✓</Text> : null}
        <Button label="Save check-in" icon="checkmark" onPress={save} />
      </Card>

      <Card title="Last 7 check-ins">
        <BarChart
          series={[
            {
              name: "Confidence",
              color: colors.accent,
              points: history.map((c) => ({ label: c.date.slice(5), value: c.confidence })),
            },
            {
              name: "Focus",
              color: colors.blue,
              points: history.map((c) => ({ label: c.date.slice(5), value: c.focus })),
            },
            {
              name: "Motivation",
              color: colors.success,
              points: history.map((c) => ({ label: c.date.slice(5), value: c.motivation })),
            },
          ]}
          emptyText="Your check-ins will appear here."
        />
        {data.checkIns.slice(0, 5).map((c) => (
          <Row key={c.id}>
            <View style={{ flex: 1 }}>
              <Text style={styles.tip}>
                {formatDate(c.date)} · C {c.confidence} · F {c.focus} · M {c.motivation}
              </Text>
              {c.notes ? <Text style={styles.note}>{c.notes}</Text> : null}
            </View>
            <IconButton
              icon="trash-outline"
              color={colors.danger}
              label={`Delete check-in ${c.date}`}
              onPress={() => confirmDelete("check-in", () => deleteCheckIn(c.id))}
            />
          </Row>
        ))}
      </Card>

      <Card title="Pre-match breathing (4-4-6)">
        {BREATHING.map((step, i) => (
          <Text key={step} style={styles.tip}>
            {i + 1}. {step}
          </Text>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  coachHead: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  headline: { color: colors.text, fontSize: fontSize.md, fontWeight: fontWeight.bold, flex: 1 },
  tip: { color: colors.text, fontSize: fontSize.sm },
  note: { color: colors.textMuted, fontSize: fontSize.xs },
  error: { color: colors.danger, fontSize: fontSize.sm },
  success: { color: colors.success, fontSize: fontSize.sm },
});
