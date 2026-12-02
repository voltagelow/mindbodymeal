import type { SupplementTiming } from "./types";

export const SUPPLEMENT_TIMING_LABELS: Record<SupplementTiming, string> = {
  morning: "Morning",
  "with-meal": "With a meal",
  "before-workout": "Before workout",
  evening: "Evening",
  unsure: "Not sure",
};

export const SUPPLEMENT_TIMINGS = Object.keys(SUPPLEMENT_TIMING_LABELS) as SupplementTiming[];
