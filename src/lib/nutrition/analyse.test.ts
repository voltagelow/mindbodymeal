import test from "node:test";
import assert from "node:assert/strict";
import { DISHES, INGREDIENTS, pickMeal, type IngredientId } from "../meals.ts";
import { INGREDIENT_SOURCES } from "./ingredientNutrients.ts";
import { NUTRIENTS, statusOf } from "./nutrients.ts";
import { addDish, addIngredient, averageAmounts, emptyAmounts, MIN_MEASURED, nutrientRows, richFoods, unmeasuredFoods } from "./analyse.ts";

const none = { allergies: [], avoid: [], regions: [], unavailable: [] };

test("every ingredient has a source entry, and every match except 'missing' names a USDA food", () => {
  for (const id of Object.keys(INGREDIENTS) as IngredientId[]) {
    const s = INGREDIENT_SOURCES[id];
    assert.ok(s, id);
    if (s.match === "missing") { assert.equal(s.per100g, undefined, id); assert.ok(s.note, id); }
    else { assert.ok(s.fdcId && s.usdaName && s.per100g, id); }
    if (s.match === "similar") assert.ok(s.note, `${id} needs a note saying what stands in`);
  }
});

test("each USDA match is close to the app's own calories, which catches a wrong match", () => {
  for (const id of Object.keys(INGREDIENTS) as IngredientId[]) {
    const kcal = INGREDIENT_SOURCES[id].per100g?.kcal;
    if (kcal === undefined) continue;
    const app = INGREDIENTS[id].n[0];
    // Meat cuts and fruit vary, but a match that is far off is the wrong food (e.g. cooked instead of raw).
    assert.ok(Math.abs(kcal - app) / app < 0.4, `${id}: USDA ${kcal} vs app ${app}`);
  }
});

test("values come straight from USDA: spot checks against the source", () => {
  // Spinach, raw (fdc 168462): iron 2.71 mg, calcium 99 mg, folate 194 µg DFE per 100 g.
  assert.equal(INGREDIENT_SOURCES.spinach.per100g?.iron, 2.71);
  assert.equal(INGREDIENT_SOURCES.spinach.per100g?.calcium, 99);
  // Egg, whole, raw (171287): B12 0.89 µg.
  assert.equal(INGREDIENT_SOURCES.egg.per100g?.vitB12, 0.89);
  // A value USDA doesn't give stays missing, not zero: raw shrimp (175179) has no B12 value.
  assert.equal(INGREDIENT_SOURCES.prawn.per100g?.vitB12, undefined);
});

test("amounts add up from ingredient weights", () => {
  const a = addIngredient(emptyAmounts(), "spinach", 200);
  assert.equal(a.grams, 200);
  assert.ok(Math.abs(a.amount.iron! - 5.42) < 1e-9);
  assert.equal(a.measured.iron, 200);
  const dal = addDish(emptyAmounts(), "dal", 2);
  assert.equal(dal.grams, DISHES.dal.parts.reduce((n, [, g]) => n + g * 2, 0));
});

test("food with no data lowers what was measured, and too little data gives no result", () => {
  const a = addIngredient(addIngredient(emptyAmounts(), "ragi", 100), "spinach", 100);
  assert.equal(a.measured.iron, 100);
  const iron = nutrientRows(a, "female").find((r) => r.info.key === "iron")!;
  assert.equal(iron.measured, 0.5);
  assert.ok(iron.measured < MIN_MEASURED);
  assert.equal(iron.status, "unknown");
});

test("status follows NIN: below EAR is low, between EAR and RDA could improve, at RDA on target", () => {
  const iron = NUTRIENTS.find((n) => n.key === "iron")!;
  assert.equal(statusOf(iron, 10, "male", 2000), "low");
  assert.equal(statusOf(iron, 11, "male", 2000), "improve");
  assert.equal(statusOf(iron, 19, "male", 2000), "good");
  assert.equal(statusOf(iron, 19, "female", 2000), "improve");
  const sat = NUTRIENTS.find((n) => n.key === "satFat")!;
  assert.equal(statusOf(sat, 22, "male", 2000), "good");
  assert.equal(statusOf(sat, 23, "male", 2000), "high");
});

test("problems are listed first", () => {
  const a = addIngredient(emptyAmounts(), "spinach", 300);
  const rows = nutrientRows(a, "male");
  const order = rows.map((r) => r.status);
  const rank = { low: 0, high: 1, improve: 2, unknown: 3, good: 4 };
  assert.deepEqual(order, [...order].sort((x, y) => rank[x] - rank[y]));
});

test("a week's average is the mean of its days", () => {
  const avg = averageAmounts([addIngredient(emptyAmounts(), "spinach", 100), addIngredient(emptyAmounts(), "spinach", 300)]);
  assert.equal(avg.grams, 200);
  assert.ok(Math.abs(avg.amount.iron! - 5.42) < 1e-9);
});

test("food ideas suit the person's diet and allergies", () => {
  const vegan = richFoods("calcium", { diet: "vegan", food: none }, 10);
  assert.ok(vegan.length > 0);
  for (const f of vegan) assert.ok(!["Paneer", "Curd", "Milk"].includes(f.name), f.name);
  const noSesame = richFoods("calcium", { diet: "vegetarian", food: { ...none, allergies: ["sesame"] } }, 10);
  assert.ok(!noSesame.some((f) => f.name === "Sesame"));
  // Ideas only use foods with exact data.
  assert.ok(!richFoods("calcium", { diet: "vegetarian", food: none }, 50).some((f) => f.name === "Paneer"));
});

test("a real planned meal names its foods with no data", () => {
  const who = { diet: "vegetarian" as const, food: none };
  const meal = pickMeal("breakfast", who, 500, 0, { meal: "poha-guava" })!;
  assert.deepEqual(unmeasuredFoods([meal]), ["Poha"]);
});
