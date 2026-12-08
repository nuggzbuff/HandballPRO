// src/app/(tabs)/_layout.tsx
// Spodnja vrstica z zavihki: Home, Schedule, Training, Matches, Stats.

import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fontSize, fontWeight } from "@/constants/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// Naredi ikono zavihka: polna in oranžna, ko je aktiven,
// obrobljena in siva, ko ni.
function tabIcon(active: IconName, inactive: IconName) {
  return function TabIcon({
    focused,
    size,
  }: {
    focused: boolean;
    size: number;
  }) {
    return (
      <Ionicons
        name={focused ? active : inactive}
        size={size}
        color={focused ? colors.accent : colors.textMuted}
      />
    );
  };
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom + 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: fontSize.xs - 1,
          fontWeight: fontWeight.semibold,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Home", tabBarIcon: tabIcon("home", "home-outline") }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: "Schedule",
          tabBarIcon: tabIcon("calendar", "calendar-outline"),
        }}
      />
      <Tabs.Screen
        name="training"
        options={{
          title: "Training",
          tabBarIcon: tabIcon("barbell", "barbell-outline"),
        }}
      />
      <Tabs.Screen
        name="matches"
        options={{
          title: "Matches",
          tabBarIcon: tabIcon("trophy", "trophy-outline"),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: "Stats",
          tabBarIcon: tabIcon("stats-chart", "stats-chart-outline"),
        }}
      />
    </Tabs>
  );
}
