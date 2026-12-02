import test from "node:test";
import assert from "node:assert/strict";
import { parseProfile } from "./profileData.ts";

const validProfile = {
  name: "Alex",
  sex: "female",
  age: 29,
  heightCm: 168,
  weightKg: 64,
  goal: "maintain",
  diet: "omnivore",
  activity: "moderate",
  gender: "nonbinary",
  avatarId: "leaf",
  targetOverrides: { protein: 110 },
  workHours: { start: "09:00", end: "17:00" },
  supplements: [{ name: "Vitamin D", timing: "with-meal" }],
};

test("parseProfile accepts valid profile extras and trims the name", () => {
  assert.deepEqual(parseProfile({ ...validProfile, name: " Alex " }), { ...validProfile, name: "Alex" });
});

test("parseProfile rejects minor profiles and malformed profile fields", () => {
  assert.equal(parseProfile({ ...validProfile, age: 17 }), null);
  assert.equal(parseProfile({ ...validProfile, workHours: { start: "9am", end: "17:00" } }), null);
  assert.equal(parseProfile({ ...validProfile, supplements: [{ name: " ", timing: "morning" }] }), null);
  assert.equal(parseProfile({ ...validProfile, targetOverrides: { kcal: Number.NaN } }), null);
});
