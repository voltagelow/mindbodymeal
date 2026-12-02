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

/** What the client did about one planned item. The title is kept so history survives plan changes. */
export interface Check {
  status: "done" | "changed" | "skipped";
  title: string;
  at: number;
  note?: string;
}

export interface LoggedActivity { name: string; minutes: number; at: number }

export interface DayRecord {
  checks: Record<string, Check>;
  activities: Record<string, LoggedActivity>;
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
