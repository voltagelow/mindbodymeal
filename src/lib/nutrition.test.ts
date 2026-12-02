import test from "node:test";
import assert from "node:assert/strict";
import { targets } from "./nutrition.ts";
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
