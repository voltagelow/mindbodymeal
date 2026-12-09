"use client";
import { dayKey } from "@/lib/nutrition";
import { SYNC_DAYS } from "@/lib/recordData";

export function shiftDay(day: string, by: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + by, 12));
}
export function dayLabel(day: string): string {
  if (day === dayKey()) return "Today";
  if (day === shiftDay(dayKey(), -1)) return "Yesterday";
  if (day === shiftDay(dayKey(), 1)) return "Tomorrow";
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}
/** The ?day= in the URL, if it's one that can be shown: a past day still saved, or up to `ahead` days to come. */
export function dayFromUrl(params: { get(name: string): string | null }, ahead = 0): string {
  const today = dayKey();
  const value = params.get("day");
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) && value <= shiftDay(today, ahead) && value > shiftDay(today, -SYNC_DAYS) ? value : today;
}

/** Arrows between days. `ahead` lets the person go that many days past today, to plan them. */
export function DayPicker({ day, onChange, ahead = 0 }: { day: string; onChange: (day: string) => void; ahead?: number }) {
  const today = dayKey();
  const min = shiftDay(today, 1 - SYNC_DAYS);
  const btn = "h-11 w-11 rounded-full border border-line disabled:opacity-30";
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Previous day" disabled={day <= min} onClick={() => onChange(shiftDay(day, -1))} className={btn}>‹</button>
      <span className="min-w-24 text-center text-sm font-medium">{dayLabel(day)}</span>
      <button type="button" aria-label="Next day" disabled={day >= shiftDay(today, ahead)} onClick={() => onChange(shiftDay(day, 1))} className={btn}>›</button>
    </div>
  );
}
