import type { Macros } from "./types";

/** Per-unit macros for common foods. `unit` is the default serving the numbers describe. */
export interface Food extends Macros { keys: string[]; unit: string; grams?: number; }

const f = (keys: string[], unit: string, kcal: number, protein: number, carbs: number, fat: number, grams?: number): Food =>
  ({ keys, unit, kcal, protein, carbs, fat, grams });

export const FOODS: Food[] = [
  f(["egg", "eggs", "boiled egg", "fried egg"], "1 egg", 72, 6.3, 0.4, 4.8, 50),
  f(["toast", "bread", "slice of bread", "slices of bread"], "1 slice", 80, 3, 14, 1, 30),
  f(["butter"], "1 tbsp", 102, 0.1, 0, 11.5, 14),
  f(["peanut butter"], "1 tbsp", 95, 3.5, 3.5, 8, 16),
  f(["oats", "oatmeal", "porridge"], "1 cup cooked", 166, 6, 28, 3.6, 234),
  f(["banana", "bananas"], "1 medium", 105, 1.3, 27, 0.4, 118),
  f(["apple", "apples"], "1 medium", 95, 0.5, 25, 0.3, 182),
  f(["orange", "oranges"], "1 medium", 62, 1.2, 15, 0.2, 131),
  f(["berries", "blueberries", "strawberries"], "1 cup", 70, 1, 17, 0.4, 148),
  f(["milk"], "1 cup", 122, 8, 12, 4.8, 244),
  f(["greek yogurt", "yogurt", "yoghurt", "curd", "dahi"], "1 cup", 150, 20, 8, 4, 227),
  f(["coffee", "black coffee"], "1 cup", 2, 0.3, 0, 0, 240),
  f(["latte", "cappuccino"], "1 cup", 130, 7, 11, 5, 240),
  f(["tea", "chai"], "1 cup", 60, 2, 9, 2, 240),
  f(["rice", "white rice"], "1 cup", 205, 4.3, 45, 0.4, 158),
  f(["brown rice"], "1 cup", 216, 5, 45, 1.8, 195),
  f(["chicken breast", "chicken", "grilled chicken"], "100 g", 165, 31, 0, 3.6, 100),
  f(["salmon"], "100 g", 208, 20, 0, 13, 100),
  f(["tuna"], "1 can", 120, 26, 0, 1, 140),
  f(["beef", "steak"], "100 g", 250, 26, 0, 15, 100),
  f(["tofu"], "100 g", 144, 15.6, 3.5, 8.7, 100),
  f(["paneer"], "100 g", 296, 20, 3.5, 22, 100),
  f(["lentils", "dal", "daal"], "1 cup", 230, 18, 40, 0.8, 198),
  f(["chickpeas", "chole", "chana"], "1 cup", 269, 14.5, 45, 4.2, 164),
  f(["beans", "black beans", "kidney beans", "rajma"], "1 cup", 227, 15, 41, 0.9, 172),
  f(["roti", "chapati", "chapatis", "rotis"], "1 piece", 120, 3, 18, 3.7, 40),
  f(["paratha"], "1 piece", 260, 5, 32, 12, 80),
  f(["naan"], "1 piece", 262, 9, 45, 5, 90),
  f(["idli", "idlis"], "1 piece", 58, 2, 12, 0.4, 39),
  f(["dosa"], "1 piece", 168, 4, 29, 3.7, 86),
  f(["pasta", "spaghetti"], "1 cup cooked", 220, 8, 43, 1.3, 140),
  f(["pizza", "slice of pizza", "slices of pizza"], "1 slice", 285, 12, 36, 10, 107),
  f(["burger", "hamburger"], "1 burger", 354, 17, 29, 17, 150),
  f(["sandwich"], "1 sandwich", 300, 15, 35, 10),
  f(["salad", "green salad"], "1 bowl", 80, 3, 10, 3.5),
  f(["avocado"], "1/2 avocado", 160, 2, 8.5, 14.7, 100),
  f(["potato", "potatoes"], "1 medium", 161, 4.3, 37, 0.2, 173),
  f(["sweet potato"], "1 medium", 112, 2, 26, 0.1, 130),
  f(["fries", "french fries"], "1 medium serving", 365, 4, 48, 17, 117),
  f(["broccoli"], "1 cup", 55, 3.7, 11, 0.6, 156),
  f(["almonds", "nuts"], "1 handful", 164, 6, 6, 14, 28),
  f(["protein shake", "whey", "protein powder"], "1 scoop", 120, 24, 3, 1.5, 30),
  f(["cheese"], "1 slice", 113, 7, 0.4, 9.3, 28),
  f(["olive oil", "oil"], "1 tbsp", 119, 0, 0, 13.5, 14),
  f(["honey"], "1 tbsp", 64, 0, 17, 0, 21),
  f(["juice", "orange juice"], "1 glass", 112, 1.7, 26, 0.5, 248),
  f(["soda", "coke", "cola"], "1 can", 140, 0, 39, 0, 355),
  f(["beer"], "1 bottle", 153, 1.6, 13, 0, 355),
  f(["wine"], "1 glass", 125, 0.1, 4, 0, 150),
  f(["chocolate", "dark chocolate"], "1 square", 60, 0.8, 4.6, 4.3, 10),
  f(["cookie", "cookies", "biscuit", "biscuits"], "1 piece", 50, 0.6, 7, 2.3, 10),
  f(["granola"], "1/2 cup", 300, 7, 32, 15, 61),
  f(["smoothie"], "1 glass", 200, 5, 40, 2),
  f(["soup"], "1 bowl", 150, 7, 18, 5),
  f(["noodles", "ramen"], "1 bowl", 380, 10, 52, 14),
  f(["sushi", "sushi roll"], "1 piece", 45, 2, 7, 0.8),
  f(["burrito"], "1 burrito", 600, 25, 70, 22),
  f(["tortilla", "wrap"], "1 piece", 140, 4, 24, 3.5, 45),
  f(["hummus"], "2 tbsp", 70, 2, 4, 5, 30),
  f(["poha"], "1 plate", 250, 5, 45, 6),
  f(["upma"], "1 plate", 260, 6, 40, 8),
  f(["biryani"], "1 plate", 500, 20, 60, 18),
  f(["samosa", "samosas"], "1 piece", 262, 4, 24, 17),
];

const BY_KEY = new Map<string, Food>();
for (const food of FOODS) for (const k of food.keys) BY_KEY.set(k, food);
/** Longest keys first so "peanut butter" wins over "butter". */
export const FOOD_KEYS = [...BY_KEY.keys()].sort((a, b) => b.length - a.length);
export const lookup = (k: string) => BY_KEY.get(k);
