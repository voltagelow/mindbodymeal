import test from "node:test";
import assert from "node:assert/strict";
import { gapFocus, lastWeek, weekGaps } from "./gaps.ts";
import { dayKey } from "./nutrition.ts";
import { parseMeal } from "./parse.ts";
import { tasteDeck } from "./taste.ts";
import type { Profile } from "./types.ts";

const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
const profile: Profile = { name: "A", sex: "female", age: 30, heightCm: 165, weightKg: 60, goal: "maintain", diet: "vegetarian", activity: "light", food };

test("the last week is 7 days, newest first", () => {
  const week = lastWeek(new Date(2026, 11, 9));
  assert.equal(week.length, 7);
  assert.equal(week[0], dayKey(new Date(2026, 11, 9)));
  assert.equal(week[6], dayKey(new Date(2026, 11, 3)));
});

test("no gaps until a day is logged in full", () => {
  assert.deepEqual(weekGaps(profile, {}, {}), { rows: [], low: [], days: 0 });
  const light = { [dayKey()]: [{ items: parseMeal("1 roti") }] };
  assert.equal(weekGaps(profile, light, {}).days, 0);
});

test("days of only roti, rice and dal come out low in vitamin B12, and the deck then leads with meals that help", () => {
  const today = new Date();
  const logs = { [dayKey(today)]: [{ items: parseMeal("6 rotis, 2 bowls rice and 2 bowls dal tadka") }] };
  const gaps = weekGaps(profile, logs, {}, today);
  assert.equal(gaps.days, 1);
  const focus = gapFocus(gaps);
  assert.ok(focus.includes("vitB12"), gaps.low.map((r) => r.info.key).join(","));
  assert.ok(focus.length <= 3);

  const deck = tasteDeck({ diet: profile.diet, food }, "female", 8, focus);
  const firstOther = deck.findIndex((c) => !c.fills.length);
  assert.ok(deck[0].fills.length > 0, deck.map((c) => c.title).join("; "));
  // Every card that helps comes before every card that doesn't.
  if (firstOther >= 0) assert.ok(deck.slice(firstOther).every((c) => !c.fills.length));
  for (const c of deck) for (const n of c.fills) assert.ok(c.richIn.includes(n) || c.richIn.length === 2, c.title);
});
