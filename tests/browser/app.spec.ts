import { expect, test } from "@playwright/test";

const profile = { name: "Test", sex: "male", age: 28, heightCm: 178, weightKg: 75, goal: "gain", diet: "omnivore", activity: "active" };
const save = (extra = {}) => ({ profile, logs: {}, water: {}, days: {}, ...extra });

test.beforeEach(async ({ page }) => {
  await page.addInitScript((s) => { if (!localStorage.getItem("mbm:v1")) localStorage.setItem("mbm:v1", s); }, JSON.stringify(save()));
});

test("Ask AI answers without crashing, and fits a phone", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/app/ask");
  await page.getByLabel("Your question").fill("What should I eat to gain weight?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("To gain muscle")).toBeVisible();
  await expect(page.getByText("AI isn't available right now")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("link", { name: "Progress" }).last().click();
  await expect(page.getByRole("heading", { name: "Progress" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("500 ml of milk is about 250 kcal", async ({ page }) => {
  await page.goto("/app/log?meal=snack");
  await page.getByPlaceholder("…or type it").fill("500 ml milk");
  await page.getByRole("button", { name: "Analyze" }).click();
  await expect(page.getByText("Total 250 kcal")).toBeVisible();
});

test("negative food is refused and huge food is questioned", async ({ page }) => {
  await page.goto("/app/log?meal=snack");
  await page.getByRole("button", { name: "Enter it by hand" }).click();
  await page.getByLabel("Food name").fill("X");
  await page.getByLabel("Calories").fill("-500");
  await page.getByRole("button", { name: "Add to snack" }).click();
  await expect(page.getByText("can't be below 0")).toBeVisible();
  await page.getByLabel("Calories").fill("61000");
  await page.getByRole("button", { name: "Add to snack" }).click();
  await expect(page.getByText("Is this right?")).toBeVisible();
  await page.getByRole("button", { name: "Yes, save it" }).click();
  await expect(page).toHaveURL(/\/app\?day=/);
});

test("the demo asks before replacing data", async ({ page }) => {
  const name = () => page.evaluate(() => JSON.parse(localStorage.getItem("mbm:v1")!).profile.name);
  let asked = 0;
  page.once("dialog", (d) => { asked++; void d.dismiss(); });
  await page.goto("/app?demo=1");
  await expect(page.getByRole("heading", { name: "Hi, Test" })).toBeVisible();
  expect(asked).toBe(1);
  expect(await name()).toBe("Test");
  page.once("dialog", (d) => void d.accept());
  await page.goto("/app?demo=1");
  await expect(page.getByRole("heading", { name: "Hi, Alex" })).toBeVisible();
});

test("a very low target is raised and explained", async ({ page }) => {
  await page.addInitScript((s) => localStorage.setItem("mbm:v1", s), JSON.stringify(save({ profile: { ...profile, sex: "female", age: 60, heightCm: 150, weightKg: 42, goal: "lose", activity: "sedentary" } })));
  await page.goto("/app/profile");
  await expect(page.getByText(/^1,200 kcal/)).toBeVisible();
  await expect(page.getByText("We raised your target")).toBeVisible();
});

for (const path of ["privacy", "terms"]) test(`${path} page opens`, async ({ page }) => {
  expect((await page.goto(`/${path}`))?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("Nutrition shows estimates for the plan, with a clear warning and no crash", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
  await page.addInitScript((s) => localStorage.setItem("mbm:v1", s), JSON.stringify(save({ profile: { ...profile, diet: "vegetarian", food } })));
  await page.goto("/app/nutrition");
  await expect(page.getByRole("heading", { name: "Nutrition" })).toBeVisible();
  await expect(page.getByRole("note")).toContainText("Estimates only");
  await expect(page.getByRole("note")).toContainText("not a medical service");
  await expect(page.locator("summary", { hasText: "Vitamin B12" })).toBeVisible();
  await expect(page.getByText("of 16 nutrient goals hit")).toBeVisible();
  // A row opens to show the details.
  await page.locator("summary", { hasText: "Vitamin B12" }).click();
  await expect(page.locator("details[open]").getByText("Goal from ICMR-NIN 2020")).toBeVisible();
  await page.getByRole("button", { name: "Plan: today" }).click();
  await expect(page.getByRole("button", { name: "Plan: today" })).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("What I ate counts a meal logged in plain words", async ({ page }) => {
  const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
  // Seed once, so the meal logged below survives page loads.
  await page.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("mbm:v1", s); } }, JSON.stringify(save({ profile: { ...profile, diet: "vegetarian", food } })));
  await page.goto("/app/nutrition");
  await page.getByRole("button", { name: "What I ate" }).click();
  await expect(page.getByText("No day in the last week")).toBeVisible();
  // Log a big enough day in plain words, using the offline reader.
  await page.goto("/app/log?meal=lunch");
  await page.getByPlaceholder("…or type it").fill("6 roti, 2 katori dal, 2 katori rajma, 2 glass milk, 1 slice pizza, 3 banana");
  await page.getByRole("button", { name: "Analyze" }).click();
  await page.getByRole("button", { name: "Add to lunch" }).click();
  await expect(page).toHaveURL(/\/app\?day=/);
  await page.goto("/app/nutrition");
  await page.getByRole("button", { name: "What I ate" }).click();
  await expect(page.getByText("Average of 1 day you logged")).toBeVisible();
  await page.getByText("How we work this out").click();
  await expect(page.getByText("No recipe for: Pizza")).toBeVisible();
  await expect(page.locator("summary", { hasText: "Calcium" })).toBeVisible();
});

test("My Plan shows the nutrient goals it hits, and a swap idea can be applied", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
  await page.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("mbm:v1", s); } },
    JSON.stringify(save({ profile: { ...profile, sex: "female", weightKg: 60, goal: "lose", activity: "light", diet: "vegan", food } })));
  await page.goto("/app/plan");
  await expect(page.getByText("of 16 nutrient goals hit")).toBeVisible();
  const swap = page.getByRole("button", { name: /^Swap \w+ to / }).first();
  if (await swap.count()) {
    const name = (await swap.getAttribute("aria-label"))!;
    const [, when, title] = name.match(/^Swap (\w+) to (.+)$/)!;
    await swap.click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    // The swap is saved for that meal.
    expect(await page.evaluate((w) => Object.values(JSON.parse(localStorage.getItem("mbm:v1")!).days).some((d) => (d as { swaps?: Record<string, unknown> }).swaps?.[w.toLowerCase()]), when)).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("plan a day: add a food, change a portion, and plan tomorrow separately", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
  await page.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("mbm:v1", s); } },
    JSON.stringify(save({ profile: { ...profile, diet: "vegetarian", food } })));
  await page.goto("/app/plan");
  const lunch = page.locator("li", { has: page.getByText("Lunch", { exact: true }) }).first();
  const kcal = async () => Number((await lunch.getByText(/kcal ·/).last().innerText()).match(/([\d,]+) kcal/)![1].replace(",", ""));

  // Add a food to lunch.
  const before = await kcal();
  await lunch.getByRole("button", { name: "+ Add food" }).click();
  await lunch.getByLabel("Add a food to this meal").fill("guava");
  await lunch.getByRole("button", { name: /Guava/ }).click();
  await expect(lunch.getByText("Added")).toBeVisible();
  expect(await kcal()).toBeGreaterThan(before);

  // Change a portion.
  const withGuava = await kcal();
  await lunch.getByRole("button", { name: "More Guava" }).click();
  await expect.poll(kcal).toBeGreaterThan(withGuava);

  // Picking a different meal keeps the added food.
  await lunch.getByRole("button", { name: "Swap Lunch" }).click();
  await lunch.getByRole("button", { name: /nutrient goal/ }).first().click();
  await expect(lunch.getByText("Added")).toBeVisible();

  // Tomorrow is planned on its own.
  await page.getByRole("button", { name: "Tomorrow" }).click();
  await expect(page.getByText("Plan for Tomorrow")).toBeVisible();
  await expect(page.getByText("Added")).toHaveCount(0);
  await page.getByRole("button", { name: "Today" }).click();
  await expect(lunch.getByText("Added")).toBeVisible();

  // Remove it again.
  await lunch.getByRole("button", { name: "Remove Guava" }).click();
  await expect(lunch.getByText("Added")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
