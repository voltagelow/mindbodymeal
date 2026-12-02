import test from "node:test";
import assert from "node:assert/strict";
import { readProteinLabel } from "./proteinLabel.ts";

test("reads clear labels", () => {
  assert.deepEqual(readProteinLabel("Packed with 22g of plant-based protein per serving, it's"), { unit: "serving", proteinG: 22 });
  assert.deepEqual(readProteinLabel("packed with 30g of protein per serving derived"), { unit: "serving", proteinG: 30 });
  assert.deepEqual(readProteinLabel("Each scoop delivers 24g of protein. 120 kcal per scoop"), { unit: "scoop", proteinG: 24, kcal: 120 });
  assert.deepEqual(readProteinLabel("26g Protein per serving. Per serving (37g scoop) Amount Protein 26g Energy 152.40 kcal Carbohydrates 7 g"), { unit: "serving", proteinG: 26, kcal: 152.4 });
});
test("leaves unclear or conflicting numbers blank", () => {
  for (const t of ["should offer at least 22-25 grams of protein per scoop", "Plant Protein 22g | 907g", "80 g protein per 100 g", "at least 20 grams of protein a day", "24g protein per serving and 30g protein per serving",
    "₹ 72 per Serving", "5g protein bar", "Per serving (30g) Per 100g Protein 24g 80g"]) assert.equal(readProteinLabel(t), null, t);
  assert.deepEqual(readProteinLabel("24g protein per serving. 50 calories per serving"), { unit: "serving", proteinG: 24 });
});
