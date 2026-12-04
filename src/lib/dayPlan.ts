import type { Check, DayRecord, FoodItem, MealType, Profile, Supplement, SupplementTiming } from "./types";
import { dayKey, targets } from "./nutrition.ts";
import { dishAllowed, dishFood, hasAnimalFood, hasTofu, MEAL_SHARE, pickMeal, syncMyFoods, type PlannedMeal } from "./meals.ts";
import { dailyWorkout, daySeed } from "./plan.ts";
import { improvePlan } from "./nutrition/suggest.ts";
import type { FromSupplements } from "./nutrition/analyse.ts";
import type { NutrientKey } from "./nutrition/nutrients.ts";
import { doseText, dueOn, howOften, perDay, servingNutrition, SUPPLEMENT_TIMING_LABELS, supplementNutrients, timesOf } from "./supplements.ts";

export interface PlanItem {
  id: string;
  kind: "meal" | "workout" | "supplement";
  when: string;
  title: string;
  detail: string;
  meal?: MealType;
  foods?: FoodItem[];
  kcal?: number;
  protein?: number;
  planned?: PlannedMeal;
  goalKcal?: number;
  goalProtein?: number;
  /** Which of the client's supplements this is. */
  supplement?: { index: number; protein?: number; kcal?: number };
}
export interface DayPlan { source: "self" | "coach"; items: PlanItem[] }

/** Who made the plan decides whether the client may change it. */
export function planAccess(source: DayPlan["source"]): { label: string; help: string; canChange: boolean } {
  return source === "coach"
    ? { label: "Coach plan · Locked", help: "Only your coach can change this plan.", canChange: false }
    : { label: "Self plan · App suggested", help: "Swap meals with our suggested options.", canChange: true };
}

export const planEntryId = (day: string, itemId: string) => `plan-${day}-${itemId}`;
/** The plan item an entry came from, if any. */
export const planItemOf = (entryId: string, day: string) => entryId.startsWith(`plan-${day}-`) ? entryId.slice(`plan-${day}-`.length) : null;

/** The client's own supplements are never part of a plan; they only join it in Today. */
export const isOwnItem = (id: string) => id.startsWith("supp-");

/** The app's suggestion. A coach's plan can later be returned in this same shape. */
export function suggestedPlan(profile: Profile, day: string, record?: DayRecord): DayPlan {
  return { source: "self", items: todayItems(profile, day, record).filter((i) => !isOwnItem(i.id)) };
}

/**
 * Vitamins and minerals from supplements the person ticked as taken, as a daily average.
 * - Daily ones count on the days in `counted` (the days whose food is counted), averaged over them.
 * - Weekly and monthly ones count as their daily average, if ticked at least once in the last 7 or 30 days.
 * Uses the supplements as they are now, since we don't keep what they were then.
 */
export function takenSupplements(profile: Profile, days: Record<string, DayRecord>, counted: string[], today: string): FromSupplements {
  const amount: Partial<Record<NutrientKey, number>> = {}, sources: Partial<Record<NutrientKey, string[]>> = {};
  const add = (s: Supplement, times: number) => {
    for (const [k, n] of Object.entries(s.nutrients ?? {}) as [NutrientKey, number][]) {
      amount[k] = (amount[k] ?? 0) + n * (s.dose?.count ?? 1) * times;
      if (!sources[k]?.includes(s.name)) (sources[k] ??= []).push(s.name);
    }
  };
  const done = (id: string, day: string) => days[day]?.checks[id]?.status === "done";
  for (const { item } of supplementItems(profile)) {
    const s = profile.supplements![item.supplement!.index];
    if (!s.nutrients) continue;
    if (!s.every) {
      const ticks = counted.filter((d) => done(item.id, d)).length;
      if (ticks && counted.length) add(s, ticks / counted.length);
    } else {
      const window = Array.from({ length: s.every === "week" ? 7 : 30 }, (_, i) => shiftDay(today, -i));
      if (window.some((d) => done(item.id, d))) add(s, perDay(s));
    }
  }
  return { amount, sources };
}

function shiftDay(day: string, n: number) {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12));
}

/** Choosing a day's meals takes a few dozen milliseconds, so recent choices are kept. */
const remembered = new Map<string, Record<MealType, PlannedMeal | null>>();
function remember(key: string, meals: Record<MealType, PlannedMeal | null>) {
  remembered.delete(key);
  remembered.set(key, meals);
  if (remembered.size > 60) remembered.delete(remembered.keys().next().value!);
}

/** Today's checklist: the plan, with the client's own supplements placed around it. */
export function todayItems(profile: Profile, day: string, record?: DayRecord): PlanItem[] {
  syncMyFoods(profile.myFoods);
  const t = targets(profile);
  const [y, m, d] = day.split("-").map(Number);
  const seed = daySeed(new Date(y, m - 1, d, 12));
  const workout = dailyWorkout(profile.goal, seed);
  // What the person's own supplements already give, such as whey, isn't needed from meals.
  const fromSupplements = (key: "protein" | "kcal") => (profile.supplements ?? []).filter((s) => !s.paused && dueOn(s, day))
    .reduce((n, s) => n + (servingNutrition(s)?.[key] ?? 0) * timesOf(s).length, 0);
  const goal = (type: MealType) => Math.max(0, t.kcal - fromSupplements("kcal")) * MEAL_SHARE[type];
  const proteinGoal = (type: MealType) => Math.max(0, t.protein - fromSupplements("protein")) * MEAL_SHARE[type];
  // Few Indian homes cook tofu. People who eat meat, fish or eggs have other protein, so they get it less.
  const noTofu = ["omnivore", "pescatarian", "eggetarian"].includes(profile.diet) ? [(d: string[]) => !hasTofu(d)] : [];
  const pick = (type: MealType, avoid: (PlannedMeal | null)[] = [], wishes: ((dishes: string[]) => boolean)[] = []) => profile.food
    ? pickMeal(type, { diet: profile.diet, food: profile.food }, goal(type), type === "dinner" ? seed * 7 + 3 : seed, record?.swaps?.[type],
      avoid.flatMap((m) => (m ? [m.id] : [])), proteinGoal(type), [...wishes, ...noTofu]) : null;
  // People who eat meat, fish or eggs get them in at least one main meal a day.
  const eatsAnimal = ["omnivore", "pescatarian", "eggetarian"].includes(profile.diet);
  const animal = (m: PlannedMeal | null) => !!m && hasAnimalFood(m.portions.map((x) => x.dish));
  const key = JSON.stringify([profile, day, record?.swaps ?? null]);
  const chosen = remembered.get(key) ?? choose();
  remember(key, chosen);
  function choose(): Record<MealType, PlannedMeal | null> {
    // No meal twice in a day.
    const breakfast = pick("breakfast");
    const lunch = pick("lunch", [breakfast]);
    const snack = pick("snack", [breakfast, lunch]);
    const dinner = pick("dinner", [breakfast, lunch, snack], eatsAnimal && !animal(lunch) ? [hasAnimalFood] : []);
    const chosen: Record<MealType, PlannedMeal | null> = { breakfast, lunch, snack, dinner };
    // The improver may swap the day's only meat, fish or egg main meal, but only for another one.
    const keep = eatsAnimal && animal(lunch) !== animal(dinner) ? (animal(lunch) ? "lunch" : "dinner") : null;
    // Then make the day better at vitamins and minerals, without losing protein or changing calories much.
    // Meals the person chose themselves are kept.
    if (profile.food) {
      const types = (Object.keys(chosen) as MealType[]).filter((type) => chosen[type]);
      const better = improvePlan(types.map((type) => ({ type, planned: chosen[type]!, goalKcal: goal(type), goalProtein: proteinGoal(type), locked: !!record?.swaps?.[type], ...(type === keep ? { keep: hasAnimalFood } : {}) })),
        { diet: profile.diet, food: profile.food }, profile.sex, seed, supplementNutrients(profile.supplements));
      types.forEach((type, i) => { chosen[type] = better[i]; });
    }
    return chosen;
  }
  const mealItem = (type: MealType): PlanItem[] => {
    const p = chosen[type];
    return p ? [{
      id: `meal-${type}`, kind: "meal", when: type[0].toUpperCase() + type.slice(1), title: p.title,
      detail: p.portions.map((x) => `${x.food.name}: ${x.food.qty}`).join(" · "), meal: type,
      foods: p.portions.map((x) => x.food), kcal: p.kcal, protein: p.protein, planned: p, goalKcal: goal(type), goalProtein: proteinGoal(type),
    }] : [];
  };
  // Weekly and monthly supplements only show on their day.
  const supplements = supplementItems(profile).filter((x) => dueOn(profile.supplements![x.item.supplement!.index], day));
  const at = (...times: SupplementTiming[]) => times.flatMap((t) => supplements.filter((x) => x.timing === t).map((x) => x.item));
  return [
      ...at("morning", "empty-stomach"),
      ...mealItem("breakfast"), ...at("with-meal"),
      ...mealItem("lunch"), ...at("afternoon"), ...mealItem("snack"),
      ...at("before-workout"),
      { id: "workout", kind: "workout", when: "Workout", title: workout.title, detail: workout.items.join(" · ") },
      ...at("after-workout"),
      ...mealItem("dinner"), ...at("evening", "bedtime", "unsure"),
  ];
}

/**
 * Every time of day the person takes each supplement that isn't paused, on any day.
 * Ids don't include the time or the day, so changing them keeps what was already marked.
 */
export function supplementItems(profile: Profile): { timing: SupplementTiming; item: PlanItem }[] {
  const used = new Set<string>();
  return (profile.supplements ?? []).flatMap((s, index) => {
    const slug = `supp-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 34)}`;
    let base = slug;
    for (let n = 2; used.has(base); n++) base = `${slug}-${n}`;
    used.add(base);
    return s.paused ? [] : timesOf(s).map((timing, time): { timing: SupplementTiming; item: PlanItem } => ({
      timing,
      item: {
        id: `${base}_${time + 1}`, kind: "supplement", title: s.name, detail: [doseText(s), howOften(s)].filter(Boolean).join(" · "),
        when: timing === "unsure" ? "Any time" : SUPPLEMENT_TIMING_LABELS[timing],
        supplement: { index, ...servingNutrition(s) },
      },
    }));
  });
}

/**
 * Matches each item to its mark. Supplement marks saved under an older id are matched by name.
 * `left` holds marks for things that really are gone from the list.
 */
export function matchChecks(items: PlanItem[], checks: DayRecord["checks"]): { byItem: Record<string, { id: string; check: Check }>; left: [string, Check][] } {
  const byItem: Record<string, { id: string; check: Check }> = {};
  for (const i of items) if (checks[i.id]) byItem[i.id] = { id: i.id, check: checks[i.id] };
  const left: [string, Check][] = [];
  for (const [id, check] of Object.entries(checks)) {
    if (items.some((i) => i.id === id)) continue;
    const same = isOwnItem(id) ? items.filter((i) => isOwnItem(i.id) && i.title.slice(0, 120) === check.title) : [];
    const free = same.find((i) => !byItem[i.id]);
    if (free) byItem[free.id] = { id, check };
    else if (!same.length) left.push([id, check]);
  }
  return { byItem, left };
}

/** Foods that add protein without many calories, in the amounts people add to a meal. */
const BOOSTERS: [dish: string, amount: number][] = [["boiled_egg", 2], ["curd", 1], ["paneer_bhurji", 0.5], ["soya_curry", 1], ["tofu_bhurji", 1], ["sprout_chaat", 1], ["chana_chaat", 1]];

/** How far the day's plan is below the protein target, and ways to close the gap that suit the person. */
export function proteinGap(profile: Profile, items: PlanItem[]): { short: number; ideas: FoodItem[] } | null {
  const planned = items.reduce((n, i) => n + (i.protein ?? 0) + (i.supplement?.protein ?? 0), 0);
  const short = Math.round(targets(profile).protein - planned);
  if (!profile.food || short < targets(profile).protein * 0.1) return null;
  const who = { diet: profile.diet, food: profile.food };
  // Too little to be worth adding below 8 g.
  const ideas = BOOSTERS.filter(([d]) => dishAllowed(d, who)).map(([d, n]) => dishFood(d, n)).filter((f) => f.protein >= 8)
    .sort((a, b) => b.protein / b.kcal - a.protein / a.kcal).slice(0, 3);
  return { short, ideas };
}
