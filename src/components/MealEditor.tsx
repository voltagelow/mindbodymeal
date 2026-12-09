"use client";
import { useState } from "react";
import { DISHES } from "@/lib/meals";
import { ALLERGENS } from "@/lib/foodPrefs";
import { supplementNutrients } from "@/lib/supplements";
import type { PlanItem } from "@/lib/dayPlan";
import type { Profile } from "@/lib/types";
import { MealSwap } from "@/components/MealSwap";
import { AddFood } from "@/components/AddFood";
import { Icon } from "@/components/Icon";
import type { PlanEditor } from "@/components/usePlanEditor";

const step = "h-9 w-9 shrink-0 rounded-full border border-line bg-card text-base leading-none hover:bg-soft disabled:opacity-30";
const pill = "inline-flex min-h-11 items-center gap-1 rounded-full border border-line bg-card px-4 text-[13px] font-semibold hover:bg-soft";

/** Change one planned meal: its amounts, swap it for another, or add a food. Opens inside the meal's card. */
export function MealEditor({ item, profile, editor, onClose }: { item: PlanItem; profile: Profile; editor: PlanEditor; onClose: () => void }) {
  const [mode, setMode] = useState<"amounts" | "swap" | "add">("amounts");
  const planned = item.planned!;
  const who = { diet: profile.diet, food: profile.food! };

  if (mode === "swap") {
    return (
      <MealSwap item={item} who={who} saved={editor.stored(item)} sex={profile.sex} supp={supplementNutrients(profile.supplements)} others={editor.others(item)}
        onSwap={(v) => { if (editor.swap(item, v)) setMode("amounts"); }} onMissing={editor.notAvailable} onClose={() => setMode("amounts")} />
    );
  }
  if (mode === "add") {
    return <AddFood who={who} onAdd={(d, n) => { if (editor.addExtra(item, d, n)) setMode("amounts"); }} onClose={() => setMode("amounts")} />;
  }
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-soft p-4" role="group" aria-label={`Change ${item.when.toLowerCase()}`}>
      <ul className="flex flex-col gap-2 text-sm">
        {planned.portions.map((p, k) => (
          <li key={`${p.dish}-${k}`} className="flex items-center justify-between gap-3">
            <span className="min-w-0">
              {p.extra && <span className="mr-1 rounded bg-brand-100 px-1.5 text-xs text-brand-700">Added</span>}
              {p.food.name}: <span className="text-muted">{p.food.qty}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <button type="button" aria-label={`Less ${p.food.name}`} disabled={p.n <= DISHES[p.dish].step} onClick={() => editor.resize(item, k, p.n - DISHES[p.dish].step)} className={step}>−</button>
              <button type="button" aria-label={`More ${p.food.name}`} disabled={p.n >= DISHES[p.dish].max} onClick={() => editor.resize(item, k, p.n + DISHES[p.dish].step)} className={step}>+</button>
              {p.extra && <button type="button" aria-label={`Remove ${p.food.name}`} onClick={() => editor.removeExtra(item, k)} className="ml-1 text-xs underline">Remove</button>}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-sm tabular-nums">≈ {planned.kcal} kcal · {planned.protein} g protein</p>
      {planned.allergens.length > 0 && <p className="text-xs text-muted">Contains {planned.allergens.map((a) => ALLERGENS[a].toLowerCase()).join(", ")}</p>}
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <button type="button" aria-label={`Swap ${item.when}`} onClick={() => setMode("swap")} className={pill}><Icon name="swap" className="h-4 w-4" />Swap meal</button>
        <button type="button" onClick={() => setMode("add")} className={pill}>+ Add food</button>
        <button type="button" onClick={onClose} className="ml-auto min-h-11 px-2 text-[13px] font-semibold text-brand-600">Done</button>
      </div>
    </div>
  );
}
