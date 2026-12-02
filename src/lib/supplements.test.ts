import test from "node:test";
import assert from "node:assert/strict";
import { dailyTotal, parseProductUrl, parseSupplement, readDirections, supplementSchedule } from "./supplements.ts";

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
  assert.equal(parseSupplement({ ...zinc, url: "javascript:alert(1)" }), null);
  assert.equal(parseSupplement({ ...zinc, dose: { count: -1, unit: "capsule" } }), null);
  assert.equal(parseProductUrl("http://example.com"), null);
  assert.equal(parseProductUrl("https://example.com:8443/"), null);
});
