// The swipe deck: a few meals the person can like or skip, so the planner learns their taste.
// Runs on the device with the app's own meal list: no AI and no server.
import { allowedMeals, DISHES, dishFood, INGREDIENTS, MEAL_SHARE, sizeMeal, type Eater } from "./meals.ts";
import { mealAmounts, MIN_MEASURED } from "./nutrition/analyse.ts";
import { NUTRIENTS, targetOf, type NutrientKey } from "./nutrition/nutrients.ts";
import type { FoodPrefs, MealType } from "./types.ts";

export interface TasteCard {
  mealId: string; type: MealType; title: string; kcal: number; protein: number;
  /** Up to two nutrients one portion gives a lot of, the wanted ones first. */
  richIn: string[];
  /** The wanted (`focus`) nutrients this meal is rich in, such as ones the person has been low on. */
  fills: string[];
}

/** Which meals the deck shows, in order: a mix of the day, so a few swipes say a lot. */
const SLOTS: MealType[] = ["breakfast", "lunch", "dinner", "snack", "breakfast", "lunch", "dinner", "snack", "lunch", "dinner"];
/** Calories a typical adult eats in a day, only to show a sensible portion on the card. */
const CARD_KCAL = 2000;
const NOT_RICH: NutrientKey[] = ["satFat"];

/**
 * Picks meals that suit the person and differ from each other: each card has a main dish and a region
 * not seen yet where possible. `focus` puts meals rich in those nutrients first, such as ones running low.
 */
export function tasteDeck(who: Eater, sex: "male" | "female", count = 8, focus: NutrientKey[] = [], exclude: string[] = []): TasteCard[] {
  const seenMain = new Set<string>(), seenSource = new Set<string>(), seenRegion = new Set<string>(), used = new Set<string>(exclude);
  const cards: TasteCard[] = [];
  // Goes round the day's meals until the deck is full or no meals are left.
  for (let k = 0; cards.length < count && k < count * 4; k++) {
    const type = SLOTS[k % SLOTS.length];
    const options = allowedMeals(type, who).filter((m) => !used.has(m.id));
    if (!options.length) continue;
    const scored = options.map((m, i) => {
      const card = cardOf(m, type, sex, focus);
      const { main, source } = proteinOf(m.dishes);
      // A new protein source first (dal, paneer, egg, fish...), then a new main dish and region,
      // then meals rich in what's wanted, then the list order.
      const score = (seenSource.has(source) ? 0 : 3) + (seenMain.has(main) ? 0 : 2) + (seenRegion.has(m.region) ? 0 : 1)
        + card.focusHits * 10 - i / 1000;
      return { m, card, main, source, score };
    }).sort((a, b) => b.score - a.score);
    const pick = scored[0];
    used.add(pick.m.id); seenMain.add(pick.main); seenSource.add(pick.source); seenRegion.add(pick.m.region);
    cards.push(pick.card.card);
  }
  // Meals that fill a gap go first; the rest keep their mixed order.
  return focus.length ? [...cards.filter((c) => c.fills.length), ...cards.filter((c) => !c.fills.length)] : cards;
}

/** The dish giving the most protein, and what that protein comes from: an animal food, soy, milk, or pulses. */
function proteinOf(dishes: [string, number][]): { main: string; source: string } {
  const [main] = dishes.map(([d, n]) => [d, dishFood(d, n).protein] as const).sort((a, b) => b[1] - a[1])[0];
  const parts = DISHES[main]?.parts ?? [];
  const [top] = [...parts].sort((a, b) => b[1] * (INGREDIENTS[b[0]] as { n: number[] }).n[1] - a[1] * (INGREDIENTS[a[0]] as { n: number[] }).n[1]);
  const ing = top ? (INGREDIENTS[top[0]] as { kind: string; n: number[] }) : undefined;
  // Dals, chana, rajma and besan all count as one source, so the deck also shows paneer, eggs or meat.
  const plant = (id: string, protein: number) => (["soya", "tofu"].includes(id) ? "soy" : protein >= 15 ? "pulses" : "grains and vegetables");
  const source = !top || !ing ? main : ing.kind === "plant" ? plant(top[0], ing.n[1]) : ing.kind;
  return { main, source };
}

function cardOf(meal: Parameters<typeof sizeMeal>[0], type: MealType, sex: "male" | "female", focus: NutrientKey[]) {
  const planned = sizeMeal(meal, CARD_KCAL * MEAL_SHARE[type]);
  const a = mealAmounts([planned]);
  // A meal is rich in a nutrient when one portion gives at least 40% of the day's target.
  const rich = NUTRIENTS.filter((info) => !NOT_RICH.includes(info.key) && a.grams && (a.measured[info.key] ?? 0) / a.grams >= MIN_MEASURED)
    .map((info) => ({ info, share: (a.amount[info.key] ?? 0) / targetOf(info, sex, CARD_KCAL) }))
    .filter((x) => x.share >= 0.4)
    .sort((x, y) => y.share - x.share);
  const hits = rich.filter((x) => focus.includes(x.info.key));
  const focusHits = hits.length;
  const shown = [...rich.filter((x) => focus.includes(x.info.key)), ...rich.filter((x) => !focus.includes(x.info.key))].slice(0, 2);
  return {
    focusHits,
    card: { mealId: meal.id, type, title: planned.title, kcal: planned.kcal, protein: planned.protein, richIn: shown.map((x) => x.info.name), fills: hits.map((x) => x.info.name) },
  };
}

/** Saves a swipe: liking a meal takes it off the skipped list and the other way round. */
export function withSwipe(food: FoodPrefs, mealId: string, liked: boolean): FoodPrefs {
  const drop = (ids: string[] | undefined) => (ids ?? []).filter((id) => id !== mealId);
  const keep = liked ? "liked" : "skipped", other = liked ? "skipped" : "liked";
  // The newest 80 are kept, the most a saved profile holds.
  return tidy({ ...food, [keep]: [...drop(food[keep]), mealId].slice(-80), [other]: drop(food[other]) });
}

/** Takes a swipe back, as if the meal hadn't been shown. */
export function withoutSwipe(food: FoodPrefs, mealId: string): FoodPrefs {
  return tidy({ ...food, liked: (food.liked ?? []).filter((id) => id !== mealId), skipped: (food.skipped ?? []).filter((id) => id !== mealId) });
}

/** Leaves out empty lists, so a profile with no swipes looks as it did before. */
function tidy(food: FoodPrefs): FoodPrefs {
  const { liked, skipped, ...rest } = food;
  return { ...rest, ...(liked?.length ? { liked } : {}), ...(skipped?.length ? { skipped } : {}) };
}
