// Which vitamins and minerals the person has been low on, from the food they logged in the last 7 days.
// Used by Progress and to choose swipe cards that fill those gaps. Estimates only, not a diagnosis.
import { dayKey, targets } from "./nutrition.ts";
import { syncMyFoods } from "./meals.ts";
import { takenSupplements } from "./dayPlan.ts";
import { averageAmounts, itemAmounts, loggedDays, nutrientRows, type Row } from "./nutrition/analyse.ts";
import type { NutrientKey } from "./nutrition/nutrients.ts";
import type { DayRecord, FoodItem, Profile } from "./types.ts";

export interface WeekGaps {
  /** Every nutrient, worst first. Empty until at least one day is logged in full. */
  rows: Row[];
  /** The nutrients that came out low, worst first. */
  low: Row[];
  /** How many days counted: only days with at least half the calorie target logged. */
  days: number;
}

/** The last 7 days, newest first, ending `today`. */
export function lastWeek(today = new Date()): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today); d.setDate(d.getDate() - i);
    return dayKey(d);
  });
}

export function weekGaps(profile: Profile, logs: Record<string, { items: FoodItem[] }[]>, days: Record<string, DayRecord>, today = new Date()): WeekGaps {
  syncMyFoods(profile.myFoods);
  const eaten = loggedDays(logs, lastWeek(today), targets(profile).kcal);
  if (!eaten.used.length) return { rows: [], low: [], days: 0 };
  const rows = nutrientRows(
    averageAmounts(eaten.used.map((d) => itemAmounts((logs[d] ?? []).flatMap((e) => e.items)))),
    profile.sex,
    takenSupplements(profile, days, eaten.used, dayKey(today)),
  );
  return { rows, low: rows.filter((r) => r.status === "low"), days: eaten.used.length };
}

/** Up to three low nutrients to choose swipe cards for. */
export const gapFocus = (g: WeekGaps): NutrientKey[] => g.low.slice(0, 3).map((r) => r.info.key);
