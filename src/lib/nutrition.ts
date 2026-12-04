import type { Entry, Macros, MealType, Profile } from "./types";

const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
const GOAL_DELTA = { lose: -450, maintain: 0, gain: 300 };

/** The app never suggests less than this. To be confirmed by a dietitian. */
export const MIN_KCAL = 1200;
const LOW_BMI = 18.5;
const bmi = (p: Pick<Profile, "weightKg" | "heightCm">) => p.weightKg / (p.heightCm / 100) ** 2;
const noDeficit = (p: Profile) => p.goal === "lose" && bmi(p) < LOW_BMI;
const burnPerDay = (p: Profile) => (10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "male" ? 5 : -161)) * ACTIVITY[p.activity];
const goalKcal = (p: Profile) => Math.round((burnPerDay(p) + (noDeficit(p) ? 0 : GOAL_DELTA[p.goal])) / 10) * 10;

/** Plain warnings about a target, for the person to read. */
export function targetWarnings(p: Profile): string[] {
  const out: string[] = [];
  if (noDeficit(p)) out.push("Your weight is already low for your height, so we haven't cut your calories. Please talk to a doctor before losing weight.");
  else if (p.goal === "lose" && bmi(p) < 20) out.push("Your weight is already near the low end for your height. Talk to a doctor or dietitian before losing more.");
  const typed = p.targetOverrides?.kcal;
  if (typed !== undefined && typed < MIN_KCAL) out.push(`Your target is below ${MIN_KCAL.toLocaleString("en-US")} kcal a day. Only eat this little with a doctor's or dietitian's advice.`);
  else if (typed === undefined && goalKcal(p) < MIN_KCAL) out.push(`We raised your target to ${MIN_KCAL.toLocaleString("en-US")} kcal, the lowest we suggest. You may lose weight slowly or not at all. A dietitian can help.`);
  return out;
}

/**
 * Grams of protein a day.
 * - Build muscle: 2 g per kg. Maintain: 1.6 g per kg.
 * - Lose weight: 1.6 g per kg of a healthy weight (BMI 25) if the person weighs more, since extra
 *   body fat doesn't need more protein. Never more than 25% of calories: our most protein-rich vegetarian days reach about 26%.
 */
function proteinTarget(p: Profile, kcal: number): number {
  if (p.goal === "gain") return Math.round(p.weightKg * 2);
  if (p.goal === "maintain") return Math.round(p.weightKg * 1.6);
  const healthy = 25 * (p.heightCm / 100) ** 2;
  return Math.round(Math.min(1.6 * Math.min(p.weightKg, healthy), (kcal * 0.25) / 4));
}

/** Mifflin-St Jeor BMR -> TDEE -> goal-adjusted targets. */
export function targets(p: Profile): Macros {
  const kcal = Math.max(MIN_KCAL, goalKcal(p));
  const protein = proteinTarget(p, kcal);
  const fat = Math.round((kcal * 0.28) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat, ...p.targetOverrides };
}

export function sum(entries: Entry[]): Macros {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const e of entries)
    for (const i of e.items) {
      t.kcal += i.kcal; t.protein += i.protein; t.carbs += i.carbs; t.fat += i.fat;
    }
  return { kcal: Math.round(t.kcal), protein: Math.round(t.protein), carbs: Math.round(t.carbs), fat: Math.round(t.fat) };
}

export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function mealForTime(d = new Date()): MealType {
  const h = d.getHours();
  if (h < 11) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 18) return "snack";
  return "dinner";
}

export function streak(logs: Record<string, Entry[]>): number {
  let n = 0;
  const d = new Date();
  if (!logs[dayKey(d)]?.length) d.setDate(d.getDate() - 1);
  while (logs[dayKey(d)]?.length) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
