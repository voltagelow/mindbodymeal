import test from "node:test";
import assert from "node:assert/strict";
import { BRANDS, rank, readQuery } from "./supplementSearch.ts";

test("a brand we can't search is named, and no other brand is searched", () => {
  for (const t of ["fish oil from truebasics", "true basics fish oil"]) assert.deepEqual(readQuery(t), { product: "fish oil", brands: [], unknownBrand: "TrueBasics" });
  assert.deepEqual(readQuery("zinc by Acme Labs"), { product: "zinc", brands: [], unknownBrand: "Acme Labs" });
});
test("a known brand is searched alone; no brand searches them all", () => {
  const q = readQuery("zinc from wellbeing nutrition");
  assert.equal(q.product, "zinc"); assert.deepEqual(q.brands.map((b) => b.name), ["Wellbeing Nutrition"]);
  assert.equal(readQuery("fish oil").brands.length, BRANDS.length);
});
test("only matching products are kept, mixed across brands", () => {
  const p = (title: string, brand: string) => ({ title, brand });
  const r = rank("fish oil", [p("Omega 3 Fish Oil", "A"), p("Fish Oil Strong", "A"), p("Bone Support", "A"), p("Krill Oil", "B"), p("Deep Sea Fish Oil", "B")]);
  assert.deepEqual(r.map((x) => x.title), ["Omega 3 Fish Oil", "Deep Sea Fish Oil", "Fish Oil Strong"]);
});
