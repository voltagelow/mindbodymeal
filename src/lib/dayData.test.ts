import test from "node:test";
import assert from "node:assert/strict";
import { applyPatch, EMPTY_DAY, parseDay } from "./dayData.ts";
import { planEntryId, planItemOf, suggestedPlan } from "./dayPlan.ts";

const check = { status: "done" as const, title: "Oats", at: 1 };
const profile = { name: "A", sex: "female" as const, age: 30, heightCm: 165, weightKg: 60, goal: "maintain" as const, diet: "vegan" as const, activity: "light" as const };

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
  const plan = suggestedPlan(p, "2026-12-02");
  assert.deepEqual(plan, suggestedPlan(p, "2026-12-02"));
  assert.deepEqual(plan.items.slice(0, 4).map((i) => i.id), ["supp-empty-stomach-zinc", "meal-breakfast", "supp-with-meal-d3", "supp-with-meal-d3-2"]);
  assert.equal(new Set(plan.items.map((i) => i.id)).size, plan.items.length);
  assert.equal(suggestedPlan(profile, "2026-12-02").items.some((i) => i.kind === "supplement"), false);
});

test("plan entries link back to their item", () => {
  assert.equal(planItemOf(planEntryId("2026-12-02", "meal-lunch"), "2026-12-02"), "meal-lunch");
  assert.equal(planItemOf("abc", "2026-12-02"), null);
});
