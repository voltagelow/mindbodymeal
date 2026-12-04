import Link from "next/link";
import { sum } from "@/lib/nutrition";
import { planItemOf } from "@/lib/dayPlan";
import type { Entry, MealType } from "@/lib/types";

const MEALS: MealType[] = ["breakfast", "lunch", "snack", "dinner"];

/** What was eaten at one meal; the day's highest is marked once there is something to compare. */
export function MealCalories({ entries, meal, day, onRemove }: { entries: Entry[]; meal: MealType; day: string; onRemove: (id: string) => void }) {
  const totals = MEALS.map((m) => sum(entries.filter((e) => e.meal === m)).kcal);
  const kcal = totals[MEALS.indexOf(meal)];
  const mine = entries.filter((e) => e.meal === meal);
  if (!mine.length) return null;
  const most = kcal > 0 && kcal === Math.max(...totals) && totals.filter((n) => n > 0).length > 1;
  return (
    <div className="mt-2">
      <p className={`text-xs tabular-nums ${most ? "font-semibold text-brand-700 dark:text-brand-400" : "text-muted"}`}>Eaten {kcal.toLocaleString()} kcal{most && " · Most"}</p>
      <ul className="mt-1 divide-y divide-line">
        {mine.map((e) => {
          const names = e.items.map((i) => `${i.name}, ${i.qty}`).join(" · ") || e.text;
          return (
            <li key={e.id} className="py-2 text-sm">
              <p>{names}</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                <span className="tabular-nums">{sum([e]).kcal} kcal</span>
                {!planItemOf(e.id, day) && <span>added by you</span>}
                <Link href={`/app/log?day=${day}&edit=${e.id}`} className="inline-flex min-h-11 items-center px-2 text-brand-600">Edit</Link>
                <button type="button" onClick={() => onRemove(e.id)} aria-label={`Delete ${names}`} className="inline-flex min-h-11 items-center px-2 hover:text-protein">Delete</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
