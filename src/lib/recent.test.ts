import test from "node:test";
import assert from "node:assert/strict";
import { recentMeals } from "./recent.ts";
import type { Entry } from "./types.ts";

const item = (name: string, kcal: number) => ({ name, qty: "1", kcal, protein: 1, carbs: 1, fat: 1 });
const entry = (id: string, meal: Entry["meal"], time: number, ...items: ReturnType<typeof item>[]): Entry => ({ id, meal, time, text: "", items });

test("recent meals: same type first, no repeats, nothing from today", () => {
  const logs = {
    "2026-12-02": [entry("a", "breakfast", 1, item("Oats", 166), item("Whey", 120)), entry("b", "lunch", 2, item("Rice", 160))],
    "2026-12-03": [entry("c", "breakfast", 3, item("Whey", 120), item("Oats", 166)), entry("d", "dinner", 4, item("Roti", 303))],
    "2026-12-04": [entry("e", "breakfast", 5, item("Poha", 250))],
  };
  const r = recentMeals(logs, "2026-12-04", "breakfast");
  assert.deepEqual(r.map((x) => x.label), ["Whey, Oats", "Roti", "Rice"]);
  assert.equal(r[0].kcal, 286);
  // Copies, so changing one doesn't change the log.
  r[0].items[0].kcal = 0;
  assert.equal(logs["2026-12-03"][0].items[0].kcal, 120);
});
