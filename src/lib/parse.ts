import type { FoodItem } from "./types";
import { FOOD_KEYS, lookup } from "./foods";

const WORD_NUM: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5, couple: 2, few: 3,
};

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Offline parser: "two eggs, a slice of toast with butter and 150g chicken"
 * -> structured items using the built-in food table. Used when no AI key is set.
 */
export function parseMeal(text: string): FoodItem[] {
  const chunks = text.toLowerCase().replace(/[.!?]/g, "").split(/,|\band\b|\bwith\b|\bplus\b|\+|;/);
  const items: FoodItem[] = [];
  for (const raw of chunks) {
    const chunk = ` ${raw.trim()} `;
    const key = FOOD_KEYS.find((k) => new RegExp(`\\b${k}\\b`).test(chunk));
    if (!key) continue;
    const food = lookup(key)!;
    let mult = 1;
    const grams = chunk.match(/(\d+(?:\.\d+)?)\s*(g|grams?|gm)\b/);
    const num = chunk.match(/(\d+(?:\.\d+)?)/);
    const word = chunk.trim().split(/\s+/).find((w) => w in WORD_NUM);
    if (grams && food.grams) mult = parseFloat(grams[1]) / food.grams;
    else if (num) mult = parseFloat(num[1]);
    else if (word) mult = WORD_NUM[word];
    const qty = grams ? `${grams[1]} g` : mult === 1 ? food.unit : `${mult} × ${food.unit}`;
    items.push({
      name: key.replace(/\b\w/g, (c) => c.toUpperCase()),
      qty,
      kcal: Math.round(food.kcal * mult),
      protein: round1(food.protein * mult),
      carbs: round1(food.carbs * mult),
      fat: round1(food.fat * mult),
    });
  }
  return items;
}
