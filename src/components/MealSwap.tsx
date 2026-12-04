"use client";
import { useState } from "react";
import { ALLERGENS } from "@/lib/foodPrefs";
import { DISHES, dishSwaps, INGREDIENTS, mealOptions, MEALS, sizeMeal, withChoices, type Eater, type IngredientId, type PlannedMeal } from "@/lib/meals";
import { mealAmounts, nutrientRows, type FromSupplements } from "@/lib/nutrition/analyse";
import type { PlanItem } from "@/lib/dayPlan";
import type { MealSwap as Swap } from "@/lib/types";

interface Props {
  item: PlanItem; who: Eater; saved?: Swap; onSwap: (swap: Swap) => void; onMissing: (ingredient: IngredientId) => Promise<void>; onClose: () => void;
  /** The day's other meals and the person's sex, to show how a choice changes the nutrient goals. */
  others: PlannedMeal[]; sex: "male" | "female"; supp?: FromSupplements;
}
const signed = (n: number, unit: string) => `${n >= 0 ? "+" : "−"}${Math.abs(Math.round(n))}${unit}`;
const goalsHit = (meals: PlannedMeal[], sex: "male" | "female", supp?: FromSupplements) => nutrientRows(mealAmounts(meals), sex, supp).filter((r) => r.status === "good").length;
const row = "w-full rounded-xl border border-line px-3 py-2 text-left text-sm hover:border-brand-400 disabled:opacity-50";

export function MealSwap({ item, who, saved, onSwap, onMissing, onClose, others, sex, supp }: Props) {
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  const [error, setError] = useState("");
  const { planned, meal, goalKcal, goalProtein } = item;
  if (!planned || !meal || !goalKcal) return null;
  const extras = saved?.meal === planned.id ? saved.extras : undefined;
  // Added foods stay when the meal changes, so each option is shown with them.
  const options = mealOptions(meal, who, goalKcal, planned, goalProtein).map((o) => withChoices(o, { meal: o.id, extras }, who));
  const now = goalsHit([...others, planned], sex, supp);
  const base = MEALS.find((m) => m.id === planned.id);
  const parts = saved?.meal === planned.id ? saved.parts ?? {} : {};
  const ingredients = [...new Set(planned.portions.flatMap((p) => DISHES[p.dish].parts.map(([i]) => i)))];
  return (
    <div className="mt-4 space-y-4 border-t border-line pt-4">
      {planned.portions.map((p, i) => {
        const swaps = p.extra ? [] : dishSwaps(p.dish, who);
        return swaps.length > 0 && (
          <div key={`${p.dish}-${i}`}>
            <h3 className="text-sm font-medium">Instead of {p.food.name}</h3>
            <div className="mt-2 flex flex-wrap gap-2">{swaps.map((d) => {
              // The real result: the meal is resized to the goal after a swap, and added foods stay.
              const after = base && withChoices(sizeMeal(base, goalKcal, { ...parts, [i]: d }, goalProtein), { meal: planned.id, extras }, who);
              const f = { kcal: after ? after.kcal - planned.kcal : 0, protein: after ? after.protein - planned.protein : 0 };
              return (
                <button key={d} type="button" onClick={() => onSwap({ meal: planned.id, parts: { ...parts, [i]: d } })} className="rounded-full border border-line px-3 py-1.5 text-left text-sm hover:border-brand-400">
                  {DISHES[d].name} <span className="text-xs text-muted">{signed(f.kcal, " kcal")}, {signed(f.protein, " g protein")}</span>
                </button>
              );
            })}</div>
          </div>
        );
      })}
      <div>
        <h3 className="text-sm font-medium">Or a different meal</h3>
        <p className="text-xs text-muted">Closest to this meal first. Now: {now} nutrient goals hit today.</p>
        {options.length === 0 && <p className="mt-1 text-sm text-muted">No other meal in our list fits your answers.</p>}
        <div className="mt-2 space-y-2">
          {(all ? options : options.slice(0, 5)).map((o) => {
            const goals = goalsHit([...others, o], sex, supp) - now;
            return (
              <button key={o.id} type="button" onClick={() => onSwap({ meal: o.id })} className={row}>
                <span className="font-medium">{o.title}</span>
                <span className="block text-xs text-muted">≈ {o.kcal} kcal · {o.protein} g protein{o.allergens.length > 0 && ` · Contains ${o.allergens.map((a) => ALLERGENS[a].toLowerCase()).join(", ")}`}</span>
                <span className={`block text-xs ${goals > 0 ? "text-brand-600" : goals < 0 ? "text-protein" : "text-muted"}`}>
                  {goals === 0 ? "Same nutrient goals" : `${signed(goals, "")} nutrient ${Math.abs(goals) === 1 ? "goal" : "goals"}`}
                </span>
              </button>
            );
          })}
        </div>
        {!all && options.length > 5 && <button type="button" onClick={() => setAll(true)} className="mt-2 text-sm font-medium text-brand-600">Show all {options.length} meals</button>}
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
