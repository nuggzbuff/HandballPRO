// src/storage/storage.ts
// Shranjevanje in branje podatkov na telefonu (AsyncStorage).
// Podatki ostanejo shranjeni tudi, ko aplikacijo zapreš.

import AsyncStorage from "@react-native-async-storage/async-storage";

// Vsem ključem dodamo predpono, da se ne mešajo z drugimi podatki.
const PREFIX = "handballpro:";

// Shrani podatke pod izbranim imenom (ključem).
// Vrne true, če je shranjevanje uspelo, in false, če ni.
export async function saveData<T>(key: string, value: T): Promise<boolean> {
  try {
    const json = JSON.stringify(value);
    await AsyncStorage.setItem(PREFIX + key, json);
    return true;
  } catch (error) {
    console.warn("Napaka pri shranjevanju:", key, error);
    return false;
  }
}

// Prebere podatke. Če jih še ni ali pride do napake,
// vrne privzeto vrednost (fallback).
export async function loadData<T>(key: string, fallback: T): Promise<T> {
  try {
    const json = await AsyncStorage.getItem(PREFIX + key);
    if (json === null) {
      return fallback;
    }
    return JSON.parse(json) as T;
  } catch (error) {
    console.warn("Napaka pri branju:", key, error);
    return fallback;
  }
}

// Izbriše podatke pod izbranim imenom.
export async function removeData(key: string): Promise<boolean> {
  try {
    await AsyncStorage.removeItem(PREFIX + key);
    return true;
  } catch (error) {
    console.warn("Napaka pri brisanju:", key, error);
    return false;
  }
}
