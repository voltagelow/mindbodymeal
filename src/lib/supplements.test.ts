import test from "node:test";
import assert from "node:assert/strict";
import { cleanProductUrl, dailyTotal, groupsOf, parseProductUrl, STACK_GROUPS, SUPPLEMENT_TIMINGS, parseSupplement, readDirections, servingNutrition, supplementSchedule } from "./supplements.ts";

const zinc = { name: "Zinc", timing: "with-meal" as const, dose: { count: 2, unit: "capsule" }, strength: { amount: 25, unit: "mg" } };

test("daily total multiplies dose, strength and times", () => {
  assert.equal(dailyTotal(zinc), "50 mg");
  assert.equal(dailyTotal({ ...zinc, timings: ["with-meal", "evening"] }), "100 mg");
  assert.equal(dailyTotal({ name: "Zinc", timing: "morning" }), "");
});

test("schedule follows the day and skips paused items", () => {
  const groups = supplementSchedule([{ ...zinc, timings: ["with-meal", "bedtime"] }, { name: "B12", timing: "morning" }, { name: "X", timing: "morning", paused: true }]);
  assert.deepEqual(groups.map((g) => [g.timing, g.items.map((i) => i.name)]), [["morning", ["B12"]], ["with-meal", ["Zinc"]], ["bedtime", ["Zinc"]]]);
});

test("reads real product directions", () => {
  const r = readDirections("How to use. Take 1 capsule daily on an empty stomach, at least 1 hour before or 2-3 hours after meals. To avoid nausea, take it with a light meal. Next");
  assert.deepEqual(r?.dose, { count: 1, unit: "capsule" });
  assert.deepEqual(r?.timings, ["empty-stomach"]);
  assert.match(r!.directions, /nausea/);
});

test("leaves unclear directions for the user", () => {
  assert.equal(readDirections("Take 1-2 tablets daily.")?.dose, undefined);
  assert.deepEqual(readDirections("Take 1 tablet twice daily.")?.timings, ["unsure", "unsure"]);
  assert.equal(readDirections("Great for immunity."), null);
});

test("validation rejects bad links and amounts, keeps old records", () => {
  assert.deepEqual(parseSupplement({ name: " D3 ", timing: "morning" }), { name: "D3", timing: "morning" });
  assert.equal(parseSupplement({ ...zinc, unchecked: true })?.unchecked, true);
  assert.equal(parseSupplement({ ...zinc, url: "javascript:alert(1)" }), null);
  assert.equal(parseSupplement({ ...zinc, dose: { count: -1, unit: "capsule" } }), null);
  assert.equal(parseProductUrl("http://example.com"), null);
  assert.equal(parseProductUrl("https://example.com:8443/"), null);
});

test("long store links are shortened", () => {
  const long = `https://www.amazon.in/Nordic-Naturals/dp/B000HDV7YS/ref=sr_1_4?dib=${"x".repeat(900)}&th=1`;
  assert.equal(cleanProductUrl(long)?.href, "https://www.amazon.in/dp/B000HDV7YS");
  assert.equal(cleanProductUrl("https://brand.com/p/zinc?variant=5&utm_source=x#top")?.href, "https://brand.com/p/zinc?variant=5");
  assert.equal(cleanProductUrl("http://127.0.0.1/"), null);
});

test("every time belongs to exactly one section of the stack", () => {
  for (const t of SUPPLEMENT_TIMINGS) assert.equal(STACK_GROUPS.filter((g) => (g.timings as readonly string[]).includes(t)).length, 1, t);
  assert.deepEqual(groupsOf({ name: "X", timing: "morning", timings: ["morning", "bedtime"] }), ["morning", "night"]);
  assert.deepEqual(groupsOf({ name: "X", timing: "with-meal" }), ["around"]);
});

test("protein supplements work out one serving", () => {
  const whey = { name: "Whey", timing: "morning" as const, dose: { count: 1.5, unit: "scoop" }, proteinG: 24, kcal: 120 };
  assert.deepEqual(servingNutrition(whey), { protein: 36, kcal: 180 });
  assert.deepEqual(parseSupplement(whey), whey);
  assert.equal(parseSupplement({ ...whey, proteinG: -1 }), null);
  assert.equal(servingNutrition({ name: "Whey", timing: "morning", proteinG: 24 }), null);
});
