export type Goal = "lose" | "maintain" | "gain";
export type Diet = "omnivore" | "vegetarian" | "vegan" | "pescatarian";
export type Activity = "sedentary" | "light" | "moderate" | "active";

export interface Profile {
  name: string;
  sex: "male" | "female";
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Goal;
  diet: Diet;
  activity: Activity;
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
