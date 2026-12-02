import type { FoodItem } from "./types";
import { FOOD_KEYS, lookup } from "./foods.ts";
import { countUnit } from "./portions.ts";

const WORD_NUM: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5, couple: 2, few: 3 };
const SPELLING: [RegExp, string][] = [
  [/\b(?:paranthas?|parathas|parantas?|parotas?|pranthas?)\b/g, "paratha"], [/\b(?:chapati|chapatis|chapathi|chapathis|phulka|phulkas|rotis)\b/g, "roti"],
  [/\b(?:dahi|yoghurt|yogurt)\b/g, "curd"], [/\bgreek curd\b/g, "greek yogurt"], [/\b(?:daal|dhal)\b/g, "dal"], [/\b(?:idlis|idly|idlies)\b/g, "idli"], [/\bdosas\b/g, "dosa"],
  [/\b(?:cheela|chillas|chila|cheelas)\b/g, "chilla"], [/\b(?:choley|chholey|chhole)\b/g, "chole"], [/\b(?:buttermilk|chaach|chhaas|chhas)\b/g, "chaas"], [/\bsambhar\b/g, "sambar"],
];
const UNIT = /^(?:g|gm|gms|gram|grams|ml|pc|pcs|piece|pieces|cup|cups|katori|katoris|bowl|bowls|plate|plates|glass|glasses|slice|slices|tbsp|spoon|scoop|no|nos|medium|small|large|big)$/;
const FILLER = /^(?:of|i|had|ate|have|some|the|my|for|in|on|then|also|ka|ki|ke|aur|plain|fresh|hot|whole|homemade|cooked|grilled|fried|boiled|roasted|handful|today|breakfast|lunch|dinner|snack)$/;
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
    const foods: { key: string; count: number | null; grams: number | null }[] = [];
    const unknown: string[] = [];
    let before: { n: number; unit?: string } | null = null;
    for (let i = 0; i < tokens.length;) {
      const rest = tokens.slice(i).join(" ");
      const key = FOOD_KEYS.find((k) => rest === k || rest.startsWith(`${k} `));
      if (key) {
        const at = (u: { n: number; unit?: string } | null) => {
          const weight = !!u?.unit && /^(?:g|gm|gms|gram|grams)$/.test(u.unit);
          return { count: weight ? null : u?.n ?? null, grams: weight ? u!.n : null };
        };
        foods.push({ key, ...at(before) });
        before = null;
        i += key.split(" ").length;
        // "paratha 3 pc" or "roti 2": a number after a food that has none yet.
        const last = foods[foods.length - 1];
        const n = num(tokens[i]);
        if (n !== null && last.count === null && last.grams === null) {
          const unit = tokens[i + 1] !== undefined && UNIT.test(tokens[i + 1]) ? tokens[i + 1] : undefined;
          const end = i + (unit ? 2 : 1);
          if (end >= tokens.length || (unit && /^(?:pc|pcs|piece|pieces|g|gm|gms|gram|grams|no|nos)$/.test(unit))) { Object.assign(last, at({ n, unit })); i = end; }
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
    if (unknown.length) notes.push(`We weren't sure about “${unknown.join(" ")}” and used ${foods.map((f) => titled(f.key)).join(", ")}. Please check it.`);
    for (const { key, count, grams } of foods) {
      const food = lookup(key)!;
      if (grams !== null && !food.grams) notes.push(`We couldn't turn ${grams} g of ${titled(key)} into a portion, so we used ${food.unit}. Please check it.`);
      const mult = grams !== null && food.grams ? grams / food.grams : count ?? 1;
      items.push({
        name: titled(key), qty: grams !== null && food.grams ? `${grams} g` : countUnit(food.unit, mult),
        kcal: Math.round(food.kcal * mult), protein: round1(food.protein * mult), carbs: round1(food.carbs * mult), fat: round1(food.fat * mult),
      });
    }
  }
  return { items, notes };
}

export const parseMeal = (text: string): FoodItem[] => readMeal(text).items;
