import { expect, test } from "@playwright/test";

const profile = { name: "Test", sex: "male", age: 28, heightCm: 178, weightKg: 75, goal: "gain", diet: "omnivore", activity: "active" };
const save = (extra = {}) => ({ profile, logs: {}, water: {}, days: {}, ...extra });

test.beforeEach(async ({ page }) => {
  await page.addInitScript((s) => { if (!localStorage.getItem("mbm:v1")) localStorage.setItem("mbm:v1", s); }, JSON.stringify(save()));
});

test("Ask answers without crashing, and fits a phone", async ({ page }) => {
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
  await page.getByLabel(/what you ate/i).fill("500 ml milk");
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

test("Today shows the plan's vitamins and minerals, with a clear warning and no crash", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
  await page.addInitScript((s) => localStorage.setItem("mbm:v1", s), JSON.stringify(save({ profile: { ...profile, diet: "vegetarian", food } })));
  await page.goto("/app");
  await expect(page.getByText("of 16 nutrient goals hit")).toBeVisible();
  await page.getByText("See each vitamin and mineral").click();
  await expect(page.locator("summary", { hasText: "Vitamin B12" })).toBeVisible();
  // A row opens to show the details.
  await page.locator("summary", { hasText: "Vitamin B12" }).click();
  await expect(page.locator("details[open] details[open]").getByText("Goal from ICMR-NIN 2020")).toBeVisible();
  // The old Nutrition page now opens Progress, with the estimates warning.
  await page.goto("/app/nutrition");
  await expect(page).toHaveURL(/\/app\/progress#nutrients$/);
  await expect(page.getByRole("heading", { name: "Vitamins and minerals you ate" })).toBeVisible();
  await expect(page.getByRole("note")).toContainText("Estimates only");
  await expect(page.getByRole("note")).toContainText("not a medical service");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("Progress counts the vitamins in a meal logged in plain words", async ({ page }) => {
  const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
  // Seed once, so the meal logged below survives page loads.
  await page.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("mbm:v1", s); } }, JSON.stringify(save({ profile: { ...profile, diet: "vegetarian", food } })));
  await page.goto("/app/progress");
  await expect(page.getByText("No day this week has at least half your calories logged")).toBeVisible();
  // Log a big enough day in plain words, using the offline reader.
  await page.goto("/app/log?meal=lunch");
  await page.getByLabel(/what you ate/i).fill("6 roti, 2 katori dal, 2 katori rajma, 2 glass milk, 1 slice pizza, 3 banana");
  await page.getByRole("button", { name: "Analyze" }).click();
  await page.getByRole("button", { name: "Add to lunch" }).click();
  await expect(page).toHaveURL(/\/app\?day=/);
  await page.goto("/app/progress");
  await expect(page.getByText("Daily average of 1 day you logged in full")).toBeVisible();
  await page.getByText("How we work this out").click();
  await expect(page.getByText("No recipe for: Pizza")).toBeVisible();
  await page.locator("#nutrients").getByText("See each vitamin and mineral").click();
  await expect(page.locator("#nutrients summary", { hasText: "Calcium" })).toBeVisible();
});

test("Today shows the nutrient goals the plan hits, and a swap idea can be applied", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
  await page.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("mbm:v1", s); } },
    JSON.stringify(save({ profile: { ...profile, sex: "female", weightKg: 60, goal: "lose", activity: "light", diet: "vegan", food } })));
  await page.goto("/app");
  await expect(page.getByText("of 16 nutrient goals hit")).toBeVisible();
  const swap = page.getByRole("button", { name: /^Swap \w+ to / }).first();
  if (await swap.count()) {
    const name = (await swap.getAttribute("aria-label"))!;
    const [, when, title] = name.match(/^Swap (\w+) to (.+)$/)!;
    await swap.click();
    await expect(page.getByRole("heading", { name: title }).first()).toBeVisible();
    // The swap is saved for that meal.
    expect(await page.evaluate((w) => Object.values(JSON.parse(localStorage.getItem("mbm:v1")!).days).some((d) => (d as { swaps?: Record<string, unknown> }).swaps?.[w.toLowerCase()]), when)).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("plan a day in Today: add a food, change a portion, and plan tomorrow separately", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
  await page.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("mbm:v1", s); } },
    JSON.stringify(save({ profile: { ...profile, diet: "vegetarian", food } })));
  await page.goto("/app");
  const lunch = page.locator("article").filter({ hasText: /Lunch · from my plan/ });
  const kcal = async () => Number((await lunch.getByText(/kcal ·/).last().innerText()).match(/([\d,]+) kcal/)![1].replace(",", ""));

  // Add a food to lunch.
  await lunch.getByRole("button", { name: "Edit Lunch" }).click();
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
  await lunch.getByRole("button", { name: "Done", exact: true }).click();

  // Tomorrow is planned on its own, with nothing to tick yet.
  await page.getByRole("button", { name: "Next day" }).click();
  await expect(page.getByRole("heading", { name: "Tomorrow" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Done: / })).toHaveCount(0);
  await lunch.getByRole("button", { name: "Edit Lunch" }).click();
  await expect(lunch.getByText("Added")).toHaveCount(0);
  await page.getByRole("button", { name: "Previous day" }).click();
  await lunch.getByRole("button", { name: "Edit Lunch" }).click();
  await expect(lunch.getByText("Added")).toBeVisible();

  // Remove it again.
  await lunch.getByRole("button", { name: "Remove Guava" }).click();
  await expect(lunch.getByText("Added")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("old My Plan links open Today on the same day", async ({ page }) => {
  await page.goto("/app/plan");
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("navigation").first().getByRole("link", { name: "My Plan" })).toHaveCount(0);
});

const seed = (s: string) => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("mbm:v1", s); } };
const anyFood = { allergies: [], avoid: [], regions: [], unavailable: [] };

test("change the goal right on Today", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(seed, JSON.stringify(save({ profile: { ...profile, diet: "vegetarian", food: anyFood } })));
  await page.goto("/app");
  await expect(page.getByText("Goal: Build muscle")).toBeVisible();
  await page.getByRole("button", { name: "Change goal" }).click();
  await page.getByRole("button", { name: "Maintain" }).click();
  await page.getByLabel("Calories (kcal)").fill("2400");
  await expect(page.getByRole("status").filter({ hasText: "Your plan will aim for" })).toContainText("2,400 kcal");
  await page.getByRole("button", { name: "Save goal" }).click();
  await expect(page.getByText("Goal: Maintain")).toBeVisible();
  await expect(page.getByText(/2,400 kcal ·/)).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("mbm:v1")!).profile);
  expect(saved.goal).toBe("maintain");
  expect(saved.targetOverrides.kcal).toBe(2400);
  expect(errors).toEqual([]);
});

test("make your own food and add it to a meal", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(seed, JSON.stringify(save({ profile: { ...profile, diet: "vegetarian", food: anyFood } })));
  await page.goto("/app/profile/foods");
  await page.getByRole("button", { name: /Make it from ingredients/ }).click();
  await page.getByLabel("Name").fill("Mom's dal");
  await page.getByLabel("Find an ingredient").fill("toor");
  await page.getByRole("button", { name: /^\+ .*[Tt]oor/ }).first().click();
  await page.getByLabel(/^Grams of/).fill("40");
  await page.getByRole("button", { name: "Save food" }).click();
  await expect(page.getByText("Mom's dal")).toBeVisible();

  await page.goto("/app");
  const lunch = page.locator("article").filter({ hasText: /Lunch · from my plan/ });
  await lunch.getByRole("button", { name: "Edit Lunch" }).click();
  await lunch.getByRole("button", { name: "+ Add food" }).click();
  await lunch.getByLabel("Add a food to this meal").fill("mom");
  await lunch.getByRole("button", { name: /Mom's dal/ }).click();
  await expect(lunch.getByText("Mom's dal").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("vitamins from supplements count, and too much is flagged", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const supplements = [{ name: "Vitamin D3", timing: "morning", dose: { count: 1, unit: "capsule" } }];
  await page.addInitScript(seed, JSON.stringify(save({ profile: { ...profile, diet: "vegetarian", food: anyFood, supplements } })));
  await page.goto("/app/profile/supplements");
  await page.getByRole("button", { name: "Open Vitamin D3" }).click();
  const box = page.locator("details", { hasText: "Vitamins and minerals (optional)" });
  await box.locator("summary").click();
  await box.getByLabel("Nutrient").selectOption({ label: "Vitamin D" });
  await box.getByLabel("Amount", { exact: true }).fill("5000");
  await box.getByLabel("Unit", { exact: true }).selectOption({ label: "IU" });
  await box.getByRole("button", { name: "Add", exact: true }).click();
  await expect(box.getByText("125 µg (5,000 IU)")).toBeVisible();
  // Saving goes back to Today.
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForURL(/\/app$/);

  // Today's plan check shows the warning.
  await expect(page.getByText("Above the safe upper limit for vitamin D. Talk to your doctor before taking more.")).toBeVisible();
  await page.locator("#plan-ideas").getByText("See each vitamin and mineral").click();
  await page.locator("#plan-ideas summary", { hasText: "Vitamin D" }).click();
  await expect(page.locator("details[open]").getByText(/From supplements: 125 µg/)).toBeVisible();
  await expect(page.locator("details[open]").getByRole("alert")).toContainText("Talk to your doctor");
  expect(errors).toEqual([]);
});

test("a weekly supplement is saved with its day", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const supplements = [{ name: "D3 60K", timing: "morning", dose: { count: 1, unit: "sachet" } }];
  await page.addInitScript(seed, JSON.stringify(save({ profile: { ...profile, diet: "vegetarian", food: anyFood, supplements } })));
  await page.goto("/app/profile/supplements");
  await page.getByRole("button", { name: "Open D3 60K" }).click();
  await page.getByLabel("How often").selectOption({ label: "Once a week" });
  await page.getByLabel("On", { exact: true }).selectOption({ label: "Sunday" });
  await expect(page.getByText("Today shows it only on that day.")).toBeVisible();
  // Saving goes back to Today, which says the plan was updated because the schedule changed.
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForURL(/\/app\?changed=supplements$/);
  await expect(page.getByText(/We updated today's meals/)).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("mbm:v1")!).profile.supplements[0]);
  expect([saved.every, saved.on]).toEqual(["week", 0]);
  await page.goto("/app/profile/supplements");
  await expect(page.getByText(/Every Sunday/).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("a new user gets a meal plan in 4 steps", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.removeItem("mbm:v1"); } });
  await page.goto("/app");
  // 1. Diet and allergies.
  await expect(page.getByText("Step 1 of 4 · Dietary preferences")).toBeVisible();
  await page.getByRole("radio", { name: /Everything/ }).click();
  await page.getByRole("button", { name: "No allergies" }).click();
  await page.getByRole("button", { name: "Next: Your goal" }).click();
  // 2. Name and goal.
  await page.getByPlaceholder("Your first name").fill("Arjun");
  await page.getByRole("radio", { name: /Build muscle/ }).click();
  await page.getByRole("button", { name: "Next: Dishes you like" }).click();
  // 3. Swipe: love the first card with the button and skip the next with the arrow key.
  await expect(page.getByText("1 of 8")).toBeVisible();
  const first = (await page.getByRole("heading", { level: 2 }).first().textContent())!;
  await page.getByRole("button", { name: `Love ${first}` }).click();
  await expect(page.getByText("Favourites picked: 1")).toBeVisible();
  await page.getByLabel(/Meal cards/).press("ArrowLeft");
  await expect(page.getByText("3 of 8")).toBeVisible();
  await page.getByRole("button", { name: "Next: Body & activity" }).click();
  // 4. Body and activity, with the targets shown before the plan.
  await page.getByRole("button", { name: "Male", exact: true }).click();
  await page.locator("#onboarding-age").fill("28");
  await page.locator("#onboarding-height").fill("178");
  await page.locator("#onboarding-weight").fill("75");
  await page.getByRole("radio", { name: /Very active/ }).click();
  await expect(page.getByText("kcal a day")).toBeVisible();
  await page.getByRole("button", { name: "See my meal plan" }).click();
  // Straight to a plan: no second food screen.
  await expect(page.getByText("Tell us what you eat")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "I ate this" })).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("mbm:v1")!).profile);
  expect(saved.food.allergies).toEqual([]);
  expect(saved.diet).toBe("omnivore");
  expect(saved.food.liked).toHaveLength(1);
  expect(saved.food.skipped).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("Today's Next card logs the planned meal in one tap, and a past meal can be logged again", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const y = new Date(Date.now() - 86400000);
  const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
  const oats = { name: "Oats", qty: "1 cup cooked", kcal: 166, protein: 6, carbs: 28, fat: 3.6, ref: "i:oats", refAmount: 44 };
  const logs = { [yesterday]: [{ id: "y1", time: 1, meal: "breakfast", text: "oats", items: [oats] }] };
  await page.addInitScript(seed, JSON.stringify(save({ logs, profile: { ...profile, diet: "vegetarian", food: anyFood } })));
  await page.goto("/app");
  const next = page.getByText(/^Next · /);
  const first = await next.innerText();
  await page.getByRole("button", { name: "I ate this" }).click();
  await expect(next).not.toHaveText(first);
  expect(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("mbm:v1")!).logs).flat().length)).toBe(2);

  await page.getByRole("link", { name: "Add a meal" }).click();
  await page.getByRole("button", { name: /^Oats/ }).click();
  await expect(page.getByText("166 kcal").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("a diet picked on the landing page is already chosen in setup", async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.removeItem("mbm:v1"); } });
  await page.goto("/");
  await page.getByRole("button", { name: "Jain" }).click();
  await expect(page.getByRole("button", { name: "Jain" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: /Build my meal plan/ }).click();
  await expect(page.getByText("Step 1 of 4 · Dietary preferences")).toBeVisible();
  await expect(page.getByRole("radio", { name: /^Jain/ })).toHaveAttribute("aria-checked", "true");
});

test("Dish preferences starts with dishes for what the person was low on this week", async ({ page }) => {
  const food = { allergies: [], avoid: [], regions: [], unavailable: [] };
  await page.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("mbm:v1", s); } },
    JSON.stringify(save({ profile: { ...profile, sex: "female", goal: "lose", activity: "sedentary", diet: "vegetarian", food } })));
  await page.goto("/app/profile/dishes");
  await expect(page.getByText(/Log a few full days and the cards will start/)).toBeVisible();
  await page.goto("/app/log?meal=lunch");
  await page.getByLabel(/what you ate/i).fill("6 roti, 2 bowls rice, 2 katori dal tadka");
  await page.getByRole("button", { name: "Analyze" }).click();
  await page.getByRole("button", { name: "Add to lunch" }).click();
  await expect(page).toHaveURL(/\/app\?day=/);
  await page.goto("/app/profile/dishes");
  await expect(page.getByRole("heading", { name: "Dishes to fill your gaps" })).toBeVisible();
  await expect(page.getByText(/you've been low on .*Vitamin B12/)).toBeVisible();
  await expect(page.getByText(/Helps your low /).first()).toBeVisible();
});
