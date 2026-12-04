import type { FoodItem } from "./types";

const amount = (n: number) => +n.toFixed(2);

/** "1 piece" × 3 -> "3 pieces"; "1 cup cooked" × 2 -> "2 cups cooked"; "100 g" × 2 -> "200 g". */
export function countUnit(unit: string, times: number): string {
  if (unit === "1 egg white") return `${amount(times)} egg white${times > 1 ? "s" : ""}`;
  const m = unit.match(/^(\d+(?:\.\d+)?) ([a-z]+)(.*)$/i);
  if (!m) return times === 1 ? unit : `${amount(times)} × ${unit}`;
  const n = amount(Number(m[1]) * times);
  const noPlural = /^(?:g|ml|tbsp|medium|small|large)$/i.test(m[2]);
  const one = m[2];
  const many = /(?:s|ch|sh)$/.test(one) ? `${one}es` : `${one}s`;
  return `${n} ${n > 1 && !noPlural ? many : one}${m[3]}`;
}

/** The number at the start of an amount, and how much one tap changes it. */
export function stepOf(qty: string): { n: number; step: number } | null {
  const m = qty.match(/^(\d+(?:\.\d+)?)(?![\d./])\s*(.*)$/);
  const n = m ? Number(m[1]) : 0;
  if (!m || !(n > 0)) return null;
  return { n, step: /^(?:g|gm|grams?|ml)\b/i.test(m[2]) ? 25 : /^(?:pieces?|eggs?|slices?|fruits?|almonds?)\b/i.test(m[2]) ? 1 : 0.5 };
}

/** Changes the amount and scales the nutrition with it. */
export function stepItem(item: FoodItem, direction: 1 | -1): FoodItem {
  const s = stepOf(item.qty);
  if (!s) return item;
  const n = amount(s.n + direction * s.step);
  if (n <= 0) return item;
  const r = n / s.n;
  const rest = item.qty.replace(/^\d+(?:\.\d+)?/, "").replace(/^ (piece|egg|slice|fruit|almond|cup|katori|bowl|plate|scoop|serving|handful|spoon)s?\b/, (_x, u: string) => ` ${u}${n > 1 ? "s" : ""}`)
    .replace(/^ glass(?:es)?\b/, n > 1 ? " glasses" : " glass");
  const ref = item.refAmount !== undefined ? { refAmount: +(item.refAmount * r).toFixed(2) } : {};
  return { ...item, qty: `${n}${rest}`, kcal: Math.round(item.kcal * r), protein: +(item.protein * r).toFixed(1), carbs: +(item.carbs * r).toFixed(1), fat: +(item.fat * r).toFixed(1), ...ref };
}
