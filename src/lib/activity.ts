import type { DayRecord } from "./types";

// Typical moderate effort (MET). Estimates only.
const METS: [RegExp, number][] = [
  [/\b(?:run|running|jog|jogging)\b/i, 8.3], [/\b(?:skip|skipping|jump rope)\b/i, 9], [/\bhiit\b/i, 8], [/\b(?:swim|swimming)\b/i, 6], [/\b(?:cycle|cycling|bike)\b/i, 6],
  [/\b(?:football|soccer|tennis|basketball)\b/i, 7], [/\b(?:badminton|sport|sports)\b/i, 5.5], [/\b(?:cricket|dance|dancing|zumba|aerobics)\b/i, 5], [/\b(?:strength|gym|weights)\b/i, 4.5], [/\b(?:walk|walking)\b/i, 3.5], [/\b(?:yoga|stretching|pilates)\b/i, 2.8],
];

/** Calories above resting, for display only: the food target doesn't change. Null when we don't know the activity. */
export function estimateBurn(name: string, minutes: number, weightKg: number): number | null {
  const met = METS.find(([re]) => re.test(name))?.[1];
  return met && minutes > 0 && minutes <= 1440 ? Math.round(((met - 1) * weightKg * minutes) / 60) : null;
}

export const burned = (record: DayRecord): number => Object.values(record.activities).reduce((n, a) => n + (a.kcal ?? 0), 0);
