import test from "node:test";
import assert from "node:assert/strict";
import { readMeal } from "./parse.ts";
import { countUnit, stepItem } from "./portions.ts";

const read = (t: string) => readMeal(t).items.map((i) => `${i.name}: ${i.qty}`);

test("reads stuffed paratha with the count after it", () => {
  const want = ["Paneer Paratha: 3 pieces", "Curd: 1 katori"];
  for (const t of ["paneer parantha 3 pc with curd", "3 paneer paratha with dahi", "paneer paratha 3pcs and curd", "three paneer parathas, curd"]) assert.deepEqual(read(t), want, t);
  const { items, notes } = readMeal("paneer parantha 3 pc with curd");
  assert.deepEqual(notes, []);
  assert.ok(items[1].protein < 8, "plain curd is not Greek yogurt");
});

test("reads common meals", () => {
  assert.deepEqual(read("2 roti 1 katori dal"), ["Roti: 2 pieces", "Dal: 1 katori"]);
  assert.deepEqual(read("roti 2"), ["Roti: 2 pieces"]);
  assert.deepEqual(read("150g chicken with rice"), ["Chicken: 150 g", "Rice: 1 katori"]);
  assert.deepEqual(read("3 idli with sambhar and coconut chutney"), ["Idli: 3 pieces", "Sambar: 1 katori", "Coconut Chutney: 1 tablespoon"]);
  assert.deepEqual(read("peanut butter"), ["Peanut Butter: 1 tbsp"]);
  assert.deepEqual(read("Two eggs, toast with butter and a coffee"), ["Eggs: 2 eggs", "Toast: 1 slice", "Butter: 1 tbsp", "Coffee: 1 cup"]);
});

test("counts egg whites separately", () => {
  for (const t of ["5 boiled eggs 4 whole 1 white", "4 whole eggs and 1 white", "4 whole eggs, 1 egg white", "4 eggs and 1 egg white"]) {
    assert.deepEqual(read(t).map((x) => x.replace("Egg Whites", "Egg White")), ["Eggs: 4 eggs", "Egg White: 1 egg white"], t);
    assert.deepEqual(readMeal(t).notes, [], t);
  }
  assert.deepEqual(read("5 eggs whole boiled"), ["Eggs: 5 eggs"]);
  assert.deepEqual(readMeal("5 eggs whole boiled").notes, []);
});

test("says so when it is guessing", () => {
  assert.match(readMeal("paneer lababdar").notes[0], /lababdar.*Please check/);
  const r = readMeal("1 roti and xyzzy");
  assert.equal(r.items.length, 1); assert.match(r.notes[0], /don't know “xyzzy”/);
});

test("amounts step up and down with their nutrition", () => {
  const item = { name: "Roti", qty: "2 pieces", kcal: 200, protein: 6, carbs: 40, fat: 1 };
  assert.deepEqual(stepItem(item, 1), { name: "Roti", qty: "3 pieces", kcal: 300, protein: 9, carbs: 60, fat: 1.5 });
  assert.equal(stepItem({ ...item, qty: "1 piece" }, -1).qty, "1 piece");
  assert.equal(stepItem({ ...item, qty: "100 g" }, 1).qty, "125 g");
  assert.equal(stepItem({ ...item, qty: "1 glass" }, 1).qty, "1.5 glasses");
  assert.equal(stepItem({ ...item, qty: "1/2 avocado" }, 1).qty, "1/2 avocado");
  assert.equal(countUnit("1 cup cooked", 2), "2 cups cooked");
});
