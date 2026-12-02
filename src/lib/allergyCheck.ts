import type { FoodItem } from "./types";
import { ALLERGENS, type Allergen } from "./foodPrefs.ts";
import { DISHES, INGREDIENTS, matchIngredients, type IngredientId } from "./meals.ts";

// Common foods outside the meal list. Deliberately cautious.
const FOODS: [RegExp, Allergen[]][] = [
  [/\b(?:cheese|butter|ghee|cream|latte|cappuccino|lassi|chaas|raita|kheer|whey|protein shake|ice cream|gulab jamun|rasgulla|barfi|makhani|malai|korma|chai|tea|smoothie|chocolate)\b/, ["milk"]],
  [/\b(?:paratha|roti|naan|puri|bhatura|pav|bread|toast|sandwich|burger|pizza|pasta|spaghetti|noodles?|ramen|maggi|biscuits?|cookies?|cakes?|samosa|wrap|tortilla|burrito|upma|jalebi|beer|seitan|thepla|daliya|dalia)\b/, ["gluten"]],
  [/\b(?:naan|pizza|burger|pav bhaji|sandwich|biscuits?|cookies?|cakes?|gulab jamun)\b/, ["milk"]], [/\b(?:cakes?|mayo|mayonnaise|omelett?e?|bhurji|cookies?)\b/, ["egg"]],
  [/\b(?:salmon|tuna|fish|sushi|anchov\w*|marine)\b/, ["fish"]], [/\b(?:prawns?|shrimps?|crab|lobster)\b/, ["shellfish"]], [/\b(?:nuts?|cashews?|kaju|walnuts?|pista\w*|almonds?|badam|granola)\b/, ["nuts"]],
  [/\b(?:peanuts?|groundnuts?|satay)\b/, ["peanut"]], [/\b(?:soya?|tofu|miso)\b/, ["soy"]], [/\b(?:hummus|tahini|sesame|til)\b/, ["sesame"]],
];
const COMMON = new Set(["brown", "green", "black", "flour", "seed", "seeds", "oil", "cooking", "fresh"]);

export function allergensIn(item: Pick<FoodItem, "name">): Allergen[] {
  const name = item.name.toLowerCase();
  const found = new Set<Allergen>();
  const add = (id: IngredientId) => (INGREDIENTS[id].allergens as Allergen[]).forEach((a) => found.add(a));
  const dish = Object.values(DISHES).find((d) => d.name.toLowerCase() === name);
  if (dish) dish.parts.forEach(([p]) => add(p));
  else {
    matchIngredients(name.split(/[^a-z]+/).filter((w) => !COMMON.has(w)).join(" ")).forEach(add);
    const text = name.replace(/peanut butter/g, "peanut");
    for (const [re, list] of FOODS) if (re.test(text)) list.forEach((a) => found.add(a));
  }
  return [...found];
}

/** Foods that may contain something the person listed. It cannot catch everything. */
export function allergyWarnings(items: Pick<FoodItem, "name">[], allergies: string[]): string[] {
  return items.flatMap((i) => {
    const hit = allergensIn(i).filter((a) => allergies.includes(a));
    return hit.length ? [`${i.name} may contain ${hit.map((a) => ALLERGENS[a].toLowerCase()).join(" and ")}.`] : [];
  });
}
