// src/constants/theme.ts
// Tukaj je shranjen ves videz aplikacije HandballPRO:
// barve, razmiki, zaobljeni robovi in velikosti pisave.

export const colors = {
  // Ozadja
  background: "#0B1220", // globoko temno modro ozadje
  card: "#131C2E", // kartice
  cardAlt: "#1A2540", // svetlejše kartice in vnosna polja
  border: "#243049", // tanke obrobe

  // Besedilo
  text: "#F4F7FB", // glavno besedilo
  textMuted: "#8A96AD", // manj pomembno besedilo
  textOnAccent: "#FFFFFF", // besedilo na oranžnem gumbu

  // Poudarki
  accent: "#FF6B1A", // glavna oranžna barva
  accentSoft: "rgba(255, 107, 26, 0.15)", // prosojna oranžna
  blue: "#3B82F6", // sekundarna modra za grafe
  blueSoft: "rgba(59, 130, 246, 0.15)",

  // Stanja
  success: "#22C55E",
  warning: "#F59E0B",
  danger: "#EF4444",
} as const;

// Razmiki med elementi (v pikslih)
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

// Zaobljenost robov
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

// Velikosti pisave
export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
  display: 40, // velike številke za statistiko
} as const;

// Debelina pisave
export const fontWeight = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
  heavy: "800",
} as const;
