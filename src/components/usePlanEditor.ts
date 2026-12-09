"use client";
import { useState } from "react";
import { actions } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { saveAccountProfile } from "@/lib/profileCloud";
import { EMPTY_DAY, MAX_EXTRAS } from "@/lib/dayData";
import { planAccess, suggestedPlan, type PlanItem } from "@/lib/dayPlan";
import type { IngredientId, PlannedMeal } from "@/lib/meals";
import type { DayRecord, MealSwap as Swap, MealType, Profile } from "@/lib/types";

/**
 * Changing a day's planned meals: swap a meal, change a portion, add or remove a food.
 * Changes are saved on that day only, so each day can be planned on its own.
 */
export function usePlanEditor(profile: Profile, day: string, record: DayRecord = EMPTY_DAY) {
  const [error, setError] = useState("");
  const plan = suggestedPlan(profile, day, record);
  const { canChange } = planAccess(plan.source);

  /** A meal can change until it's marked, and never in a coach's plan. */
  const editable = (i: PlanItem) => !!(i.planned && i.meal && canChange && !record.checks[i.id]);
  /** The person's saved version of this meal, if it's still the meal shown. */
  const saved = (i: PlanItem): Swap => {
    const s = record.swaps?.[i.meal!];
    return s && s.meal === i.planned!.id ? s : { meal: i.planned!.id };
  };

  function swap(item: PlanItem, value: Swap): boolean {
    setError("");
    if (record.checks[item.id]) { setError("This meal is already marked. Undo it to change it."); return false; }
    // Changing a dish, or the whole meal, keeps the foods the person added.
    const before = saved(item);
    if (!value.extras && before.extras) value = { ...value, extras: before.extras };
    try {
      actions.patchDay({ swaps: { [item.meal!]: value } }, day);
      return true;
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save the change."); return false; }
  }
  /** Sets one portion's amount. Positions past the meal's own dishes are foods the person added. */
  function resize(item: PlanItem, index: number, n: number) {
    const s = saved(item);
    const own = item.planned!.portions.filter((p) => !p.extra).length;
    if (index < own) return swap(item, { ...s, sizes: { ...s.sizes, [index]: n } });
    const extras = [...(s.extras ?? [])];
    extras[index - own] = { ...extras[index - own], n };
    return swap(item, { ...s, extras });
  }
  function removeExtra(item: PlanItem, index: number) {
    const s = saved(item);
    const own = item.planned!.portions.filter((p) => !p.extra).length;
    return swap(item, { ...s, extras: (s.extras ?? []).filter((_, k) => k !== index - own) });
  }
  function addExtra(item: PlanItem, dish: string, n: number) {
    const s = saved(item);
    if ((s.extras?.length ?? 0) >= MAX_EXTRAS) { setError(`You can add up to ${MAX_EXTRAS} foods to one meal.`); return false; }
    return swap(item, { ...s, extras: [...(s.extras ?? []), { dish, n }] });
  }
  /** Adds a food to the day's meal of this type, as the ideas suggest. */
  const addTo = (type: MealType, dish: string, n: number) => {
    const item = plan.items.find((i) => i.meal === type);
    if (item) addExtra(item, dish, n);
  };
  /** The day's other meals, so a swap can keep the day balanced. */
  const others = (i: PlanItem): PlannedMeal[] => plan.items.filter((x) => x.planned && x.id !== i.id).map((x) => x.planned!);
  /** Marks an ingredient as one the person can't get, so plans stop using it. */
  async function notAvailable(ingredient: IngredientId) {
    if (!profile.food) return;
    if (profile.food.unavailable.length >= 60) throw new Error("Your unavailable list is full. Remove some in Profile.");
    const next: Profile = { ...profile, food: { ...profile.food, unavailable: [...new Set([...profile.food.unavailable, ingredient])] } };
    const user = getFirebaseAuth()?.currentUser;
    if (user) await saveAccountProfile(user.uid, next);
    actions.setProfile(next);
  }

  /** What the person saved for this meal, as stored. */
  const stored = (i: PlanItem) => record.swaps?.[i.meal!];

  return { plan, canChange, editable, saved, stored, swap, resize, removeExtra, addExtra, addTo, others, notAvailable, error, setError };
}

export type PlanEditor = ReturnType<typeof usePlanEditor>;
