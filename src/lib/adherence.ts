import type { DayRecord, Profile } from "./types";
import { isOwnItem, suggestedPlan } from "./dayPlan.ts";

export interface DayTotals { day: string; done: number; changed: number; skipped: number; unmarked: number }

/** Counts each day from the first one with a mark. Earlier days aren't counted as missed. */
export function planTotals(profile: Profile, records: Record<string, DayRecord>, dayKeys: string[]): DayTotals[] {
  const first = Object.keys(records).filter((d) => Object.keys(records[d].checks).some((id) => !isOwnItem(id))).sort()[0];
  if (!first) return [];
  return dayKeys.filter((d) => d >= first).map((day) => {
    const checks = records[day]?.checks ?? {};
    const out: DayTotals = { day, done: 0, changed: 0, skipped: 0, unmarked: 0 };
    for (const [id, c] of Object.entries(checks)) if (!isOwnItem(id)) out[c.status]++;
    out.unmarked = suggestedPlan(profile, day, records[day]).items.filter((i) => !checks[i.id]).length;
    return out;
  });
}

/** Share of planned items done as planned. Today's unmarked items aren't due yet. */
export function doneRate(totals: DayTotals[], today: string): number | null {
  let done = 0, due = 0;
  for (const t of totals) {
    done += t.done;
    due += t.done + t.changed + t.skipped + (t.day === today ? 0 : t.unmarked);
  }
  return due ? Math.round((done / due) * 100) : null;
}
