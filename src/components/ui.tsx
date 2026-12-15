// src/components/ui.tsx
// Skupni gradniki uporabniškega vmesnika, da imajo vsi zasloni enak videz.

import { Ionicons } from "@expo/vector-icons";
import React, { ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fontSize, fontWeight, radius, spacing } from "@/constants/theme";

export type IconName = React.ComponentProps<typeof Ionicons>["name"];

// ---------- Zaslon ----------

export function Screen({
  title,
  subtitle,
  right,
  children,
  onRefresh,
  refreshing = false,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  children: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: spacing.xxl * 2,
          paddingHorizontal: spacing.lg,
          gap: spacing.lg,
        }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          ) : undefined
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {right}
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

// ---------- Kartica ----------

export function Card({
  children,
  style,
  title,
  action,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  title?: string;
  action?: ReactNode;
}) {
  return (
    <View style={[styles.card, style]}>
      {title ? (
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{title}</Text>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}

// ---------- Gumbi ----------

export function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled,
  small,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  icon?: IconName;
  disabled?: boolean;
  small?: boolean;
}) {
  const bg = {
    primary: colors.accent,
    secondary: colors.cardAlt,
    danger: colors.danger,
    ghost: "transparent",
  }[variant];
  const fg = variant === "secondary" || variant === "ghost" ? colors.text : colors.textOnAccent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
      ]}
    >
      {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={fg} /> : null}
      <Text style={[styles.buttonText, small && { fontSize: fontSize.sm }, { color: fg }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  color = colors.text,
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.iconButton, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Ionicons name={icon} size={20} color={color} />
    </Pressable>
  );
}

// Plavajoči gumb "+" ni potreben – vsak zaslon ima gumb Add v glavi.
export function AddButton({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.addButton, { opacity: pressed ? 0.8 : 1 }]}
    >
      <Ionicons name="add" size={24} color={colors.textOnAccent} />
    </Pressable>
  );
}

// ---------- Vnosna polja ----------

export function Field({
  label,
  error,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ gap: spacing.xs, flex: 1 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          props.multiline && { minHeight: 80, textAlignVertical: "top" },
          error ? { borderColor: colors.danger } : null,
        ]}
        {...props}
      />
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: "row", gap: spacing.md }}>{children}</View>;
}

// Izbira ene možnosti (npr. tip treninga)
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  format = (v) => v,
}: {
  label?: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  format?: (v: T) => string;
}) {
  return (
    <View style={{ gap: spacing.xs }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.chips}>
        {options.map((o) => {
          const active = o === value;
          return (
            <Pressable
              key={o}
              accessibilityRole="radio"
              accessibilityLabel={format(o)}
              accessibilityState={{ selected: active }}
              onPress={() => onChange(o)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && { color: colors.textOnAccent }]}>
                {format(o)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// Ocena 1–N s pikami
export function RatingPicker({
  label,
  value,
  onChange,
  max = 5,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  max?: number;
}) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={styles.label}>
        {label}: <Text style={{ color: colors.accent }}>{value}</Text>/{max}
      </Text>
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${n}`}
            onPress={() => onChange(n)}
            style={[styles.ratingDot, n <= value && { backgroundColor: colors.accent }]}
          >
            <Text style={styles.ratingText}>{n}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// ---------- Modalni obrazec ----------

export function FormModal({
  visible,
  title,
  onClose,
  onSave,
  saveLabel = "Save",
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  onSave: () => void;
  saveLabel?: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.modalBackdrop}
      >
        <View style={[styles.modalSheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.cardTitle}>{title}</Text>
            <IconButton icon="close" label="Close" onPress={onClose} />
          </View>
          <ScrollView
            contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.lg }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          <Row>
            <View style={{ flex: 1 }}>
              <Button label="Cancel" variant="secondary" onPress={onClose} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label={saveLabel} onPress={onSave} icon="checkmark" />
            </View>
          </Row>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---------- Prikazi ----------

export function EmptyState({
  icon,
  text,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={colors.accent} />
      </View>
      <Text style={styles.emptyText}>{text}</Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} icon="add" small />
      ) : null}
    </View>
  );
}

export function StatTile({
  label,
  value,
  icon,
  tint = colors.accent,
}: {
  label: string;
  value: string | number;
  icon?: IconName;
  tint?: string;
}) {
  return (
    <View style={styles.tile}>
      {icon ? <Ionicons name={icon} size={18} color={tint} /> : null}
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ value, color = colors.accent }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: color }]} />
    </View>
  );
}

export function Badge({ text, color = colors.accent }: { text: string; color?: string }) {
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );
}

export function Loading({ text = "Loading…" }: { text?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
      <ActivityIndicator color={colors.accent} />
      <Text style={styles.muted}>{text}</Text>
    </View>
  );
}

// Obvestilo o izvoru podatkov (predpomnilnik / brez povezave)
export function DataSourceNote({
  source,
  fetchedAt,
  error,
}: {
  source?: "network" | "cache" | "stale-cache";
  fetchedAt?: number;
  error?: string | null;
}) {
  if (!source && !error) return null;
  const time = fetchedAt
    ? new Date(fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "";
  if (source === "stale-cache") {
    return (
      <Text style={[styles.note, { color: colors.warning }]}>
        ⚠ {error} Showing saved data from {new Date(fetchedAt ?? 0).toLocaleString()}.
      </Text>
    );
  }
  if (error && !source) {
    return <Text style={[styles.note, { color: colors.danger }]}>⚠ {error}</Text>;
  }
  return (
    <Text style={styles.note}>
      {source === "cache" ? "Cached" : "Updated"} at {time}
    </Text>
  );
}

export const textStyles = StyleSheet.create({
  body: { color: colors.text, fontSize: fontSize.md },
  muted: { color: colors.textMuted, fontSize: fontSize.sm },
  strong: { color: colors.text, fontSize: fontSize.md, fontWeight: fontWeight.bold },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { color: colors.text, fontSize: fontSize.xxl, fontWeight: fontWeight.heavy },
  subtitle: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 2 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  buttonSmall: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  buttonText: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
  iconButton: { padding: spacing.xs },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  input: {
    backgroundColor: colors.cardAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: fontSize.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  error: { color: colors.danger, fontSize: fontSize.xs },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardAlt,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.text, fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  ratingDot: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.cardAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  ratingText: { color: colors.text, fontWeight: fontWeight.bold },
  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    maxHeight: "92%",
    gap: spacing.md,
  },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  empty: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.xl },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: { color: colors.textMuted, fontSize: fontSize.md, textAlign: "center" },
  tile: {
    flex: 1,
    backgroundColor: colors.cardAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
  },
  tileValue: { color: colors.text, fontSize: fontSize.xl, fontWeight: fontWeight.heavy },
  tileLabel: { color: colors.textMuted, fontSize: fontSize.xs },
  progressTrack: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.cardAlt,
    overflow: "hidden",
  },
  progressFill: { height: 8, borderRadius: radius.full },
  badge: {
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    alignSelf: "flex-start",
  },
  badgeText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold },
  muted: { color: colors.textMuted, fontSize: fontSize.sm },
  note: { color: colors.textMuted, fontSize: fontSize.xs },
});
