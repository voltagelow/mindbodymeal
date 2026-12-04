"use client";
import { useState } from "react";
import Link from "next/link";
import { dishAllowed, DISHES, dishFood, isMyFood, type Eater } from "@/lib/meals";

/** Usual amounts to add, for dishes where one unit is too little or too much. */
const USUAL: Record<string, number> = { almonds: 6, chana_roast: 0.5, peanuts: 0.5 };
export const usualAmount = (dish: string) => USUAL[dish] ?? Math.max(1, DISHES[dish].step);

/** A searchable list of foods the person can eat, to add to a planned meal. */
export function AddFood({ who, onAdd, onClose }: { who: Eater; onAdd: (dish: string, n: number) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const dishes = Object.keys(DISHES).filter((d) => dishAllowed(d, who))
    .filter((d) => words.every((w) => DISHES[d].name.toLowerCase().includes(w)))
    // The person's own foods come first.
    .sort((a, b) => Number(isMyFood(b)) - Number(isMyFood(a)) || DISHES[a].name.localeCompare(DISHES[b].name));
  return (
    <div className="mt-4 border-t border-line pt-4">
      <label className="text-sm font-medium" htmlFor="add-food">Add a food to this meal</label>
      <input id="add-food" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search, e.g. curd or banana"
        className="mt-2 w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm" />
      <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto">
        {dishes.map((d) => {
          const f = dishFood(d, usualAmount(d));
          return (
            <li key={d}>
              <button type="button" onClick={() => onAdd(d, usualAmount(d))} className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-bg">
                <span>{isMyFood(d) && <span className="mr-1 rounded bg-brand-100 px-1.5 text-xs text-brand-700 dark:bg-brand-700/30 dark:text-brand-100">Yours</span>}<span className="font-medium">{f.name}</span> <span className="text-muted">{f.qty}</span></span>
                <span className="shrink-0 text-xs tabular-nums text-muted">{f.kcal} kcal · {Math.round(f.protein)} g protein</span>
              </button>
            </li>
          );
        })}
        {dishes.length === 0 && <li className="px-3 py-2 text-sm text-muted">Nothing found. Try another word.</li>}
      </ul>
      <p className="mt-2 text-sm text-muted">Not in the list? <Link href="/app/profile/foods" className="font-medium text-brand-600">Make your own food</Link></p>
      <button type="button" onClick={onClose} className="mt-2 text-sm text-muted underline">Close</button>
    </div>
  );
}
