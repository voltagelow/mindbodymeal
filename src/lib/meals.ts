// Meals are built from dishes, and dishes from raw ingredients, so calories and allergens are worked out, not typed in.
// Nutrition is typical per 100 g raw weight. ESTIMATES: to be checked by a dietitian before launch.
import type { Diet, FoodItem, FoodPrefs, Macros, MealSwap, MealType, MyFood } from "./types";
import type { Allergen, Region } from "./foodPrefs";

type Kind = "plant" | "dairy" | "egg" | "fish" | "meat" | "honey";
interface Ingredient { name: string; n: [kcal: number, protein: number, carbs: number, fat: number]; kind: Kind; allergens: Allergen[]; jain: boolean; alias: string }
const I = (name: string, n: Ingredient["n"], o: { k?: Kind; a?: Allergen[]; j?: false; alias?: string } = {}): Ingredient =>
  ({ name, n, kind: o.k ?? "plant", allergens: o.a ?? [], jain: o.j ?? true, alias: o.alias ?? "" });

export const INGREDIENTS = {
  rice: I("Rice", [356, 7.9, 78, 0.5], { alias: "chawal" }), atta: I("Wheat flour", [335, 10.6, 66, 1.5], { a: ["gluten"], alias: "atta gehun" }),
  jowar: I("Jowar flour", [334, 10, 67.7, 1.7], { alias: "sorghum millet" }), bajra: I("Bajra flour", [348, 11, 61.8, 5.4], { alias: "pearl millet" }),
  ragi: I("Ragi flour", [321, 7.2, 66.8, 1.9], { alias: "nachni finger millet" }), besan: I("Besan", [370, 21.5, 57, 5.5], { alias: "gram flour chickpea" }),
  rava: I("Rava", [350, 11, 72, 1], { a: ["gluten"], alias: "suji sooji semolina wheat" }), poha: I("Poha", [354, 7.4, 77, 1.1], { alias: "flattened rice chivda" }),
  oats: I("Oats", [380, 13, 66, 7], { a: ["gluten"] }), bread: I("Brown bread", [245, 9, 45, 2.5], { a: ["gluten", "milk", "soy"], k: "dairy", alias: "wheat" }),
  daliya: I("Daliya", [340, 12, 68, 1.5], { a: ["gluten"], alias: "broken wheat" }), murmura: I("Murmura", [365, 7, 83, 0.6], { alias: "puffed rice" }),
  urad: I("Urad dal", [324, 23, 51, 1.7]), toor: I("Toor dal", [331, 21.7, 55, 1.6], { alias: "arhar" }), moong: I("Moong dal", [326, 23.9, 52.6, 1.4], { alias: "mung" }),
  masoor: I("Masoor dal", [322, 24.4, 52.5, 0.8], { alias: "lentil" }), chana_dal: I("Chana dal", [329, 21.6, 49, 5.3]), kabuli: I("Chickpeas", [340, 19, 53, 5.5], { alias: "chole kabuli chana" }),
  rajma: I("Rajma", [310, 20, 50, 1.8], { alias: "kidney beans" }), black_chana: I("Black chana", [300, 18.8, 46, 5.1], { alias: "chickpea kala chana" }),
  lobia: I("Lobia", [320, 21, 53, 1.1], { alias: "black eyed beans" }), sprouts: I("Moong sprouts", [43, 4, 6, 0.3], { j: false, alias: "mung" }),
  soya: I("Soya chunks", [345, 52, 33, 0.5], { a: ["soy"], alias: "nutrela" }), tofu: I("Tofu", [120, 12, 2.5, 7], { a: ["soy"] }),
  paneer: I("Paneer", [290, 18.9, 3, 22], { k: "dairy", a: ["milk"], alias: "cottage cheese" }), curd: I("Curd", [60, 3.1, 4.5, 3.3], { k: "dairy", a: ["milk"], alias: "dahi yogurt yoghurt" }),
  milk: I("Milk", [58, 3.2, 4.8, 3], { k: "dairy", a: ["milk"], alias: "doodh" }), soy_milk: I("Soy milk", [45, 3.3, 3, 2], { a: ["soy"] }),
  oil: I("Cooking oil", [900, 0, 0, 100]), peanut: I("Peanuts", [567, 25, 16, 46], { a: ["peanut"], alias: "groundnut moongphali" }),
  almond: I("Almonds", [600, 20, 12, 53], { a: ["nuts"], alias: "badam" }), sesame: I("Sesame", [565, 20, 18, 46], { a: ["sesame"], alias: "til" }),
  coconut: I("Fresh coconut", [400, 4, 8, 38], { a: ["coconut"], alias: "nariyal" }), jaggery: I("Jaggery", [370, 0.6, 92, 0], { alias: "gur" }),
  egg: I("Egg", [140, 13, 1, 9.5], { k: "egg", a: ["egg"], j: false, alias: "anda" }), chicken: I("Chicken", [140, 22, 0, 5.5], { k: "meat", j: false, alias: "murgh" }),
  mutton: I("Mutton", [165, 20, 0, 9.3], { k: "meat", j: false, alias: "goat lamb" }), rohu: I("Rohu fish", [100, 19, 0, 2.6], { k: "fish", a: ["fish"], j: false, alias: "machli machhi" }),
  prawn: I("Prawns", [90, 19, 0.5, 1.2], { k: "fish", a: ["shellfish"], j: false, alias: "jhinga shrimp" }),
  potato: I("Potato", [75, 1.6, 16, 0.2], { j: false, alias: "aloo" }), onion: I("Onion", [45, 1.3, 9.5, 0.2], { j: false, alias: "pyaz" }),
  garlic: I("Garlic", [125, 6.4, 24, 0.4], { j: false, alias: "lahsun" }), ginger: I("Ginger", [60, 2, 11, 0.8], { j: false, alias: "adrak" }),
  carrot: I("Carrot", [38, 1, 8, 0.3], { j: false, alias: "gajar" }), tomato: I("Tomato", [20, 0.9, 3.6, 0.4], { alias: "tamatar" }),
  spinach: I("Spinach", [25, 2.1, 2.2, 0.6], { alias: "palak" }), methi: I("Methi", [35, 4, 2.8, 0.8], { alias: "fenugreek" }), gobi: I("Cauliflower", [25, 2.2, 3.2, 0.4], { alias: "gobi phool" }),
  beans: I("Green beans", [28, 2, 4.3, 0.3]), peas: I("Green peas", [81, 7.2, 12.5, 0.3], { alias: "matar" }), capsicum: I("Capsicum", [22, 1.2, 3.5, 0.4], { alias: "shimla mirch bell pepper" }),
  bhindi: I("Bhindi", [30, 2.1, 4.5, 0.3], { alias: "okra ladyfinger" }), lauki: I("Lauki", [14, 0.6, 2.6, 0.1], { alias: "bottle gourd dudhi" }), baingan: I("Brinjal", [25, 1.4, 4, 0.3], { j: false, alias: "baingan eggplant" }),
  cabbage: I("Cabbage", [22, 1.4, 3.6, 0.1], { alias: "patta gobi" }), cucumber: I("Cucumber", [16, 0.8, 2.8, 0.1], { alias: "kheera" }), pumpkin: I("Pumpkin", [25, 1, 5, 0.2], { alias: "kaddu" }),
  mushroom: I("Mushroom", [25, 3.1, 3, 0.3], { j: false }), banana: I("Banana", [105, 1.3, 24, 0.3], { alias: "kela" }), avocado: I("Avocado", [160, 2, 8.5, 14.7]),
  whey: I("Whey protein powder", [352, 78, 6.3, 1.6], { k: "dairy", a: ["milk"] }), apple: I("Apple", [60, 0.3, 13.5, 0.4], { alias: "seb" }),
  guava: I("Guava", [55, 1.4, 11, 0.4], { alias: "amrood" }), papaya: I("Papaya", [32, 0.5, 7.2, 0.1], { alias: "papita" }), makhana: I("Makhana", [350, 9.7, 76, 0.5], { alias: "fox nut lotus seed" }),
  sabudana: I("Sabudana", [350, 0.2, 87, 0.2], { j: false, alias: "tapioca sago" }), mustard: I("Mustard seeds", [500, 20, 24, 38], { a: ["mustard"], alias: "rai sarson" }),
  hing: I("Hing", [300, 4, 68, 1], { a: ["gluten"], alias: "asafoetida" }), tamarind: I("Tamarind", [240, 2.8, 58, 0.6], { alias: "imli" }),
  chilli: I("Green chilli", [45, 2.5, 7, 0.5], { alias: "mirchi" }), lemon: I("Lemon", [40, 1, 8, 0.5], { alias: "nimbu" }),
  // Added later. Calories and macros are USDA's own (corn uses carbs without fibre).
  drumstick: I("Drumstick", [37, 2.1, 8.5, 0.2], { alias: "moringa saijan" }), sweet_potato: I("Sweet potato", [86, 1.6, 20.1, 0.1], { j: false, alias: "shakarkandi" }),
  quinoa: I("Quinoa", [368, 14.1, 64.2, 6.1]), beetroot: I("Beetroot", [43, 1.6, 9.6, 0.2], { j: false, alias: "chukandar beet" }),
  radish: I("Radish", [16, 0.7, 3.4, 0.1], { j: false, alias: "mooli" }), corn: I("Sweet corn", [86, 3.3, 16.7, 1.4], { alias: "bhutta makka" }),
  cheese: I("Cheese", [403, 22.9, 3.4, 33.3], { k: "dairy", a: ["milk"] }), ghee: I("Ghee", [876, 0.3, 0, 99.5], { k: "dairy", a: ["milk"] }),
  mango: I("Mango", [60, 0.8, 15, 0.4], { alias: "aam" }), orange: I("Orange", [47, 0.9, 11.8, 0.1], { alias: "santra" }),
  grapes: I("Grapes", [69, 0.7, 18.1, 0.2], { alias: "angoor" }), pomegranate: I("Pomegranate", [83, 1.7, 18.7, 1.2], { alias: "anar" }),
  watermelon: I("Watermelon", [30, 0.6, 7.5, 0.1], { alias: "tarbooz" }), dates: I("Dates", [282, 2.5, 75, 0.4], { alias: "khajur" }),
  raisins: I("Raisins", [299, 3.3, 79.3, 0.2], { alias: "kishmish" }), cashew: I("Cashews", [553, 18.2, 30.2, 43.9], { a: ["nuts"], alias: "kaju" }),
  walnut: I("Walnuts", [654, 15.2, 13.7, 65.2], { a: ["nuts"], alias: "akhrot" }), peanut_butter: I("Peanut butter", [598, 22.2, 22.3, 51.4], { a: ["peanut"] }),
  chia: I("Chia seeds", [486, 16.5, 42.1, 30.7]), flax: I("Flax seeds", [534, 18.3, 28.9, 42.2], { alias: "alsi" }),
  pumpkin_seeds: I("Pumpkin seeds", [559, 30.2, 10.7, 49]), mustard_greens: I("Mustard greens", [27, 2.9, 4.7, 0.4], { alias: "sarson saag" }),
  amaranth: I("Amaranth leaves", [23, 2.5, 4, 0.3], { alias: "chaulai" }), broccoli: I("Broccoli", [34, 2.8, 6.6, 0.4]),
  coriander: I("Coriander leaves", [23, 2.1, 3.7, 0.5], { alias: "dhaniya" }),
} satisfies Record<string, Ingredient>;
export type IngredientId = keyof typeof INGREDIENTS;

/** fixed: numbers for one unit from a label, for the person's own foods. Those have no parts. */
interface Dish { name: string; unit: string; step: number; max: number; parts: [IngredientId, number][]; alt: string[]; fixed?: Macros }
const D = (name: string, unit: string, step: number, max: number, recipe: string, alt = ""): Dish => ({
  name, unit, step, max, alt: alt ? alt.split(" ") : [],
  parts: recipe.split(" ").map((p) => { const [id, g] = p.split(":"); return [id as IngredientId, Number(g)]; }),
});

export const DISHES: Record<string, Dish> = {
  roti: D("Roti", "piece", 1, 4, "atta:30", "jowar_roti bajra_roti ragi_roti rice"), jowar_roti: D("Jowar roti", "piece", 1, 4, "jowar:35", "bajra_roti roti rice"),
  bajra_roti: D("Bajra roti", "piece", 1, 4, "bajra:35", "jowar_roti roti rice"), ragi_roti: D("Ragi roti", "piece", 1, 4, "ragi:35", "jowar_roti roti rice"),
  rice: D("Rice", "katori", 0.5, 4, "rice:45", "roti jowar_roti daliya_plain"), daliya_plain: D("Plain daliya", "katori", 0.5, 4, "daliya:45", "rice roti"),
  dal: D("Toor dal", "katori", 0.5, 3, "toor:30 oil:4 tomato:20 onion:15 garlic:2 hing:0.1", "moong_dal masoor_dal plain_dal"), moong_dal: D("Moong dal", "katori", 0.5, 3, "moong:30 oil:4 tomato:20 ginger:2", "dal masoor_dal plain_dal"),
  masoor_dal: D("Masoor dal", "katori", 0.5, 3, "masoor:30 oil:4 onion:15 tomato:20 garlic:2", "dal moong_dal plain_dal"), plain_dal: D("Plain moong dal", "katori", 0.5, 3, "moong:30 oil:4 tomato:25 chilli:2", "moong_dal dal"),
  chana_dal: D("Chana dal with lauki", "katori", 0.5, 3, "chana_dal:30 lauki:50 oil:4 tomato:20", "plain_dal dal"), sambar: D("Sambar", "katori", 0.5, 3, "toor:20 carrot:15 beans:20 tomato:20 tamarind:3 oil:3 mustard:0.5 hing:0.1", "dal plain_dal"),
  rajma: D("Rajma", "katori", 0.5, 3, "rajma:40 onion:30 tomato:40 oil:6 garlic:2 ginger:2", "chole lobia kala_chana"), chole: D("Chole", "katori", 0.5, 3, "kabuli:40 onion:30 tomato:40 oil:6 garlic:2 ginger:2", "rajma kala_chana lobia"),
  lobia: D("Lobia", "katori", 0.5, 3, "lobia:40 onion:20 tomato:40 oil:5 garlic:2", "rajma chole kala_chana"), kala_chana: D("Kala chana", "katori", 0.5, 3, "black_chana:40 tomato:40 oil:5 chilli:2", "chole rajma"),
  kadhi: D("Kadhi", "katori", 0.5, 3, "curd:80 besan:12 oil:4 mustard:0.5 hing:0.1", "dal plain_dal"), curd: D("Curd", "katori", 0.5, 3, "curd:150", "chaas raita sprout_chaat"), chaas: D("Chaas", "glass", 0.5, 3, "curd:80", "curd raita"), raita: D("Cucumber raita", "katori", 0.5, 3, "curd:120 cucumber:40", "curd salad chaas"),
  salad: D("Cucumber tomato salad", "katori", 0.5, 2, "cucumber:60 tomato:40", "raita cabbage"),
  palak_paneer: D("Palak paneer", "katori", 0.5, 3, "paneer:60 spinach:100 tomato:20 oil:5 garlic:2 onion:15", "palak_tofu paneer_bhurji"), palak_tofu: D("Palak tofu", "katori", 0.5, 3, "tofu:90 spinach:100 tomato:20 oil:5 garlic:2 onion:15", "palak_paneer soya_curry"),
  paneer_bhurji: D("Paneer bhurji", "katori", 0.5, 3, "paneer:80 onion:25 tomato:30 capsicum:20 oil:5", "tofu_bhurji egg_bhurji jain_paneer"), jain_paneer: D("Paneer capsicum", "katori", 0.5, 3, "paneer:80 capsicum:50 tomato:40 oil:5", "tofu_capsicum"), tofu_capsicum: D("Tofu capsicum", "katori", 0.5, 3, "tofu:110 capsicum:50 tomato:40 oil:6", "jain_paneer"),
  tofu_bhurji: D("Tofu bhurji", "katori", 0.5, 3, "tofu:110 onion:25 tomato:30 capsicum:20 oil:6", "paneer_bhurji egg_bhurji"), egg_bhurji: D("Egg bhurji", "katori", 0.5, 2, "egg:100 onion:30 tomato:25 oil:5", "paneer_bhurji tofu_bhurji"),
  // Protein-rich dishes with no onion, garlic, ginger or root vegetables, so Jain eaters get them too.
  paneer_tikka: D("Paneer tikka", "katori", 0.5, 2, "paneer:100 capsicum:40 curd:20 tomato:20 oil:4", "jain_paneer paneer_bhurji"),
  soya_capsicum: D("Soya chunks with capsicum", "katori", 0.5, 3, "soya:35 capsicum:50 tomato:40 oil:5", "soya_curry paneer_tikka"),
  jain_rajma: D("Rajma with tomato", "katori", 0.5, 3, "rajma:40 tomato:50 oil:5 chilli:2", "rajma chole"),
  chana_dal_tadka: D("Chana dal", "katori", 0.5, 3, "chana_dal:35 tomato:25 oil:4 chilli:1", "plain_dal dal"),
  paneer_chilla: D("Besan chilla with paneer", "piece", 1, 4, "besan:30 paneer:25 tomato:10 oil:3", "plain_chilla moong_plain_chilla"),
  moong_plain_chilla: D("Plain moong chilla", "piece", 1, 4, "moong:35 chilli:1 oil:3", "plain_chilla paneer_chilla"),
  soya_curry: D("Soya chunks curry", "katori", 0.5, 3, "soya:30 onion:30 tomato:40 oil:6 garlic:2 ginger:2", "paneer_bhurji chole"),
  mix_veg: D("Mixed veg sabzi", "katori", 0.5, 2, "potato:35 carrot:30 beans:30 peas:25 gobi:30 onion:15 tomato:20 oil:6", "aloo_gobi bhindi cabbage beans_poriyal"),
  aloo_gobi: D("Aloo gobi", "katori", 0.5, 2, "potato:60 gobi:80 oil:6 onion:20", "bhindi cabbage beans_poriyal lauki"), bhindi: D("Bhindi sabzi", "katori", 0.5, 2, "bhindi:110 oil:6 onion:20", "cabbage aloo_gobi lauki"), cabbage: D("Cabbage and peas", "katori", 0.5, 2, "cabbage:100 peas:30 oil:5", "lauki beans_poriyal"),
  lauki: D("Lauki sabzi", "katori", 0.5, 2, "lauki:150 tomato:30 oil:5", "cabbage pumpkin"), pumpkin: D("Pumpkin sabzi", "katori", 0.5, 2, "pumpkin:140 oil:5", "lauki cabbage"), baingan: D("Baingan bharta", "katori", 0.5, 2, "baingan:150 onion:25 tomato:30 oil:6 garlic:2", "bhindi lauki"),
  beans_poriyal: D("Beans poriyal", "katori", 0.5, 2, "beans:100 coconut:10 oil:4 mustard:0.5", "cabbage lauki"), methi_aloo: D("Aloo methi", "katori", 0.5, 2, "potato:70 methi:80 oil:6 garlic:2", "bhindi cabbage"), mushroom: D("Mushroom matar", "katori", 0.5, 2, "mushroom:100 peas:40 onion:25 tomato:30 oil:6 garlic:2", "cabbage aloo_gobi"),
  chicken_curry: D("Chicken curry", "katori", 0.5, 3, "chicken:110 onion:40 tomato:40 oil:7 garlic:3 ginger:3", "egg_curry fish_curry soya_curry"), tandoori_chicken: D("Tandoori chicken", "piece", 1, 4, "chicken:90 curd:20 oil:3 garlic:2 ginger:2", "chicken_curry keema"), keema: D("Mutton keema", "katori", 0.5, 2, "mutton:100 onion:40 tomato:30 peas:20 oil:5 garlic:3 ginger:3", "chicken_curry soya_curry"),
  fish_curry: D("Rohu fish curry", "katori", 0.5, 3, "rohu:110 onion:30 tomato:30 oil:7 mustard:2 garlic:2", "chicken_curry egg_curry"), prawn_curry: D("Prawn coconut curry", "katori", 0.5, 3, "prawn:110 coconut:20 onion:30 tomato:20 oil:5 garlic:2", "fish_curry"), egg_curry: D("Egg curry", "katori", 0.5, 2, "egg:100 onion:40 tomato:40 oil:6 garlic:2 ginger:2", "paneer_bhurji soya_curry"),
  poha: D("Vegetable poha", "plate", 0.5, 2.5, "poha:50 onion:25 peas:20 peanut:8 oil:6 mustard:0.5", "upma jain_poha"), jain_poha: D("Poha with peas", "plate", 0.5, 2.5, "poha:50 peas:30 capsicum:20 oil:6 lemon:5", "daliya_veg"), upma: D("Vegetable upma", "plate", 0.5, 2.5, "rava:50 onion:20 carrot:15 beans:15 oil:6 mustard:0.5 urad:3", "poha daliya_veg"), daliya_veg: D("Vegetable daliya", "katori", 0.5, 3, "daliya:40 peas:25 beans:20 tomato:20 oil:4", "jain_poha upma"),
  idli: D("Idli", "piece", 1, 6, "rice:20 urad:8", "dosa uttapam"), dosa: D("Plain dosa", "piece", 1, 4, "rice:30 urad:10 oil:3", "idli uttapam pesarattu moong_chilla"), pesarattu: D("Pesarattu", "piece", 1, 4, "moong:35 rice:5 oil:3 ginger:2 chilli:2", "dosa moong_chilla"), uttapam: D("Vegetable uttapam", "piece", 1, 3, "rice:40 urad:13 onion:20 tomato:20 oil:4", "dosa idli"),
  coconut_chutney: D("Coconut chutney", "tablespoon", 1, 3, "coconut:12 chana_dal:2 mustard:0.2", "tomato_chutney"), tomato_chutney: D("Tomato chutney", "tablespoon", 1, 3, "tomato:30 oil:1 chilli:1", "coconut_chutney"),
  besan_chilla: D("Besan chilla", "piece", 1, 4, "besan:30 onion:15 tomato:15 oil:3", "moong_chilla plain_chilla"), moong_chilla: D("Moong dal chilla", "piece", 1, 4, "moong:30 ginger:1 chilli:1 oil:3", "besan_chilla plain_chilla"), plain_chilla: D("Plain besan chilla", "piece", 1, 4, "besan:30 tomato:20 oil:3", "besan_chilla moong_chilla"),
  paratha: D("Plain paratha", "piece", 1, 3, "atta:40 oil:5", "roti aloo_paratha"), aloo_paratha: D("Aloo paratha", "piece", 1, 3, "atta:45 potato:60 oil:6", "paratha methi_thepla"), methi_thepla: D("Methi thepla", "piece", 1, 4, "atta:30 besan:5 methi:20 oil:4", "paratha roti"),
  omelette: D("Two-egg masala omelette", "serving", 0.5, 2, "egg:100 onion:20 tomato:15 oil:4", "egg_bhurji besan_chilla"), boiled_egg: D("Boiled egg", "egg", 1, 4, "egg:50", "omelette egg_bhurji"), toast: D("Brown bread toast", "slice", 1, 4, "bread:28", "roti"),
  oats_milk: D("Oats with milk and banana", "bowl", 0.5, 2.5, "oats:40 milk:150 banana:50", "oats_soy"), oats_soy: D("Oats with soy milk and banana", "bowl", 0.5, 2.5, "oats:40 soy_milk:150 banana:50", "oats_milk"), ragi_porridge: D("Ragi porridge with jaggery", "bowl", 0.5, 2.5, "ragi:35 jaggery:10", "oats_soy oats_milk"), sabudana: D("Sabudana khichdi", "plate", 0.5, 2, "sabudana:50 peanut:15 potato:30 oil:6", "poha"),
  khichdi: D("Moong dal khichdi", "katori", 0.5, 3, "rice:30 moong:20 oil:4", "daliya_veg veg_pulao curd_rice"), veg_pulao: D("Vegetable pulao", "katori", 0.5, 4, "rice:45 peas:25 carrot:15 beans:15 onion:15 oil:5", "rice khichdi"), lemon_rice: D("Lemon rice", "katori", 0.5, 4, "rice:45 peanut:6 oil:5 lemon:8 mustard:0.5", "rice veg_pulao"), curd_rice: D("Curd rice", "katori", 0.5, 4, "rice:40 curd:80 mustard:0.3 oil:2", "lemon_rice rice"),
  dhokla: D("Dhokla", "piece", 1, 6, "besan:15 oil:1.5 mustard:0.3 hing:0.05", "chana_roast sprout_chaat"), sprout_chaat: D("Sprouts chaat", "katori", 0.5, 2, "sprouts:100 onion:20 tomato:20 lemon:5", "chana_chaat"), chana_chaat: D("Kala chana chaat", "katori", 0.5, 2, "black_chana:30 tomato:20 cucumber:20 lemon:5", "sprout_chaat"),
  chana_roast: D("Roasted chana", "handful", 0.5, 2, "black_chana:25", "peanuts makhana"), peanuts: D("Roasted peanuts", "handful", 0.5, 2, "peanut:20", "chana_roast makhana"), makhana: D("Roasted makhana", "bowl", 0.5, 2, "makhana:20 oil:3", "chana_roast peanuts"), almonds: D("Almonds", "almond", 2, 20, "almond:1.2", "chana_roast"), bhel: D("Dry bhel", "bowl", 0.5, 2, "murmura:25 peanut:8 onion:20 tomato:20", "chana_chaat"), til_laddu: D("Til laddu", "piece", 1, 3, "sesame:12 jaggery:10", "almonds peanuts chana_roast"),
  banana: D("Banana", "fruit", 0.5, 2, "banana:100", "apple guava papaya"), apple: D("Apple", "fruit", 0.5, 2, "apple:150", "banana guava papaya"), guava: D("Guava", "fruit", 0.5, 2, "guava:120", "apple banana papaya"), papaya: D("Papaya", "katori", 0.5, 3, "papaya:150", "apple guava banana"),
  drumstick_sambar: D("Drumstick sambar", "katori", 0.5, 3, "toor:20 drumstick:40 tomato:20 tamarind:3 oil:3 mustard:0.5 hing:0.1", "sambar dal"),
  sweet_potato_chaat: D("Sweet potato chaat", "katori", 0.5, 2, "sweet_potato:100 lemon:5 chilli:2 coriander:3", "chana_chaat sprout_chaat"),
  quinoa_upma: D("Quinoa upma", "plate", 0.5, 2.5, "quinoa:45 carrot:20 peas:15 oil:4 mustard:0.5 coriander:3", "upma daliya_veg"),
  beetroot_poriyal: D("Beetroot poriyal", "katori", 0.5, 2, "beetroot:100 coconut:10 oil:3 mustard:0.5", "beans_poriyal cabbage"),
  mooli_paratha: D("Mooli paratha", "piece", 1, 3, "atta:45 radish:40 oil:6", "paratha aloo_paratha"),
  corn_chaat: D("Corn chaat", "katori", 0.5, 2, "corn:80 tomato:20 lemon:5 coriander:3", "chana_chaat sprout_chaat"),
  sarson_saag: D("Sarson saag", "katori", 0.5, 2, "mustard_greens:120 spinach:40 oil:5 garlic:3 ginger:2", "palak_paneer aloo_gobi"),
  chaulai: D("Chaulai sabzi", "katori", 0.5, 2, "amaranth:120 oil:4 garlic:2", "cabbage lauki"),
  broccoli: D("Broccoli stir fry", "katori", 0.5, 2, "broccoli:100 oil:4 garlic:2", "beans_poriyal cabbage"),
  veg_biryani: D("Veg biryani", "katori", 0.5, 4, "rice:55 carrot:15 peas:15 beans:15 curd:15 oil:6 ginger:2", "veg_pulao rice"),
  chicken_biryani: D("Chicken biryani", "katori", 0.5, 4, "rice:55 chicken:60 onion:25 curd:20 oil:7 ginger:2 garlic:2", "veg_biryani chicken_curry"),
  ghee: D("Ghee", "teaspoon", 1, 3, "ghee:5"),
  cheese_slice: D("Cheese slice", "slice", 1, 3, "cheese:20"),
  peanut_butter: D("Peanut butter", "tablespoon", 1, 3, "peanut_butter:16", "almonds peanuts"),
  chia: D("Chia seeds", "tablespoon", 1, 2, "chia:10", "flax pumpkin_seeds"),
  flax: D("Flax seeds", "tablespoon", 1, 2, "flax:7", "chia pumpkin_seeds"),
  pumpkin_seeds: D("Pumpkin seeds", "tablespoon", 1, 3, "pumpkin_seeds:8", "chia flax almonds"),
  cashews: D("Cashews", "cashew", 2, 20, "cashew:1.5", "almonds walnuts"),
  walnuts: D("Walnut halves", "half", 2, 14, "walnut:2", "almonds cashews"),
  dates: D("Dates", "date", 1, 6, "dates:8", "raisins banana"),
  raisins: D("Raisins", "tablespoon", 1, 3, "raisins:10", "dates"),
  mango: D("Mango", "fruit", 0.5, 2, "mango:200", "papaya banana orange"),
  orange: D("Orange", "fruit", 0.5, 2, "orange:130", "guava papaya apple"),
  grapes: D("Grapes", "katori", 0.5, 2, "grapes:100", "apple orange"),
  pomegranate: D("Pomegranate", "katori", 0.5, 2, "pomegranate:90", "guava apple"),
  watermelon: D("Watermelon", "katori", 0.5, 3, "watermelon:150", "papaya grapes"),
};

interface Meal { id: string; types: MealType[]; region: Region | "X"; dishes: [string, number][] }
const LD: MealType[] = ["lunch", "dinner"];
const M = (types: MealType[], region: Meal["region"], dishes: string): Meal => ({
  id: dishes.split(" ").map((d) => d.split(":")[0]).join("-"), types, region,
  dishes: dishes.split(" ").map((d) => { const [id, n] = d.split(":"); return [id, Number(n ?? 1)]; }),
});
const B: MealType[] = ["breakfast"], S: MealType[] = ["snack"];
export const MEALS: Meal[] = [
  M(B, "W", "poha:1 guava:1"), M(B, "S", "upma:1 papaya:1"), M(B, "S", "idli:3 sambar:1 coconut_chutney:1"), M(B, "S", "dosa:2 sambar:1 tomato_chutney:1"), M(B, "S", "pesarattu:2 tomato_chutney:1"), M(B, "S", "uttapam:2 coconut_chutney:1"),
  M(B, "N", "besan_chilla:2 curd:1"), M(B, "N", "moong_chilla:2 tomato_chutney:1"), M(B, "X", "plain_chilla:2 papaya:1"), M(B, "N", "aloo_paratha:1 curd:1"), M(B, "W", "methi_thepla:3 curd:1"), M(B, "N", "paratha:1 paneer_bhurji:1"),
  M(B, "X", "moong_chilla:2 curd:1"), M(B, "X", "plain_chilla:2 curd:1"),
  M(B, "X", "paneer_chilla:2 curd:1"), M(B, "X", "moong_plain_chilla:2 curd:1"), M(B, "X", "paneer_chilla:2 papaya:1"),
  M(LD, "X", "jain_rajma:1 rice:2 salad:1"), M(LD, "X", "soya_capsicum:1 roti:3 plain_dal:1"), M(LD, "X", "paneer_tikka:1 roti:3 chana_dal_tadka:1"),
  M(LD, "X", "chana_dal_tadka:1 jowar_roti:3 jain_paneer:1"), M(LD, "X", "soya_capsicum:1 rice:2 salad:1"), M(S, "X", "paneer_tikka:1"),
  M(B, "X", "jain_poha:1 banana:1"), M(B, "X", "daliya_veg:2 apple:1"), M(B, "X", "oats_milk:1 almonds:6"), M(B, "X", "oats_soy:1"), M(B, "S", "ragi_porridge:1 banana:1"), M(B, "W", "sabudana:1 guava:1"), M(B, "X", "omelette:1 toast:2"), M(B, "N", "egg_bhurji:1 roti:2"),
  M(LD, "N", "roti:3 dal:1 bhindi:1 salad:1"), M(LD, "N", "roti:3 masoor_dal:1 aloo_gobi:1"), M(LD, "N", "rajma:1 rice:2 salad:1"), M(LD, "N", "chole:1 roti:3 salad:1"), M(LD, "N", "palak_paneer:1 roti:3"), M(LD, "N", "palak_tofu:1 roti:3"), M(LD, "N", "kadhi:1 rice:2 cabbage:1"), M(LD, "N", "lobia:1 rice:2 salad:1"),
  M(LD, "N", "soya_curry:1 roti:3 salad:1"), M(LD, "N", "paneer_bhurji:1 roti:3"), M([...B, ...LD], "N", "tofu_bhurji:1 roti:3"), M(LD, "N", "mushroom:1 roti:3 moong_dal:1"), M(LD, "N", "chana_dal:1 roti:3 methi_aloo:1"), M(LD, "X", "plain_dal:1 rice:2 lauki:1"), M(LD, "X", "jain_paneer:1 roti:3 salad:1"), M(LD, "X", "kala_chana:1 rice:2 salad:1"),
  M(LD, "X", "tofu_capsicum:1 jowar_roti:3"), M(LD, "X", "plain_dal:1 roti:3 pumpkin:1"), M(LD, "W", "bajra_roti:2 baingan:1 moong_dal:1"), M(LD, "W", "jowar_roti:3 dal:1 cabbage:1"), M(LD, "S", "sambar:1 rice:2 beans_poriyal:1"), M(LD, "S", "curd_rice:2 beans_poriyal:1"), M(LD, "S", "lemon_rice:2 moong_dal:1 salad:1"), M(LD, "S", "ragi_roti:3 dal:1 beans_poriyal:1"),
  M(LD, "X", "soya_curry:1 rice:2 salad:1"), M(LD, "X", "tofu_capsicum:1 roti:3 plain_dal:1"), M(LD, "X", "jain_paneer:1 rice:2 plain_dal:1"),
  M(LD, "X", "khichdi:2 curd:1"), M(LD, "X", "khichdi:2 lauki:1"), M(LD, "X", "veg_pulao:2 raita:1 chana_dal:1"), M(LD, "N", "chicken_curry:1 roti:3 salad:1"), M(LD, "N", "tandoori_chicken:2 roti:2 salad:1"), M(LD, "X", "chicken_curry:1 rice:2 salad:1"), M(LD, "N", "keema:1 roti:3 salad:1"), M(LD, "E", "fish_curry:1 rice:2 masoor_dal:1"), M(LD, "S", "prawn_curry:1 rice:2 salad:1"), M(LD, "X", "egg_curry:1 rice:2 salad:1"), M(LD, "E", "masoor_dal:1 rice:2 baingan:1"), M(LD, "E", "pumpkin:1 plain_dal:1 rice:2 salad:1"),
  M(S, "X", "curd:1 chana_roast:1"), M(S, "X", "chana_chaat:1 chaas:1"),
  M(LD, "S", "drumstick_sambar:1 rice:2 beetroot_poriyal:1"), M(LD, "N", "sarson_saag:1 roti:3 curd:1"), M(LD, "X", "veg_biryani:2 raita:1"),
  M(LD, "X", "chicken_biryani:2 raita:1"), M(LD, "E", "chaulai:1 plain_dal:1 rice:2"), M(LD, "X", "broccoli:1 tofu_capsicum:1 roti:2"),
  M(B, "N", "mooli_paratha:2 curd:1"), M(B, "X", "quinoa_upma:1 orange:1"),
  M(S, "X", "sweet_potato_chaat:1"), M(S, "X", "corn_chaat:1"), M(S, "X", "pomegranate:1 walnuts:4"), M(S, "X", "dates:2 almonds:6"),
  M(S, "X", "banana:1"), M(S, "X", "apple:1 peanuts:0.5"), M(S, "X", "guava:1 almonds:8"), M(S, "X", "chana_roast:1"), M(S, "N", "makhana:1"), M(S, "X", "sprout_chaat:1"), M(S, "X", "chana_chaat:1"), M(S, "W", "dhokla:3"), M(S, "W", "bhel:1"), M(S, "X", "chaas:1 chana_roast:0.5"), M(S, "X", "curd:1 papaya:1"), M(S, "X", "boiled_egg:2"), M(S, "W", "til_laddu:1 papaya:0.5"), M(S, "X", "papaya:1"),
];
export const MEAL_SHARE: Record<MealType, number> = { breakfast: 0.25, lunch: 0.32, snack: 0.1, dinner: 0.33 };

const KINDS: Record<Diet, Kind[]> = {
  omnivore: ["plant", "dairy", "egg", "fish", "meat", "honey"], pescatarian: ["plant", "dairy", "egg", "fish", "honey"], eggetarian: ["plant", "dairy", "egg", "honey"],
  vegetarian: ["plant", "dairy", "honey"], vegan: ["plant"], jain: ["plant", "dairy"],
};
const words = (t: string) => t.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 1).map((w) => w.replace(/(?:es|s)$/, ""));

/** Ingredients a person's own words refer to. Empty means we don't recognise them. */
export function matchIngredients(text: string): IngredientId[] {
  const want = words(text);
  if (!want.length) return [];
  return (Object.keys(INGREDIENTS) as IngredientId[]).filter((id) => {
    const have = words(`${INGREDIENTS[id].name} ${INGREDIENTS[id].alias}`);
    return want.some((w) => have.includes(w));
  });
}

export interface Eater { diet: Diet; food: FoodPrefs }
export function dishAllowed(id: string, who: Eater): boolean {
  const dish = DISHES[id];
  if (!dish) return false;
  const avoid = new Set<string>([...who.food.unavailable, ...who.food.avoid.flatMap(matchIngredients)]);
  const named = who.food.avoid.flatMap(words);
  if (words(dish.name).some((w) => named.includes(w) && w !== "no")) return false;
  return dish.parts.every(([p]) => ingredientAllowed(p, who, avoid));
}

/** Whether an ingredient suits a person's diet, allergies and the foods they avoid or can't get. */
export function ingredientAllowed(id: IngredientId, who: Eater, avoid = new Set<string>([...who.food.unavailable, ...who.food.avoid.flatMap(matchIngredients)])): boolean {
  const ing: Ingredient = INGREDIENTS[id];
  return KINDS[who.diet].includes(ing.kind) && (who.diet !== "jain" || ing.jain) && !avoid.has(id)
    && !ing.allergens.some((a) => who.food.allergies.includes(a));
}
/** The person's own foods join the dish list under their "my_" ids, so plans, swaps and Today can use them. */
let synced = "";
export function syncMyFoods(foods: MyFood[] = []) {
  const key = JSON.stringify(foods);
  if (key === synced) return;
  synced = key;
  for (const id of Object.keys(DISHES)) if (id.startsWith("my_")) delete DISHES[id];
  for (const f of foods) {
    // Ingredients we no longer have are skipped.
    const parts = (f.parts ?? []).filter(([p]) => p in INGREDIENTS) as [IngredientId, number][];
    if (!f.label && !parts.length) continue;
    DISHES[f.id] = { name: f.name, unit: f.unit, step: 0.5, max: 10, parts, alt: [], ...(f.label ? { fixed: f.label } : {}) };
  }
}
export const isMyFood = (id: string) => id.startsWith("my_");

export const dishSwaps = (id: string, who: Eater) => (DISHES[id]?.alt ?? []).filter((a) => dishAllowed(a, who));

export function dishFood(id: string, n: number): FoodItem {
  const t = [0, 0, 0, 0];
  const fixed = DISHES[id].fixed;
  if (fixed) [fixed.kcal, fixed.protein, fixed.carbs, fixed.fat].forEach((v, i) => { t[i] = v * n; });
  for (const [p, g] of DISHES[id].parts) INGREDIENTS[p].n.forEach((v, i) => { t[i] += (v * g * n) / 100; });
  const plural = n > 1 && !DISHES[id].unit.endsWith("s") ? "s" : "";
  return { name: DISHES[id].name, qty: `${n} ${DISHES[id].unit}${plural}`, kcal: Math.round(t[0]), protein: +t[1].toFixed(1), carbs: +t[2].toFixed(1), fat: +t[3].toFixed(1), ref: `d:${id}`, refAmount: n };
}
/** extra: a food the person added to the meal. */
export interface Portion { dish: string; n: number; food: FoodItem; extra?: boolean }
export interface PlannedMeal { id: string; title: string; portions: Portion[]; kcal: number; protein: number; allergens: Allergen[] }

/**
 * How far a meal is from its goals: 0 is a perfect fit. Being off on calories counts once.
 * A protein shortfall counts double. Going more than 5% over on calories counts triple.
 * Going more than 20% over on protein counts half: it isn't harmful, but it crowds out other food.
 */
export function fitGap(kcal: number, protein: number, goalKcal: number, goalProtein: number): number {
  return Math.abs(kcal - goalKcal) / goalKcal + 2 * Math.max(0, goalProtein - protein) / goalProtein
    + 3 * Math.max(0, kcal / goalKcal - 1.05) + 0.5 * Math.max(0, protein / goalProtein - 1.2);
}

/** Dishes that are mostly protein: at least a fifth of their calories. */
const proteinDish = (id: string) => { const f = dishFood(id, 1); return f.kcal > 0 && (f.protein * 4) / f.kcal >= 0.2; };
const FACTORS = Array.from({ length: 9 }, (_, i) => 0.5 + i * 0.25);

/**
 * Sizes a meal in household portions. With a protein goal, protein dishes and the rest are sized
 * separately: protein first, then calories, without going far over either.
 */
export function sizeMeal(meal: Meal, goalKcal: number, parts: Record<string, string> = {}, goalProtein?: number): PlannedMeal {
  const base = meal.dishes.map(([d, n], i): [string, number] => [parts[i] ?? d, n]);
  const portion = ([dish, n]: [string, number], f: number) => {
    const { step, max } = DISHES[dish];
    const count = Math.min(max, Math.max(step, Math.round((n * f) / step) * step));
    return { dish, n: count, food: dishFood(dish, count) };
  };
  let best: Portion[] = [];
  let gap = Infinity;
  for (const fp of FACTORS) for (const fc of goalProtein ? FACTORS : [fp]) {
    const portions = base.map((d) => portion(d, proteinDish(d[0]) ? fp : fc));
    const kcal = portions.reduce((a, p) => a + p.food.kcal, 0);
    let g = Math.abs(kcal - goalKcal) / goalKcal;
    if (goalProtein) g += fitGap(kcal, portions.reduce((a, p) => a + p.food.protein, 0), goalKcal, goalProtein) - Math.abs(kcal - goalKcal) / goalKcal;
    if (g < gap - 1e-9) { gap = g; best = portions; }
  }
  return {
    id: meal.id, portions: best, title: best.map((p) => p.food.name).join(", "),
    kcal: best.reduce((a, p) => a + p.food.kcal, 0), protein: Math.round(best.reduce((a, p) => a + p.food.protein, 0)),
    allergens: [...new Set(base.flatMap(([d]) => DISHES[d].parts.flatMap(([p]) => (INGREDIENTS[p] as Ingredient).allergens)))],
  };
}

/** A dish amount rounded to the dish's step and kept within its limits. */
export function dishAmount(dish: string, n: number): number {
  const { step, max } = DISHES[dish];
  return Math.min(max, Math.max(step, Math.round(n / step) * step));
}

const totals = (meal: PlannedMeal, portions: Portion[]): PlannedMeal => ({
  ...meal, portions,
  kcal: portions.reduce((a, p) => a + p.food.kcal, 0), protein: Math.round(portions.reduce((a, p) => a + p.food.protein, 0)),
  allergens: [...new Set(portions.flatMap((p) => DISHES[p.dish].parts.flatMap(([i]) => (INGREDIENTS[i] as Ingredient).allergens)))],
});

/** Applies the person's portion sizes and added foods. Added foods that no longer suit them are left out. */
export function withChoices(meal: PlannedMeal, swap: MealSwap | undefined, who: Eater): PlannedMeal {
  if (!swap?.sizes && !swap?.extras?.length) return meal;
  const portions = meal.portions.map((p, i): Portion => {
    const n = swap.sizes?.[i];
    return n === undefined ? p : { ...p, n: dishAmount(p.dish, n), food: dishFood(p.dish, dishAmount(p.dish, n)) };
  });
  for (const x of swap.extras ?? []) {
    if (!DISHES[x.dish] || !dishAllowed(x.dish, who)) continue;
    const n = dishAmount(x.dish, x.n);
    portions.push({ dish: x.dish, n, food: dishFood(x.dish, n), extra: true });
  }
  return totals(meal, portions);
}

/** Every meal that suits the person for this slot, sized to the goal, closest to the current one first. */
export function mealOptions(type: MealType, who: Eater, goalKcal: number, current: PlannedMeal, goalProtein?: number): PlannedMeal[] {
  return allowedMeals(type, who).filter((m) => m.id !== current.id).map((m) => sizeMeal(m, goalKcal, {}, goalProtein))
    .sort((a, b) => Math.abs(a.kcal - current.kcal) + 8 * Math.abs(a.protein - current.protein) - Math.abs(b.kcal - current.kcal) - 8 * Math.abs(b.protein - current.protein));
}

export function allowedMeals(type: MealType, who: Eater): Meal[] {
  return MEALS.filter((m) => m.types.includes(type) && m.dishes.every(([d]) => dishAllowed(d, who)));
}

/** Uses a saved swap only while it still suits the person. Null means nothing in the list is suitable. */
/** Whether any of these dishes has tofu. Few Indian homes cook it, so only vegans get it often. */
export const hasTofu = (dishes: string[]) => dishes.some((d) => DISHES[d]?.parts.some(([i]) => i === "tofu"));

/** Whether any of these dishes has meat, fish or egg in it. */
export const hasAnimalFood = (dishes: string[]) => dishes.some((d) => DISHES[d]?.parts.some(([i]) => ["meat", "fish", "egg"].includes(INGREDIENTS[i as IngredientId]?.kind)));

/**
 * Picks a meal for one slot of the day.
 * avoid: meal ids already used that day. prefer: meals to choose from first, if at least 3 of them fit.
 */
export function pickMeal(type: MealType, who: Eater, goalKcal: number, seed: number, swap?: MealSwap, avoid?: string | string[], goalProtein?: number, prefer: ((dishes: string[]) => boolean)[] = []): PlannedMeal | null {
  if (swap) {
    const meal = MEALS.find((m) => m.id === swap.meal && m.types.includes(type));
    const parts = swap.parts ?? {};
    if (meal && meal.dishes.every(([d], i) => dishAllowed(parts[i] ?? d, who))) return withChoices(sizeMeal(meal, goalKcal, parts, goalProtein), swap, who);
  }
  const all = allowedMeals(type, who);
  const local = all.filter((m) => m.region === "X" || who.food.regions.includes(m.region));
  let pool = who.food.regions.length && local.length >= 3 ? local : all;
  const skip = [avoid ?? []].flat();
  const fresh = pool.filter((m) => !skip.includes(m.id));
  if (fresh.length) pool = fresh;
  // Each wish narrows the choice, as long as at least 3 meals are left.
  for (const wish of prefer) {
    const liked = pool.filter((m) => wish(m.dishes.map(([d]) => d)));
    if (liked.length >= 3) pool = liked;
  }
  if (!pool.length) return null;
  if (!goalProtein) { const list = byTaste(pool, who); return sizeMeal(list[seed % list.length], goalKcal); }
  // Keep the meals that fit the calorie and protein goals best, and still vary the day.
  const gap = (x: PlannedMeal) => fitGap(x.kcal, x.protein, goalKcal, goalProtein);
  const sized = pool.map((m) => sizeMeal(m, goalKcal, {}, goalProtein)).sort((x, y) => gap(x) - gap(y));
  const top = sized.slice(0, Math.max(3, Math.ceil(sized.length / 2)));
  // A liked meal that fits nearly as well still gets a place.
  const cutoff = gap(top[top.length - 1]) + 0.1;
  const liked = new Set(who.food.liked ?? []);
  for (const x of sized.slice(top.length)) if (liked.has(x.id) && gap(x) <= cutoff) top.push(x);
  const list = byTaste(top, who);
  return list[seed % list.length];
}

/** Dishes that go with almost anything, so liking a meal with roti says nothing about roti. */
const STAPLES = new Set(["roti", "rice", "salad", "jowar_roti", "curd", "toast"]);

/**
 * Repeats meals by how much the person likes them, so rotating by seed lands on them more often:
 * a liked meal 3 times, one sharing a main dish with a liked meal 2 times, others once.
 * Skipped meals are left out while at least 3 others remain. With no swipes, the list is unchanged.
 */
export function byTaste<T extends { id: string }>(meals: T[], who: Eater): T[] {
  const liked = new Set(who.food.liked ?? []), skipped = new Set(who.food.skipped ?? []);
  if (!liked.size && !skipped.size) return meals;
  const mains = (id: string) => id.split("-").filter((d) => !STAPLES.has(d));
  const likedMains = new Set([...liked].flatMap(mains));
  const kept = meals.filter((m) => !skipped.has(m.id));
  const base = kept.length >= 3 ? kept : meals;
  return base.flatMap((m) => Array(liked.has(m.id) ? 3 : mains(m.id).some((d) => likedMains.has(d)) ? 2 : 1).fill(m));
}

export function similarMeals(type: MealType, who: Eater, goalKcal: number, current: PlannedMeal, goalProtein?: number): PlannedMeal[] {
  return mealOptions(type, who, goalKcal, current, goalProtein).slice(0, 5);
}
