// src/components/ScreenPlaceholder.tsx
// Začasen zaslon z ikono in naslovom.
// Uporabljamo ga, dokler prave zaslone ne naredimo.

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  colors,
  fontSize,
  fontWeight,
  radius,
  spacing,
} from "@/constants/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

type Props = {
  title: string;
  subtitle: string;
  icon: IconName;
};

export default function ScreenPlaceholder({ title, subtitle, icon }: Props) {
  // Varno območje: da se vsebina ne skrije za zarezo ali vrstico stanja
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.xl }]}>
      <Text style={styles.title}>{title}</Text>

      <View style={styles.center}>
        <View style={styles.iconCircle}>
          <Ionicons name={icon} size={40} color={colors.accent} />
        </View>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Coming soon</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.heavy,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: spacing.xxl * 2,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.md,
    textAlign: "center",
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  badge: {
    backgroundColor: colors.cardAlt,
    borderRadius: radius.full,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  badgeText: {
    color: colors.accent,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
});
