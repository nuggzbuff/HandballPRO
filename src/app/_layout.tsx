// src/app/_layout.tsx
// Koren aplikacije: odpre SQLite bazo, izvede migracije, nato pa
// vse zaslone ovije v AppDataProvider. Navigacija je Stack z zavihki
// in dodatnima zaslonoma Mindset ter Profile.

import { Stack } from "expo-router";
import { SQLiteProvider, useSQLiteContext } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import React, { ReactNode, Suspense } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { colors, fontSize } from "@/constants/theme";
import { AppDataProvider, useAppData } from "@/context/AppDataContext";
import { DATABASE_NAME, migrateDb } from "@/db/schema";

function Splash({ text }: { text: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.accent} size="large" />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

// Poveže SQLite bazo z našim kontekstom podatkov
function DataLayer({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  return <AppDataProvider db={db}>{children}</AppDataProvider>;
}

// Počaka, da se podatki prvič preberejo iz baze
function Gate({ children }: { children: ReactNode }) {
  const { loaded, error } = useAppData();
  if (error) {
    return (
      <View style={styles.center}>
        <Text style={[styles.text, { color: colors.danger }]}>Database error: {error}</Text>
      </View>
    );
  }
  if (!loaded) return <Splash text="Loading your data…" />;
  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Suspense fallback={<Splash text="Opening database…" />}>
        <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDb} useSuspense>
          <DataLayer>
            <Gate>
              <Stack
                screenOptions={{
                  headerStyle: { backgroundColor: colors.card },
                  headerTintColor: colors.text,
                  contentStyle: { backgroundColor: colors.background },
                }}
              >
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="mindset" options={{ title: "Mindset" }} />
                <Stack.Screen name="profile" options={{ title: "Profile" }} />
              </Stack>
            </Gate>
          </DataLayer>
        </SQLiteProvider>
      </Suspense>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: colors.background,
    padding: 24,
  },
  text: { color: colors.textMuted, fontSize: fontSize.md, textAlign: "center" },
});
