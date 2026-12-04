import test from "node:test";
import assert from "node:assert/strict";
import { DISHES, INGREDIENTS, pickMeal, type IngredientId } from "../meals.ts";
import { INGREDIENT_SOURCES } from "./ingredientNutrients.ts";
import { NUTRIENTS, statusOf } from "./nutrients.ts";
import { addDish, addIngredient, averageAmounts, emptyAmounts, MIN_MEASURED, foodsWithoutRecipe, itemAmounts, loggedDays, nutrientRows, partsOf, richFoods, unmeasuredFoods } from "./analyse.ts";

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
  const rank = { over: 0, low: 1, high: 2, improve: 3, unknown: 4, good: 5 };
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
  assert.deepEqual(unmeasuredFoods(partsOf([meal])), ["Poha"]);
});

test("logged foods keep their recipe, scaled like the calories", async () => {
  const { readMeal } = await import("../parse.ts");
  const { items } = readMeal("2 roti, 1 katori dal and 3 eggs");
  const by = (n: string) => items.find((i) => i.name.toLowerCase().includes(n))!;
  assert.deepEqual([by("roti").ref, by("roti").refAmount], ["d:roti", 2]);
  assert.deepEqual([by("dal").ref, by("dal").refAmount], ["d:dal", 1]);
  assert.deepEqual([by("egg").ref, by("egg").refAmount], ["i:egg", 150]);
  // A food we have no recipe for has no link.
  assert.equal(readMeal("1 slice pizza").items[0].ref, undefined);
});

test("changing the amount scales the recipe too", async () => {
  const { stepItem } = await import("../portions.ts");
  const two = stepItem({ name: "Roti", qty: "2 pieces", kcal: 200, protein: 6, carbs: 40, fat: 1, ref: "d:roti", refAmount: 2 }, 1);
  assert.equal(two.qty, "3 pieces");
  assert.equal(two.refAmount, 3);
});

test("saved meals keep a good recipe link and drop a bad one", async () => {
  const { parseEntry } = await import("../recordData.ts");
  const base = { day: "2026-12-04", time: 1, meal: "lunch", text: "x" };
  const food = { name: "Roti", qty: "2 pieces", kcal: 200, protein: 6, carbs: 40, fat: 1 };
  assert.equal(parseEntry("a", { ...base, items: [{ ...food, ref: "d:roti", refAmount: 2 }] })?.entry.items[0].ref, "d:roti");
  const bad = parseEntry("a", { ...base, items: [{ ...food, ref: "<script>", refAmount: 2 }] });
  assert.ok(bad, "a bad link doesn't reject the meal");
  assert.equal(bad.entry.items[0].ref, undefined);
  assert.equal(parseEntry("a", { ...base, items: [{ ...food, ref: "d:roti", refAmount: -1 }] })?.entry.items[0].ref, undefined);
});

test("food with no recipe counts only for calories, and lowers what was measured", () => {
  const known = { name: "Spinach", qty: "200 g", kcal: 50, protein: 4, carbs: 4, fat: 1, ref: "i:spinach", refAmount: 200 };
  const pizza = { name: "Pizza", qty: "1 slice", kcal: 50, protein: 2, carbs: 6, fat: 2 };
  const a = itemAmounts([known, pizza]);
  assert.equal(a.otherKcal, 50);
  assert.ok(Math.abs(a.amount.iron! - 5.42) < 1e-9);
  // Half the calories have no recipe, so only about half was measured.
  const iron = nutrientRows(a, "male").find((r) => r.info.key === "iron")!;
  assert.equal(iron.measured, 0.5);
  assert.equal(iron.status, "unknown");
  assert.deepEqual(foodsWithoutRecipe([known, pizza]), ["Pizza"]);
  // An unknown recipe id is treated like no recipe.
  assert.equal(itemAmounts([{ ...known, ref: "d:nothing" }]).otherKcal, 50);
});

test("only days with at least half the calories logged are used", () => {
  const food = (kcal: number) => [{ items: [{ name: "x", qty: "1", kcal, protein: 0, carbs: 0, fat: 0 }] }];
  const logs = { "2026-12-04": food(1500), "2026-12-03": food(400), "2026-12-01": food(1000) };
  const r = loggedDays(logs, ["2026-12-04", "2026-12-03", "2026-12-02", "2026-12-01"], 2000);
  assert.deepEqual(r.used, ["2026-12-04", "2026-12-01"]);
  assert.deepEqual(r.skipped, ["2026-12-03"]);
});

test("a normal Indian gym day typed in plain words counts for vitamins and minerals", async () => {
  const { readMeal } = await import("../parse.ts");
  const day = ["oats with milk, 1 scoop whey protein, 1 banana and 3 boiled eggs", "1 cup rice, 1 katori dal, 150g chicken curry and a bowl of curd",
    "avocado toast and an apple", "3 chapati, fish curry and mixed vegetables"].flatMap((t) => readMeal(t).items);
  assert.ok(day.some((i) => i.name.toLowerCase().includes("mixed")), "mixed vegetables is recognised");
  const a = itemAmounts(day);
  assert.ok(a.kcal / (a.kcal + a.otherKcal) > 0.95, "nearly all of it is measured");
  assert.ok(!nutrientRows(a, "male").some((r) => r.status === "unknown"));
});
