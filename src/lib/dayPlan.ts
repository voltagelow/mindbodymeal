import type { FoodItem, MealType, Profile } from "./types";
import { targets } from "./nutrition.ts";
import { dailyPlan } from "./plan.ts";
import { doseText, SUPPLEMENT_TIMING_LABELS, supplementSchedule } from "./supplements.ts";

export interface PlanItem {
  id: string;
  kind: "meal" | "workout" | "supplement";
  when: string;
  title: string;
  detail: string;
  meal?: MealType;
  food?: FoodItem;
}
export interface DayPlan { source: "app" | "coach"; items: PlanItem[] }

export const planEntryId = (day: string, itemId: string) => `plan-${day}-${itemId}`;
/** The plan item an entry came from, if any. */
export const planItemOf = (entryId: string, day: string) => entryId.startsWith(`plan-${day}-`) ? entryId.slice(`plan-${day}-`.length) : null;

/** The app's suggestion. A coach's plan can later be returned in this same shape. */
export function suggestedPlan(profile: Profile, day: string): DayPlan {
  const t = targets(profile);
  const [y, m, d] = day.split("-").map(Number);
  const { meals, workout } = dailyPlan(profile.diet, profile.goal, t, new Date(y, m - 1, d, 12));
  const mealItem = (type: MealType): PlanItem[] => meals.filter((x) => x.type === type).map((x) => ({
    id: `meal-${type}`, kind: "meal", when: type[0].toUpperCase() + type.slice(1), title: x.name,
    detail: x.desc, meal: type,
    food: { name: x.name, qty: "1 planned portion", kcal: x.kcal, protein: x.protein, carbs: Math.round(t.carbs * x.share), fat: Math.round(t.fat * x.share) },
  }));
  const used = new Set<string>();
  const supplements = supplementSchedule(profile.supplements ?? []).map((g) => ({
    timing: g.timing,
    items: g.items.map((s): PlanItem => {
      const base = `supp-${g.timing}-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 34)}`;
      let id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);
      return {
        id, kind: "supplement", title: s.name, detail: [doseText(s), s.directions].filter(Boolean).join(" · "),
        when: g.timing === "unsure" ? "Any time (choose one in Supplements)" : SUPPLEMENT_TIMING_LABELS[g.timing],
      };
    }),
  }));
  const at = (...times: string[]) => supplements.filter((g) => times.includes(g.timing)).flatMap((g) => g.items);
  return {
    source: "app",
    items: [
      ...at("empty-stomach", "morning"),
      ...mealItem("breakfast"), ...at("with-meal"),
      ...mealItem("lunch"), ...mealItem("snack"),
      ...at("before-workout"),
      { id: "workout", kind: "workout", when: "Workout", title: workout.title, detail: workout.items.join(" · ") },
      ...mealItem("dinner"), ...at("evening", "bedtime", "unsure"),
    ],
  };
}
