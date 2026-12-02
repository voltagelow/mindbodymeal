export type Goal = "lose" | "maintain" | "gain";
export type Diet = "omnivore" | "vegetarian" | "vegan" | "pescatarian";
export type Activity = "sedentary" | "light" | "moderate" | "active";
export type AvatarId = "woman" | "man" | "person" | "fox" | "cat" | "panda" | "sun" | "leaf" | "moon" | "mountain" | "wave";
export type Gender = "woman" | "man" | "nonbinary" | "prefer-not-to-say";
export type SupplementTiming = "morning" | "empty-stomach" | "with-meal" | "before-workout" | "evening" | "bedtime" | "unsure";

export interface Supplement {
  name: string;
  timing: SupplementTiming;
  /** Every time of day it is taken; the first equals `timing`. */
  timings?: SupplementTiming[];
  url?: string;
  dose?: { count: number; unit: string };
  /** Amount in one unit, copied from the label. */
  strength?: { amount: number; unit: string };
  directions?: string;
  paused?: boolean;
}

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
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export interface Entry {
  id: string;
  time: number;
  meal: MealType;
  text: string;
  items: FoodItem[];
}

export interface AppState {
  profile: Profile | null;
  logs: Record<string, Entry[]>;
  water: Record<string, number>;
}
