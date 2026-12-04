import test from "node:test";
import assert from "node:assert/strict";
import type { Profile } from "./types.ts";
import { applyPatch, EMPTY_DAY, parseDay, withSupplements } from "./dayData.ts";
import { matchChecks, planAccess, proteinGap, planEntryId, planItemOf, suggestedPlan, todayItems } from "./dayPlan.ts";

const check = { status: "done" as const, title: "Oats", at: 1 };
const profile = { name: "A", sex: "female" as const, age: 30, heightCm: 165, weightKg: 60, goal: "maintain" as const, diet: "vegan" as const, activity: "light" as const, food: { allergies: [], avoid: [], regions: [], unavailable: [] } };

test("patches add and remove without touching other values", () => {
  const a = applyPatch(EMPTY_DAY, { checks: { x: check, y: check }, mood: 4 });
  const b = applyPatch(a, { checks: { x: null }, mood: null, weightKg: 60 });
  assert.deepEqual(b, { checks: { y: check }, activities: {}, weightKg: 60 });
  assert.deepEqual(EMPTY_DAY, { checks: {}, activities: {} });
});

test("parseDay rejects bad values", () => {
  assert.ok(parseDay("2026-12-02", { checks: { x: check }, mood: 5 }));
  for (const bad of [{ mood: 6 }, { weightKg: 5 }, { sleepHours: 25 }, { note: "x".repeat(501) }, { checks: { x: { ...check, status: "eaten" } } }, { activities: { a: { name: "", minutes: 5, at: 1 } } }])
    assert.equal(parseDay("2026-12-02", bad), null);
});

test("the plan is stable for a day and puts supplements in order", () => {
  const p = { ...profile, supplements: [{ name: "Zinc", timing: "empty-stomach" as const }, { name: "D3", timing: "with-meal" as const }, { name: "D3", timing: "with-meal" as const }] };
  const items = todayItems(p, "2026-12-02");
  assert.deepEqual(items, todayItems(p, "2026-12-02"));
  assert.deepEqual(suggestedPlan(p, "2026-12-02"), suggestedPlan(profile, "2026-12-02"));
  assert.deepEqual(items.slice(0, 4).map((i) => i.id), ["supp-zinc_1", "meal-breakfast", "supp-d3_1", "supp-d3-2_1"]);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  assert.equal(suggestedPlan(p, "2026-12-02").items.some((i) => i.kind === "supplement"), false);
});

test("changing a supplement's time moves it but keeps its id", () => {
  const p = { ...profile, supplements: [{ name: "Zinc", timing: "morning" as const, timings: ["morning" as const, "evening" as const] }] };
  const moved = { ...profile, supplements: [{ name: "Zinc", timing: "bedtime" as const, timings: ["bedtime" as const, "evening" as const] }] };
  const ids = (x: Parameters<typeof todayItems>[0]) => todayItems(x, "2026-12-02").filter((i) => i.kind === "supplement").map((i) => i.id).sort();
  assert.deepEqual(ids(moved), ids(p));
});

test("only a self plan can be changed by the client", () => {
  assert.equal(planAccess(suggestedPlan(profile, "2026-12-02").source).canChange, true);
  assert.equal(planAccess("coach").canChange, false);
  assert.match(planAccess("coach").label, /Coach plan · Locked/);
});

test("swaps change only that meal, and a bad one is refused", () => {
  const before = suggestedPlan(profile, "2026-12-02");
  const rec = { ...EMPTY_DAY, swaps: { lunch: { meal: "khichdi-lauki" } } };
  const after = suggestedPlan(profile, "2026-12-02", rec);
  assert.equal(after.items.find((i) => i.meal === "lunch")?.planned?.id, "khichdi-lauki");
  assert.deepEqual(after.items.find((i) => i.meal === "breakfast"), before.items.find((i) => i.meal === "breakfast"));
  assert.equal(suggestedPlan({ ...profile, food: undefined }, "2026-12-02").items.some((i) => i.kind === "meal"), false);
  assert.ok(parseDay("2026-12-02", rec));
  assert.equal(parseDay("2026-12-02", { swaps: { brunch: { meal: "x" } } }), null);
});

test("an old supplement mark is matched by name, and only removed ones are left over", () => {
  const items = todayItems({ ...profile, supplements: [{ name: "Collagen", timing: "morning" as const }] }, "2026-12-02");
  const old = { status: "done" as const, title: "Collagen", at: 1 };
  const gone = { status: "done" as const, title: "Iron", at: 1 };
  const r = matchChecks(items, { "supp-unsure-collagen": old, "supp-iron_1": gone });
  assert.deepEqual(r.byItem, { "supp-collagen_1": { id: "supp-unsure-collagen", check: old } });
  assert.deepEqual(r.left, [["supp-iron_1", gone]]);
  const both = matchChecks(items, { "supp-unsure-collagen": old, "supp-collagen_1": old });
  assert.equal(both.byItem["supp-collagen_1"].id, "supp-collagen_1"); assert.deepEqual(both.left, []);
});

test("plan entries link back to their item", () => {
  assert.equal(planItemOf(planEntryId("2026-12-02", "meal-lunch"), "2026-12-02"), "meal-lunch");
  assert.equal(planItemOf("abc", "2026-12-02"), null);
});

test("only done protein supplements count towards the day", () => {
  const c = { title: "Whey", at: 1, protein: 24, kcal: 120 };
  const rec = parseDay("2026-12-02", { checks: { a: { ...c, status: "done" }, b: { ...c, status: "skipped" } } })!;
  assert.deepEqual(withSupplements({ kcal: 500, protein: 20, carbs: 1 }, rec), { kcal: 620, protein: 44, carbs: 1 });
});

test("the plan counts supplement calories and shows a protein gap with suitable ideas", () => {
  const base: Profile = { name: "A", sex: "male", age: 28, heightCm: 178, weightKg: 75, goal: "lose", diet: "vegan", activity: "active", food: { allergies: ["soy"], avoid: [], regions: [], unavailable: [] } };
  const pea = { name: "Pea protein", timing: "morning" as const, dose: { count: 1, unit: "scoop" }, proteinG: 24, kcal: 120 };
  const meals = (p: Profile) => todayItems(p, "2026-11-03").filter((i) => i.meal).reduce((n, i) => n + (i.kcal ?? 0), 0);
  assert.ok(meals({ ...base, supplements: [pea] }) < meals(base), "supplement calories come off the meals");
  const items = todayItems(base, "2026-11-03");
  const gap = proteinGap(base, items);
  assert.ok(gap && gap.short > 0);
  for (const f of gap.ideas) assert.ok(!/soya|tofu|curd|paneer|egg/i.test(f.name) && f.protein >= 8, f.name);
  const soyOk = { ...base, food: { ...base.food!, allergies: [] } };
  const ideas = proteinGap(soyOk, todayItems(soyOk, "2026-11-03"))?.ideas ?? [];
  assert.ok(ideas.some((f) => /soya|tofu/i.test(f.name)), "a vegan who can eat soy is offered soya or tofu");
  assert.equal(proteinGap({ ...base, food: undefined }, items), null);
});
