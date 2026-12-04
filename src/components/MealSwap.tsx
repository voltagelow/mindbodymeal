"use client";
import { useState } from "react";
import { ALLERGENS } from "@/lib/foodPrefs";
import { DISHES, dishSwaps, INGREDIENTS, similarMeals, type Eater, type IngredientId } from "@/lib/meals";
import type { PlanItem } from "@/lib/dayPlan";
import type { MealSwap as Swap } from "@/lib/types";

interface Props { item: PlanItem; who: Eater; saved?: Swap; onSwap: (swap: Swap) => void; onMissing: (ingredient: IngredientId) => Promise<void>; onClose: () => void }
const row = "w-full rounded-xl border border-line px-3 py-2 text-left text-sm hover:border-brand-400 disabled:opacity-50";

export function MealSwap({ item, who, saved, onSwap, onMissing, onClose }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { planned, meal, goalKcal, goalProtein } = item;
  if (!planned || !meal || !goalKcal) return null;
  const options = similarMeals(meal, who, goalKcal, planned, goalProtein);
  const parts = saved?.meal === planned.id ? saved.parts ?? {} : {};
  const ingredients = [...new Set(planned.portions.flatMap((p) => DISHES[p.dish].parts.map(([i]) => i)))];
  return (
    <div className="mt-4 space-y-4 border-t border-line pt-4">
      {planned.portions.map((p, i) => {
        const swaps = dishSwaps(p.dish, who);
        return swaps.length > 0 && (
          <div key={p.dish}>
            <h3 className="text-sm font-medium">Instead of {p.food.name}</h3>
            <div className="mt-2 flex flex-wrap gap-2">{swaps.map((d) => <button key={d} type="button" onClick={() => onSwap({ meal: planned.id, parts: { ...parts, [i]: d } })} className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-brand-400">{DISHES[d].name}</button>)}</div>
          </div>
        );
      })}
      <div>
        <h3 className="text-sm font-medium">Or a different meal</h3>
        {options.length === 0 && <p className="mt-1 text-sm text-muted">No other meal in our list fits your answers.</p>}
        <div className="mt-2 space-y-2">
          {options.map((o) => (
            <button key={o.id} type="button" onClick={() => onSwap({ meal: o.id })} className={row}>
              <span className="font-medium">{o.title}</span>
              <span className="block text-xs text-muted">≈ {o.kcal} kcal · {o.protein} g protein{o.allergens.length > 0 && ` · Contains ${o.allergens.map((a) => ALLERGENS[a].toLowerCase()).join(", ")}`}</span>
            </button>
          ))}
        </div>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-brand-600">Something isn&apos;t available</summary>
        <p className="mt-2 text-xs text-muted">We&apos;ll stop suggesting meals with it. Undo this in Profile, under Food and allergies.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {ingredients.map((i) => <button key={i} type="button" disabled={busy} aria-label={`Not available: ${INGREDIENTS[i].name}`} className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-brand-400"
            onClick={async () => { setBusy(true); setError(""); try { await onMissing(i); } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); } finally { setBusy(false); } }}>{INGREDIENTS[i].name}</button>)}
        </div>
      </details>
      {error && <p role="alert" className="text-sm text-protein">{error}</p>}
      <button type="button" onClick={onClose} className="text-sm text-muted underline">Close</button>
    </div>
  );
}
