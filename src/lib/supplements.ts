import { NUTRIENTS, type NutrientKey } from "./nutrition/nutrients.ts";
import type { Supplement, SupplementTiming } from "./types";

export const SUPPLEMENT_TIMING_LABELS: Record<SupplementTiming, string> = {
  morning: "Morning",
  "empty-stomach": "Empty stomach",
  "with-meal": "With a meal",
  afternoon: "Afternoon",
  "before-workout": "Before workout",
  "after-workout": "After workout",
  evening: "Evening",
  bedtime: "Night / bedtime",
  unsure: "Not sure",
};
export const SUPPLEMENT_TIMINGS = Object.keys(SUPPLEMENT_TIMING_LABELS) as SupplementTiming[];
/** Short help shown beside each time of day in the plan. */
export const SUPPLEMENT_TIMING_HINTS: Partial<Record<SupplementTiming, string>> = {
  "empty-stomach": "Away from food. Follow the label for how long.",
  unsure: "Check the label, then set a time.",
};
export const DOSE_UNITS = ["capsule", "tablet", "softgel", "gummy", "scoop", "serving", "strip", "sachet", "drop", "spray", "teaspoon", "ml", "g"] as const;
export const STRENGTH_UNITS = ["mg", "mcg", "g", "IU"] as const;
export const MAX_SUPPLEMENTS = 10;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isAmount = (v: unknown, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v > 0 && v <= max;
const isTiming = (v: unknown): v is SupplementTiming => SUPPLEMENT_TIMINGS.includes(v as SupplementTiming);

export function parseProductUrl(value: unknown): URL | null {
  if (typeof value !== "string" || value.length > 500) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.port && !url.username && !url.password ? url : null;
  } catch { return null; }
}

/** Removes ad tracking from a pasted link, so it is short enough to save. */
export function cleanProductUrl(value: unknown): URL | null {
  if (typeof value !== "string" || value.length > 4000) return null;
  try {
    const url = new URL(value.trim());
    const amazon = /(^|\.)amazon\.[a-z.]{2,6}$/.test(url.hostname) && url.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:\/|$)/i);
    if (amazon) return parseProductUrl(`https://${url.hostname}/dp/${amazon[1]}`);
    for (const key of [...url.searchParams.keys()]) if (/^(?:utm_|gad_|gclid|gbraid|wbraid|fbclid|mcid|srsltid|_pos|_sid|_ss)/i.test(key)) url.searchParams.delete(key);
    url.hash = "";
    return parseProductUrl(url.href);
  } catch { return null; }
}

/** Nutrients a supplement label can list. Saturated fat isn't one. */
export const LABEL_NUTRIENTS: NutrientKey[] = NUTRIENTS.map((n) => n.key).filter((k) => k !== "satFat");

/**
 * Units a label may use, and what one of them is in our unit. Our unit comes first.
 * Vitamin D: 1 µg is 40 IU. Folic acid in a supplement counts 1.7 times, as dietary folate equivalents (DFE).
 */
export function labelUnits(key: NutrientKey): { unit: string; factor: number }[] {
  const ours = NUTRIENTS.find((n) => n.key === key)!.unit;
  if (key === "vitD") return [{ unit: "µg", factor: 1 }, { unit: "IU", factor: 1 / 40 }];
  if (key === "folate") return [{ unit: "µg folic acid", factor: 1.7 }, { unit: "µg DFE", factor: 1 }];
  return [{ unit: ours, factor: 1 }];
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** How many times a day it's taken, on average: 1 for daily, 1/7 for weekly, 1/30 for monthly. */
export const perDay = (s: Supplement) => (s.every === "week" ? 1 / 7 : s.every === "month" ? 1 / 30 : 1);

/** Whether it's taken on this day ("2026-12-04"). */
export function dueOn(s: Supplement, day: string): boolean {
  if (!s.every) return true;
  const [y, m, d] = day.split("-").map(Number);
  return s.every === "week" ? new Date(y, m - 1, d, 12).getDay() === s.on : d === s.on;
}

/** "Every Sunday", "On day 1 of each month", or "" for every day. */
export function howOften(s: Supplement): string {
  if (s.every === "week") return `Every ${WEEKDAYS[s.on ?? 0]}`;
  if (s.every === "month") return `On day ${s.on} of each month`;
  return "";
}

/**
 * What a person's supplements give in a day, if they take every one: the amount of each nutrient,
 * and which supplements it comes from. Paused ones don't count.
 */
export function supplementNutrients(list: Supplement[] = []): { amount: Partial<Record<NutrientKey, number>>; sources: Partial<Record<NutrientKey, string[]>> } {
  const amount: Partial<Record<NutrientKey, number>> = {}, sources: Partial<Record<NutrientKey, string[]>> = {};
  for (const s of list) {
    if (s.paused || !s.nutrients) continue;
    // Weekly and monthly ones are spread over the days between.
    const per = (s.dose?.count ?? 1) * timesOf(s).length * perDay(s);
    for (const [k, n] of Object.entries(s.nutrients) as [NutrientKey, number][]) {
      if (!n) continue;
      amount[k] = (amount[k] ?? 0) + n * per;
      (sources[k] ??= []).push(s.name);
    }
  }
  return { amount, sources };
}

export function parseSupplement(v: unknown): Supplement | null {
  if (!isRecord(v) || typeof v.name !== "string" || !v.name.trim() || v.name.length > 60 || !isTiming(v.timing)) return null;
  const out: Supplement = { name: v.name.trim(), timing: v.timing };
  if (v.timings !== undefined) {
    if (!Array.isArray(v.timings) || v.timings.length < 1 || v.timings.length > 4 || !v.timings.every(isTiming)
      || v.timings[0] !== v.timing) return null;
    out.timings = [...v.timings];
  }
  if (v.url !== undefined) {
    const url = parseProductUrl(v.url);
    if (!url) return null;
    out.url = url.href;
  }
  if (v.dose !== undefined) {
    if (!isRecord(v.dose) || !isAmount(v.dose.count, 100) || !DOSE_UNITS.includes(v.dose.unit as never)) return null;
    out.dose = { count: v.dose.count, unit: v.dose.unit as string };
  }
  if (v.strength !== undefined) {
    if (!isRecord(v.strength) || !isAmount(v.strength.amount, 100000) || !STRENGTH_UNITS.includes(v.strength.unit as never)) return null;
    out.strength = { amount: v.strength.amount, unit: v.strength.unit as string };
  }
  if (v.proteinG !== undefined) { if (!isAmount(v.proteinG, 200)) return null; out.proteinG = v.proteinG; }
  if (v.kcal !== undefined) { if (!isAmount(v.kcal, 2000)) return null; out.kcal = v.kcal; }
  if (v.nutrients !== undefined) {
    if (!isRecord(v.nutrients) || !Object.entries(v.nutrients).every(([k, n]) => LABEL_NUTRIENTS.includes(k as NutrientKey) && isAmount(n, 100000))) return null;
    if (Object.keys(v.nutrients).length) out.nutrients = { ...(v.nutrients as Partial<Record<NutrientKey, number>>) };
  }
  if (v.every !== undefined || v.on !== undefined) {
    const ok = (v.every === "week" && Number.isInteger(v.on) && (v.on as number) >= 0 && (v.on as number) <= 6)
      || (v.every === "month" && Number.isInteger(v.on) && (v.on as number) >= 1 && (v.on as number) <= 28);
    if (!ok) return null;
    out.every = v.every as "week" | "month"; out.on = v.on as number;
  }
  if (v.directions !== undefined) {
    if (typeof v.directions !== "string" || v.directions.length > 300) return null;
    if (v.directions.trim()) out.directions = v.directions.trim();
  }
  if (v.unchecked !== undefined) {
    if (typeof v.unchecked !== "boolean") return null;
    if (v.unchecked) out.unchecked = true;
  }
  if (v.paused !== undefined) {
    if (typeof v.paused !== "boolean") return null;
    if (v.paused) out.paused = true;
  }
  return out;
}

export const timesOf = (s: Supplement): SupplementTiming[] => s.timings ?? [s.timing];

export function doseText(s: Supplement): string {
  return s.dose ? `${s.dose.count} ${s.dose.unit}${s.dose.count === 1 || ["ml", "g"].includes(s.dose.unit) ? "" : "s"}` : "";
}

/** Arithmetic on what the user entered; never a recommended amount. For weekly or monthly ones, the total each time it's taken. */
export function dailyTotal(s: Supplement): string {
  if (!s.dose || !s.strength) return "";
  const total = s.dose.count * s.strength.amount * timesOf(s).length;
  return `${+total.toFixed(3)} ${s.strength.unit}`;
}

export const isProtein = (s: Supplement) => s.proteinG !== undefined || /\b(?:whey|protein|casein|mass gainer|gainer)\b/i.test(s.name);

/** What one serving adds to the day, when the label amounts are known. */
export function servingNutrition(s: Supplement): { protein: number; kcal: number } | null {
  if (!s.dose || (!s.proteinG && !s.kcal)) return null;
  return { protein: +((s.proteinG ?? 0) * s.dose.count).toFixed(1), kcal: Math.round((s.kcal ?? 0) * s.dose.count) };
}

/** Active supplements grouped in the order they come up in a day. */
export function supplementSchedule(list: Supplement[]): { timing: SupplementTiming; items: Supplement[] }[] {
  return SUPPLEMENT_TIMINGS
    .map((timing) => ({ timing, items: list.filter((s) => !s.paused && timesOf(s).includes(timing)) }))
    .filter((g) => g.items.length > 0);
}

/** Sections of the stack. "With a meal" and similar have no fixed time of day, so they get their own. */
export const STACK_GROUPS = [
  { id: "morning", label: "Morning", icon: "sunrise", timings: ["morning"] },
  { id: "afternoon", label: "Afternoon", icon: "sun", timings: ["afternoon"] },
  { id: "evening", label: "Evening", icon: "sunset", timings: ["evening"] },
  { id: "night", label: "Night", icon: "moon", timings: ["bedtime"] },
  { id: "around", label: "Around meals or workouts", icon: "meal", timings: ["empty-stomach", "with-meal", "before-workout", "after-workout"] },
  { id: "unsure", label: "Choose a time", icon: "supplement", timings: ["unsure"] },
] as const satisfies { id: string; label: string; icon: string; timings: SupplementTiming[] }[];
export type StackGroup = (typeof STACK_GROUPS)[number]["id"];
export const groupsOf = (s: Supplement): StackGroup[] => STACK_GROUPS.filter((g) => timesOf(s).some((t) => (g.timings as readonly SupplementTiming[]).includes(t))).map((g) => g.id);

export interface LabelInfo { directions: string; dose?: Supplement["dose"]; timings?: SupplementTiming[] }
const WORDS: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4 };

/** Finds the maker's own directions in page text. Unclear amounts or times are left for the user. */
export function readDirections(text: string): LabelInfo | null {
  const m = text.match(/\b(?:take|consume|dissolve|mix|chew|place)\s+(\d+(?:\.\d+)?|a|one|two|three|four)((?:\s*(?:-|–|to|or)\s*)(?:\d+|one|two|three|four))?\s+(?:\w+\s+)?(capsule|tablet|softgel|gummy|gummie|scoop|strip|sachet|drop|spray|teaspoon)s?\b[^.]{0,160}/i)
    ?? text.match(/\b(?:take|consume|dissolve|mix|chew|place)\s+(\d+|one|two|three|four)()\s+(gumm)ies\b[^.]{0,160}/i);
  if (!m) return null;
  const rest = text.slice(m.index! + m[0].length).match(/^\.?[^.]{0,120}\./)?.[0] ?? "";
  const extra = /nausea|meal|food|empty|bed|water/i.test(rest) ? rest : "";
  const directions = (m[0] + extra).replace(/\s+/g, " ").trim().slice(0, 300);
  const unit = m[3].toLowerCase().startsWith("gumm") ? "gummy" : m[3].toLowerCase();
  const info: LabelInfo = { directions };
  if (!m[2]) info.dose = { count: WORDS[m[1].toLowerCase()] ?? Number(m[1]), unit };

  const main = m[0].toLowerCase();
  const times: SupplementTiming[] = [];
  if (/empty stomach|before (?:a |your )?(?:meal|breakfast|food)/.test(main)) times.push("empty-stomach");
  else if (/(?:with|after) (?:a |your |any )?(?:light )?(?:meal|food|breakfast|lunch|dinner)/.test(main)) times.push("with-meal");
  else {
    if (/morning/.test(main)) times.push("morning");
    if (/before (?:a |your )?work-?out/.test(main)) times.push("before-workout");
    if (/(?:after|post) ?-?(?:a |your )?work-?out/.test(main)) times.push("after-workout");
    if (/evening/.test(main)) times.push("evening");
    if (/bed|sleep/.test(main)) times.push("bedtime");
  }
  const repeats = /twice|two times|2 times|2x/.test(main) ? 2 : /thrice|three times|3 times|3x/.test(main) ? 3 : 1;
  if (repeats > 1 && times.length < repeats) info.timings = Array.from({ length: repeats }, (_, i) => times[i] ?? "unsure");
  else if (times.length) info.timings = times;
  return info;
}
