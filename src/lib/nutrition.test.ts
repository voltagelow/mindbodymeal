import test from "node:test";
import assert from "node:assert/strict";
import { MIN_KCAL, targets, targetWarnings } from "./nutrition.ts";
import type { Profile } from "./types.ts";

const profile: Profile = {
  name: "Alex",
  sex: "female",
  age: 29,
  heightCm: 168,
  weightKg: 64,
  goal: "maintain",
  diet: "omnivore",
  activity: "moderate",
};

test("targets apply only the user-adjusted macro values", () => {
  const suggested = targets(profile);
  const adjusted = targets({ ...profile, targetOverrides: { kcal: 2100, protein: 125 } });

  assert.equal(adjusted.kcal, 2100);
  assert.equal(adjusted.protein, 125);
  assert.equal(adjusted.carbs, suggested.carbs);
  assert.equal(adjusted.fat, suggested.fat);
});

test("never suggests a dangerously low target", () => {
  const small: Profile = { ...profile, age: 60, heightCm: 150, weightKg: 42, goal: "lose", activity: "sedentary" };
  const t = targets(small);
  assert.equal(t.kcal, MIN_KCAL);
  assert.ok(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.kcal) < 15, "macros add up");
  assert.ok(targetWarnings(small).length > 0);
  for (const sex of ["male", "female"] as const) for (const age of [18, 60, 110]) for (const weightKg of [30, 60, 120]) for (const goal of ["lose", "maintain", "gain"] as const)
    assert.ok(targets({ ...profile, sex, age, weightKg, goal, activity: "sedentary" }).kcal >= MIN_KCAL);
});

test("doesn't cut calories for someone already underweight", () => {
  const thin: Profile = { ...profile, weightKg: 48, goal: "lose" };
  assert.equal(targets(thin).kcal, targets({ ...thin, goal: "maintain" }).kcal);
  assert.match(targetWarnings(thin)[0], /doctor/);
  assert.deepEqual(targetWarnings(profile), []);
  assert.match(targetWarnings({ ...profile, targetOverrides: { kcal: 1000 } })[0], /below 1,200/);
});
