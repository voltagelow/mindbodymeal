import test from "node:test";
import assert from "node:assert/strict";
import { allowedWaterDelta, groupByDay, parseEntry, parseWater, syncErrorMessage } from "./recordData.ts";

const record = {
  day: "2026-12-02", time: 1000, meal: "lunch", text: "apple",
  items: [{ name: "Apple", qty: "1", kcal: 95, protein: 0.5, carbs: 25, fat: 0.3 }],
};

test("parseEntry keeps only known fields", () => {
  const parsed = parseEntry("a1", { ...record, extra: "x" });
  const { day, ...entry } = record;
  assert.deepEqual(parsed, { day, entry: { id: "a1", ...entry } });
});

test("parseEntry rejects malformed records", () => {
  for (const bad of [null, { ...record, day: "2026-13-01" }, { ...record, meal: "brunch" }, { ...record, items: [] },
    { ...record, text: "x".repeat(501) }, { ...record, items: [{ ...record.items[0], kcal: -1 }] }])
    assert.equal(parseEntry("a1", bad), null);
  assert.equal(parseEntry("a/b", record), null);
});

test("water stays in range", () => {
  assert.equal(parseWater("2026-12-02", { glasses: 3 }), 3);
  assert.equal(parseWater("2026-12-02", { glasses: -1 }), null);
  assert.equal(parseWater("bad", { glasses: 3 }), null);
  assert.equal(allowedWaterDelta(0, -1), 0);
  assert.equal(allowedWaterDelta(100, 1), 0);
  assert.equal(allowedWaterDelta(3, 1), 1);
});

test("groupByDay sorts entries by time", () => {
  const late = parseEntry("late", { ...record, time: 2000 })!;
  const early = parseEntry("early", record)!;
  assert.deepEqual(groupByDay([late, early])["2026-12-02"].map((e) => e.id), ["early", "late"]);
});

test("quota errors explain temporary unavailability", () => {
  assert.match(syncErrorMessage("resource-exhausted"), /temporarily unavailable/);
});
