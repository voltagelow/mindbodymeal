import type { FoodItem } from "./types";
import { FOOD_KEYS, lookup } from "./foods.ts";
import { countUnit } from "./portions.ts";

const WORD_NUM: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5, couple: 2, few: 3 };
const SPELLING: [RegExp, string][] = [
  [/\b(?:paranthas?|parathas|parantas?|parotas?|pranthas?)\b/g, "paratha"], [/\b(?:chapati|chapatis|chapathi|chapathis|phulka|phulkas|rotis)\b/g, "roti"],
  [/\b(?:dahi|yoghurt|yogurt)\b/g, "curd"], [/\bgreek curd\b/g, "greek yogurt"], [/\b(?:daal|dhal)\b/g, "dal"], [/\b(?:idlis|idly|idlies)\b/g, "idli"], [/\bdosas\b/g, "dosa"],
  [/\b(?:cheela|chillas|chila|cheelas)\b/g, "chilla"], [/\b(?:choley|chholey|chhole)\b/g, "chole"], [/\b(?:buttermilk|chaach|chhaas|chhas)\b/g, "chaas"], [/\bsambhar\b/g, "sambar"],
];
const UNIT = /^(?:g|gm|gms|gram|grams|kg|kgs|ml|l|litre|litres|liter|liters|tsp|teaspoon|teaspoons|tablespoon|tablespoons|tbsps|spoons|scoops|pc|pcs|piece|pieces|cup|cups|katori|katoris|bowl|bowls|plate|plates|glass|glasses|slice|slices|tbsp|spoon|scoop|no|nos|medium|small|large|big)$/;
const FILLER = /^(?:of|i|had|ate|have|some|the|my|for|in|on|then|also|ka|ki|ke|aur|plain|fresh|hot|whole|homemade|cooked|grilled|fried|boiled|roasted|handful|today|breakfast|lunch|dinner|snack)$/;
// Units with a real weight. Drinks are close enough to 1 g per ml.
const GRAMS: [RegExp, number][] = [[/^(?:g|gm|gms|grams?)$/, 1], [/^kgs?$/, 1000], [/^ml$/, 1], [/^(?:l|litres?|liters?)$/, 1000], [/^(?:tbsps?|tablespoons?|spoons?)$/, 15], [/^(?:tsp|teaspoons?)$/, 5]];
const gramsOf = (n: number, unit?: string) => { const g = unit && GRAMS.find(([re]) => re.test(unit)); return g ? n * g[1] : null; };
// Dishes that already include the meat, egg or paneer named just before them.
const INCLUDES = new Set(["biryani", "sandwich", "burger", "hamburger", "pizza", "burrito"]);
const FILLING = new Set(["chicken", "paneer", "egg", "cheese", "tuna", "beef", "tofu"]);
/** More of one thing than a person plausibly counts, so probably a weight. */
const MANY = 20;
const round1 = (n: number) => Math.round(n * 10) / 10;
const titled = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** Reads a meal offline. `notes` lists anything the person should check or add. */
export function readMeal(text: string): { items: FoodItem[]; notes: string[] } {
  const items: FoodItem[] = [];
  const notes: string[] = [];
  let clean = text.toLowerCase();
  for (const [from, to] of SPELLING) clean = clean.replace(from, to);
  // "5 eggs 4 whole 1 white" and "4 whole eggs and 1 white"
  clean = clean.replace(/\b(one|two|three|four|five|six)(?= (?:whole|whites?|egg whites?)\b)/g, (w) => String(WORD_NUM[w]));
  const glue = "\\s*(?:,|and|\\+|&|with)?\\s*";
  clean = clean
    .replace(new RegExp(`(?:\\b\\w+\\s+)?(?:boiled\\s+|fried\\s+)?\\beggs?\\b[\\s:(,-]*(\\d+)\\s*whole${glue}(\\d+)\\s*(?:egg\\s*)?whites?\\)?`, "g"), " $1 eggs, $2 egg whites")
    .replace(new RegExp(`(\\d+)\\s*whole(?:\\s+boiled)?\\s*eggs?${glue}(\\d+)\\s*(?:egg\\s*)?whites?`, "g"), " $1 eggs, $2 egg whites");
  for (const chunk of clean.split(/,|;|\+|\n|\b(?:and|with|plus)\b/)) {
    const tokens = chunk.replace(/(\d)\s*([a-z])/g, "$1 $2").replace(/[^a-z0-9.& -]/g, " ").replace(/\.(?!\d)/g, " ").trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) continue;
    const num = (t?: string) => (t === undefined ? null : /^\d+(?:\.\d+)?$/.test(t) ? Number(t) : t in WORD_NUM ? WORD_NUM[t] : null);
    const foods: { key: string; count: number | null; grams: number | null; unit?: string; label: string; end: number }[] = [];
    const unknown: string[] = [];
    let before: { n: number; unit?: string } | null = null;
    for (let i = 0; i < tokens.length;) {
      const rest = tokens.slice(i).join(" ");
      const key = FOOD_KEYS.find((k) => rest === k || rest.startsWith(`${k} `));
      if (key) {
        const at = (u: { n: number; unit?: string } | null) => {
          // "1 tbsp butter" is one serving of something already measured in spoons.
          const ownSpoon = /^(?:tbsps?|tablespoons?|spoons?)$/.test(u?.unit ?? "") && /^1 (?:tbsp|tablespoon)/.test(lookup(key)!.unit);
          const grams = u && !ownSpoon ? gramsOf(u.n, u.unit) : null;
          return { count: grams !== null ? null : u?.n ?? null, grams, unit: u?.unit };
        };
        const prev = foods[foods.length - 1];
        if (prev && !before && INCLUDES.has(key) && FILLING.has(prev.key) && prev.end === i) {
          foods[foods.length - 1] = { ...prev, key, label: titled(`${prev.key} ${key}`), end: i + 1 };
          i++;
          continue;
        }
        foods.push({ key, ...at(before), label: titled(key), end: i + key.split(" ").length });
        before = null;
        i += key.split(" ").length;
        // "paratha 3 pc" or "roti 2": a number after a food that has none yet.
        const last = foods[foods.length - 1];
        const n = num(tokens[i]);
        if (n !== null && last.count === null && last.grams === null) {
          const unit = tokens[i + 1] !== undefined && UNIT.test(tokens[i + 1]) ? tokens[i + 1] : undefined;
          const end = i + (unit ? 2 : 1);
          if (end >= tokens.length || (unit && (/^(?:pc|pcs|piece|pieces|no|nos)$/.test(unit) || gramsOf(1, unit) !== null))) { Object.assign(last, at({ n, unit })); i = end; }
        }
        continue;
      }
      const n = num(tokens[i]);
      if (n !== null) {
        const unit = tokens[i + 1] !== undefined && UNIT.test(tokens[i + 1]) ? tokens[i + 1] : undefined;
        before = { n, unit };
        i += unit ? 2 : 1;
        continue;
      }
      if (!UNIT.test(tokens[i]) && !FILLER.test(tokens[i])) unknown.push(tokens[i]);
      i++;
    }
    if (!foods.length) { if (unknown.length) notes.push(`We don't know “${unknown.join(" ")}”. Add it by hand.`); continue; }
    // A food name with an unknown word is a guess ("paneer lababdar" is not just paneer).
    if (unknown.length) notes.push(`We weren't sure about “${unknown.join(" ")}” and used ${foods.map((f) => f.label).join(", ")}. Please check it.`);
    for (const { key, count, grams: weighed, unit, label } of foods) {
      const food = lookup(key)!;
      let grams = weighed, n = count ?? 1, qty = "";
      const piece = !unit || /^(?:pc|pcs|piece|pieces|no|nos)$/.test(unit);
      if (grams === null && food.piece && piece && n >= 4) {
        grams = n * food.piece; qty = `${n} pieces`;
      } else if (grams === null && !unit && n >= MANY) {
        if (food.grams) { grams = n; notes.push(`We read “${label} ${n}” as ${n} g. Please check it.`); }
        else { notes.push(`${n} of ${label} looks like too much, so we used ${food.unit}. Please check it.`); n = 1; }
      }
      if (grams !== null && !food.grams) {
        // A katori holds roughly 150 g.
        if (/^1 katori/.test(food.unit)) { n = grams / 150; notes.push(`We counted ${grams} g of ${label} as about ${round1(n)} katori. Please check it.`); }
        else { n = 1; notes.push(`We couldn't turn ${grams} g of ${label} into a portion, so we used ${food.unit}. Please check it.`); }
        qty = countUnit(food.unit, round1(n)); n = round1(n); grams = null;
        if (n <= 0) { n = 0.1; qty = countUnit(food.unit, n); }
      }
      if (food.note) notes.push(food.note);
      const mult = grams !== null && food.grams ? grams / food.grams : n;
      if (!qty) qty = grams === null ? countUnit(food.unit, mult) : weighed !== null && /^(?:ml|l|lit)/.test(unit ?? "") ? `${grams} ml` : `${round1(grams)} g`;
      // The recipe behind the food scales with the amount, like the calories do.
      const ref = food.ref && food.refAmount ? { ref: food.ref, refAmount: +(food.refAmount * mult).toFixed(2) } : {};
      items.push({
        name: label, qty,
        kcal: Math.round(food.kcal * mult), protein: round1(food.protein * mult), carbs: round1(food.carbs * mult), fat: round1(food.fat * mult), ...ref,
      });
    }
  }
  return { items, notes };
}

export const parseMeal = (text: string): FoodItem[] => readMeal(text).items;
