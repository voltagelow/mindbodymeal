import test from "node:test";
import assert from "node:assert/strict";
import type { Profile } from "./types.ts";
import { applyPatch, EMPTY_DAY, parseDay, proteinPowderLogged, withSupplements } from "./dayData.ts";
import { matchChecks, planAccess, proteinGap, planEntryId, planItemOf, suggestedPlan, todayItems } from "./dayPlan.ts";
import { targets } from "./nutrition.ts";

const check = { status: "done" as const, title: "Oats", at: 1 };
const profile = { name: "A", sex: "female" as const, age: 30, heightCm: 165, weightKg: 60, goal: "maintain" as const, diet: "vegan" as const, activity: "light" as const, food: { allergies: [], avoid: [], regions: [], unavailable: [] } };

test("patches add and remove without touching other values", () => {
  const a = applyPatch(EMPTY_DAY, { checks: { x: check, y: check }, mood: 4 });
  const b = applyPatch(a, { checks: { x: null }, mood: null, weightKg: 60 });
  assert.deepEqual(b, { checks: { y: check }, activities: {}, weightKg: 60 });
  assert.deepEqual(EMPTY_DAY, { checks: {}, activities: {} });
});

test("parseDay rejects bad values", () => {
  assert.ok(parseDay("2026-12-02", { checks: { x: check }, mood: 5 }));
  for (const bad of [{ mood: 6 }, { weightKg: 5 }, { sleepHours: 25 }, { note: "x".repeat(501) }, { checks: { x: { ...check, status: "eaten" } } }, { activities: { a: { name: "", minutes: 5, at: 1 } } }])
    assert.equal(parseDay("2026-12-02", bad), null);
});

test("the plan is stable for a day and puts supplements in order", () => {
  const p = { ...profile, supplements: [{ name: "Zinc", timing: "empty-stomach" as const }, { name: "D3", timing: "with-meal" as const }, { name: "D3", timing: "with-meal" as const }] };
  const items = todayItems(p, "2026-12-02");
  assert.deepEqual(items, todayItems(p, "2026-12-02"));
  assert.deepEqual(suggestedPlan(p, "2026-12-02"), suggestedPlan(profile, "2026-12-02"));
  assert.deepEqual(items.slice(0, 4).map((i) => i.id), ["supp-zinc_1", "meal-breakfast", "supp-d3_1", "supp-d3-2_1"]);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  assert.equal(suggestedPlan(p, "2026-12-02").items.some((i) => i.kind === "supplement"), false);
});

test("changing a supplement's time moves it but keeps its id", () => {
  const p = { ...profile, supplements: [{ name: "Zinc", timing: "morning" as const, timings: ["morning" as const, "evening" as const] }] };
  const moved = { ...profile, supplements: [{ name: "Zinc", timing: "bedtime" as const, timings: ["bedtime" as const, "evening" as const] }] };
  const ids = (x: Parameters<typeof todayItems>[0]) => todayItems(x, "2026-12-02").filter((i) => i.kind === "supplement").map((i) => i.id).sort();
  assert.deepEqual(ids(moved), ids(p));
});

test("only a self plan can be changed by the client", () => {
  assert.equal(planAccess(suggestedPlan(profile, "2026-12-02").source).canChange, true);
  assert.equal(planAccess("coach").canChange, false);
  assert.match(planAccess("coach").label, /Coach plan · Locked/);
});

test("swaps change only that meal, and a bad one is refused", () => {
  const before = suggestedPlan(profile, "2026-12-02");
  const rec = { ...EMPTY_DAY, swaps: { lunch: { meal: "khichdi-lauki" } } };
  const after = suggestedPlan(profile, "2026-12-02", rec);
  assert.equal(after.items.find((i) => i.meal === "lunch")?.planned?.id, "khichdi-lauki");
  assert.deepEqual(after.items.find((i) => i.meal === "breakfast"), before.items.find((i) => i.meal === "breakfast"));
  assert.equal(suggestedPlan({ ...profile, food: undefined }, "2026-12-02").items.some((i) => i.kind === "meal"), false);
  assert.ok(parseDay("2026-12-02", rec));
  assert.equal(parseDay("2026-12-02", { swaps: { brunch: { meal: "x" } } }), null);
});

test("an old supplement mark is matched by name, and only removed ones are left over", () => {
  const items = todayItems({ ...profile, supplements: [{ name: "Collagen", timing: "morning" as const }] }, "2026-12-02");
  const old = { status: "done" as const, title: "Collagen", at: 1 };
  const gone = { status: "done" as const, title: "Iron", at: 1 };
  const r = matchChecks(items, { "supp-unsure-collagen": old, "supp-iron_1": gone });
  assert.deepEqual(r.byItem, { "supp-collagen_1": { id: "supp-unsure-collagen", check: old } });
  assert.deepEqual(r.left, [["supp-iron_1", gone]]);
  const both = matchChecks(items, { "supp-unsure-collagen": old, "supp-collagen_1": old });
  assert.equal(both.byItem["supp-collagen_1"].id, "supp-collagen_1"); assert.deepEqual(both.left, []);
});

test("plan entries link back to their item", () => {
  assert.equal(planItemOf(planEntryId("2026-12-02", "meal-lunch"), "2026-12-02"), "meal-lunch");
  assert.equal(planItemOf("abc", "2026-12-02"), null);
});

test("only done protein supplements count towards the day", () => {
  const c = { title: "Whey", at: 1, protein: 24, kcal: 120 };
  const rec = parseDay("2026-12-02", { checks: { a: { ...c, status: "done" }, b: { ...c, status: "skipped" } } })!;
  assert.deepEqual(withSupplements({ kcal: 500, protein: 20, carbs: 1 }, rec), { kcal: 620, protein: 44, carbs: 1 });
});

test("the plan counts supplement calories and shows a protein gap with suitable ideas", () => {
  const base: Profile = { name: "A", sex: "male", age: 28, heightCm: 178, weightKg: 75, goal: "lose", diet: "vegan", activity: "active", food: { allergies: ["soy"], avoid: [], regions: [], unavailable: [] } };
  const pea = { name: "Pea protein", timing: "morning" as const, dose: { count: 1, unit: "scoop" }, proteinG: 24, kcal: 120 };
  const meals = (p: Profile) => todayItems(p, "2026-11-03").filter((i) => i.meal).reduce((n, i) => n + (i.kcal ?? 0), 0);
  assert.ok(meals({ ...base, supplements: [pea] }) < meals(base), "supplement calories come off the meals");
  const items = todayItems(base, "2026-11-03");
  const gap = proteinGap(base, items);
  assert.ok(gap && gap.short > 0);
  for (const f of gap.ideas) assert.ok(!/soya|tofu|curd|paneer|egg/i.test(f.name) && f.protein >= 8, f.name);
  // A target the plan can't reach from meals alone, so there's a gap to fill.
  const soyOk: Profile = { ...base, targetOverrides: { protein: 200 }, food: { ...base.food!, allergies: [] } };
  const ideas = proteinGap(soyOk, todayItems(soyOk, "2026-11-03"))?.ideas ?? [];
  assert.ok(ideas.some((f) => /soya|tofu/i.test(f.name)), "a vegan who can eat soy is offered soya or tofu");
  assert.equal(proteinGap({ ...base, food: undefined }, items), null);
});

test("a meal keeps the person's portion sizes and added foods, and Today logs them", () => {
  const day = "2026-11-05";
  const lunch = todayItems(profile, day).find((i) => i.meal === "lunch")!;
  const first = lunch.planned!.portions[0];
  const swaps = { lunch: { meal: lunch.planned!.id, sizes: { 0: first.n + 1 }, extras: [{ dish: "guava", n: 1 }] } };
  const record = { ...EMPTY_DAY, swaps };
  assert.ok(parseDay(day, record), "the record is valid");
  const changed = todayItems(profile, day, record).find((i) => i.meal === "lunch")!;
  assert.equal(changed.planned!.id, lunch.planned!.id, "the planner leaves a meal the person changed");
  assert.equal(changed.planned!.portions[0].n, first.n + 1);
  const extra = changed.planned!.portions.at(-1)!;
  assert.equal(extra.dish, "guava");
  assert.equal(extra.extra, true);
  // What Today saves when the meal is ticked includes the added food, with its recipe.
  assert.ok(changed.foods!.some((f) => f.ref === "d:guava"));
  assert.equal(changed.kcal, changed.planned!.portions.reduce((n, p) => n + p.food.kcal, 0));
});

test("added foods that don't suit the person are left out, and amounts stay in range", () => {
  const day = "2026-11-05";
  const lunch = todayItems(profile, day).find((i) => i.meal === "lunch")!;
  // The profile is vegan, so an added egg is ignored. A huge size is cut to the dish's limit.
  const record = { ...EMPTY_DAY, swaps: { lunch: { meal: lunch.planned!.id, sizes: { 0: 19 }, extras: [{ dish: "boiled_egg", n: 2 }] } } };
  const changed = todayItems(profile, day, record).find((i) => i.meal === "lunch")!;
  assert.ok(!changed.planned!.portions.some((p) => p.dish === "boiled_egg"));
  const first = changed.planned!.portions[0];
  assert.ok(first.n <= 5);
});

test("parseDay checks portion sizes and added foods", () => {
  const ok = (swap: unknown) => parseDay("2026-11-05", { ...EMPTY_DAY, swaps: { lunch: swap } }) !== null;
  assert.ok(ok({ meal: "x", sizes: { 0: 2 }, extras: [{ dish: "curd", n: 1 }] }));
  assert.ok(!ok({ meal: "x", sizes: { 0: 0 } }), "size 0");
  assert.ok(!ok({ meal: "x", sizes: { a: 1 } }), "bad position");
  assert.ok(!ok({ meal: "x", extras: [{ dish: "Curd!", n: 1 }] }), "bad dish id");
  assert.ok(!ok({ meal: "x", extras: Array.from({ length: 7 }, () => ({ dish: "curd", n: 1 })) }), "too many");
  assert.ok(!ok({ meal: "x", extras: { dish: "curd", n: 1 } }), "not a list");
});

test("a future day can be planned on its own", () => {
  const today = "2026-11-05", tomorrow = "2026-11-06";
  const lunch = todayItems(profile, tomorrow).find((i) => i.meal === "lunch")!;
  const record = { ...EMPTY_DAY, swaps: { lunch: { meal: lunch.planned!.id, extras: [{ dish: "papaya", n: 1 }] } } };
  assert.ok(todayItems(profile, tomorrow, record).find((i) => i.meal === "lunch")!.planned!.portions.some((p) => p.extra));
  assert.ok(!todayItems(profile, today).find((i) => i.meal === "lunch")!.planned!.portions.some((p) => p.extra));
});

test("whey logged in a meal and ticked as a supplement counts once", () => {
  const rec = { ...EMPTY_DAY, checks: { "supp-whey_1": { status: "done" as const, title: "Whey", at: 1, protein: 24, kcal: 120 } } };
  const eaten = { kcal: 500, protein: 40 };
  const whey = { name: "Whey", qty: "1 scoop", kcal: 120, protein: 24, carbs: 3, fat: 1.5, ref: "i:whey", refAmount: 30 };
  const entries = [{ id: "e1", time: 1, meal: "breakfast" as const, text: "whey", items: [whey] }];
  assert.deepEqual(withSupplements(eaten, rec, entries), eaten);
  assert.deepEqual(withSupplements(eaten, rec, []), { kcal: 620, protein: 64 });
  assert.equal(proteinPowderLogged(entries), 1);
});

test("plans look like real food: no repeats, at most 4 rotis, and meat, fish or egg every day for those who eat it", async () => {
  const { hasAnimalFood, hasTofu } = await import("./meals.ts");
  const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
  const gym: Profile = { name: "A", sex: "male", age: 28, heightCm: 178, weightKg: 75, goal: "gain", diet: "omnivore", activity: "active", food };
  let tofu = 0;
  for (let i = 1; i <= 14; i++) {
    const meals = todayItems(gym, `2026-12-${String(i).padStart(2, "0")}`).flatMap((x) => (x.planned ? [x.planned] : []));
    assert.equal(new Set(meals.map((m) => m.id)).size, meals.length, "no meal twice in a day");
    assert.ok(meals.some((m) => hasAnimalFood(m.portions.map((p) => p.dish))), "meat, fish or egg every day");
    for (const m of meals) for (const p of m.portions) if (p.dish.includes("roti")) assert.ok(p.n <= 4);
    tofu += meals.filter((m) => hasTofu(m.portions.map((p) => p.dish))).length;
  }
  assert.ok(tofu <= 6, `tofu ${tofu} times in 2 weeks`);
});

test("a Jain eater building muscle gets near their protein on most days, without onion, garlic or roots", () => {
  const jain: Profile = { name: "J", sex: "male", age: 27, heightCm: 175, weightKg: 72, goal: "gain", diet: "jain", activity: "active", food: { allergies: [], avoid: [], regions: [], unavailable: [] } };
  const goal = targets(jain).protein;
  let near = 0;
  for (let d = 1; d <= 30; d++) {
    const items = todayItems(jain, `2026-12-${String(d).padStart(2, "0")}`);
    if (items.reduce((n, i) => n + (i.protein ?? 0), 0) >= goal * 0.9) near++;
    for (const i of items) if (i.meal) assert.ok(!/onion|garlic|ginger|potato|aloo|carrot|egg|chicken|fish/i.test(i.title ?? ""), i.title);
  }
  assert.ok(near >= 25, `${near} of 30 days`);
});
