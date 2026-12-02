import test from "node:test";
import assert from "node:assert/strict";
import { allergensIn, allergyWarnings } from "./allergyCheck.ts";
import { readMeal } from "./parse.ts";

test("warns about the foods people log", () => {
  const items = readMeal("paneer parantha 3 pc with curd").items;
  assert.deepEqual(allergyWarnings(items, ["milk"]), ["Paneer Paratha may contain milk.", "Curd may contain milk."]);
  assert.deepEqual(allergyWarnings(items, []), []);
  for (const [name, a] of [["Roti", "gluten"], ["Eggs", "egg"], ["Egg White", "egg"], ["Peanut Butter", "peanut"], ["Fish Curry", "fish"], ["Vegetable poha", "peanut"], ["Sambar", "mustard"], ["Pizza", "milk"], ["Tofu", "soy"], ["Almonds", "nuts"], ["Idli", "none"]] as const)
    assert.equal((allergensIn({ name }) as string[]).includes(a), a !== "none", name);
});
test("doesn't warn about unrelated foods", () => {
  for (const name of ["Brown Rice", "Green Salad", "Banana", "Rice"]) assert.deepEqual(allergensIn({ name }), [], name);
  assert.equal(allergensIn({ name: "Peanut Butter" }).includes("milk"), false);
});
