// src/lib/confirm.ts
// Potrditveno okno pred brisanjem.

import { Alert } from "react-native";

export function confirmDelete(what: string, onConfirm: () => void): void {
  Alert.alert(`Delete ${what}?`, "This cannot be undone.", [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: onConfirm },
  ]);
}
