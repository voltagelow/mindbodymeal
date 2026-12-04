import type { PlanItem } from "@/lib/dayPlan";
import type { MealType } from "@/lib/types";
/** Buttons to add a food to one of the day's meals. */
export function AddTo({ items, onAdd, name }: { items: PlanItem[]; onAdd: (type: MealType) => void; name: string }) {
  if (!items.length) return null;
  return (
    <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted">Add to:</span>
      {items.map((i) => (
        <button key={i.id} type="button" aria-label={`Add ${name} to ${i.when}`} onClick={() => onAdd(i.meal!)} className="rounded-full border border-line px-2.5 py-1 hover:border-brand-400">{i.when}</button>
      ))}
    </span>
  );
}
