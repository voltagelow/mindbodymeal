// Adds up nutrients for meals, from each ingredient's weight. Plain arithmetic: no AI.
import { DISHES, INGREDIENTS, ingredientAllowed, type Eater, type IngredientId, type PlannedMeal } from "../meals.ts";
import { INGREDIENT_SOURCES } from "./ingredientNutrients.ts";
import { NUTRIENTS, statusOf, targetOf, type NutrientInfo, type NutrientKey, type Status } from "./nutrients.ts";

/** Below this share of the food's weight with a known value, we don't give a result. */
export const MIN_MEASURED = 0.85;

export type Amounts = { grams: number; kcal: number; amount: Partial<Record<NutrientKey, number>>; measured: Partial<Record<NutrientKey, number>> };
export const emptyAmounts = (): Amounts => ({ grams: 0, kcal: 0, amount: {}, measured: {} });

/** Adds one ingredient. Weight with no known value still counts toward the total weight, so it lowers "measured". */
export function addIngredient(into: Amounts, id: IngredientId, grams: number): Amounts {
  into.grams += grams;
  into.kcal += (INGREDIENTS[id].n[0] * grams) / 100;
  const per = INGREDIENT_SOURCES[id].per100g;
  if (per) for (const { key } of NUTRIENTS) {
    const v = per[key];
    if (v === undefined) continue;
    into.amount[key] = (into.amount[key] ?? 0) + (v * grams) / 100;
    into.measured[key] = (into.measured[key] ?? 0) + grams;
  }
  return into;
}

export function addDish(into: Amounts, dish: string, n: number): Amounts {
  for (const [id, g] of DISHES[dish].parts) addIngredient(into, id, g * n);
  return into;
}

export function mealAmounts(meals: PlannedMeal[]): Amounts {
  const a = emptyAmounts();
  for (const m of meals) for (const p of m.portions) addDish(a, p.dish, p.n);
  return a;
}

/** Averages several days, such as a week. */
export function averageAmounts(days: Amounts[]): Amounts {
  const avg = emptyAmounts();
  if (!days.length) return avg;
  for (const d of days) {
    avg.grams += d.grams / days.length;
    avg.kcal += d.kcal / days.length;
    for (const { key } of NUTRIENTS) {
      if (d.amount[key] !== undefined) avg.amount[key] = (avg.amount[key] ?? 0) + d.amount[key]! / days.length;
      if (d.measured[key] !== undefined) avg.measured[key] = (avg.measured[key] ?? 0) + d.measured[key]! / days.length;
    }
  }
  return avg;
}

export interface Row { info: NutrientInfo; amount: number; target: number; measured: number; status: Status }

/** Compares amounts with the person's targets. Problems come first. */
export function nutrientRows(a: Amounts, sex: "male" | "female"): Row[] {
  const ORDER: Record<Status, number> = { low: 0, high: 1, improve: 2, unknown: 3, good: 4 };
  return NUTRIENTS.map((info) => {
    const measured = a.grams ? (a.measured[info.key] ?? 0) / a.grams : 0;
    const amount = a.amount[info.key] ?? 0;
    const status: Status = measured < MIN_MEASURED ? "unknown" : statusOf(info, amount, sex, a.kcal);
    return { info, amount, target: targetOf(info, sex, a.kcal), measured, status };
  }).sort((x, y) => ORDER[x.status] - ORDER[y.status]);
}

/** The ingredients in these meals that have no nutrient data, heaviest first. */
export function unmeasuredFoods(meals: PlannedMeal[]): string[] {
  const grams = new Map<IngredientId, number>();
  for (const m of meals) for (const p of m.portions) for (const [id, g] of DISHES[p.dish].parts) {
    if (INGREDIENT_SOURCES[id].match === "missing") grams.set(id, (grams.get(id) ?? 0) + g * p.n);
  }
  return [...grams].filter(([, g]) => g >= 1).sort((a, b) => b[1] - a[1]).map(([id]) => INGREDIENTS[id].name);
}

/** Ingredients from our recipes standing in for a similar food, so the page can say so. */
export function similarFoods(meals: PlannedMeal[]): { name: string; note: string }[] {
  const ids = new Set(meals.flatMap((m) => m.portions.flatMap((p) => DISHES[p.dish].parts.map(([id]) => id))));
  return [...ids].filter((id) => INGREDIENT_SOURCES[id].match === "similar").map((id) => ({ name: INGREDIENTS[id].name, note: INGREDIENT_SOURCES[id].note ?? "" }));
}

/** The most an ingredient is used in one portion of any dish: a realistic amount to eat. */
const usualGrams = (() => {
  const most = new Map<IngredientId, number>();
  for (const d of Object.values(DISHES)) for (const [id, g] of d.parts) most.set(id, Math.max(most.get(id) ?? 0, g));
  return most;
})();

/** Foods the person can eat that give the most of a nutrient in a usual portion. Only foods with exact data. */
export function richFoods(key: NutrientKey, who: Eater, count = 3): { name: string; grams: number; amount: number }[] {
  return (Object.keys(INGREDIENTS) as IngredientId[])
    .filter((id) => INGREDIENT_SOURCES[id].match === "exact" && ingredientAllowed(id, who) && (usualGrams.get(id) ?? 0) >= 10)
    .map((id) => {
      const grams = usualGrams.get(id)!;
      return { name: INGREDIENTS[id].name, grams, amount: ((INGREDIENT_SOURCES[id].per100g?.[key] ?? 0) * grams) / 100 };
    })
    .filter((f) => f.amount > 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, count);
}
