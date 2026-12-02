import type { AppState, Entry, MealType } from "./types";
import { dayKey } from "./nutrition";
import { parseMeal } from "./parse";

const MENUS: [MealType, string][][] = [
  [["breakfast", "2 eggs, 2 slices of toast with butter, coffee"], ["lunch", "150g chicken breast with 1 cup rice and broccoli"], ["snack", "greek yogurt with berries"], ["dinner", "salmon with sweet potato and salad"]],
  [["breakfast", "oatmeal with banana and peanut butter"], ["lunch", "dal with 2 roti and salad"], ["snack", "apple and almonds"], ["dinner", "paneer with 1 cup brown rice"]],
  [["breakfast", "protein shake and banana"], ["lunch", "burrito"], ["snack", "latte and 2 cookies"], ["dinner", "tofu with noodles and broccoli"]],
  [["breakfast", "2 idli and tea"], ["lunch", "chickpeas with rice"], ["dinner", "2 slices of pizza and salad"]],
];

export function demoState(): AppState {
  const logs: Record<string, Entry[]> = {};
  const water: Record<string, number> = {};
  for (let i = 13; i >= 1; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    if (i === 9) continue; // a missed day looks realistic
    const menu = MENUS[i % MENUS.length];
    logs[dayKey(d)] = menu.map(([meal, text], j) => {
      const t = new Date(d); t.setHours([8, 13, 16, 20][j] ?? 12, 15);
      return { id: `demo-${i}-${j}`, time: t.getTime(), meal, text, items: parseMeal(text) };
    });
    water[dayKey(d)] = 5 + (i % 4);
  }
  return {
    profile: { name: "Alex", sex: "female", age: 29, heightCm: 168, weightKg: 64, goal: "lose", diet: "omnivore", activity: "moderate", food: { allergies: [], avoid: [], regions: [], unavailable: [] } },
    logs, water, days: {},
  };
}
