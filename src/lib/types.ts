import type { NutrientKey } from "./nutrition/nutrients.ts";
export type Goal = "lose" | "maintain" | "gain";
export type Diet = "omnivore" | "vegetarian" | "eggetarian" | "vegan" | "pescatarian" | "jain";
export type Activity = "sedentary" | "light" | "moderate" | "active";
export type AvatarId = "woman" | "man" | "person" | "fox" | "cat" | "panda" | "sun" | "leaf" | "moon" | "mountain" | "wave";
export type Gender = "woman" | "man" | "nonbinary" | "prefer-not-to-say";
export type SupplementTiming = "morning" | "empty-stomach" | "with-meal" | "afternoon" | "before-workout" | "after-workout" | "evening" | "bedtime" | "unsure";

export interface Supplement {
  name: string;
  timing: SupplementTiming;
  /** Every time of day it is taken; the first equals `timing`. */
  timings?: SupplementTiming[];
  url?: string;
  dose?: { count: number; unit: string };
  /** Amount in one unit, copied from the label. */
  strength?: { amount: number; unit: string };
  /** Protein and calories in one unit, copied from the label. */
  proteinG?: number;
  kcal?: number;
  /** Vitamins and minerals in one unit, copied from the label, in the app's units (mg or µg). */
  nutrients?: Partial<Record<NutrientKey, number>>;
  directions?: string;
  /** How often, if not every day. on: the weekday (0 is Sunday) or the day of the month (1 to 28). */
  every?: "week" | "month";
  on?: number;
  /** Filled from a product page and not yet checked by the person. */
  unchecked?: boolean;
  paused?: boolean;
}

export interface FoodPrefs {
  allergies: string[]; avoid: string[]; regions: string[]; unavailable: string[];
  /** Meal ids the person swiped right on: planned more often. */
  liked?: string[];
  /** Meal ids the person skipped: planned less often, never banned. */
  skipped?: string[];
}
/** A food added to a planned meal: a dish id and how many of its units. */
export interface ExtraDish { dish: string; n: number }
/**
 * The person's own version of a meal: which meal, any dishes replaced by position,
 * portion sizes changed by position, and foods added.
 */
export interface MealSwap { meal: string; parts?: Record<string, string>; sizes?: Record<string, number>; extras?: ExtraDish[] }

export interface Profile {
  name: string;
  sex: "male" | "female";
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Goal;
  diet: Diet;
  activity: Activity;
  gender?: Gender;
  avatarId?: AvatarId;
  targetOverrides?: Partial<Macros>;
  workHours?: { start: string; end: string };
  supplements?: Supplement[];
  /** Missing until the food questions are answered; no meals are suggested before that. */
  food?: FoodPrefs;
  /** Foods the person made: from our ingredients, or from a packet label. */
  myFoods?: MyFood[];
}

/**
 * A food the person made. One unit (such as "1 katori") is either a recipe of our ingredients in grams,
 * which gives every nutrient, or numbers from a label, which give calories and protein only.
 */
export interface MyFood {
  /** "my_" and letters, so it never clashes with our dish ids. */
  id: string;
  name: string;
  unit: string;
  parts?: [string, number][];
  label?: Macros;
}

export interface Macros {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodItem extends Macros {
  name: string;
  qty: string;
  /** Where the nutrients come from: "d:<dish id>" (refAmount = portions) or "i:<ingredient id>" (refAmount = grams). */
  ref?: string;
  refAmount?: number;
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export interface Entry {
  id: string;
  time: number;
  meal: MealType;
  text: string;
  items: FoodItem[];
}

/** What the client did about one planned item. The title is kept so history survives plan changes. */
export interface Check {
  status: "done" | "changed" | "skipped";
  title: string;
  at: number;
  note?: string;
  /** Counted towards the day when a protein supplement is done. */
  protein?: number;
  kcal?: number;
}

/** kcal is the estimated energy burned, which the client can correct. */
export interface LoggedActivity { name: string; minutes: number; at: number; kcal?: number }

export interface DayRecord {
  checks: Record<string, Check>;
  activities: Record<string, LoggedActivity>;
  swaps?: Partial<Record<MealType, MealSwap>>;
  weightKg?: number;
  mood?: number;
  sleepHours?: number;
  note?: string;
}

export interface AppState {
  profile: Profile | null;
  logs: Record<string, Entry[]>;
  water: Record<string, number>;
  days: Record<string, DayRecord>;
}
