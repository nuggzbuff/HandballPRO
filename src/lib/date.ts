// src/lib/date.ts
// Delo z datumi v obliki "LLLL-MM-DD" in časom "HH:MM".

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

// Lokalni datum v obliki LLLL-MM-DD
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso) ?? new Date();
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function parseISODate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(year, month - 1, day);
  // Zavrne npr. 2026-02-30 (Date bi ga premaknil v marec)
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return d;
}

export function isValidDate(iso: string): boolean {
  return parseISODate(iso) !== null;
}

export function isValidTime(time: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-12-15" -> "Tue, 15 Dec"
export function formatDate(iso: string): string {
  const d = parseISODate(iso);
  if (!d) return iso;
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function shortWeekday(iso: string): string {
  const d = parseISODate(iso);
  return d ? WEEKDAYS[d.getDay()] : iso;
}

// Ponedeljek tedna, v katerem je datum
export function startOfWeek(iso: string): string {
  const d = parseISODate(iso) ?? new Date();
  const diff = (d.getDay() + 6) % 7; // pon = 0
  d.setDate(d.getDate() - diff);
  return toISODate(d);
}
