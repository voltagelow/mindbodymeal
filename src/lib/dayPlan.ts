import type { FoodItem, MealType, Profile, SupplementTiming } from "./types";
import { targets } from "./nutrition.ts";
import { dailyPlan } from "./plan.ts";
import { doseText, SUPPLEMENT_TIMING_LABELS, timesOf } from "./supplements.ts";

export interface PlanItem {
  id: string;
  kind: "meal" | "workout" | "supplement";
  when: string;
  title: string;
  detail: string;
  meal?: MealType;
  food?: FoodItem;
  /** Which of the client's supplements this is. */
  supplement?: { index: number };
}
export interface DayPlan { source: "app" | "coach"; items: PlanItem[] }

export const planEntryId = (day: string, itemId: string) => `plan-${day}-${itemId}`;
/** The plan item an entry came from, if any. */
export const planItemOf = (entryId: string, day: string) => entryId.startsWith(`plan-${day}-`) ? entryId.slice(`plan-${day}-`.length) : null;

/** The client's own supplements are never part of a plan; they only join it in Today. */
export const isOwnItem = (id: string) => id.startsWith("supp-");

/** The app's suggestion. A coach's plan can later be returned in this same shape. */
export function suggestedPlan(profile: Profile, day: string): DayPlan {
  return { source: "app", items: todayItems(profile, day).filter((i) => !isOwnItem(i.id)) };
}

/** Today's checklist: the plan, with the client's own supplements placed around it. */
export function todayItems(profile: Profile, day: string): PlanItem[] {
  const t = targets(profile);
  const [y, m, d] = day.split("-").map(Number);
  const { meals, workout } = dailyPlan(profile.diet, profile.goal, t, new Date(y, m - 1, d, 12));
  const mealItem = (type: MealType): PlanItem[] => meals.filter((x) => x.type === type).map((x) => ({
    id: `meal-${type}`, kind: "meal", when: type[0].toUpperCase() + type.slice(1), title: x.name,
    detail: x.desc, meal: type,
    food: { name: x.name, qty: "1 planned portion", kcal: x.kcal, protein: x.protein, carbs: Math.round(t.carbs * x.share), fat: Math.round(t.fat * x.share) },
  }));
  // Ids don't include the time, so changing it keeps what was already marked.
  const used = new Set<string>();
  const supplements = (profile.supplements ?? []).flatMap((s, index) => {
    const slug = `supp-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 34)}`;
    let base = slug;
    for (let n = 2; used.has(base); n++) base = `${slug}-${n}`;
    used.add(base);
    return s.paused ? [] : timesOf(s).map((timing, time): { timing: SupplementTiming; item: PlanItem } => ({
      timing,
      item: {
        id: `${base}_${time + 1}`, kind: "supplement", title: s.name, detail: doseText(s),
        when: timing === "unsure" ? "Any time" : SUPPLEMENT_TIMING_LABELS[timing],
        supplement: { index },
      },
    }));
  });
  const at = (...times: SupplementTiming[]) => times.flatMap((t) => supplements.filter((x) => x.timing === t).map((x) => x.item));
  return [
      ...at("morning", "empty-stomach"),
      ...mealItem("breakfast"), ...at("with-meal"),
      ...mealItem("lunch"), ...mealItem("snack"),
      ...at("before-workout"),
      { id: "workout", kind: "workout", when: "Workout", title: workout.title, detail: workout.items.join(" · ") },
      ...mealItem("dinner"), ...at("evening", "bedtime", "unsure"),
  ];
}
