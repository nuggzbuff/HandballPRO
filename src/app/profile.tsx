// src/app/profile.tsx
// Profil igralca (tabela players) in osebni cilji (tabela goals).

import React, { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";

import { clearCache } from "@/api/cache";
import {
  Button,
  Card,
  ChipGroup,
  EmptyState,
  Field,
  FormModal,
  IconButton,
  ProgressBar,
  Row,
  Screen,
} from "@/components/ui";
import { colors, fontSize, fontWeight, spacing } from "@/constants/theme";
import { useAppData } from "@/context/AppDataContext";
import { Goal, Hand, Position, POSITIONS, Profile } from "@/context/types";
import { confirmDelete } from "@/lib/confirm";
import { Errors, GoalForm, validateGoal } from "@/lib/validation";

const emptyGoal: GoalForm = { title: "", target: "", current: "0", unit: "", deadline: "" };

export default function ProfileScreen() {
  const { db, data, updateProfile, addGoal, updateGoal, deleteGoal, resetAllData } = useAppData();
  const { id: _id, ...initial } = data.profile;
  const [profile, setProfile] = useState<Omit<Profile, "id">>(initial);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [goalOpen, setGoalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<number | null>(null);
  const [goalForm, setGoalForm] = useState<GoalForm>(emptyGoal);
  const [goalErrors, setGoalErrors] = useState<Errors<keyof GoalForm>>({});

  const setP = <K extends keyof typeof profile>(key: K, value: (typeof profile)[K]) => {
    setProfile((p) => ({ ...p, [key]: value }));
    setProfileMsg(null);
  };

  const saveProfile = async () => {
    if (profile.name.trim().length < 2) {
      setProfileMsg("Please enter your name.");
      return;
    }
    await updateProfile(profile);
    setProfileMsg("Profile saved ✓");
  };

  const openGoal = (g?: Goal) => {
    setEditingGoal(g?.id ?? null);
    setGoalForm(
      g
        ? {
            title: g.title,
            target: String(g.target),
            current: String(g.current),
            unit: g.unit,
            deadline: g.deadline,
          }
        : emptyGoal,
    );
    setGoalErrors({});
    setGoalOpen(true);
  };

  const saveGoal = async () => {
    const r = validateGoal(goalForm);
    if (!r.ok) {
      setGoalErrors(r.errors);
      return;
    }
    if (editingGoal === null) await addGoal(r.value);
    else await updateGoal(editingGoal, r.value);
    setGoalOpen(false);
  };

  const bumpGoal = (g: Goal, delta: number) => {
    const { id, ...rest } = g;
    updateGoal(id, { ...rest, current: Math.max(0, g.current + delta) });
  };

  const resetAll = () =>
    Alert.alert("Reset all data?", "Deletes all trainings, matches, events, check-ins and goals.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: async () => {
          await resetAllData();
          await clearCache(db);
          setProfile({
            ...initial,
            name: "",
            position: "",
            hand: "",
            jerseyNumber: "",
            team: "",
            heightCm: "",
            weightKg: "",
            bio: "",
          });
        },
      },
    ]);

  return (
    <Screen
      title={profile.name || "Your profile"}
      subtitle={profile.team || "Player information and goals"}
    >
      <Card title="Player">
        <Field
          label="Name"
          value={profile.name}
          onChangeText={(v) => setP("name", v)}
          placeholder="Full name"
        />
        <Row>
          <Field label="Team" value={profile.team} onChangeText={(v) => setP("team", v)} />
          <Field
            label="Jersey #"
            value={profile.jerseyNumber}
            onChangeText={(v) => setP("jerseyNumber", v)}
            keyboardType="number-pad"
          />
        </Row>
        <ChipGroup<Position>
          label="Position"
          options={POSITIONS}
          value={profile.position}
          onChange={(v) => setP("position", v)}
        />
        <ChipGroup<Exclude<Hand, "">>
          label="Throwing hand"
          options={["right", "left"]}
          value={(profile.hand || "right") as Exclude<Hand, "">}
          onChange={(v) => setP("hand", v)}
          format={(v) => (v === "right" ? "Right" : "Left")}
        />
        <Row>
          <Field
            label="Height (cm)"
            value={profile.heightCm}
            onChangeText={(v) => setP("heightCm", v)}
            keyboardType="number-pad"
          />
          <Field
            label="Weight (kg)"
            value={profile.weightKg}
            onChangeText={(v) => setP("weightKg", v)}
            keyboardType="number-pad"
          />
        </Row>
        <Field
          label="City (for weather)"
          value={profile.city}
          onChangeText={(v) => setP("city", v)}
          placeholder="Velenje"
        />
        <Field
          label="About me"
          value={profile.bio}
          onChangeText={(v) => setP("bio", v)}
          multiline
        />
        {profileMsg ? (
          <Text style={profileMsg.includes("✓") ? styles.success : styles.error}>{profileMsg}</Text>
        ) : null}
        <Button label="Save profile" icon="save" onPress={saveProfile} />
      </Card>

      <Card
        title="Personal goals"
        action={<Button label="Add goal" small icon="add" onPress={() => openGoal()} />}
      >
        {data.goals.length === 0 ? (
          <EmptyState icon="flag-outline" text="Set a goal, e.g. 50 goals this season." />
        ) : (
          data.goals.map((g) => (
            <View key={g.id} style={styles.goal}>
              <Row>
                <View style={{ flex: 1 }}>
                  <Text style={styles.goalTitle}>{g.title}</Text>
                  <Text style={styles.muted}>
                    {g.current} / {g.target} {g.unit}
                    {g.deadline ? ` · by ${g.deadline}` : ""}
                    {g.current >= g.target ? " · Done! 🎉" : ""}
                  </Text>
                </View>
                <IconButton
                  icon="remove-circle-outline"
                  label={`Decrease ${g.title}`}
                  onPress={() => bumpGoal(g, -1)}
                />
                <IconButton
                  icon="add-circle-outline"
                  label={`Increase ${g.title}`}
                  onPress={() => bumpGoal(g, 1)}
                />
                <IconButton
                  icon="create-outline"
                  label={`Edit ${g.title}`}
                  onPress={() => openGoal(g)}
                />
                <IconButton
                  icon="trash-outline"
                  color={colors.danger}
                  label={`Delete ${g.title}`}
                  onPress={() => confirmDelete("goal", () => deleteGoal(g.id))}
                />
              </Row>
              <ProgressBar
                value={g.current / g.target}
                color={g.current >= g.target ? colors.success : colors.accent}
              />
            </View>
          ))
        )}
      </Card>

      <Card title="Data">
        <Text style={styles.muted}>
          All data is stored locally on this phone in an SQLite database.
        </Text>
        <Button label="Reset all data" variant="danger" icon="trash" onPress={resetAll} />
      </Card>

      <FormModal
        visible={goalOpen}
        title={editingGoal === null ? "New goal" : "Edit goal"}
        onClose={() => setGoalOpen(false)}
        onSave={saveGoal}
      >
        <Field
          label="Goal"
          value={goalForm.title}
          onChangeText={(v) => setGoalForm((f) => ({ ...f, title: v }))}
          placeholder="e.g. Goals this season"
          error={goalErrors.title}
        />
        <Row>
          <Field
            label="Target"
            value={goalForm.target}
            onChangeText={(v) => setGoalForm((f) => ({ ...f, target: v }))}
            keyboardType="decimal-pad"
            error={goalErrors.target}
          />
          <Field
            label="Current"
            value={goalForm.current}
            onChangeText={(v) => setGoalForm((f) => ({ ...f, current: v }))}
            keyboardType="decimal-pad"
            error={goalErrors.current}
          />
        </Row>
        <Row>
          <Field
            label="Unit"
            value={goalForm.unit}
            onChangeText={(v) => setGoalForm((f) => ({ ...f, unit: v }))}
            placeholder="goals, kg, km…"
          />
          <Field
            label="Deadline"
            value={goalForm.deadline}
            onChangeText={(v) => setGoalForm((f) => ({ ...f, deadline: v }))}
            placeholder="YYYY-MM-DD"
            error={goalErrors.deadline}
          />
        </Row>
      </FormModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  goal: { gap: spacing.sm, paddingVertical: spacing.xs },
  goalTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: fontWeight.bold },
  muted: { color: colors.textMuted, fontSize: fontSize.sm },
  error: { color: colors.danger, fontSize: fontSize.sm },
  success: { color: colors.success, fontSize: fontSize.sm },
});
