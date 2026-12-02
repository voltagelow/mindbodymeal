import test from "node:test";
import assert from "node:assert/strict";
import { readStrength } from "./strengthLabel.ts";

test("reads a clear amount for the named ingredient", () => {
  assert.deepEqual(readStrength("Each capsule contains 25 mg of zinc picolinate.", "Liposomal Zinc Complex"), { unit: "capsule", strength: { amount: 25, unit: "mg" } });
  assert.deepEqual(readStrength("with 1,250 mg fish oil per serving and more", "Omega Fish Oil"), { unit: "serving", strength: { amount: 1250, unit: "mg" } });
  assert.deepEqual(readStrength("Melatonin 5mg per tablet", "Melatonin"), { unit: "tablet", strength: { amount: 5, unit: "mg" } });
  assert.deepEqual(readStrength("600 IU of vitamin D3 per softgel", "Vitamin D3"), { unit: "softgel", strength: { amount: 600, unit: "IU" } });
});
test("leaves other ingredients, ranges and conflicts blank", () => {
  for (const [t, n] of [["Each capsule contains 10 mg of copper", "Zinc"], ["take 10-25 mg zinc per capsule", "Zinc"], ["25 mg zinc per capsule or 50 mg zinc per capsule", "Zinc"], ["Fish Oil 2500 mg - 60 capsules", "Fish Oil"], ["zinc is great", "Zinc"]] as const) assert.equal(readStrength(t, n), null, t);
});
