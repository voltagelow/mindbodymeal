import test from "node:test";
import assert from "node:assert/strict";
import { dueOn, howOften, labelUnits, parseSupplement, supplementNutrients } from "./supplements.ts";
import { emptyAmounts, addIngredient, nutrientRows } from "./nutrition/analyse.ts";
import { gapsOf } from "./nutrition/suggest.ts";
import { takenSupplements, todayItems } from "./dayPlan.ts";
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
  const multiId = todayItems(profile, day).find((i) => i.title === "Multi")!.id;
  const days: Record<string, DayRecord> = { [day]: { checks: { [multiId]: { status: "done", title: "Multi", at: 1 } }, activities: {} } };
  assert.deepEqual(takenSupplements(profile, days, [day], day).amount, { iron: 18, vitD: 10, zinc: 10 });
  assert.deepEqual(takenSupplements(profile, {}, [day], day).amount, {});
  // Taken on one of two counted days: half of it a day, on average.
  const avg = takenSupplements(profile, days, [day, "2026-11-30"], day);
  assert.equal(avg.amount.iron, 9);
  assert.deepEqual(avg.sources?.vitD, ["Multi"]);
});

const weekly: Supplement = { name: "D3 60K", timing: "morning", dose: { count: 1, unit: "sachet" }, nutrients: { vitD: 1500 }, every: "week", on: 0 };

test("weekly and monthly supplements: saved, shown on their day only, and spread over the days between", () => {
  assert.equal(parseSupplement(weekly)?.every, "week");
  assert.equal(parseSupplement({ ...weekly, on: 7 }), null);
  assert.equal(parseSupplement({ ...weekly, every: "month", on: 29 }), null);
  assert.equal(parseSupplement({ ...weekly, every: "month", on: 1 })?.on, 1);
  assert.equal(parseSupplement({ ...weekly, every: "year" }), null);
  assert.equal(parseSupplement({ ...weekly, every: undefined }), null);
  assert.equal(howOften(weekly), "Every Sunday");
  // 6 December 2026 is a Sunday.
  assert.ok(dueOn(weekly, "2026-12-06"));
  assert.ok(!dueOn(weekly, "2026-12-07"));
  assert.ok(dueOn({ ...weekly, every: "month", on: 7 }, "2026-12-07"));
  // 60,000 IU a week is about 8,600 IU (214 µg) a day.
  assert.ok(Math.abs(supplementNutrients([weekly]).amount.vitD! - 1500 / 7) < 1e-9);
  assert.ok(Math.abs(supplementNutrients([{ ...weekly, every: "month", on: 1 }]).amount.vitD! - 50) < 1e-9);

  const profile: Profile = { name: "A", sex: "female", age: 30, heightCm: 165, weightKg: 60, goal: "maintain", diet: "vegetarian", activity: "light", supplements: [weekly] };
  const on = todayItems(profile, "2026-12-06").filter((i) => i.kind === "supplement");
  assert.equal(on.length, 1);
  assert.match(on[0].detail, /Every Sunday/);
  assert.equal(todayItems(profile, "2026-12-07").filter((i) => i.kind === "supplement").length, 0);

  // Ticked on Sunday: it counts for the whole week after, as a daily average, even on days it isn't counted.
  const days: Record<string, DayRecord> = { "2026-12-06": { checks: { [on[0].id]: { status: "done", title: "D3 60K", at: 1 } }, activities: {} } };
  assert.ok(Math.abs(takenSupplements(profile, days, ["2026-12-09"], "2026-12-09").amount.vitD! - 1500 / 7) < 1e-9);
  assert.deepEqual(takenSupplements(profile, days, ["2026-12-14"], "2026-12-14").amount, {});
});
