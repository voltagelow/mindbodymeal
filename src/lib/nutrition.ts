import type { Entry, Macros, MealType, Profile } from "./types";

const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
const GOAL_DELTA = { lose: -450, maintain: 0, gain: 300 };

/** Mifflin-St Jeor BMR -> TDEE -> goal-adjusted targets. */
export function targets(p: Profile): Macros {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "male" ? 5 : -161);
  const kcal = Math.round((bmr * ACTIVITY[p.activity] + GOAL_DELTA[p.goal]) / 10) * 10;
  const protein = Math.round(p.weightKg * (p.goal === "maintain" ? 1.6 : 2));
  const fat = Math.round((kcal * 0.28) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat, ...p.targetOverrides };
}

export function sum(entries: Entry[]): Macros {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const e of entries)
    for (const i of e.items) {
      t.kcal += i.kcal; t.protein += i.protein; t.carbs += i.carbs; t.fat += i.fat;
    }
  return { kcal: Math.round(t.kcal), protein: Math.round(t.protein), carbs: Math.round(t.carbs), fat: Math.round(t.fat) };
}

export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function mealForTime(d = new Date()): MealType {
  const h = d.getHours();
  if (h < 11) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 18) return "snack";
  return "dinner";
}

export function streak(logs: Record<string, Entry[]>): number {
  let n = 0;
  const d = new Date();
  if (!logs[dayKey(d)]?.length) d.setDate(d.getDate() - 1);
  while (logs[dayKey(d)]?.length) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
