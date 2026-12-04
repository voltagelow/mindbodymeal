import test from "node:test";
import assert from "node:assert/strict";
import { pickMeal, type PlannedMeal } from "../meals.ts";
import type { MealType } from "../types.ts";
import { mealAmounts, nutrientRows } from "./analyse.ts";
import { addIdeas, gapsOf, improvePlan, swapIdeas, type PlanMeal } from "./suggest.ts";

const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
const TYPES: MealType[] = ["breakfast", "lunch", "snack", "dinner"];
const SHARE = { breakfast: 0.25, lunch: 0.32, snack: 0.1, dinner: 0.33 };

function day(diet: "vegan" | "vegetarian" | "omnivore", seed: number): PlanMeal[] {
  const who = { diet, food };
  const out: PlanMeal[] = [];
  for (const type of TYPES) {
    const goalKcal = 2000 * SHARE[type], goalProtein = 90 * SHARE[type];
    // Dinner is never the same as lunch, as in the real planner.
    const lunch = out.find((m) => m.type === "lunch")?.planned.id;
    out.push({ type, planned: pickMeal(type, who, goalKcal, seed + (type === "dinner" ? 3 : 0), undefined, type === "dinner" ? lunch : undefined, goalProtein)!, goalKcal, goalProtein, locked: false });
  }
  return out;
}
const good = (meals: PlannedMeal[], sex: "male" | "female") => nutrientRows(mealAmounts(meals), sex).filter((r) => r.status === "good").length;

test("the planner never loses protein, keeps calories close, and never hits fewer goals", () => {
  for (const diet of ["vegan", "vegetarian", "omnivore"] as const) for (let seed = 0; seed < 8; seed++) {
    const meals = day(diet, seed);
    const before = meals.map((m) => m.planned);
    const after = improvePlan(meals, { diet, food }, "female", seed);
    after.forEach((m, i) => {
      assert.ok(m.protein >= before[i].protein, `${diet} ${seed} ${TYPES[i]} protein`);
      assert.ok(Math.abs(m.kcal - before[i].kcal) <= Math.max(60, before[i].kcal * 0.1), `${diet} ${seed} ${TYPES[i]} kcal`);
      // Never further from the meal's calorie goal than before, give or take 2% of it.
      assert.ok(Math.abs(m.kcal - meals[i].goalKcal) <= Math.abs(before[i].kcal - meals[i].goalKcal) + meals[i].goalKcal * 0.02 + 1e-9);
    });
    assert.ok(good(after, "female") >= good(before, "female"), `${diet} ${seed}`);
    // The planner never brings in a meal the day already has.
    assert.ok(new Set(after.map((m) => m.id)).size >= new Set(before.map((m) => m.id)).size, "no new repeats");
  }
});

test("meals the person chose are never replaced", () => {
  const meals = day("vegetarian", 1).map((m) => ({ ...m, locked: true }));
  assert.deepEqual(improvePlan(meals, { diet: "vegetarian", food }, "male", 1).map((m) => m.id), meals.map((m) => m.planned.id));
  assert.deepEqual(swapIdeas(meals, { diet: "vegetarian", food }, "male"), []);
});

test("swap ideas help the gaps, keep protein, and suit the diet", () => {
  let seen = 0;
  for (let seed = 0; seed < 8; seed++) {
    const meals = day("vegan", seed);
    for (const s of swapIdeas(meals, { diet: "vegan", food }, "female")) {
      seen++;
      const from = meals.find((m) => m.type === s.meal)!.planned;
      assert.ok(s.to.protein >= from.protein);
      assert.ok(s.changes.length > 0 && s.changes.every((c) => c.limit ? c.after < c.before : c.after > c.before));
      assert.ok(!/paneer|curd|egg|chicken|milk/i.test(s.to.title), s.to.title);
    }
  }
  assert.ok(seen > 0, "some vegan days have a swap idea");
});

test("add-on ideas fit the calories left, and there are none without room", () => {
  const meals = day("vegetarian", 2).map((m) => m.planned);
  for (const a of addIdeas(meals, { diet: "vegetarian", food }, "male", 150)) assert.ok(a.kcal <= 180);
  assert.deepEqual(addIdeas(meals, { diet: "vegetarian", food }, "male", 20), []);
});

test("vitamin D isn't chased with food, but too much saturated fat is", () => {
  const rows = nutrientRows(mealAmounts(day("omnivore", 0).map((m) => m.planned)), "male");
  assert.ok(!gapsOf(rows).some((r) => r.info.key === "vitD"));
  const fake = rows.map((r) => (r.info.key === "satFat" ? { ...r, status: "high" as const } : r));
  assert.ok(gapsOf(fake).some((r) => r.info.key === "satFat"));
});
