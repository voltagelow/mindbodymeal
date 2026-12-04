// Meals the person logged recently, so they can log them again in one tap. Pure, so it can be tested.
import type { Entry, FoodItem, MealType } from "./types";

export interface RecentMeal { label: string; items: FoodItem[]; kcal: number; meal: MealType }

/** Up to `count` different meals from the 14 days before `today`, newest first, with meals of type `meal` first. */
export function recentMeals(logs: Record<string, Entry[]>, today: string, meal: MealType, count = 5): RecentMeal[] {
  const days = Object.keys(logs).filter((d) => d < today).sort().reverse().slice(0, 14);
  const seen = new Set<string>();
  const out: RecentMeal[] = [];
  for (const d of days) {
    for (const e of [...logs[d]].sort((a, b) => b.time - a.time)) {
      if (!e.items.length) continue;
      const key = e.items.map((i) => `${i.name.toLowerCase()} ${i.qty}`).sort().join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      const label = e.items.map((i) => i.name).join(", ");
      out.push({ label: label.length > 48 ? `${label.slice(0, 46)}…` : label, items: e.items.map((i) => ({ ...i })), kcal: Math.round(e.items.reduce((n, i) => n + i.kcal, 0)), meal: e.meal });
    }
  }
  return [...out.filter((r) => r.meal === meal), ...out.filter((r) => r.meal !== meal)].slice(0, count);
}
