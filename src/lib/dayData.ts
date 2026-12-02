// Pure helpers for what a client actually did on a day (no Firebase imports so they are unit-testable).
import type { LoggedActivity, Check, DayRecord } from "./types";
import { isDayKey } from "./recordData.ts";

export const MOODS = ["Very low", "Low", "Okay", "Good", "Great"] as const;
export const EMPTY_DAY: DayRecord = { checks: {}, activities: {} };

type NullableValues<T> = { [K in keyof T]: T[K] | null };
/** null removes a value. */
export interface DayPatch {
  checks?: NullableValues<Record<string, Check>>;
  activities?: NullableValues<Record<string, LoggedActivity>>;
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
    || !inRange(v.at, 0, 1e15) || (v.note !== undefined && !isText(v.note, 200))) return null;
  return { status: v.status as Check["status"], title: v.title, at: v.at, ...(v.note ? { note: v.note as string } : {}) };
}

function parseActivity(v: unknown): LoggedActivity | null {
  if (!isRecord(v) || !isText(v.name, 80) || !v.name.trim() || !inRange(v.minutes, 1, 1440) || !inRange(v.at, 0, 1e15)) return null;
  return { name: v.name, minutes: v.minutes, at: v.at };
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
  if (!checks || !activities) return null;
  if (v.weightKg !== undefined && !inRange(v.weightKg, 30, 350)) return null;
  if (v.mood !== undefined && (!inRange(v.mood, 1, 5) || !Number.isInteger(v.mood))) return null;
  if (v.sleepHours !== undefined && !inRange(v.sleepHours, 0, 24)) return null;
  if (v.note !== undefined && !isText(v.note, 500)) return null;
  return {
    checks, activities,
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
    if (key === "checks" || key === "activities") {
      const map = next[key] as Record<string, unknown>;
      for (const [id, item] of Object.entries(value as object)) { if (item === null) delete map[id]; else map[id] = item; }
    } else if (value === null) delete next[key];
    else next[key] = value;
  }
  return next as unknown as DayRecord;
}
