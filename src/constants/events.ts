// src/constants/events.ts
// Oznaka, ikona in barva za vsak tip dogodka v urniku.

import type { Ionicons } from "@expo/vector-icons";
import type React from "react";

import type { EventType } from "@/context/types";

import { colors } from "./theme";

export const EVENT_META: Record<
  EventType,
  { label: string; icon: React.ComponentProps<typeof Ionicons>["name"]; color: string }
> = {
  training: { label: "Training", icon: "barbell", color: colors.accent },
  match: { label: "Match", icon: "trophy", color: colors.blue },
  gym: { label: "Gym", icon: "fitness", color: colors.success },
  other: { label: "Other", icon: "ellipsis-horizontal", color: colors.textMuted },
};
