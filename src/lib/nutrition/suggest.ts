// Suggests swaps and small add-ons that fill vitamin and mineral gaps in a day's plan,
// while keeping calories and protein where the plan already has them. Plain arithmetic: no AI.
import { allowedMeals, dishAllowed, dishFood, sizeMeal, type Eater, type PlannedMeal } from "../meals.ts";
import type { MealType } from "../types.ts";
import { addDish, mealAmounts, nutrientRows, type Amounts, type FromSupplements, type Row } from "./analyse.ts";
import type { NutrientKey } from "./nutrients.ts";

/** Food alone can't fix vitamin D: most of it comes from sunlight. */
const SKIP: NutrientKey[] = ["vitD"];

/** before and after: how close to the goal, where 1 is at the goal. For a limit, the share of the limit used. */
export interface Change { key: NutrientKey; name: string; limit: boolean; before: number; after: number }
/** gain: how much closer the gaps get, added up (1 = one nutrient from 0 to its full target). */
export interface SwapIdea { gain: number; meal: MealType; to: PlannedMeal; from: PlannedMeal; kcal: number; protein: number; changes: Change[] }
export interface AddIdea { gain: number; dish: string; n: number; name: string; qty: string; kcal: number; protein: number; changes: Change[] }

/**
 * The nutrients the plan is short of, or has too much of. Above a safe upper limit isn't one:
 * that is for the person and their doctor, not something a meal swap should chase.
 */
export const gapsOf = (rows: Row[]) => rows.filter((r) => (r.status === "low" || r.status === "improve" || r.status === "high") && !SKIP.includes(r.info.key));

/** 1 means at the goal. For a limit, going over lowers it, so cutting back counts as progress. */
const pct = (r: Row) => r.info.kind.type === "kcalShareMax"
  ? Math.min(1, (r.target || 1) / Math.max(r.amount, 1e-9))
  : Math.min(1, r.amount / (r.target || 1));

/** How much closer to target the gaps get, and what changes. Null if something that was fine stops being fine. */
function compare(before: Row[], after: Amounts, sex: "male" | "female", supp?: FromSupplements): { gain: number; changes: Change[] } | null {
  const now = nutrientRows(after, sex, supp);
  const by = new Map(now.map((r) => [r.info.key, r]));
  for (const r of before) {
    const n = by.get(r.info.key)!;
    if (r.status === "good" && n.status !== "good") return null;
    if (n.status === "over" && r.status !== "over") return null;
  }
  const gaps = gapsOf(before);
  // Closing a big gap (low, or over a limit) counts double.
  const weight = (r: Row) => (r.status === "improve" ? 1 : 2);
  const scored = gaps.map((r) => ({ r, n: by.get(r.info.key)!, gain: (pct(by.get(r.info.key)!) - pct(r)) * weight(r) }))
    .filter((c) => c.gain >= 0.05).sort((a, b) => b.gain - a.gain);
  const share = (x: Row) => (x.target ? x.amount / x.target : 0);
  const changes = scored.map(({ r, n }) => ({ key: r.info.key, name: r.info.name, limit: r.info.kind.type === "kcalShareMax", before: share(r), after: share(n) }));
  return { gain: scored.reduce((n, c) => n + c.gain, 0), changes };
}

/** keep: a swap must also pass this, such as "still has meat, fish or egg". */
export interface PlanMeal { type: MealType; planned: PlannedMeal; goalKcal: number; goalProtein?: number; locked: boolean; keep?: (dishes: string[]) => boolean }

/**
 * Up to `count` meal swaps that fill the most gaps. A swap must keep the meal's calories within 10%
 * (or 60 kcal) and must not lower its protein.
 */
export function swapIdeas(meals: PlanMeal[], who: Eater, sex: "male" | "female", supp?: FromSupplements, count = 2): SwapIdea[] {
  const all = meals.map((m) => m.planned);
  const before = nutrientRows(mealAmounts(all), sex, supp);
  if (!gapsOf(before).length) return [];
  const ideas: SwapIdea[] = [];
  for (const m of meals) {
    if (m.locked) continue;
    const others = all.filter((p) => p !== m.planned);
    const local = allowedMeals(m.type, who).filter((x) => x.id !== m.planned.id && !others.some((o) => o.id === x.id));
    let best: SwapIdea | null = null;
    for (const option of local) {
      const to = sizeMeal(option, m.goalKcal, {}, m.goalProtein);
      if (!closeEnough(to, m.planned, m.goalKcal) || to.protein < m.planned.protein) continue;
      const result = compare(before, mealAmounts([...others, to]), sex, supp);
      if (!result || result.gain < 0.15) continue;
      if (!best || result.gain > best.gain) {
        best = { meal: m.type, to, from: m.planned, kcal: to.kcal - m.planned.kcal, protein: to.protein - m.planned.protein, changes: result.changes, gain: result.gain };
      }
    }
    if (best) ideas.push(best);
  }
  return ideas.sort((a, b) => b.gain - a.gain).slice(0, count);
}

/** Small foods people add to a meal, in the amounts they'd add. */
const ADD_ONS: [dish: string, n: number][] = [
  ["curd", 1], ["chaas", 1], ["guava", 1], ["papaya", 1], ["banana", 1], ["sprout_chaat", 1], ["chana_roast", 0.5],
  ["almonds", 6], ["peanuts", 0.5], ["boiled_egg", 1], ["til_laddu", 1], ["salad", 1],
];

/** A swap must keep about the same calories, and must not move the meal further from its calorie goal. */
const closeEnough = (to: PlannedMeal, from: PlannedMeal, goalKcal: number) =>
  Math.abs(to.kcal - from.kcal) <= Math.max(60, from.kcal * 0.1)
  && Math.abs(to.kcal - goalKcal) <= Math.abs(from.kcal - goalKcal) + goalKcal * 0.02;

/** Up to `count` add-ons that fit in the calories the plan has left. */
export function addIdeas(meals: PlannedMeal[], who: Eater, sex: "male" | "female", kcalLeft: number, supp?: FromSupplements, count = 2): AddIdea[] {
  const before = nutrientRows(mealAmounts(meals), sex, supp);
  if (!gapsOf(before).length || kcalLeft < 40) return [];
  const ideas: AddIdea[] = [];
  for (const [dish, n] of ADD_ONS) {
    if (!dishAllowed(dish, who)) continue;
    const food = dishFood(dish, n);
    if (food.kcal > kcalLeft + 30) continue;
    const result = compare(before, addDish(mealAmounts(meals), dish, n), sex, supp);
    if (!result || result.gain < 0.1) continue;
    ideas.push({ dish, n, name: food.name, qty: food.qty, kcal: food.kcal, protein: food.protein, changes: result.changes, gain: result.gain });
  }
  return ideas.sort((a, b) => b.gain / Math.max(b.kcal, 50) - a.gain / Math.max(a.kcal, 50)).slice(0, count);
}

/**
 * Makes a day's plan better at vitamins and minerals. Each meal the person hasn't chosen themselves may be
 * replaced by one that fills more gaps, but only if it has at least as much protein and about the same calories.
 * The day's seed picks which third of the meal list is tried, so days stay varied.
 * Meals the person liked on the swipe deck stay, and meals they skipped aren't brought in.
 */
export function improvePlan(meals: PlanMeal[], who: Eater, sex: "male" | "female", seed: number, supp?: FromSupplements): PlannedMeal[] {
  const current = meals.map((m) => m.planned);
  const liked = new Set(who.food.liked ?? []), skipped = new Set(who.food.skipped ?? []);
  for (let pass = 0; pass < 2; pass++) {
    let changed = false;
    for (let i = 0; i < meals.length; i++) {
      const m = meals[i];
      if (m.locked || liked.has(current[i].id)) continue;
      const before = nutrientRows(mealAmounts(current), sex, supp);
      if (!gapsOf(before).length) return current;
      const others = current.filter((_, k) => k !== i);
      const options = allowedMeals(m.type, who).filter((x, k) => (k + seed + i) % 3 === 0 && x.id !== current[i].id && !skipped.has(x.id) && !others.some((o) => o.id === x.id)
        && (!m.keep || m.keep(x.dishes.map(([d]) => d))));
      let best: { to: PlannedMeal; gain: number } | null = null;
      for (const option of options) {
        const to = sizeMeal(option, m.goalKcal, {}, m.goalProtein);
        // Calories are compared with the meal first picked, so two rounds of changes can't add up to a big drift.
        if (to.protein < current[i].protein || !closeEnough(to, m.planned, m.goalKcal)) continue;
        const result = compare(before, mealAmounts([...others, to]), sex, supp);
        if (result && result.gain >= 0.1 && (!best || result.gain > best.gain)) best = { to, gain: result.gain };
      }
      if (best) { current[i] = best.to; changed = true; }
    }
    if (!changed) break;
  }
  return current;
}
