import test from "node:test";
import assert from "node:assert/strict";
import { labelUnits, parseSupplement, supplementNutrients } from "./supplements.ts";
import { emptyAmounts, addIngredient, nutrientRows } from "./nutrition/analyse.ts";
import { gapsOf } from "./nutrition/suggest.ts";
import { averageSupplements, takenSupplements, todayItems } from "./dayPlan.ts";
import type { DayRecord, Profile, Supplement } from "./types.ts";

const multi: Supplement = { name: "Multi", timing: "morning", dose: { count: 1, unit: "tablet" }, nutrients: { iron: 18, vitD: 10, zinc: 10 } };
const d3: Supplement = { name: "Vitamin D3", timing: "with-meal", dose: { count: 2, unit: "capsule" }, nutrients: { vitD: 25 } };

test("a supplement keeps the vitamins and minerals from its label, and odd ones are refused", () => {
  assert.deepEqual(parseSupplement(multi)?.nutrients, { iron: 18, vitD: 10, zinc: 10 });
  assert.equal(parseSupplement({ ...multi, nutrients: { satFat: 1 } }), null);
  assert.equal(parseSupplement({ ...multi, nutrients: { iron: -1 } }), null);
  assert.equal(parseSupplement({ ...multi, nutrients: { made_up: 1 } }), null);
  assert.equal(parseSupplement({ ...multi, nutrients: {} })?.nutrients, undefined);
});

test("supplement amounts add up by how many and how often, and list each source", () => {
  const twice = { ...d3, timings: ["with-meal", "evening"] as Supplement["timings"] };
  const s = supplementNutrients([multi, twice, { ...multi, name: "Paused", paused: true }]);
  assert.equal(s.amount.vitD, 10 + 25 * 2 * 2);
  assert.equal(s.amount.iron, 18);
  assert.deepEqual(s.sources.vitD, ["Multi", "Vitamin D3"]);
  assert.equal(supplementNutrients().amount.iron, undefined);
});

test("label units turn into ours: 40 IU is 1 µg of vitamin D, folic acid counts 1.7 times", () => {
  const iu = labelUnits("vitD").find((u) => u.unit === "IU")!;
  assert.equal(1000 * iu.factor, 25);
  assert.equal(labelUnits("folate").find((u) => u.unit === "µg folic acid")!.factor, 1.7);
  assert.deepEqual(labelUnits("zinc"), [{ unit: "mg", factor: 1 }]);
});

test("rows show food and supplements apart, and supplements can fill a gap", () => {
  const food = addIngredient(emptyAmounts(), "rice", 300);
  const without = nutrientRows(food, "male").find((r) => r.info.key === "zinc")!;
  const withSupp = nutrientRows(food, "male", { amount: { zinc: 20 }, sources: { zinc: ["Zinc"] } }).find((r) => r.info.key === "zinc")!;
  assert.equal(withSupp.food, without.amount);
  assert.equal(withSupp.supplement, 20);
  assert.equal(withSupp.amount, without.amount + 20);
  assert.equal(withSupp.status, "good");
  assert.deepEqual(withSupp.sources, ["Zinc"]);
  // A gap supplements fill isn't chased with food.
  assert.ok(!gapsOf(nutrientRows(food, "male", { amount: { zinc: 20 } })).some((r) => r.info.key === "zinc"));
});

test("going over a safe upper limit is flagged, and never chased as a gap", () => {
  const food = addIngredient(emptyAmounts(), "rice", 300);
  const rows = nutrientRows(food, "male", { amount: { zinc: 50, vitD: 150 } });
  for (const key of ["zinc", "vitD"]) assert.equal(rows.find((r) => r.info.key === key)!.status, "over");
  assert.equal(rows[0].status, "over");
  assert.ok(!gapsOf(rows).some((r) => r.status === "over"));
  // Food alone is never flagged: the limits are about supplements, and food numbers are estimates.
  const dairy = addIngredient(emptyAmounts(), "milk", 3000);
  assert.notEqual(nutrientRows(dairy, "male").find((r) => r.info.key === "calcium")!.status, "over");
  assert.equal(nutrientRows(dairy, "male", { amount: { calcium: 500 } }).find((r) => r.info.key === "calcium")!.status, "over");
  // Folate's limit is for supplements alone: lots of folate from food is fine.
  const greens = addIngredient(emptyAmounts(), "spinach", 900);
  assert.notEqual(nutrientRows(greens, "male").find((r) => r.info.key === "folate")!.status, "over");
  assert.equal(nutrientRows(greens, "male", { amount: { folate: 1100 } }).find((r) => r.info.key === "folate")!.status, "over");
});

test("what was eaten counts only supplements ticked as taken", () => {
  const profile: Profile = { name: "A", sex: "female", age: 30, heightCm: 165, weightKg: 60, goal: "maintain", diet: "vegetarian", activity: "light", supplements: [multi, d3] };
  const day = "2026-12-01";
  const items = todayItems(profile, day).filter((i) => i.kind === "supplement");
  const multiId = items.find((i) => i.title === "Multi")!.id;
  const record: DayRecord = { checks: { [multiId]: { status: "done", title: "Multi", at: 1 } }, activities: {} };
  const taken = takenSupplements(profile, day, record);
  assert.deepEqual(taken.amount, { iron: 18, vitD: 10, zinc: 10 });
  assert.deepEqual(takenSupplements(profile, day).amount, {});
  const avg = averageSupplements([taken, { amount: {} }]);
  assert.equal(avg.amount.iron, 9);
  assert.deepEqual(avg.sources?.vitD, ["Multi"]);
});
