// Which nutrients the app tracks, and the daily targets it compares them with.
// Targets for adults come from ICMR-NIN "Nutrient Requirements for Indians" (2020), Tables 3 and 4 of the brief note.
// Where NIN gives no number we use WHO or the US Institute of Medicine, and say so in `source`.

export type NutrientKey =
  | "fibre" | "calcium" | "iron" | "magnesium" | "zinc" | "potassium" | "vitA" | "vitC" | "thiamin" | "riboflavin"
  | "niacin" | "vitB6" | "folate" | "vitB12" | "vitD" | "satFat";

/** Per 100 g, in each nutrient's unit. A key that's missing means the source has no value: it is not zero. */
export type Per100g = Partial<Record<NutrientKey | "kcal" | "protein" | "carbs" | "fat" | "sugars" | "sodium", number>>;

export interface FoodSource {
  /** exact: the source food is the same food. similar: a close food stands in. missing: no good match. */
  match: "exact" | "similar" | "missing";
  note?: string;
  fdcId?: number;
  usdaName?: string;
  per100g?: Per100g;
}

type Sex = "male" | "female";
/** How the app reads an amount against the target. */
type Kind =
  | { type: "nin"; ear: Record<Sex, number>; rda: Record<Sex, number> }
  | { type: "atLeast"; per1000kcal?: number; amount?: number }
  | { type: "kcalShareMax"; percent: number; kcalPerUnit: number };

export interface NutrientInfo {
  key: NutrientKey;
  name: string;
  unit: "g" | "mg" | "µg";
  kind: Kind;
  source: string;
  /** Shown next to the result: things that make the number less certain. */
  caution?: string;
  /** Why it matters, in one plain line. */
  why: string;
}

const nin = (men: [number, number], women: [number, number]): Kind =>
  ({ type: "nin", ear: { male: men[1], female: women[1] }, rda: { male: men[0], female: women[0] } });
const NIN = "ICMR-NIN 2020";
const COOKING = "Values are for raw food. Cooking lowers this, so you likely get less.";

export const NUTRIENTS: NutrientInfo[] = [
  { key: "iron", name: "Iron", unit: "mg", kind: nin([19, 11], [29, 15]), source: NIN, why: "Carries oxygen in your blood. Low iron is common in India.", caution: "Your body takes in less iron from plant foods. Vitamin C in the same meal helps." },
  { key: "calcium", name: "Calcium", unit: "mg", kind: nin([1000, 800], [1000, 800]), source: NIN, why: "Keeps bones and teeth strong." },
  { key: "vitB12", name: "Vitamin B12", unit: "µg", kind: nin([2.2, 2], [2.2, 2]), source: NIN, why: "Needed for blood and nerves. Plant foods have almost none, so vegans often need a fortified food or a supplement. Ask a doctor." },
  { key: "folate", name: "Folate", unit: "µg", kind: nin([300, 250], [220, 180]), source: NIN, why: "Helps make new cells and blood.", caution: COOKING },
  { key: "vitA", name: "Vitamin A", unit: "µg", kind: nin([1000, 460], [840, 390]), source: NIN, why: "Needed for eyesight and immunity." },
  { key: "vitC", name: "Vitamin C", unit: "mg", kind: nin([80, 65], [65, 55]), source: NIN, why: "Helps you absorb iron and heal.", caution: COOKING },
  { key: "zinc", name: "Zinc", unit: "mg", kind: nin([17, 14], [13, 11]), source: NIN, why: "Needed for immunity and healing." },
  { key: "magnesium", name: "Magnesium", unit: "mg", kind: nin([440, 370], [370, 310]), source: NIN, why: "Needed for muscles and nerves." },
  { key: "thiamin", name: "Thiamine (B1)", unit: "mg", kind: nin([1.8, 1.5], [1.7, 1.4]), source: NIN, why: "Turns food into energy.", caution: COOKING },
  { key: "riboflavin", name: "Riboflavin (B2)", unit: "mg", kind: nin([2.5, 2.1], [2.4, 2.0]), source: NIN, why: "Turns food into energy." },
  { key: "niacin", name: "Niacin (B3)", unit: "mg", kind: nin([18, 15], [14, 12]), source: NIN, why: "Turns food into energy." },
  { key: "vitB6", name: "Vitamin B6", unit: "mg", kind: nin([2.4, 2.1], [1.9, 1.6]), source: NIN, why: "Helps your body use protein." },
  { key: "vitD", name: "Vitamin D", unit: "µg", kind: nin([15, 10], [15, 10]), source: NIN, why: "Helps you absorb calcium.", caution: "Most vitamin D comes from sunlight on your skin, not food." },
  { key: "fibre", name: "Fibre", unit: "g", kind: { type: "atLeast", per1000kcal: 14 }, source: "US Institute of Medicine (14 g per 1,000 kcal)", why: "Helps digestion and keeps you full." },
  { key: "potassium", name: "Potassium", unit: "mg", kind: { type: "atLeast", amount: 3510 }, source: "WHO 2012", why: "Helps keep blood pressure healthy." },
  { key: "satFat", name: "Saturated fat", unit: "g", kind: { type: "kcalShareMax", percent: 10, kcalPerUnit: 9 }, source: "WHO (under 10% of calories)", why: "Too much raises cholesterol." },
];
// NIN gives vitamin D as 600 IU (EAR 400 IU). 40 IU = 1 µg, so 15 µg and 10 µg.

export type Status = "low" | "improve" | "good" | "high" | "unknown";
export const STATUS_LABEL: Record<Status, string> = {
  low: "Low", improve: "Could improve", good: "On target", high: "Above limit", unknown: "Not enough data",
};

/** The daily amount to aim for (or, for a limit, to stay under). */
export function targetOf(info: NutrientInfo, sex: Sex, kcal: number): number {
  const k = info.kind;
  if (k.type === "nin") return k.rda[sex];
  if (k.type === "atLeast") return k.amount ?? ((k.per1000kcal ?? 0) * kcal) / 1000;
  return (kcal * k.percent) / 100 / k.kcalPerUnit;
}

/**
 * Low: below the average need (EAR), where most people would fall short.
 * Could improve: between the average need and the recommended amount (RDA).
 * On target: at or above the recommended amount.
 * Amounts with no EAR use 70% of the target as the line for "Low".
 */
export function statusOf(info: NutrientInfo, amount: number, sex: Sex, kcal: number): Exclude<Status, "unknown"> {
  const k = info.kind;
  const target = targetOf(info, sex, kcal);
  if (k.type === "kcalShareMax") return amount > target ? "high" : "good";
  const low = k.type === "nin" ? k.ear[sex] : target * 0.7;
  return amount >= target ? "good" : amount >= low ? "improve" : "low";
}
