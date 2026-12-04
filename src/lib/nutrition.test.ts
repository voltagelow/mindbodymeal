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

test("weight-loss protein uses a healthy weight and stays reachable", () => {
  const p: Profile = { name: "A", sex: "female", age: 32, heightCm: 158, weightKg: 80, goal: "lose", diet: "vegetarian", activity: "light" };
  const t = targets(p);
  // 1.6 g per kg of the weight at BMI 25 (62.4 kg) is 100 g, but no more than 25% of calories.
  assert.ok(t.protein <= Math.round(1.6 * 25 * 1.58 ** 2));
  assert.ok(t.protein * 4 <= t.kcal * 0.25 + 4);
  // Someone already at a healthy weight uses their own weight.
  const slim = targets({ ...p, weightKg: 55, heightCm: 165, activity: "active" });
  assert.equal(slim.protein, Math.min(Math.round(55 * 1.6), Math.round((slim.kcal * 0.25) / 4)));
  // Building muscle and maintaining don't change.
  assert.equal(targets({ ...p, goal: "gain" }).protein, 160);
  assert.equal(targets({ ...p, goal: "maintain" }).protein, 128);
});
