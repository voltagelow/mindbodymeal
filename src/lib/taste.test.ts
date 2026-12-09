import test from "node:test";
import assert from "node:assert/strict";
import { parseFoodPrefs } from "./foodPrefs.ts";
import { byTaste, dishAllowed, MEALS } from "./meals.ts";
import { todayItems } from "./dayPlan.ts";
import { tasteDeck, withSwipe, withoutSwipe } from "./taste.ts";
import type { Profile } from "./types.ts";

const none = { allergies: [], avoid: [], regions: [], unavailable: [] };

test("the swipe deck only shows meals the person can eat, each once, with a mix of protein sources", () => {
  const who = { diet: "vegetarian" as const, food: { ...none, allergies: ["peanut"] } };
  const deck = tasteDeck(who, "female");
  assert.equal(deck.length, 8);
  assert.equal(new Set(deck.map((c) => c.mealId)).size, 8);
  for (const c of deck) {
    const meal = MEALS.find((m) => m.id === c.mealId)!;
    assert.ok(meal.dishes.every(([d]) => dishAllowed(d, who)), c.mealId);
    assert.ok(c.kcal > 0 && c.richIn.length <= 2);
  }
  assert.deepEqual([...new Set(deck.map((c) => c.type))].sort(), ["breakfast", "dinner", "lunch", "snack"]);
  // Someone who eats everything sees meat, fish or eggs, not only dal.
  const omni = tasteDeck({ diet: "omnivore", food: none }, "male");
  assert.ok(omni.some((c) => /chicken|fish|egg|mutton/i.test(c.title)), omni.map((c) => c.title).join("; "));
});

test("a deck aimed at low nutrients puts meals rich in them first", () => {
  const deck = tasteDeck({ diet: "vegetarian", food: none }, "female", 4, ["vitB12"]);
  assert.ok(deck.filter((c) => c.richIn.includes("Vitamin B12")).length >= 2, deck.map((c) => c.richIn.join("+")).join("; "));
});

test("swipes are saved, moved between lists and taken back", () => {
  let food = withSwipe(none, "poha-guava", true);
  assert.deepEqual(food.liked, ["poha-guava"]);
  food = withSwipe(food, "poha-guava", false);
  assert.deepEqual([food.liked, food.skipped], [undefined, ["poha-guava"]]);
  assert.deepEqual(withoutSwipe(food, "poha-guava"), none);
  assert.deepEqual(parseFoodPrefs({ ...none, liked: ["poha-guava"], skipped: [] }), { ...none, liked: ["poha-guava"] });
  assert.equal(parseFoodPrefs({ ...none, liked: ["Not an id!"] }), null);
  // Profiles saved before swiping still load.
  assert.deepEqual(parseFoodPrefs(none), none);
});

test("with no swipes the planner is unchanged; liked meals come up more often and skipped ones less", () => {
  const meals = MEALS.slice(0, 5);
  assert.equal(byTaste(meals, { diet: "omnivore", food: none }), meals);
  const base: Profile = { name: "A", sex: "female", age: 30, heightCm: 165, weightKg: 60, goal: "maintain", diet: "vegetarian", activity: "light", food: none };
  const lunches = (p: Profile) => Array.from({ length: 30 }, (_, d) => todayItems(p, `2026-12-${String(d + 1).padStart(2, "0")}`))
    .map((items) => items.find((i) => i.meal === "lunch")?.planned?.id ?? "");
  const before = lunches(base);
  const count = (list: string[], id: string) => list.filter((x) => x === id).length;
  // Like the lunch that came up least, and skip the one that came up most.
  const seen = [...new Set(before)].sort((a, b) => count(before, a) - count(before, b));
  const like = seen[0], skip = seen[seen.length - 1];
  const after = lunches({ ...base, food: { ...none, liked: [like], skipped: [skip] } });
  assert.ok(count(after, like) > count(before, like), `${like}: ${count(before, like)} → ${count(after, like)}`);
  assert.ok(count(after, skip) < count(before, skip), `${skip}: ${count(before, skip)} → ${count(after, skip)}`);
});

test("a later deck leaves out meals already swiped and is still full", () => {
  const who = { diet: "vegetarian" as const, food: none };
  const first = tasteDeck(who, "female");
  const next = tasteDeck(who, "female", 8, [], first.map((c) => c.mealId));
  assert.equal(next.length, 8);
  assert.ok(next.every((c) => !first.some((f) => f.mealId === c.mealId)));
});
