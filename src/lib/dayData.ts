// Pure helpers for what a client actually did on a day (no Firebase imports so they are unit-testable).
import type { Check, DayRecord, Entry, LoggedActivity, MealSwap, MealType } from "./types";
import { isDayKey } from "./recordData.ts";

export const MOODS = ["Very low", "Low", "Okay", "Good", "Great"] as const;
export const EMPTY_DAY: DayRecord = { checks: {}, activities: {} };

type NullableValues<T> = { [K in keyof T]: T[K] | null };
/** null removes a value. */
export interface DayPatch {
  checks?: NullableValues<Record<string, Check>>;
  activities?: NullableValues<Record<string, LoggedActivity>>;
  swaps?: Partial<Record<MealType, MealSwap | null>>;
  weightKg?: number | null;
  mood?: number | null;
  sleepHours?: number | null;
  note?: string | null;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const inRange = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.length <= max;
const isId = (id: string) => /^[A-Za-z0-9_-]{1,64}$/.test(id);

function parseCheck(v: unknown): Check | null {
  if (!isRecord(v) || !["done", "changed", "skipped"].includes(v.status as string) || !isText(v.title, 120)
    || !inRange(v.at, 0, 1e15) || (v.note !== undefined && !isText(v.note, 200))
    || (v.protein !== undefined && !inRange(v.protein, 0, 20000)) || (v.kcal !== undefined && !inRange(v.kcal, 0, 200000))) return null;
  return { status: v.status as Check["status"], title: v.title, at: v.at, ...(v.note ? { note: v.note as string } : {}),
    ...(v.protein !== undefined ? { protein: v.protein as number } : {}), ...(v.kcal !== undefined ? { kcal: v.kcal as number } : {}) };
}

function parseActivity(v: unknown): LoggedActivity | null {
  if (!isRecord(v) || !isText(v.name, 80) || !v.name.trim() || !inRange(v.minutes, 1, 1440) || !inRange(v.at, 0, 1e15)
    || (v.kcal !== undefined && !inRange(v.kcal, 0, 5000))) return null;
  return { name: v.name, minutes: v.minutes, at: v.at, ...(v.kcal !== undefined ? { kcal: v.kcal as number } : {}) };
}

export const MAX_EXTRAS = 6;
const isDishId = (d: unknown): d is string => typeof d === "string" && /^[a-z_]{1,30}$/.test(d);

function parseSwap(v: unknown): MealSwap | null {
  if (!isRecord(v) || !isText(v.meal, 120)) return null;
  const out: MealSwap = { meal: v.meal };
  if (v.parts !== undefined) {
    if (!isRecord(v.parts) || !Object.entries(v.parts).every(([i, d]) => /^[0-9]$/.test(i) && isDishId(d))) return null;
    out.parts = v.parts as Record<string, string>;
  }
  if (v.sizes !== undefined) {
    if (!isRecord(v.sizes) || !Object.entries(v.sizes).every(([i, n]) => /^[0-9]$/.test(i) && inRange(n, 0.25, 20))) return null;
    out.sizes = v.sizes as Record<string, number>;
  }
  if (v.extras !== undefined) {
    if (!Array.isArray(v.extras) || v.extras.length > MAX_EXTRAS
      || !v.extras.every((x) => isRecord(x) && isDishId(x.dish) && inRange(x.n, 0.25, 20))) return null;
    out.extras = (v.extras as { dish: string; n: number }[]).map((x) => ({ dish: x.dish, n: x.n }));
  }
  return out;
}

function parseMap<T>(v: unknown, max: number, parse: (x: unknown) => T | null): Record<string, T> | null {
  if (v === undefined) return {};
  if (!isRecord(v) || Object.keys(v).length > max) return null;
  const out: Record<string, T> = {};
  for (const [id, raw] of Object.entries(v)) {
    const item = parse(raw);
    if (!isId(id) || item === null) return null;
    out[id] = item;
  }
  return out;
}

export function parseDay(day: string, v: unknown): DayRecord | null {
  if (!isDayKey(day) || !isRecord(v)) return null;
  const checks = parseMap(v.checks, 60, parseCheck);
  const activities = parseMap(v.activities, 30, parseActivity);
  const swaps = parseMap(v.swaps, 4, parseSwap);
  if (!checks || !activities || !swaps || Object.keys(swaps).some((t) => !["breakfast", "lunch", "snack", "dinner"].includes(t))) return null;
  if (v.weightKg !== undefined && !inRange(v.weightKg, 30, 350)) return null;
  if (v.mood !== undefined && (!inRange(v.mood, 1, 5) || !Number.isInteger(v.mood))) return null;
  if (v.sleepHours !== undefined && !inRange(v.sleepHours, 0, 24)) return null;
  if (v.note !== undefined && !isText(v.note, 500)) return null;
  return {
    checks, activities,
    ...(Object.keys(swaps).length ? { swaps } : {}),
    ...(v.weightKg !== undefined ? { weightKg: v.weightKg as number } : {}),
    ...(v.mood !== undefined ? { mood: v.mood as number } : {}),
    ...(v.sleepHours !== undefined ? { sleepHours: v.sleepHours as number } : {}),
    ...(v.note ? { note: v.note as string } : {}),
  };
}

export function applyPatch(current: DayRecord, patch: DayPatch): DayRecord {
  const next: Record<string, unknown> = { ...current, checks: { ...current.checks }, activities: { ...current.activities } };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (key === "checks" || key === "activities" || key === "swaps") {
      const map = (next[key] = { ...(next[key] as object | undefined) }) as Record<string, unknown>;
      for (const [id, item] of Object.entries(value as object)) { if (item === null) delete map[id]; else map[id] = item; }
    } else if (value === null) delete next[key];
    else next[key] = value;
  }
  return next as unknown as DayRecord;
}

/** Scoops of whey or protein powder already logged as food in these meals (30 g is one scoop). */
export function proteinPowderLogged(entries: Entry[] = []): number {
  return entries.flatMap((e) => e.items).filter((i) => i.ref === "i:whey").reduce((n, i) => n + Math.max(1, Math.round((i.refAmount ?? 30) / 30)), 0);
}

/**
 * Adds protein supplements marked Done to what was eaten.
 * If protein powder is already logged in a meal, that many ticked protein supplements aren't added again.
 */
export function withSupplements<T extends { kcal: number; protein: number }>(eaten: T, record: DayRecord | undefined, entries?: Entry[]): T {
  let skip = proteinPowderLogged(entries);
  const done = Object.values(record?.checks ?? {}).filter((c) => c.status === "done")
    .filter((c) => !(skip > 0 && (c.protein ?? 0) > 0 && skip--));
  return { ...eaten, kcal: Math.round(eaten.kcal + done.reduce((n, c) => n + (c.kcal ?? 0), 0)), protein: Math.round(eaten.protein + done.reduce((n, c) => n + (c.protein ?? 0), 0)) };
}
