# Nutrition Intelligence: plan

Status: approved with changes (see "Decisions" at the end). Phase 1 is built.
Written 4 December 2026, against `main` at `cb74818`.

**In one line:** add vitamins, minerals, fibre and fat types to MindBodyMeal step by step. Start with the meal plan, where the app knows exactly what is in each dish. Leave blood reports for last. Everything uses free tools only.

---

## 1. How the app works today

| Part | What it is |
|---|---|
| Website and app | Next.js 16 and React 19, hosted on Vercel. Almost all screens run in the browser. |
| Saved data | Guests: the browser only. Signed in: Google Firestore, under `users/{uid}`, with `entries` (meals), `water`, `days` (checklist, activity, weight, sleep, mood) and `aiUsage`. The profile, including supplements and food preferences, is one document. |
| Who can read what | `firestore.rules`: each person can read and write only their own data. Every field is checked. |
| Server | Three routes: `/api/parse` (meal text to food items), `/api/ask` (questions), `/api/supplement` (product lookup). |
| AI | Google Gemini 2.5 Flash. Only for signed-in users, 30 uses a day each. It is off right now because no key is set. |
| Food data | `src/lib/meals.ts`: about 70 raw ingredients per 100 g, about 80 dishes written as recipes in grams, and about 90 meals. `src/lib/foods.ts`: about 70 other common foods with fixed totals. |
| Nutrients stored | Only calories, protein, carbs and fat. |
| Targets | Calories and macros from the Mifflin-St Jeor formula. Minimum 1,200 kcal. |
| Supplements | Name, dose, amount per unit, time of day, and protein and calories for protein powders. |
| Tests | Unit tests, browser tests and database rule tests, all run on every pull request. |

### What this means for the new feature

- **The meal plan is the best starting point.** Every planned dish is a recipe of raw ingredients in grams. Add nutrient values to the about 70 ingredients, and every dish, meal, swap and portion change gets them automatically.
- **Logged meals are harder.** Planned meals marked Done, and Indian dishes typed into the log, use the same recipes. But about 70 other foods, like pizza or burger, are fixed totals. AI-estimated foods are just four numbers. For these, the app cannot know vitamins or minerals yet.
- **Supplements don't say which nutrient they contain.** "1,000 IU" doesn't say vitamin D, and a multivitamin can contain 20 nutrients.
- **Targets exist only for calories and macros.** The profile has age and sex, but not pregnancy or breastfeeding.

---

## 2. Rules every part must follow

1. **Code does the maths, never AI.** AI may read text and explain results. Every number shown comes from code with tests.
2. **Each nutrient value names where it came from**, and how sure we are: measured, calculated or missing.
3. **Missing is not zero.** If a food has no vitamin D value, the day's vitamin D shows "not enough data", not 0.
4. **Show how much of the day we could measure.** For example: "Based on 82% of today's calories. Pizza has no vitamin data."
5. **Food, supplements and the total are always shown separately.**
6. **One serious problem always appears above any score**, such as very low B12 or too much sodium.
7. **No diagnosis, and no supplement or dose from one blood result.** Safety messages come from fixed rules, not from AI.
8. **Nothing extracted from a report counts until the person checks and confirms it.**

---

## 3. Food data sources

| Source | Use it for | Can we reuse it? |
|---|---|---|
| **USDA FoodData Central** | Most raw ingredients: grains, pulses, milk, meat, vegetables, fruit, nuts and oils. It has most vitamins and minerals, plus fibre, sugars and fat types. | Yes. Public domain. |
| **Indian Food Composition Tables 2017** (IFCT, from ICMR's National Institute of Nutrition, NIN) | Indian ingredients USDA lacks or measures differently: ragi, jowar, bajra, rohu, Indian dals and greens. | **Unclear.** The PDF is free to read, but I found no license to copy its data. The open-source copies online are licensed by whoever packaged them, not by NIN. **Ask NIN for written permission before using it.** |
| **USDA nutrient retention factors** | Vitamins lost when cooking: boiling, frying, pressure cooking. | Yes. Public domain. |
| **USDA, FDA and NIH iodine database** | Iodine. Most food tables lack it. | Yes. Public domain. |

**Gaps to expect:**
- **Iodine:** in India it mostly comes from iodised salt. The app should show it as "depends on your salt".
- **Biotin:** mostly missing.
- **Vitamin D:** only in a few foods.
- **Trans fats:** sparse.
- **Added sugar:** easy to count exactly, because sugar and jaggery are recipe ingredients.

**For each ingredient, store:** about 35 nutrient values per 100 g, the source and food code, the date checked, a confidence level, a typical serving in grams, and a rough cost (low, medium or high) for budget-aware suggestions.

**Checking:** each value is entered once, then checked again by a second person or a script against the source. Tests lock in known examples. For example, 100 g raw toor dal must match its source entry, rounded.

### Daily targets

- **Source:** ICMR-NIN "Nutrient Requirements for Indians, 2020". It gives, by age, sex, pregnancy and breastfeeding:
  - **Average requirement (EAR):** half of healthy people need less than this.
  - **Recommended amount (RDA):** what an individual should aim for.
  - **Upper limit (TUL):** don't regularly go above this.
- **Copying the tables:** from the official NIN PDF, not secondary copies, with each row checked twice.
- **Each upper limit records whether it applies to all sources or only supplements.** For magnesium, for example, many standards apply the limit to supplements only.
- **Fats, fibre and sugar:** sodium, saturated fat, fibre and added sugar use percentage-of-calories or per-1,000-kcal guidelines, with the source named.

### Status labels

| Label | Meaning |
|---|---|
| Low | Below the average requirement |
| Could improve | Between average and recommended |
| On target | At or above recommended |
| Above target | Fine, unless the nutrient has a limit |
| Too much | Above the upper limit |
| Not enough data | Less than 80% of the day's calories have values for this nutrient |

---

## 4. Proposed design

All new calculation code lives in `src/lib/nutrition/` as small pure functions with tests, like the existing `meals.ts`. It runs in the browser, so guests get it too, and no new server is needed until blood reports.

| Module | Does |
|---|---|
| `nutrients.ts` | The list of nutrients, their units and unit conversion: IU to µg, µg RAE and so on |
| `ingredients.ts` | Per-100 g values, source and confidence for each ingredient |
| `recipe.ts` | Dish nutrients = sum of (ingredient × grams), with cooking losses applied |
| `targets.ts` | Personal targets and limits from age, sex and life stage |
| `analyse.ts` | Per food, per meal, per day and 7-day average, with % of target, status, and how much of the day was measurable |
| `gaps.ts` | Ranks gaps, finds which foods contribute most, and suggests foods that fit diet, allergies, region and budget |
| `compare.ts` | Before and after for any swap, portion change or add-on |
| `supplementNutrients.ts` | Nutrients from supplements, overlaps between products, and supplement-only limits |
| `score.ts` | The coverage score and its explanation |
| `biomarkers.ts` (phase 4) | Lab test names, units, unit conversion and safety rules |

### Cooking oil and recipe versions

Recipes are already in grams of raw ingredients. Each dish gets optional versions such as "low oil" or "restaurant style", with different oil or ghee amounts. For example, paneer bhurji with 100 g paneer and 1 tablespoon of oil versus 1 teaspoon. Cooking method sets the vitamin-loss factors.

### The score

- **Coverage:** the share of tracked nutrients that are On target or better, counting only nutrients with enough data.
- **Macro balance:** protein, fat and carbs against targets, as Good, Fair or Off.
- **Always listed above the score:** anything Low by a lot, anything Too much, and fibre or sodium far from target.
- **A "How is this worked out?" link** explains it in three lines.

---

## 5. Data changes

| Where | Change | Phase |
|---|---|---|
| Meal plan | No saved changes. Nutrients are calculated each time from recipes. | 1 |
| Profile | Optional `lifeStage`: "pregnant" or "breastfeeding". Asked in Profile, not at first sign-up. | 1 |
| Logged meals (`entries`) | Each food may also store `ref` (a dish or ingredient id) and `grams`, so nutrients can be worked out again later with better data. Old meals stay as they are. Update `parseEntry` so it no longer drops these fields. | 2 |
| Supplements (inside profile) | Add `brand`, `frequency`, and a `nutrients` list of nutrient, amount, unit and "elemental" yes or no. Keep `protein` and `kcal`. | 3 |
| New: `users/{uid}/consents/{type}` | Records what the person agreed to, which version, and when | 4 |
| New: `users/{uid}/reports/{id}` | Test date, lab name, status ("needs review" or "confirmed"), and results: test name, value, unit, lab range, lab flag, and whether the person confirmed it | 4 |
| `firestore.rules` and tests | Owner-only access. Report results can only be marked confirmed by the person. Size limits. | 3–4 |
| Delete account | Also deletes reports and consents | 4 |

**Report files:** I recommend **not keeping the original PDF or photo.** We read it, show the extracted values for checking, then throw the file away. This avoids needing Firebase file storage, which now needs the paid Blaze plan, and it avoids holding the most sensitive document we would ever have. People keep their own copy.

---

## 6. Server routes

| Route | Phase | What it does |
|---|---|---|
| None for nutrients | 1–3 | Calculated in the browser |
| `/api/parse` (change) | 2 | AI returns food ids and grams from our list, and code calculates the nutrients. Foods not on our list keep today's four numbers and are marked "not measured". |
| `/api/supplement` (extend) | 3 | Also reads "per serving" nutrient amounts from product pages. The person always checks them. |
| `/api/reports/extract` (new) | 4 | Signed-in users only, after consent. Takes one PDF, JPG or PNG up to 10 MB. Returns a draft list of results. Saves nothing on the server, and keeps nothing in logs. |
| `/api/coach` (replaces `/api/ask` for signed-in users) | 5 | The browser sends a summary its own code worked out, such as targets, 7-day intake, gaps, supplements and confirmed lab results, only if the person switched it on. AI explains. The reply lists which numbers it used. |

All routes keep the existing sign-in check, daily limits and hourly limits.

---

## 7. Screens

The spec lists 8 sections. On a phone, 8 tabs is too many, so they fit into the existing layout:

| Spec section | Where it goes |
|---|---|
| Food Diary | **Today**, as now, plus a small "nutrients today" link |
| Diet Planner | **My Plan**, plus a nutrient panel and a compare screen |
| Nutrition Overview, Macro & Micro Analysis | **New Nutrition tab**, replacing nothing |
| Progress & Trends | **Progress**, plus nutrient trends |
| AI Nutrition Coach | **Ask** (was "Ask AI") |
| Supplement Tracker | **Supplements**, as now, plus nutrients |
| Health Reports | **New page under Profile**, phase 4 |

Bottom bar on phones: **Today · Plan · Nutrition · Coach · Progress**. Supplements, Health reports and Profile sit at the top, as Supplements and Profile do now.

### Nutrition tab (phase 1)

```
Nutrition                      [Today ▾] [Plan | What I ate]
┌──────────────────────────────────────────────┐
│ ⚠ Needs attention                            │
│  Vitamin B12   Low · 0.6 of 2.2 µg           │
│  Fibre         Low · 18 of 40 g              │
└──────────────────────────────────────────────┘
 Coverage 74%  ·  Macro balance Good  ·  How is this worked out?
 Based on 100% of planned calories

 Macros   Protein ███████████ 150/150 g
          Carbs   █████████░░ 380/441 g
          Fat     ████████░░░  88/102 g   Saturated 31 g (limit 36)
          Fibre   ████░░░░░░░  18/40 g

 Vitamins and minerals            [Show all 25]
  Calcium     ██████████░  910 mg  91%   On target
  Iron        ███████░░░░   12 mg  63%   Could improve  ›
  Magnesium   ██████░░░░░  280 mg  64%   Could improve  ›
  Sodium      ███████████ 2.1 g    near limit           ›
  Vitamin D   — not enough data                         ›
```

Tapping a nutrient opens:
- what it does, in one line
- the top 3 foods giving it today
- 2–3 foods to add that fit the person's diet, allergies and region
- what each addition changes: calories, protein, and the nutrient itself

### Compare before changing a plan (phase 2)

```
Add 1 handful roasted pumpkin seeds to breakfast?
                Now     After
Calories       3,167    3,330  (+163)
Protein         188 g    196 g
Magnesium       280 mg   430 mg   Could improve → On target
               [Keep as is]   [Add it]
```

### Health reports (phase 4)

```
Health reports                     [+ Upload report]
 12 Nov 2026 · ABC Labs · Confirmed
 03 May 2026 · ABC Labs · Needs your check (2 values)

Check what we read           12 Nov 2026
 Vitamin D, 25-OH   14 ng/mL   lab range 30–100   ▼ Low    [Edit]
 Ferritin           ?          couldn't read             [Add]
 Haemoglobin        13.9 g/dL  lab range 13–17   Normal  [Edit]
   [These are right — save]  [Discard]
```

Phones get the same layout with one card per item. The most important item shows first, and the details open on tap.

---

## 8. How AI is used

| Task | AI does | Code does |
|---|---|---|
| Reading meal text | Picks foods from our list and estimates grams | All nutrient maths |
| Reading lab reports | Reads test names, values, units, ranges and dates as structured data | Checks units, converts them, rejects impossible values, compares with the lab's own range |
| Explaining results | Writes the explanation from a fixed list of facts | Decides every number, every status and every safety message |
| Coach | Answers using the person's summary | Builds the summary. Shows the numbers next to the answer. |

**Safety rules, fixed in code:**
- Anything urgent is flagged from the lab's own flags and a small fixed list of critical values. The app then says to contact a doctor, before any AI text.
- Nothing ever suggests a supplement dose.
- For the spec's scenarios (low vitamin D, low B12, low ferritin, high LDL), the response follows a fixed template:
  1. the measured value and the lab's range
  2. food sources that fit the person's diet
  3. what food alone can and can't fix
  4. see a doctor
- **AI for health data must run on Gemini's paid tier.** On the free tier, Google may use what is sent to improve its products, and people may read it. The free tier is not acceptable for lab reports.

---

## 9. Privacy and security

- **Consent before any upload.** Say what is read, by whom (Google Gemini, paid tier), what is kept (only the values the person confirms) and how to delete it. Record the consent.
- **Report data is stored only for signed-in users**, under their own account, readable only by them.
- **Delete one report, or the whole account.** Both remove everything. Tests prove it, as they do for account deletion today.
- **No report files are kept on our server, and none go into logs.**
- **Update the Privacy page before phase 4 goes live.**
- **India's data protection law (DPDP Act 2023):** its rules were published in November 2025, and most duties, including consent, start by May 2027. A lawyer should review the consent text and how long data is kept.
- **Medical-device rules:** an app that interprets lab results may count as medical software. Get legal advice before phase 4.
- **Food values are estimates.** Every nutrient screen says so.

---

## 10. Phases

Sizes are rough: S = days, M = 1–2 weeks, L = several weeks.

| Phase | What ships | Size | Needs first |
|---|---|---|---|
| **1a. Data** (done) | Nutrient values for the about 70 ingredients, with sources, plus the nutrient list, units and targets | M | — |
| **1b. Nutrition tab, for the plan** (done) | Day and 7-day nutrient view, per meal and per food, statuses, the score, and "needs attention" | M | 1a |
| **2. Smarter planner** | Gap suggestions, add-ons, compare before changing, low-oil recipe versions, meal choice that considers top gaps | M | 1b |
| **2b. What I actually ate** (done) | Logged meals store food ids and grams, AI picks from our list, and screens show how much of the day was measurable | L | 1b |
| **3. Supplements** | Nutrients per product, food vs supplement vs total, duplicate warnings, supplement-only limits | M | 1a |
| **4. Health reports** | Consent, read on the device, check, confirm, history, delete, and fixed-template insights | L | Privacy update |
| **5. Coach** | Answers from the person's own data, nutrient trends, "what to eat tomorrow" | M | 2b, 3 |

**Each phase includes:** tests that check calculations against known source values, edge cases (missing data, unit mix-ups, life stages), browser tests for the new screens, and a short note on each decision in this folder.

---

## Decisions

The owner's answer, 4 December 2026: **no paid services of any kind, and tell people clearly that results are estimates, can vary, are recommendations only, and are not a medically approved service.** This changes the plan as follows. Where this section disagrees with anything above, this section wins.

1. **Data: USDA only.** USDA data is public domain and free. IFCT isn't used. It can be added later if NIN gives written permission (nin@ap.nic.in). Indian foods USDA doesn't have (ragi, poha, jaggery, makhana, methi leaves, murmura, hing) are shown as "no data". We never guess their values.
2. **Checking: automated tests plus clear warnings, instead of a dietitian.** Tests compare the data with the USDA source and catch wrong matches. Every nutrition screen says: estimates only, values can vary, suggestions only, not checked by a doctor or dietitian, not a medical service.
3. **Report files: never kept.**
4. **No paid AI, so blood reports are read on the person's own device.** Free open-source tools (pdf.js for PDFs, tesseract.js for photos) read the report in the browser. Nothing is uploaded, so free-tier Gemini, whose data can be read by Google, never sees health data. Explanations come from fixed rules in code, not AI. No Firebase Blaze plan is needed.
5. **No lawyer.** The warnings and Terms say this is not a medical service. The consent screen and delete options are still built, because India's DPDP Act applies whatever the warnings say.
6. **Navigation:** a Nutrition tab is added. "Ask AI" is renamed "Ask", since AI is often off and the basic answers aren't AI. It isn't called "Coach", because "Coach plan" already means a human coach in the app.

### What phase 1 built

- `scripts/build-nutrients.py` turns the USDA SR Legacy CSV files into `src/lib/nutrition/ingredientNutrients.ts`. Each ingredient records its USDA food id, how good the match is (exact, similar or missing) and a note when a similar food stands in.
- `src/lib/nutrition/nutrients.ts`: 16 nutrients, targets and statuses. Targets come from ICMR-NIN 2020, plus fibre (US Institute of Medicine), potassium and saturated fat (WHO).
- `src/lib/nutrition/analyse.ts`: adds up nutrients by ingredient weight, shows how much of the food has data, and gives no result when under 85% does.
- The Nutrition tab: today or the next 7 days' average, problems first, food ideas that suit the person's diet, and how the numbers are worked out.
- Not counted yet: supplements, sodium (recipes don't list salt) and cooking losses (there's a warning instead).

### What phase 2b built ("What I ate")

- Each logged food can record the recipe or ingredient it came from (`ref`, such as `d:dal` or `i:egg`) and how much (`refAmount`: portions or grams). This is set by the app's own food reader and by meals marked done from the plan. Changing the amount with + or − scales it.
- Foods with no recipe count only for calories. This includes foods read by AI, foods typed in by hand, and anything whose name or amount was edited. Those calories lower the share of food we could measure, so a day of mostly unknown food shows "Not enough data" instead of a low number.
- Old meals saved before this change have no link and count as unknown.
- The view averages the last 7 days. It skips days with under half the person's calories logged, because those would make everything look low.

### What phase 2 built (nutrient-aware planning)

- **The planner aims for vitamins and minerals.** After it picks a day's meals for calories and protein, it tries other meals in their place. It keeps a swap only if all of these are true:
  - it hits more nutrient goals
  - it has at least as much protein
  - calories stay within 10% (or 60 kcal) of the first pick
  - it doesn't move the meal further from its calorie goal
  - it doesn't break a goal that was already met

  Meals the person chose themselves are never changed. The day's seed picks which third of the meal list it tries, so days stay varied. Results for 30 days per test eater:

  | Test eater | Goals hit (of 16) |
  |---|---|
  | Vegetarian man, gain | 12.2 → 13.2 |
  | Vegan woman, lose | 6.6 → 7.5 |
  | Omnivore woman | 9.2 → 11.3 |
  | Jain man | 8.6 → 9.3 |

  In every case protein went up and calories stayed about the same.
- **My Plan shows "N of 16 nutrient goals hit"**, plus up to two one-tap swaps and two small add-ons that fit the calories left. Low nutrients, and going over the saturated-fat limit, count double. Vitamin D isn't chased with food.
- **The Nutrition page** now has a big headline number, one sentence on what matters most, a bar split by status, and grouped rows you can tap for details. Each status has its own colour, icon and word, and the colours were checked for colour blindness.

### What phase 2c built (editing the plan)

- **Plan up to 7 days ahead.** My Plan has a day picker for today and the next 6 days. Each day keeps its own changes. On the day itself, you tick meals off in Today.
- **Change amounts.** Each portion has − and + buttons, within the dish's own limits.
- **Add food.** Each meal has "+ Add food", which opens a searchable list of foods that suit you. You can add up to 6 foods per meal. The suggested add-ons and protein ideas have "Add to: Breakfast / Lunch / …" buttons. Added foods are marked "Added", can be removed, and stay if you change the main meal.
- **Ticking a meal in Today logs everything in it**, including added foods and changed amounts, so "What I ate" counts them.
- **More swap choices.** The swap list now shows every meal that suits you, five at first, then "Show all". Each option shows how it changes your nutrient goals, and each single-dish swap shows its real change in calories and protein. More dishes now have stand-ins, such as curd → raita, chaas or sprouts.
- **Storage.** All of this is saved in the existing meal choice for that day: `sizes` by position and `extras` as a list. Database rules don't change. A new choice replaces the old one whole.

### What phase 2d built (goals, my foods, supplements)

- **Goal on My Plan.** My Plan shows the goal at the top, with its calories and protein. Tap "Change" to pick lose, maintain or build muscle, or type your own numbers. A preview shows what the plan will aim for before you save. Meals you already changed or ticked stay as they are.
- **The planner fits calories and protein together.** Before, it fit calories first. Now it scores each meal on both, and missing protein counts double. Protein now lands within 90–125% of the target on almost every day for our test eaters.
- **My foods.** People can add foods that aren't in our list, in two ways:
  - **From ingredients**, such as their own sambar. We work out calories, protein, vitamins and minerals.
  - **From a label**, such as a protein bar. This counts for calories and protein only.

  Their own foods appear first when adding food to a meal, and as quick-add buttons in Today. A person can save up to 40.
- **More foods.** We added 25 ingredients and 26 dishes, including sarson saag, drumstick sambar, biryani, fruits, nuts, seeds and ghee. All have USDA data.
- **Supplements count toward goals.** People can copy a supplement's vitamins and minerals from its label.
  - Vitamin D can be entered in µg or IU (40 IU = 1 µg).
  - Folic acid counts 1.7 times, as the label's amount turned into dietary folate equivalents.

  The plan views add what supplements give each day. "What I ate" counts only supplements ticked as taken. Each nutrient shows food and supplements apart. If supplements alone reach a goal, the planner doesn't chase it with food.
- **Safe upper limits.** Ten nutrients have the adult upper limits from the US Institute of Medicine (NIH).
  - If supplements push a total over a limit, the nutrient is marked "Above safe upper limit". It shows "Talk to your doctor before taking more."
  - Food alone is never flagged, since food rarely reaches these limits and our food numbers are estimates.
  - For folate, vitamin A, magnesium and niacin, the limit is for supplements alone.
  - When a nutrient comes from more than one supplement, we name them.
  - We never suggest a dose.
- **Weekly and monthly supplements.** A supplement can be taken every day, once a week or once a month, on a chosen day. Today shows it only on that day. For nutrient goals it's spread out: 60,000 IU of vitamin D a week counts as about 8,600 IU a day. "What I ate" counts it if it was ticked in the last week or month.
- **Weight-loss protein target.** It was 2 g per kg, which asked for 32–41% of calories from protein. No plan could reach that. Now it's 1.6 g per kg of a healthy weight (BMI 25) for people who weigh more, and never more than 25% of calories. Our most protein-rich vegetarian days reach about 26%. Results for 30 days per test eater:

  | Test eater (losing weight) | Target before → now | Plan gives |
  |---|---|---|
  | Vegan woman, 65 kg | 130 → 86 g | 73 g |
  | Vegetarian woman, 80 kg | 160 → 98 g | 82 g |
  | Omnivore man, 95 kg | 190 → 123 g | 124 g |
  | Vegetarian man, 72 kg | 144 → 113 g | 94 g |
  | Jain woman, 60 kg | 120 → 79 g | 58 g |

  Plans without meat still fall a little short, and My Plan's protein ideas suggest foods to fill the gap. Building muscle (2 g per kg) and maintaining (1.6 g per kg) don't change.
- **"Ask AI" is now "Ask".** AI is often off, and the basic answers aren't AI.

### What the everyday-usability round built (after the user test)

A test as a gym-goer on the live site scored the app 5.5 out of 10. This round fixes the problems that test found.

- **Typed meals count for vitamins and minerals.** Before, a normal day typed in plain words showed "No data" for every nutrient: oats, whey and avocado had no recipe, and "mixed vegetables" wasn't known. Now they do, plus 13 more common foods, such as orange, broccoli, biryani and paratha. The test day now shows 13 of 16 goals.
- **Whey counts once.** If protein powder is logged in a meal, ticking the whey supplement doesn't add it again.
- **Onboarding is 4 steps.** Name and goal; body; activity, diet and allergies; targets. The work-hours step is gone, and diet and allergies are asked once. A new user reaches a meal plan in 13 taps instead of 19, and 4 screens instead of 8. Allergies still need an answer ("No allergies" is one tap), so no one gets a meal they're allergic to by skipping.
- **Plans look like real food.**
  - No meal twice in a day.
  - At most 4 rotis in a meal.
  - People who eat meat, fish or eggs get one of them in a main meal every day.
  - They also get tofu less often.
  - The "no onion" labels are gone from dish names.
- **Today says what to do next.** A card shows the next planned meal with "I ate this" (one tap) and "I ate something else". When meals are done, it says how much protein is left. A tip names the day's biggest vitamin or mineral gap and a food that fills it.
- **"Eat this again".** The logging screen lists recent meals from the last 14 days. One tap fills them in.
- **Smaller fixes.**
  - An "After workout" time for supplements.
  - Buttons at least 44 px tall.
  - The big number no longer uses fixed-width digits.
  - A hint to enter the elemental amount for minerals.
  - No repeated magnesium sentence.
  - The landing page now leads with the meal plan.
