import type { Diet, FoodPrefs } from "./types";

export const DIET_LABELS: Record<Diet, string> = {
  vegetarian: "Vegetarian (no eggs)", eggetarian: "Vegetarian with eggs", omnivore: "Everything",
  pescatarian: "Fish, eggs and vegetarian", vegan: "Vegan", jain: "Jain",
};
export const DIETS = Object.keys(DIET_LABELS) as Diet[];
export const ALLERGENS = {
  milk: "Milk", gluten: "Wheat / gluten", peanut: "Peanuts", nuts: "Tree nuts", soy: "Soy", sesame: "Sesame",
  mustard: "Mustard", coconut: "Coconut", egg: "Eggs", fish: "Fish", shellfish: "Prawns / shellfish",
} as const;
export type Allergen = keyof typeof ALLERGENS;
export const REGIONS = { N: "North Indian", S: "South Indian", W: "West Indian", E: "East Indian" } as const;
export type Region = keyof typeof REGIONS;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const list = (v: unknown, max: number, ok: (x: string) => boolean): string[] | null =>
  Array.isArray(v) && v.length <= max && v.every((x) => typeof x === "string" && ok(x)) ? [...new Set(v as string[])] : null;

export function parseFoodPrefs(v: unknown): FoodPrefs | null {
  if (!isRecord(v)) return null;
  const allergies = list(v.allergies, 11, (x) => Object.hasOwn(ALLERGENS, x));
  const avoid = list(v.avoid, 20, (x) => x.trim().length > 0 && x.length <= 40);
  const regions = list(v.regions, 4, (x) => Object.hasOwn(REGIONS, x));
  const unavailable = list(v.unavailable, 60, (x) => /^[a-z_]{1,30}$/.test(x));
  if (!allergies || !avoid || !regions || !unavailable) return null;
  const prefs: FoodPrefs = { allergies, avoid, regions, unavailable };
  // Meal ids from the swipe deck. Optional, so older saved profiles still load.
  const mealIds = (x: unknown) => list(x, 80, (id) => /^[a-z0-9_-]{1,120}$/.test(id));
  for (const key of ["liked", "skipped"] as const) {
    if (v[key] === undefined) continue;
    const ids = mealIds(v[key]);
    if (!ids) return null;
    if (ids.length) prefs[key] = ids;
  }
  return prefs;
}
