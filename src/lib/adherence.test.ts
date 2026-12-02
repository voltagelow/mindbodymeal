import test from "node:test";
import assert from "node:assert/strict";
import { doneRate, planTotals } from "./adherence.ts";

const profile = { name: "A", sex: "female" as const, age: 30, heightCm: 165, weightKg: 60, goal: "maintain" as const, diet: "vegan" as const, activity: "light" as const, food: { allergies: [], avoid: [], regions: [], unavailable: [] } };
const c = (status: "done" | "changed" | "skipped") => ({ status, title: "x", at: 1 });
const days = ["2026-12-01", "2026-12-02", "2026-12-03"];

test("own supplements don't count towards the plan", () => {
  const p = { ...profile, supplements: [{ name: "Zinc", timing: "morning" as const }] };
  assert.deepEqual(planTotals(p, { "2026-12-01": { checks: { "supp-morning-zinc": c("done") }, activities: {} } }, days), []);
});

test("days before the first mark aren't counted as missed", () => {
  assert.deepEqual(planTotals(profile, {}, days), []);
  const t = planTotals(profile, { "2026-12-02": { checks: { "meal-lunch": c("done"), workout: c("skipped") }, activities: {} } }, days);
  assert.deepEqual(t, [
    { day: "2026-12-02", done: 1, changed: 0, skipped: 1, unmarked: 3 },
    { day: "2026-12-03", done: 0, changed: 0, skipped: 0, unmarked: 5 },
  ]);
  assert.equal(doneRate(t, "2026-12-03"), 20);
  assert.equal(doneRate(t, "2026-12-04"), 10);
  assert.equal(doneRate([], "2026-12-03"), null);
});
