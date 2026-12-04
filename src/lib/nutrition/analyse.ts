// Adds up nutrients for meals, from each ingredient's weight. Plain arithmetic: no AI.
import { DISHES, INGREDIENTS, ingredientAllowed, type Eater, type IngredientId, type PlannedMeal } from "../meals.ts";
import type { FoodItem } from "../types.ts";
import { INGREDIENT_SOURCES } from "./ingredientNutrients.ts";
import { NUTRIENTS, statusOf, targetOf, type NutrientInfo, type NutrientKey, type Status } from "./nutrients.ts";

/** Below this share of the food's weight with a known value, we don't give a result. */
export const MIN_MEASURED = 0.85;

/**
 * grams and kcal: food we know the recipe of. otherKcal: food we don't, such as a pizza or an AI estimate.
 * measured: for each nutrient, the grams of food that have a value for it.
 */
export type Amounts = { grams: number; kcal: number; otherKcal: number; amount: Partial<Record<NutrientKey, number>>; measured: Partial<Record<NutrientKey, number>> };
export const emptyAmounts = (): Amounts => ({ grams: 0, kcal: 0, otherKcal: 0, amount: {}, measured: {} });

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
  // A food from a label has no ingredients: only its calories count, as food we couldn't measure.
  const fixed = DISHES[dish].fixed;
  if (fixed) into.otherKcal += fixed.kcal * n;
  for (const [id, g] of DISHES[dish].parts) addIngredient(into, id, g * n);
  return into;
}

/** Adds a logged food. Without a known recipe, only its calories count, as food we couldn't measure. */
export function addItem(into: Amounts, item: FoodItem): Amounts {
  const [type, id] = item.ref?.split(":") ?? [];
  const amount = item.refAmount ?? 0;
  if (type === "d" && DISHES[id] && amount > 0) return addDish(into, id, amount);
  if (type === "i" && id in INGREDIENTS && amount > 0) return addIngredient(into, id as IngredientId, amount);
  into.otherKcal += item.kcal;
  return into;
}

export function itemAmounts(items: FoodItem[]): Amounts {
  const a = emptyAmounts();
  for (const i of items) addItem(a, i);
  return a;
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
    avg.otherKcal += d.otherKcal / days.length;
    for (const { key } of NUTRIENTS) {
      if (d.amount[key] !== undefined) avg.amount[key] = (avg.amount[key] ?? 0) + d.amount[key]! / days.length;
      if (d.measured[key] !== undefined) avg.measured[key] = (avg.measured[key] ?? 0) + d.measured[key]! / days.length;
    }
  }
  return avg;
}

/** amount is food and supplements together. sources: the supplements that give this nutrient. */
export interface Row { info: NutrientInfo; amount: number; food: number; supplement: number; sources: string[]; target: number; measured: number; status: Status }

/** What supplements give in a day, and which ones, as from supplementNutrients. */
export interface FromSupplements { amount: Partial<Record<NutrientKey, number>>; sources?: Partial<Record<NutrientKey, string[]>> }

/** Compares amounts with the person's targets. Problems come first. */
export function nutrientRows(a: Amounts, sex: "male" | "female", supp?: FromSupplements): Row[] {
  const ORDER: Record<Status, number> = { over: 0, low: 1, high: 2, improve: 3, unknown: 4, good: 5 };
  return NUTRIENTS.map((info) => {
    // Food with no recipe lowers the share measured by its share of calories.
    const known = a.kcal + a.otherKcal ? a.kcal / (a.kcal + a.otherKcal) : 0;
    const measured = a.grams ? ((a.measured[info.key] ?? 0) / a.grams) * known : 0;
    const food = a.amount[info.key] ?? 0;
    const supplement = supp?.amount[info.key] ?? 0;
    const amount = food + supplement;
    const kcal = a.kcal + a.otherKcal;
    const target = targetOf(info, sex, kcal);
    // Too little data on food gives no answer, unless supplements alone reach the goal.
    let status: Status = measured < MIN_MEASURED && !(supplement > 0 && supplement >= target) ? "unknown" : statusOf(info, amount, sex, kcal);
    // Upper limits are about supplements: they're only checked when supplements add to the total,
    // since food alone rarely reaches them and our food numbers are estimates.
    if (info.ul && supplement > 0 && (info.ul.supplementOnly ? supplement : amount) > info.ul.amount) status = "over";
    return { info, amount, food, supplement, sources: supp?.sources?.[info.key] ?? [], target, measured, status };
  }).sort((x, y) => ORDER[x.status] - ORDER[y.status]);
}

/** Each ingredient and its grams in these meals or foods. Foods with no known recipe are left out. */
export function partsOf(meals: PlannedMeal[], items: FoodItem[] = []): [IngredientId, number][] {
  const parts: [IngredientId, number][] = meals.flatMap((m) => m.portions.flatMap((p) => DISHES[p.dish].parts.map(([id, g]): [IngredientId, number] => [id, g * p.n])));
  for (const i of items) {
    const [type, id] = i.ref?.split(":") ?? [];
    if (type === "d" && DISHES[id]) parts.push(...DISHES[id].parts.map(([p, g]): [IngredientId, number] => [p, g * (i.refAmount ?? 0)]));
    if (type === "i" && id in INGREDIENTS) parts.push([id as IngredientId, i.refAmount ?? 0]);
  }
  return parts;
}

/** Ingredients with no nutrient data, heaviest first. */
export function unmeasuredFoods(parts: [IngredientId, number][]): string[] {
  const grams = new Map<IngredientId, number>();
  for (const [id, g] of parts) if (INGREDIENT_SOURCES[id].match === "missing") grams.set(id, (grams.get(id) ?? 0) + g);
  return [...grams].filter(([, g]) => g >= 1).sort((a, b) => b[1] - a[1]).map(([id]) => INGREDIENTS[id].name);
}

/** Ingredients where a similar food stands in, so the page can say so. */
export function similarFoods(parts: [IngredientId, number][]): { name: string; note: string }[] {
  const ids = new Set(parts.map(([id]) => id));
  return [...ids].filter((id) => INGREDIENT_SOURCES[id].match === "similar").map((id) => ({ name: INGREDIENTS[id].name, note: INGREDIENT_SOURCES[id].note ?? "" }));
}

/** Logged foods we don't have a recipe for, so their vitamins and minerals aren't counted. */
export function foodsWithoutRecipe(items: FoodItem[]): string[] {
  return [...new Set(items.filter((i) => itemAmounts([i]).otherKcal > 0).map((i) => i.name))];
}

/** The most an ingredient is used in one portion of any dish: a realistic amount to eat. */
const usualGrams = (() => {
  const most = new Map<IngredientId, number>();
  // Only our own recipes: built once, before any of the person's foods are added.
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

/**
 * The last 7 days (today included) that are logged well enough to judge.
 * A day with under half the person's calories logged would make everything look low, so it's skipped.
 */
export function loggedDays(logs: Record<string, { items: FoodItem[] }[]>, lastDays: string[], targetKcal: number): { used: string[]; skipped: string[] } {
  const used: string[] = [], skipped: string[] = [];
  for (const day of lastDays) {
    const kcal = (logs[day] ?? []).flatMap((e) => e.items).reduce((n, i) => n + i.kcal, 0);
    if (kcal === 0) continue;
    (kcal >= targetKcal / 2 ? used : skipped).push(day);
  }
  return { used, skipped };
}
