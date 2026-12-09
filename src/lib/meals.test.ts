import test from "node:test";
import assert from "node:assert/strict";
import { ALLERGENS, DIETS, parseFoodPrefs, type Allergen } from "./foodPrefs.ts";
import { allowedMeals, dishAllowed, DISHES, dishSwaps, INGREDIENTS, matchIngredients, MEALS, MEAL_SHARE, pickMeal, similarMeals, sizeMeal } from "./meals.ts";
import type { Diet, MealType } from "./types.ts";

const none = { allergies: [], avoid: [], regions: [], unavailable: [] };
const TYPES = Object.keys(MEAL_SHARE) as MealType[];
const ing = INGREDIENTS as Record<string, { kind: string; allergens: string[]; jain: boolean; n: number[] }>;
const partsOf = (ids: string[]) => ids.flatMap((d) => DISHES[d].parts.map(([p]) => p as string));

test("every meal, dish and swap refers to real things, and ids are unique", () => {
  assert.equal(new Set(MEALS.map((m) => m.id)).size, MEALS.length);
  for (const m of MEALS) for (const [d, n] of m.dishes) { assert.ok(DISHES[d], d); assert.ok(n > 0); }
  for (const [id, d] of Object.entries(DISHES)) {
    for (const [p, g] of d.parts) { assert.ok(ing[p], `${id}:${p}`); assert.ok(g > 0); }
    for (const a of d.alt) assert.ok(DISHES[a], `${id} -> ${a}`);
  }
});

test("ingredient calories agree with their macros", () => {
  for (const [id, { n: [k, p, c, f] }] of Object.entries(ing)) if (k > 60) assert.ok(Math.abs(4 * p + 4 * c + 9 * f - k) / k < 0.15, id);
});

test("every diet has choices for every meal, and nothing it shouldn't", () => {
  const bad: Record<Diet, (x: { kind: string; jain: boolean }) => boolean> = {
    omnivore: () => false, pescatarian: (x) => x.kind === "meat", eggetarian: (x) => ["meat", "fish"].includes(x.kind),
    vegetarian: (x) => ["meat", "fish", "egg"].includes(x.kind), vegan: (x) => x.kind !== "plant", jain: (x) => !x.jain || ["meat", "fish", "egg", "honey"].includes(x.kind),
  };
  for (const diet of DIETS) for (const type of TYPES) {
    const meals = allowedMeals(type, { diet, food: none });
    assert.ok(meals.length >= 3, `${diet} ${type} ${meals.length}`);
    for (const m of meals) assert.ok(!partsOf(m.dishes.map(([d]) => d)).some((p) => bad[diet](ing[p])), `${diet} ${m.id}`);
  }
});

test("no allergen is ever offered: in meals, similar meals or dish swaps", () => {
  for (const diet of DIETS) for (const a of Object.keys(ALLERGENS) as Allergen[]) {
    const who = { diet, food: { ...none, allergies: [a] } };
    const safe = (ids: string[]) => assert.ok(!partsOf(ids).some((p) => ing[p].allergens.includes(a)), `${diet} ${a} ${ids}`);
    for (const type of TYPES) for (let seed = 0; seed < 70; seed++) {
      const m = pickMeal(type, who, 500, seed);
      if (!m) continue;
      safe(m.portions.map((p) => p.dish));
      if (seed < 3) for (const s of similarMeals(type, who, 500, m)) { safe(s.portions.map((p) => p.dish)); assert.ok(!s.allergens.includes(a)); }
    }
    for (const d of Object.keys(DISHES)) for (const s of dishSwaps(d, who)) safe([s]);
  }
});

test("a saved swap stops being used once it is unsafe", () => {
  const meal = { meal: "palak_paneer-roti" };
  const veg = { diet: "vegetarian" as const, food: none };
  assert.equal(pickMeal("lunch", veg, 600, 0, meal)?.id, "palak_paneer-roti");
  assert.notEqual(pickMeal("lunch", { ...veg, food: { ...none, allergies: ["milk"] } }, 600, 0, meal)?.id, "palak_paneer-roti");
  assert.notEqual(pickMeal("lunch", veg, 600, 0, { ...meal, parts: { 0: "chicken_curry" } })?.portions[0].dish, "chicken_curry");
  assert.equal(pickMeal("lunch", veg, 600, 0, { ...meal, parts: { 0: "palak_tofu" } })?.portions[0].dish, "palak_tofu");
});

test("own words, in English or Hindi, remove matching foods", () => {
  assert.deepEqual(matchIngredients("Aloo"), ["potato"]);
  // Avoiding peanuts also avoids peanut butter.
  assert.deepEqual(matchIngredients("peanuts"), ["peanut", "peanut_butter"]);
  assert.deepEqual(matchIngredients("dragonfruit"), []);
  assert.equal(dishAllowed("poha", { diet: "omnivore", food: { ...none, avoid: ["moongphali"] } }), false);
  assert.equal(dishAllowed("poha", { diet: "omnivore", food: { ...none, unavailable: ["peas"] } }), false);
});

test("portions land near the goal and calories come from ingredients", () => {
  for (const type of TYPES) for (const kcal of [1500, 2000, 2600]) for (const m of allowedMeals(type, { diet: "omnivore", food: none })) {
    const p = sizeMeal(m, kcal * MEAL_SHARE[type]);
    assert.ok(p.kcal > 0 && p.kcal < kcal * MEAL_SHARE[type] * 1.6 + 60, `${m.id} ${p.kcal}`);
  }
  const two = sizeMeal(MEALS.find((m) => m.id === "boiled_egg")!, 140);
  assert.equal(two.portions[0].food.qty, "2 eggs"); assert.equal(two.kcal, 140);
});

test("food answers are checked", () => {
  assert.deepEqual(parseFoodPrefs(none), none);
  for (const x of [{ ...none, allergies: ["dust"] }, { ...none, avoid: [""] }, { allergies: [] }, { ...none, regions: ["Q"] }, null]) assert.equal(parseFoodPrefs(x), null);
});

test("with a protein goal, portions put protein first without going far over calories", () => {
  const who = { diet: "vegetarian" as const, food: none };
  for (const type of TYPES) for (const m of allowedMeals(type, who)) {
    const kcal = 3000 * MEAL_SHARE[type], protein = 150 * MEAL_SHARE[type];
    const plain = sizeMeal(m, kcal), firm = sizeMeal(m, kcal, {}, protein);
    // Less protein than plain is fine only once the protein goal is already met.
    assert.ok(firm.protein >= Math.min(plain.protein - 1, protein), `${m.id} ${firm.protein} < ${plain.protein}`);
    assert.ok(firm.kcal <= kcal * 1.35 + 60, `${m.id} ${firm.kcal}`);
  }
  for (let seed = 0; seed < 20; seed++) {
    const plain = pickMeal("lunch", who, 1000, seed)!, firm = pickMeal("lunch", who, 1000, seed, undefined, undefined, 48)!;
    assert.ok(firm.protein >= 25, `${firm.id} ${firm.protein}`);
    assert.ok(plain.kcal > 0);
  }
});

test("portions stay realistic", () => {
  for (const d of Object.values(DISHES)) if (d.unit === "katori") assert.ok(d.max <= 4, d.name);
});

test("the swap list offers every suitable meal, closest first", async () => {
  const { mealOptions } = await import("./meals.ts");
  const who = { diet: "vegetarian" as const, food: none };
  const current = pickMeal("lunch", who, 600, 0)!;
  const all = mealOptions("lunch", who, 600, current);
  assert.equal(all.length, allowedMeals("lunch", who).length - 1);
  assert.deepEqual(similarMeals("lunch", who, 600, current).map((m) => m.id), all.slice(0, 5).map((m) => m.id));
});

test("dish amounts are rounded to the step and kept in range", async () => {
  const { dishAmount } = await import("./meals.ts");
  assert.equal(dishAmount("roti", 2.4), 2);
  assert.equal(dishAmount("roti", 0), 1);
  assert.equal(dishAmount("roti", 50), 4);
  assert.equal(dishAmount("curd", 1.3), 1.5);
});

test("fit is perfect at the goals, and protein far over the goal counts against a meal", async () => {
  const { fitGap } = await import("./meals.ts");
  assert.equal(fitGap(500, 30, 500, 30), 0);
  assert.equal(fitGap(500, 36, 500, 30), 0, "up to 20% over on protein is fine");
  assert.ok(fitGap(500, 45, 500, 30) > 0, "50% over is not");
  assert.ok(fitGap(500, 20, 500, 30) > fitGap(500, 45, 500, 30), "a shortfall counts more than going over");
});

test("meals land near both goals when the goals can be met", () => {
  const who = { diet: "omnivore" as const, food: none };
  let inRange = 0;
  for (let seed = 0; seed < 20; seed++) {
    const m = pickMeal("lunch", who, 620, seed, undefined, undefined, 30)!;
    if (m.protein >= 27 && m.protein <= 38 && Math.abs(m.kcal - 620) / 620 <= 0.15) inRange++;
  }
  assert.ok(inRange >= 16, `${inRange} of 20 lunches near both goals`);
});
