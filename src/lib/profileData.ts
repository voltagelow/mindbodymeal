import type { Activity, AvatarId, Diet, Gender, Goal, Macros, Profile, Supplement, SupplementTiming } from "./types";

const GOALS: Goal[] = ["lose", "maintain", "gain"];
const DIETS: Diet[] = ["omnivore", "vegetarian", "vegan", "pescatarian"];
const ACTIVITIES: Activity[] = ["sedentary", "light", "moderate", "active"];
const AVATARS: AvatarId[] = ["sun", "leaf", "moon", "mountain", "wave"];
const GENDERS: Gender[] = ["woman", "man", "nonbinary", "prefer-not-to-say"];
const SUPPLEMENT_TIMES: SupplementTiming[] = ["morning", "with-meal", "before-workout", "evening", "unsure"];
const MACROS = ["kcal", "protein", "carbs", "fat"] as const;
const MACRO_KEYS = new Set<string>(MACROS);
const MACRO_LIMITS: Record<keyof Macros, [number, number]> = {
  kcal: [1000, 5000],
  protein: [0, 400],
  carbs: [0, 800],
  fat: [0, 300],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOneOf<T extends string>(value: unknown, options: readonly T[]): value is T {
  return typeof value === "string" && options.includes(value as T);
}

function validTime(value: unknown): value is string {
  return typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function parseProfile(value: unknown): Profile | null {
  if (!isRecord(value)
    || typeof value.name !== "string" || !value.name.trim() || value.name.length > 50
    || !isOneOf(value.sex, ["male", "female"])
    || typeof value.age !== "number" || !Number.isInteger(value.age) || value.age < 18 || value.age > 120
    || typeof value.heightCm !== "number" || !Number.isFinite(value.heightCm) || value.heightCm < 100 || value.heightCm > 250
    || typeof value.weightKg !== "number" || !Number.isFinite(value.weightKg) || value.weightKg < 30 || value.weightKg > 350
    || !isOneOf(value.goal, GOALS)
    || !isOneOf(value.diet, DIETS)
    || !isOneOf(value.activity, ACTIVITIES)) return null;

  if (value.avatarId !== undefined && !isOneOf(value.avatarId, AVATARS)) return null;
  if (value.gender !== undefined && !isOneOf(value.gender, GENDERS)) return null;

  let targetOverrides: Partial<Macros> | undefined;
  const rawOverrides = value.targetOverrides;
  if (rawOverrides !== undefined) {
    if (!isRecord(rawOverrides) || Object.keys(rawOverrides).some((key) => !MACRO_KEYS.has(key))) return null;
    const parsed: Partial<Macros> = {};
    for (const key of MACROS) {
      const target = rawOverrides[key];
      if (target === undefined) continue;
      const [min, max] = MACRO_LIMITS[key];
      if (typeof target !== "number" || !Number.isFinite(target) || target < min || target > max) return null;
      parsed[key] = target;
    }
    targetOverrides = parsed;
  }

  let workHours: Profile["workHours"];
  const rawWorkHours = value.workHours;
  if (rawWorkHours !== undefined) {
    if (!isRecord(rawWorkHours) || !validTime(rawWorkHours.start) || !validTime(rawWorkHours.end)) return null;
    workHours = { start: rawWorkHours.start, end: rawWorkHours.end };
  }

  let supplements: Supplement[] | undefined;
  const rawSupplements = value.supplements;
  if (rawSupplements !== undefined) {
    if (!Array.isArray(rawSupplements) || rawSupplements.length > 10) return null;
    supplements = [];
    for (const item of rawSupplements) {
      if (!isRecord(item) || typeof item.name !== "string" || !item.name.trim() || item.name.length > 60
        || !isOneOf(item.timing, SUPPLEMENT_TIMES)) return null;
      supplements.push({ name: item.name.trim(), timing: item.timing });
    }
  }

  return {
    name: value.name.trim(),
    sex: value.sex,
    age: value.age,
    heightCm: value.heightCm,
    weightKg: value.weightKg,
    goal: value.goal,
    diet: value.diet,
    activity: value.activity,
    ...(value.gender !== undefined ? { gender: value.gender } : {}),
    ...(value.avatarId !== undefined ? { avatarId: value.avatarId } : {}),
    ...(targetOverrides ? { targetOverrides } : {}),
    ...(workHours ? { workHours } : {}),
    ...(supplements ? { supplements } : {}),
  };
}
