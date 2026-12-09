"use client";
import type { PlanItem } from "@/lib/dayPlan";
import type { Eater } from "@/lib/meals";
import { mealAmounts, nutrientRows, type FromSupplements } from "@/lib/nutrition/analyse";
import { addIdeas, swapIdeas, type Change } from "@/lib/nutrition/suggest";
import type { MealSwap, MealType } from "@/lib/types";
import { Card, GhostBtn } from "@/components/ui";
import { GoalsSummary, NutrientRow } from "@/components/NutrientViews";
import { AddTo } from "@/components/AddTo";

const pct = (n: number) => `${Math.round(n * 100)}%`;
const signed = (n: number, unit: string) => `${n >= 0 ? "+" : "−"}${Math.abs(Math.round(n))}${unit}`;

function Changes({ changes }: { changes: Change[] }) {
  return (
    <ul className="mt-1 flex flex-wrap gap-1.5">
      {changes.slice(0, 3).map((c) => (
        <li key={c.key} className="rounded-full bg-bg px-2.5 py-0.5 text-xs tabular-nums">
          {c.name} {pct(c.before)} → <strong>{pct(c.after)}</strong>{c.limit ? " of limit" : ""}
        </li>
      ))}
    </ul>
  );
}

interface Props {
  items: PlanItem[];
  who: Eater;
  sex: "male" | "female";
  /** Calories the day's target leaves after the planned meals and supplements. */
  kcalLeft: number;
  /** Items that can't be swapped: marked in Today, or a coach's plan. */
  locked: (item: PlanItem) => boolean;
  onSwap: (item: PlanItem, swap: MealSwap) => void;
  /** Adds a food to one of the day's meals. */
  onAdd: (type: MealType, dish: string, n: number) => void;
  caption: string;
  /** What the person's supplements give each day. */
  supp?: FromSupplements;
}

/** Which nutrient goals today's plan hits, and the changes that would hit more. */
export function PlanNutrition({ items, who, sex, kcalLeft, locked, onSwap, onAdd, caption, supp }: Props) {
  const meals = items.filter((i) => i.planned && i.meal);
  if (!meals.length) return null;
  const planned = meals.map((i) => i.planned!);
  const rows = nutrientRows(mealAmounts(planned), sex, supp);
  const swaps = swapIdeas(meals.map((i) => ({ type: i.meal!, planned: i.planned!, goalKcal: i.goalKcal ?? i.planned!.kcal, goalProtein: i.goalProtein, locked: locked(i) })), who, sex, supp);
  const adds = addIdeas(planned, who, sex, kcalLeft, supp);
  return (
    <Card className="!p-4">
      <GoalsSummary rows={rows} caption={caption}>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium text-brand-600">See each vitamin and mineral</summary>
          <ul className="mt-2 divide-y divide-line">{rows.map((r) => <NutrientRow key={r.info.key} row={r} />)}</ul>
          <p className="mt-2 text-xs text-muted">Estimates from USDA food values, compared with ICMR-NIN 2020 goals for Indian adults. Not medical advice.</p>
        </details>
      </GoalsSummary>
      {(swaps.length > 0 || adds.length > 0) && (
        <div className="mt-4 border-t border-line pt-4">
          <h2 className="font-semibold">Ways to hit more goals</h2>
          <p className="text-xs text-muted">These keep your calories and protein about the same.</p>
          <ul className="mt-3 space-y-3">
            {swaps.map((s) => {
              const item = meals.find((i) => i.meal === s.meal)!;
              return (
                <li key={s.meal} className="text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0"><span className="font-medium">Swap {item.when.toLowerCase()}</span> to {s.to.title}
                      <span className="text-muted"> ({signed(s.kcal, " kcal")}, {signed(s.protein, " g protein")})</span></p>
                    <GhostBtn className="shrink-0" aria-label={`Swap ${item.when} to ${s.to.title}`} onClick={() => onSwap(item, { meal: s.to.id })}>Swap</GhostBtn>
                  </div>
                  <Changes changes={s.changes} />
                </li>
              );
            })}
            {adds.map((a) => (
              <li key={a.dish} className="text-sm">
                <p><span className="font-medium">Add {a.name.toLowerCase()}</span>, {a.qty}
                  <span className="text-muted"> (+{a.kcal} kcal, +{Math.round(a.protein)} g protein)</span></p>
                <Changes changes={a.changes} />
                <AddTo items={meals.filter((i) => !locked(i))} onAdd={(type) => onAdd(type, a.dish, a.n)} name={a.name} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
