// Foods a person makes themselves. Pure helpers, so they can be tested.
import type { Macros, MyFood } from "./types";

export const MAX_MY_FOODS = 40;
export const MAX_PARTS = 25;
export const MY_UNITS = ["serving", "katori", "plate", "bowl", "glass", "piece", "slice", "cup", "bar", "scoop", "packet"] as const;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const inRange = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;

/** Limits for one unit of a food from a label. */
const LABEL: Record<keyof Macros, number> = { kcal: 3000, protein: 300, carbs: 500, fat: 300 };

/** A new id: "my_" and 6 letters. */
export function newMyFoodId(taken: string[], random = Math.random): string {
  for (;;) {
    const id = `my_${Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.floor(random() * 26))).join("")}`;
    if (!taken.includes(id)) return id;
  }
}

/** The same foods, in a shape the cloud database can store: it doesn't allow a list inside a list. */
export function myFoodsForCloud(foods: MyFood[]) {
  return foods.map(({ parts, ...f }) => (parts ? { ...f, parts: parts.map(([id, g]) => ({ id, g })) } : f));
}

/**
 * Checks a saved food. A recipe's ingredient ids are only checked for shape here;
 * ones we no longer have are skipped when the food is used.
 */
export function parseMyFood(v: unknown): MyFood | null {
  if (!isRecord(v) || typeof v.id !== "string" || !/^my_[a-z]{1,20}$/.test(v.id)
    || typeof v.name !== "string" || !v.name.trim() || v.name.length > 60
    || typeof v.unit !== "string" || !(MY_UNITS as readonly string[]).includes(v.unit)) return null;
  const out: MyFood = { id: v.id, name: v.name.trim(), unit: v.unit };
  if (v.parts !== undefined) {
    if (!Array.isArray(v.parts) || v.parts.length < 1 || v.parts.length > MAX_PARTS) return null;
    // In the app a part is [id, grams]. The cloud can't store a list inside a list, so there it's { id, g }.
    const parts = v.parts.map((p): unknown[] => (Array.isArray(p) ? p : isRecord(p) ? [p.id, p.g] : []));
    if (!parts.every((p) => p.length === 2 && typeof p[0] === "string" && /^[a-z_]{1,30}$/.test(p[0]) && inRange(p[1], 0.1, 2000))) return null;
    out.parts = parts.map(([id, g]) => [id as string, g as number]);
  }
  if (v.label !== undefined) {
    if (!isRecord(v.label) || !(Object.keys(LABEL) as (keyof Macros)[]).every((k) => inRange((v.label as Record<string, unknown>)[k], 0, LABEL[k]))) return null;
    const l = v.label as unknown as Macros;
    out.label = { kcal: l.kcal, protein: l.protein, carbs: l.carbs, fat: l.fat };
  }
  // Exactly one of the two.
  if (!out.parts === !out.label) return null;
  return out;
}
