import type { Diet, Goal, Macros, MealType } from "./types";

interface Meal { name: string; desc: string; tags: Diet[]; share: number }
const ALL: Diet[] = ["omnivore", "vegetarian", "vegan", "pescatarian"];
const VEG: Diet[] = ["omnivore", "vegetarian", "pescatarian"];

const MEALS: Record<MealType, Meal[]> = {
  breakfast: [
    { name: "Overnight oats", desc: "Oats, chia, almond milk, berries, a spoon of peanut butter", tags: ALL, share: 0.25 },
    { name: "Veggie omelette", desc: "3 eggs, spinach, peppers, 1 slice wholegrain toast", tags: VEG, share: 0.25 },
    { name: "Greek yogurt bowl", desc: "Greek yogurt, granola, honey, banana", tags: VEG, share: 0.25 },
    { name: "Tofu scramble", desc: "Turmeric tofu, tomatoes, onions, wholegrain toast", tags: ALL, share: 0.25 },
  ],
  lunch: [
    { name: "Chicken grain bowl", desc: "Grilled chicken, quinoa, roasted veg, tahini", tags: ["omnivore"], share: 0.32 },
    { name: "Dal & roti plate", desc: "Yellow dal, 2 roti, cucumber salad", tags: ALL, share: 0.32 },
    { name: "Tuna salad wrap", desc: "Tuna, greens, avocado in a wholewheat wrap", tags: ["omnivore", "pescatarian"], share: 0.32 },
    { name: "Chickpea Buddha bowl", desc: "Chickpeas, brown rice, greens, hummus", tags: ALL, share: 0.32 },
  ],
  snack: [
    { name: "Apple + almonds", desc: "1 apple and a handful of almonds", tags: ALL, share: 0.1 },
    { name: "Protein smoothie", desc: "Protein powder, banana, milk of choice", tags: VEG, share: 0.1 },
    { name: "Hummus & veg sticks", desc: "Carrot, cucumber, 3 tbsp hummus", tags: ALL, share: 0.1 },
  ],
  dinner: [
    { name: "Salmon & sweet potato", desc: "Baked salmon, sweet potato, steamed broccoli", tags: ["omnivore", "pescatarian"], share: 0.33 },
    { name: "Paneer tikka & rice", desc: "Grilled paneer, peppers, brown rice, raita", tags: ["omnivore", "vegetarian"], share: 0.33 },
    { name: "Tofu stir-fry", desc: "Tofu, mixed veg, noodles, sesame-ginger sauce", tags: ALL, share: 0.33 },
    { name: "Lean beef chili", desc: "Beef, kidney beans, tomatoes, side salad", tags: ["omnivore"], share: 0.33 },
  ],
};

const WORKOUTS: Record<Goal, { title: string; items: string[] }[]> = {
  lose: [
    { title: "Full-body circuit · 30 min", items: ["3 rounds: 12 squats, 10 push-ups, 12 lunges, 30s plank", "10 min brisk walk cool-down"] },
    { title: "Zone 2 cardio · 40 min", items: ["Brisk walk, cycle or jog at a pace where you can still talk", "5 min mobility"] },
    { title: "HIIT · 20 min", items: ["8 rounds: 30s jumping jacks / 30s rest", "8 rounds: 30s mountain climbers / 30s rest"] },
  ],
  maintain: [
    { title: "Strength · upper body · 35 min", items: ["3×10 push-ups", "3×12 rows (band or dumbbell)", "3×10 shoulder press", "3×30s plank"] },
    { title: "Yoga flow · 30 min", items: ["Sun salutations ×5", "Warrior sequence", "Hip openers + stretching"] },
    { title: "Strength · lower body · 35 min", items: ["3×12 goblet squats", "3×10 Romanian deadlifts", "3×12 glute bridges"] },
  ],
  gain: [
    { title: "Push day · 45 min", items: ["4×8 bench or push-ups (weighted)", "3×10 overhead press", "3×12 dips", "3×12 triceps extension"] },
    { title: "Pull day · 45 min", items: ["4×6 pull-ups or lat pulldown", "4×8 rows", "3×12 biceps curls", "3×15 face pulls"] },
    { title: "Leg day · 50 min", items: ["4×6 squats", "3×8 deadlifts", "3×12 lunges", "4×15 calf raises"] },
  ],
};

/** Deterministic per-day plan so it doesn't reshuffle on every render. */
export function dailyPlan(diet: Diet, goal: Goal, t: Macros, date = new Date()) {
  const seed = Math.floor(date.getTime() / 86400000);
  const meals = (Object.keys(MEALS) as MealType[]).map((type) => {
    const opts = MEALS[type].filter((m) => m.tags.includes(diet));
    const m = opts[seed % opts.length];
    return { type, ...m, kcal: Math.round((t.kcal * m.share) / 10) * 10, protein: Math.round(t.protein * m.share) };
  });
  const w = WORKOUTS[goal];
  return { meals, workout: w[seed % w.length] };
}
