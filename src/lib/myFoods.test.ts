import test from "node:test";
import assert from "node:assert/strict";
import { newMyFoodId, parseMyFood } from "./myFoods.ts";
import { DISHES, dishAllowed, dishFood, syncMyFoods } from "./meals.ts";
import { itemAmounts, nutrientRows } from "./nutrition/analyse.ts";
import { parseProfile } from "./profileData.ts";

const sambar = { id: "my_sambar", name: "Mom's sambar", unit: "katori", parts: [["toor", 30], ["drumstick", 50], ["oil", 5]] };
const bar = { id: "my_bar", name: "Protein bar", unit: "bar", label: { kcal: 200, protein: 20, carbs: 20, fat: 7 } };
const none = { allergies: [], avoid: [], regions: [], unavailable: [] };

test("a saved food must be a recipe or a label, never both or neither", () => {
  assert.ok(parseMyFood(sambar));
  assert.ok(parseMyFood(bar));
  assert.equal(parseMyFood({ ...sambar, label: bar.label }), null);
  assert.equal(parseMyFood({ id: "my_x", name: "x", unit: "katori" }), null);
  assert.equal(parseMyFood({ ...sambar, id: "dal" }), null, "can't take one of our dish ids");
  assert.equal(parseMyFood({ ...sambar, unit: "bucket" }), null);
  assert.equal(parseMyFood({ ...bar, label: { ...bar.label, kcal: -1 } }), null);
  assert.equal(parseMyFood({ ...sambar, parts: [["toor", 0]] }), null);
});

test("new ids are unique and look like ours", () => {
  const id = newMyFoodId(["my_aaaaaa"], () => 0.5);
  assert.match(id, /^my_[a-z]{6}$/);
  let n = 0;
  // A taken id is never reused.
  assert.notEqual(newMyFoodId(["my_aaaaaa"], () => (n++ < 6 ? 0 : 0.5)), "my_aaaaaa");
});

test("a profile keeps its foods, and refuses too many or repeated ids", () => {
  const base = { name: "A", sex: "female", age: 30, heightCm: 160, weightKg: 60, goal: "maintain", diet: "vegetarian", activity: "light" };
  assert.equal(parseProfile({ ...base, myFoods: [sambar, bar] })?.myFoods?.length, 2);
  assert.equal(parseProfile({ ...base, myFoods: [sambar, sambar] }), null);
  assert.equal(parseProfile({ ...base, myFoods: Array.from({ length: 41 }, (_, i) => ({ ...bar, id: `my_${"abcdefghijklmnopqrstuvwxyz"[i % 26]}${"ab"[Math.floor(i / 26)]}` })) }), null);
});

test("own foods join the dish list: recipes count every nutrient, labels only calories", () => {
  syncMyFoods([sambar, bar] as never);
  assert.equal(DISHES.my_sambar.name, "Mom's sambar");
  const s = dishFood("my_sambar", 2);
  assert.equal(s.ref, "d:my_sambar");
  assert.equal(s.kcal, Math.round(2 * (331 * 0.3 + 37 * 0.5 + 900 * 0.05)));
  const b = dishFood("my_bar", 1);
  assert.deepEqual([b.kcal, b.protein], [200, 20]);
  // The recipe is measured; the label food lowers what was measured.
  const recipe = itemAmounts([s]);
  assert.equal(recipe.otherKcal, 0);
  assert.ok(recipe.amount.iron! > 0);
  const label = itemAmounts([b]);
  assert.equal(label.otherKcal, 200);
  assert.equal(nutrientRows(label, "male").find((r) => r.info.key === "iron")!.status, "unknown");
  // A vegan can't add a food made with curd.
  syncMyFoods([{ ...sambar, parts: [["curd", 100]] }] as never);
  assert.equal(dishAllowed("my_sambar", { diet: "vegan", food: none }), false);
  // Removing a food takes it off the list.
  syncMyFoods([]);
  assert.equal(DISHES.my_sambar, undefined);
  assert.equal(itemAmounts([s]).otherKcal, s.kcal, "a deleted food counts as unknown");
});

test("a profile with own foods can be saved to the cloud, which allows no list inside a list, and read back", async () => {
  const { parseProfile, profileForCloud } = await import("./profileData.ts");
  const profile = {
    name: "A", sex: "male" as const, age: 30, heightCm: 175, weightKg: 75, goal: "gain" as const, diet: "omnivore" as const, activity: "active" as const,
    food: { allergies: [], avoid: [], regions: [], unavailable: [] },
    supplements: [{ name: "Whey", timing: "after-workout" as const, timings: ["after-workout" as const], dose: { count: 1, unit: "scoop" }, nutrients: { calcium: 100 } }],
    myFoods: [{ id: "my_abcdef", name: "Chicken rice bowl", unit: "bowl", parts: [["kabuli", 20], ["chicken", 100], ["rice", 30]] as [string, number][] }],
  };
  const cloud = profileForCloud(parseProfile(profile)!);
  const nested = (v: unknown): boolean => Array.isArray(v) ? v.some((x) => Array.isArray(x) || nested(x))
    : typeof v === "object" && v !== null ? Object.values(v).some(nested) : false;
  assert.equal(nested(cloud), false, "no list inside a list anywhere");
  // Read back from the cloud, it's the same profile.
  assert.deepEqual(parseProfile(JSON.parse(JSON.stringify(cloud))), parseProfile(profile));
});
