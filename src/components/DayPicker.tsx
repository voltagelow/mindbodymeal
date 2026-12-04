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
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}
/** The day in the page address, if it is one that can be edited. */
export function dayFromUrl(params: { get(name: string): string | null }): string {
  const today = dayKey();
  const value = params.get("day");
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) && value <= today && value > shiftDay(today, -SYNC_DAYS) ? value : today;
}

export function DayPicker({ day, onChange }: { day: string; onChange: (day: string) => void }) {
  const today = dayKey();
  const min = shiftDay(today, 1 - SYNC_DAYS);
  const btn = "h-11 w-11 rounded-full border border-line disabled:opacity-30";
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Previous day" disabled={day <= min} onClick={() => onChange(shiftDay(day, -1))} className={btn}>‹</button>
      <span className="min-w-24 text-center text-sm font-medium">{dayLabel(day)}</span>
      <button type="button" aria-label="Next day" disabled={day >= today} onClick={() => onChange(shiftDay(day, 1))} className={btn}>›</button>
    </div>
  );
}
