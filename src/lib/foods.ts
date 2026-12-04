import type { Macros } from "./types";
import { DISHES, dishFood } from "./meals.ts";

/** Per-unit macros for common foods. `unit` is the default serving the numbers describe. */
export interface Food extends Macros { keys: string[]; unit: string; grams?: number; /** Grams in one piece, when people count pieces. */ piece?: number; note?: string; /** Recipe or ingredient behind one unit, for vitamins and minerals. */ ref?: string; refAmount?: number }

const f = (keys: string[], unit: string, kcal: number, protein: number, carbs: number, fat: number, grams?: number): Food =>
  ({ keys, unit, kcal, protein, carbs, fat, grams });

export const FOODS: Food[] = [
  f(["egg", "eggs", "boiled egg", "fried egg"], "1 egg", 72, 6.3, 0.4, 4.8, 50),
  f(["egg white", "egg whites"], "1 egg white", 17, 3.6, 0.2, 0.1, 33),
  f(["toast", "bread", "slice of bread", "slices of bread"], "1 slice", 80, 3, 14, 1, 30),
  f(["butter"], "1 tbsp", 102, 0.1, 0, 11.5, 14),
  f(["peanut butter"], "1 tbsp", 95, 3.5, 3.5, 8, 16),
  f(["oats", "oatmeal", "porridge"], "1 cup cooked", 166, 6, 28, 3.6, 234),
  f(["banana", "bananas"], "1 medium", 105, 1.3, 27, 0.4, 118),
  f(["apple", "apples"], "1 medium", 95, 0.5, 25, 0.3, 182),
  f(["orange", "oranges"], "1 medium", 62, 1.2, 15, 0.2, 131),
  f(["berries", "blueberries", "strawberries"], "1 cup", 70, 1, 17, 0.4, 148),
  f(["milk"], "1 cup", 122, 8, 12, 4.8, 244),
  f(["greek yogurt"], "1 cup", 150, 20, 8, 4, 227),
  f(["coffee", "black coffee"], "1 cup", 2, 0.3, 0, 0, 240),
  f(["latte", "cappuccino"], "1 cup", 130, 7, 11, 5, 240),
  f(["tea", "chai"], "1 cup", 60, 2, 9, 2, 240),
  f(["brown rice"], "1 cup", 216, 5, 45, 1.8, 195),
  f(["chicken breast", "chicken", "grilled chicken"], "100 g", 165, 31, 0, 3.6, 100),
  f(["salmon"], "100 g", 208, 20, 0, 13, 100),
  f(["tuna"], "1 can", 120, 26, 0, 1, 140),
  f(["beef", "steak"], "100 g", 250, 26, 0, 15, 100),
  f(["tofu"], "100 g", 144, 15.6, 3.5, 8.7, 100),
  f(["paneer"], "100 g", 296, 20, 3.5, 22, 100),
  f(["naan"], "1 piece", 262, 9, 45, 5, 90),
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
  { ...f(["almonds", "almond", "nuts"], "1 handful", 164, 6, 6, 14, 28), piece: 1.2 },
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
  f(["biryani"], "1 plate", 500, 20, 60, 18, 300), f(["chicken biryani"], "1 plate", 500, 25, 57, 18, 300),
  f(["chicken 65"], "1 plate", 350, 28, 14, 20, 150), f(["chole bhature"], "1 plate", 796, 20, 102, 34),
  { ...f(["soya chunks"], "50 g", 173, 26, 16.5, 0.3, 50), note: "We counted soya chunks as dry weight. If you weighed them cooked, use about half." },
  f(["samosa", "samosas"], "1 piece", 262, 4, 24, 17),
];

/** Indian dishes share the meal list's recipes, so logging and plans agree. */
const NAMES: Record<string, string[]> = {
  roti: ["roti", "wheat roti"], rice: ["rice", "white rice", "chawal"], dal: ["dal", "lentils", "toor dal", "dal tadka", "arhar dal"], rajma: ["rajma", "kidney beans"], chole: ["chole", "chickpeas", "chana masala"],
  kala_chana: ["kala chana", "chana"], curd: ["curd"], poha: ["poha"], upma: ["upma"], dosa: ["dosa", "plain dosa"], paratha: ["paratha", "plain paratha"], aloo_paratha: ["aloo paratha", "potato paratha"], methi_thepla: ["thepla", "methi thepla"],
  besan_chilla: ["chilla", "besan chilla"], moong_chilla: ["moong chilla", "moong dal chilla"], khichdi: ["khichdi", "dal khichdi"], veg_pulao: ["pulao", "veg pulao"], raita: ["raita"], bhindi: ["bhindi"], lauki: ["lauki"], pumpkin: ["kaddu"], beans_poriyal: ["beans", "beans sabzi"],
  baingan: ["baingan", "baingan bharta"], chicken_curry: ["chicken curry", "chicken gravy"], fish_curry: ["fish curry", "machli"], egg_curry: ["egg curry", "anda curry"], egg_bhurji: ["egg bhurji", "anda bhurji"], omelette: ["omelette", "omelet"], keema: ["keema"],
  daliya_veg: ["daliya", "dalia"], uttapam: ["uttapam"], sprout_chaat: ["sprouts"], chana_roast: ["roasted chana"], peanuts: ["peanuts", "groundnuts"], makhana: ["makhana"], bhel: ["bhel"], soya_curry: ["soya curry"], guava: ["guava", "guavas"], papaya: ["papaya"], cabbage: ["cabbage", "patta gobi"], mix_veg: ["mixed vegetables", "mixed veg", "mix veg", "vegetables", "veggies", "sabzi", "subzi", "veg curry", "vegetable curry"],
  veg_biryani: ["veg biryani", "vegetable biryani"], sarson_saag: ["sarson ka saag", "sarson saag"], chaulai: ["chaulai", "amaranth"], drumstick_sambar: ["drumstick sambar"],
  dates: ["dates", "khajur"], cashews: ["cashews", "kaju"], raisins: ["raisins", "kishmish"], walnuts: ["walnuts", "akhrot"], mango: ["mango", "aam"], pomegranate: ["pomegranate", "anar"],
};
for (const [id, d] of Object.entries(DISHES)) {
  const { kcal, protein, carbs, fat } = dishFood(id, 1);
  const grams = ["roti", "rice", "dal", "curd"].includes(id) ? { roti: 40, rice: 130, dal: 150, curd: 150 }[id] : undefined;
  const taken = new Set(FOODS.flatMap((x) => x.keys));
  const keys = [...new Set([...(NAMES[id] ?? []), d.name.toLowerCase()])].filter((k) => !taken.has(k));
  if (keys.length) FOODS.push({ ...f(keys, `1 ${d.unit}`, kcal, protein, carbs, fat, grams), ref: `d:${id}`, refAmount: 1 });
}
// One stuffed paratha: 45 g flour, 6 g oil, and the filling.
FOODS.push(
  f(["paneer paratha"], "1 piece", 320, 12.3, 31, 16, 120), f(["gobi paratha"], "1 piece", 220, 6, 33, 7, 120), f(["mooli paratha"], "1 piece", 215, 5.200, 32, 7, 120),
  f(["onion paratha", "pyaz paratha"], "1 piece", 225, 5.400, 35, 7, 115), f(["dal paratha"], "1 piece", 270, 9, 41, 8, 110), f(["egg paratha", "anda paratha"], "1 piece", 290, 11.500, 30, 13, 120), f(["methi paratha"], "1 piece", 215, 5.800, 31, 7, 95),
  f(["masala dosa"], "1 piece", 250, 5, 40, 8), f(["puri", "poori"], "1 piece", 115, 2, 13, 6, 25), f(["bhatura", "bhature", "bhaturas"], "1 piece", 290, 6, 38, 13, 90), f(["pav"], "1 piece", 120, 4, 23, 1.5, 40), f(["vada pav"], "1 piece", 300, 7, 42, 12),
  f(["pav bhaji"], "1 plate", 420, 11, 62, 15), f(["paneer butter masala", "paneer makhani", "shahi paneer"], "1 katori", 330, 12, 10, 27), f(["dal makhani"], "1 katori", 240, 9, 23, 12), f(["butter chicken"], "1 katori", 300, 20, 8, 21), f(["lassi", "sweet lassi"], "1 glass", 180, 6, 26, 6), f(["vada", "medu vada"], "1 piece", 135, 4, 13, 7.5), f(["pakora", "pakoda", "bhajiya"], "1 piece", 60, 1.500, 5, 3.800), f(["jalebi"], "1 piece", 150, 1, 25, 5.500), f(["gulab jamun"], "1 piece", 150, 2, 23, 6),
);

/** Foods that are a single ingredient: the ingredient and its grams in one unit. */
const SINGLE: Record<string, [string, number]> = {
  egg: ["egg", 50], toast: ["bread", 30], oats: ["oats", 44], "protein shake": ["whey", 30], avocado: ["avocado", 100], banana: ["banana", 118], apple: ["apple", 182], milk: ["milk", 244], potato: ["potato", 173],
  "chicken breast": ["chicken", 100], tofu: ["tofu", 100], paneer: ["paneer", 100], almonds: ["almond", 28], "olive oil": ["oil", 14], "soya chunks": ["soya", 50],
};
// Close matches, so these count for vitamins and minerals too. Grams are for one unit of the food.
Object.assign(SINGLE, {
  orange: ["orange", 131], "peanut butter": ["peanut_butter", 16], "sweet potato": ["sweet_potato", 130], broccoli: ["broccoli", 91],
  cheese: ["cheese", 28], "greek yogurt": ["curd", 227], "brown rice": ["rice", 55], naan: ["atta", 60], latte: ["milk", 200], butter: ["ghee", 12],
});
/** Foods that match one of our dishes: the dish and how many of its units are in one unit of the food. */
const DISH_MATCH: Record<string, [string, number]> = { "chicken biryani": ["chicken_biryani", 1.35], biryani: ["veg_biryani", 1.75], "mooli paratha": ["mooli_paratha", 1] };
for (const food of FOODS) {
  if (food.ref) continue;
  const key = food.keys.find((k) => SINGLE[k] || DISH_MATCH[k]);
  if (!key) continue;
  const [id, n] = SINGLE[key] ?? DISH_MATCH[key];
  food.ref = SINGLE[key] ? `i:${id}` : `d:${id}`; food.refAmount = n;
}

const BY_KEY = new Map<string, Food>();
for (const food of FOODS) for (const k of food.keys) BY_KEY.set(k, food);
/** Longest keys first so "peanut butter" wins over "butter". */
export const FOOD_KEYS = [...BY_KEY.keys()].sort((a, b) => b.length - a.length);
export const lookup = (k: string) => BY_KEY.get(k);
