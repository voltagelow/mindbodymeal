// Pure helpers for synced records (no Firebase imports so they are unit-testable).
import type { Entry, FoodItem, MealType } from "./types";

const MEALS: MealType[] = ["breakfast", "lunch", "snack", "dinner"];
export const MAX_GLASSES = 100;
/** Only recent records are loaded, to stay within the free daily read quota. */
export const SYNC_DAYS = 90;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100000;

export function isDayKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value);
}

function parseItem(value: unknown): FoodItem | null {
  if (!isRecord(value)
    || typeof value.name !== "string" || value.name.length > 200
    || typeof value.qty !== "string" || value.qty.length > 200
    || !isAmount(value.kcal) || !isAmount(value.protein) || !isAmount(value.carbs) || !isAmount(value.fat)) return null;
  const item: FoodItem = { name: value.name, qty: value.qty, kcal: value.kcal, protein: value.protein, carbs: value.carbs, fat: value.fat };
  // The recipe link is optional. A bad one is dropped, not a reason to reject the meal.
  if (typeof value.ref === "string" && /^[di]:[a-z0-9_]{1,40}$/.test(value.ref) && isAmount(value.refAmount) && value.refAmount > 0) {
    item.ref = value.ref; item.refAmount = value.refAmount;
  }
  return item;
}

export function parseEntry(id: string, value: unknown): { day: string; entry: Entry } | null {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id) || !isRecord(value) || !isDayKey(value.day)
    || typeof value.time !== "number" || !Number.isInteger(value.time) || value.time < 0
    || !MEALS.includes(value.meal as MealType)
    || typeof value.text !== "string" || value.text.length > 500
    || !Array.isArray(value.items) || value.items.length < 1 || value.items.length > 50) return null;
  const items = value.items.map(parseItem);
  if (items.some((item) => item === null)) return null;
  return { day: value.day, entry: { id, time: value.time, meal: value.meal as MealType, text: value.text, items: items as FoodItem[] } };
}

export function parseWater(day: string, value: unknown): number | null {
  if (!isDayKey(day) || !isRecord(value)) return null;
  const { glasses } = value;
  return typeof glasses === "number" && Number.isInteger(glasses) && glasses >= 0 && glasses <= MAX_GLASSES ? glasses : null;
}

/** The change that keeps a day's total between 0 and MAX_GLASSES. */
export function allowedWaterDelta(current: number, delta: number): number {
  return Math.min(MAX_GLASSES, Math.max(0, current + delta)) - current;
}

export function groupByDay(records: { day: string; entry: Entry }[]): Record<string, Entry[]> {
  const logs: Record<string, Entry[]> = {};
  for (const { day, entry } of [...records].sort((a, b) => a.entry.time - b.entry.time)) (logs[day] ??= []).push(entry);
  return logs;
}

export function syncErrorMessage(code: string | undefined): string {
  switch (code) {
    case "resource-exhausted":
      return "Your account data is temporarily unavailable because the free daily limit was reached. Please try again later.";
    case "permission-denied":
      return "Access to your account data was denied. Sign in again; if this continues, the Firestore rules need to be deployed.";
    case "unauthenticated":
      return "Your sign-in has expired. Please sign in again.";
    case "unavailable":
      return "Your account can't be reached. Check your connection and try again.";
    default:
      return "Your account data couldn't be loaded or saved. Please try again.";
  }
}
