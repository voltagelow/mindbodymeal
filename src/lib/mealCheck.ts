import type { FoodItem } from "./types";

const MAX_ITEM = 1500, MAX_MEAL = 3000;

/** Amounts that are probably a mistake. The person can still save them. */
export function unusualAmounts(items: FoodItem[]): string[] {
  const out = items.flatMap((i) => i.kcal > MAX_ITEM ? [`${i.name || "One food"} (${i.qty}) is ${i.kcal.toLocaleString("en-US")} kcal.`]
    : i.protein > 150 || i.carbs > 400 || i.fat > 150 ? [`${i.name || "One food"} (${i.qty}) has a very large amount of protein, carbs or fat.`] : []);
  const total = items.reduce((n, i) => n + i.kcal, 0);
  if (!out.length && total > MAX_MEAL) out.push(`This meal is ${total.toLocaleString("en-US")} kcal in total.`);
  return out;
}

export const hasNegative = (items: FoodItem[]) => items.some((i) => [i.kcal, i.protein, i.carbs, i.fat].some((n) => !(n >= 0)));
