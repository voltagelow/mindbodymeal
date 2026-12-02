import test from "node:test";
import assert from "node:assert/strict";
import { burned, estimateBurn } from "./activity.ts";
import { parseDay } from "./dayData.ts";

test("burn is estimated from activity, time and weight", () => {
  assert.equal(estimateBurn("Walk", 60, 70), 175);
  assert.ok(estimateBurn("Running", 30, 70)! > estimateBurn("Yoga", 30, 70)!);
  assert.equal(estimateBurn("Gardening", 30, 70), null);
  assert.equal(estimateBurn("Walk", 0, 70), null);
});

test("burned adds up saved activities; old ones without calories count as zero", () => {
  const day = parseDay("2026-12-02", { activities: { a: { name: "Walk", minutes: 60, at: 1, kcal: 175 }, b: { name: "Yoga", minutes: 30, at: 2 } } })!;
  assert.equal(burned(day), 175);
  assert.equal(parseDay("2026-12-02", { activities: { a: { name: "Walk", minutes: 60, at: 1, kcal: -5 } } }), null);
});
