import test from "node:test";
import assert from "node:assert/strict";
import { hasNegative, unusualAmounts } from "./mealCheck.ts";

const food = { name: "Milk", qty: "1 cup", kcal: 122, protein: 8, carbs: 12, fat: 5 };
test("questions huge amounts and allows normal ones", () => {
  assert.deepEqual(unusualAmounts([food]), []);
  assert.match(unusualAmounts([{ ...food, kcal: 61000 }])[0], /61,000 kcal/);
  assert.equal(unusualAmounts([{ ...food, protein: 4000 }]).length, 1);
  assert.match(unusualAmounts(Array.from({ length: 3 }, () => ({ ...food, kcal: 1200 })))[0], /3,600/);
});
test("finds negative amounts", () => {
  assert.equal(hasNegative([food]), false);
  assert.equal(hasNegative([{ ...food, kcal: -500 }]), true);
});
