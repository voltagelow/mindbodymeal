"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { dayKey, targets } from "@/lib/nutrition";
import { EMPTY_DAY } from "@/lib/dayData";
import { suggestedPlan, takenSupplements } from "@/lib/dayPlan";
import { supplementNutrients } from "@/lib/supplements";
import { syncMyFoods, type PlannedMeal } from "@/lib/meals";
import { averageAmounts, type FromSupplements, foodsWithoutRecipe, itemAmounts, loggedDays, mealAmounts, nutrientRows, partsOf, richFoods, similarFoods, unmeasuredFoods } from "@/lib/nutrition/analyse";
import type { FoodItem } from "@/lib/types";
import { UL_SOURCE } from "@/lib/nutrition/nutrients";
import { GoalsSummary, GROUP, groupOf, NutrientRow } from "@/components/NutrientViews";
import { Card } from "@/components/ui";
import { Estimates } from "@/components/Estimates";
import { FoodPrompt } from "@/components/FoodPrompt";

const GROUPS = ["attention", "improve", "good", "unknown"] as const;

const fmt = (n: number) => (n >= 100 ? Math.round(n).toLocaleString() : String(+n.toFixed(1)));

function addDays(day: string, n: number) {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12));
}

type View = "week" | "today" | "eaten";
const VIEWS: [View, string][] = [["week", "Plan: next 7 days"], ["today", "Plan: today"], ["eaten", "What I ate"]];

export default function Nutrition() {
  const { profile, days, logs } = useStore();
  const [view, setView] = useState<View>("week");
  if (!profile) return null;
  if (!profile.food) return <div className="space-y-5"><h1 className="text-2xl font-semibold">Nutrition</h1><FoodPrompt /></div>;
  const who = { diet: profile.diet, food: profile.food };
  // Logged foods can be the person's own, so those must be known first.
  syncMyFoods(profile.myFoods);

  const today = dayKey();
  const mealsOn = (day: string): PlannedMeal[] => suggestedPlan(profile, day, days[day] ?? (day === today ? EMPTY_DAY : undefined))
    .items.flatMap((i) => (i.planned ? [i.planned] : []));

  let meals: PlannedMeal[] = [], items: FoodItem[] = [], amounts, supp: FromSupplements, eaten = { used: [] as string[], skipped: [] as string[] };
  if (view === "eaten") {
    eaten = loggedDays(logs, Array.from({ length: 7 }, (_, i) => addDays(today, -i)), targets(profile).kcal);
    const byDay = eaten.used.map((d) => (logs[d] ?? []).flatMap((e) => e.items));
    items = byDay.flat();
    amounts = averageAmounts(byDay.map(itemAmounts));
    // Only supplements ticked as taken, on the days counted.
    supp = takenSupplements(profile, days, eaten.used, today);
  } else {
    const week = (view === "week" ? [0, 1, 2, 3, 4, 5, 6] : [0]).map((i) => mealsOn(addDays(today, i)));
    meals = week.flat();
    amounts = averageAmounts(week.map(mealAmounts));
    supp = supplementNutrients(profile.supplements);
  }
  const rows = nutrientRows(amounts, profile.sex, supp);
  const counted = Object.keys(supp.amount).length > 0;
  const parts = partsOf(meals, items);
  const missing = unmeasuredFoods(parts);
  const similar = similarFoods(parts);
  const noRecipe = foodsWithoutRecipe(items);
  const empty = view === "eaten" ? !eaten.used.length : !meals.length;

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Nutrition</h1>
        <p className="text-sm text-muted">Vitamins, minerals and fibre in your meals, compared with daily targets for Indian adults.</p>
      </header>
      <Estimates />

      <div role="group" aria-label="What to check" className="flex flex-wrap gap-2">
        {VIEWS.map(([v, label]) => (
          <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${view === v ? "border-brand-500 bg-brand-100 text-brand-700 dark:bg-brand-700/30 dark:text-brand-100" : "border-line text-muted"}`}>
            {label}
          </button>
        ))}
      </div>

      {view === "eaten" && (
        <p className="text-sm text-muted">
          {eaten.used.length
            ? `Average of ${eaten.used.length} ${eaten.used.length === 1 ? "day" : "days"} you logged in the last week.`
            : <>No day in the last week has at least half your calories logged. <Link href="/app" className="underline">Log your meals in Today</Link> to see this.</>}
          {eaten.skipped.length > 0 && ` We skipped ${eaten.skipped.length} ${eaten.skipped.length === 1 ? "day" : "days"} with less than half your calories logged, because ${eaten.skipped.length === 1 ? "it" : "they"} would make everything look low.`}
        </p>
      )}

      {empty ? (view !== "eaten" && <Card className="!p-4 text-sm">There are no planned meals to check yet.</Card>) : (
        <>
          <Card className="!p-4">
            <GoalsSummary rows={rows} caption={view === "week" ? "Your plan, average of the next 7 days" : view === "today" ? "Today's plan" : "What you ate, daily average"} />
            {view === "eaten" && noRecipe.length > 0 && (
              <p className="mt-3 rounded-xl bg-bg p-3 text-sm">
                We count these only for calories, because they aren&apos;t in our food list: {noRecipe.slice(0, 6).join(", ")}{noRecipe.length > 6 ? " and more" : ""}.
                {" "}<Link href="/app/profile/foods" className="font-medium text-brand-600">Add one as your own food</Link> to count its vitamins and minerals.
              </p>
            )}
          </Card>

          {GROUPS.map((g) => {
            const inGroup = rows.filter((r) => groupOf(r.status) === g);
            if (!inGroup.length) return null;
            return (
              <Card key={g} className="!p-4">
                <h2 className="font-semibold">{GROUP[g].label} <span className="font-normal text-muted">({inGroup.length})</span></h2>
                <ul className="mt-2 divide-y divide-line">
                  {inGroup.map((r) => {
                    const ideas = r.status === "low" || r.status === "improve" ? richFoods(r.info.key, who).filter((f) => f.amount >= r.target * 0.1) : [];
                    return (
                      <NutrientRow key={r.info.key} row={r}>
                        {ideas.length > 0 && <p><span className="text-muted">Good sources you can eat: </span>{ideas.map((f) => `${f.name} (${f.grams} g gives ${fmt(f.amount)} ${r.info.unit})`).join(", ")}</p>}
                      </NutrientRow>
                    );
                  })}
                </ul>
              </Card>
            );
          })}
          {view !== "eaten" && <p className="text-sm text-muted">To hit more goals, see the ideas in <Link href="/app/plan" className="underline">My Plan</Link>.</p>}

          <details className="rounded-2xl border border-line bg-card p-4 text-sm text-muted">
            <summary className="cursor-pointer font-semibold text-fg">How we work this out</summary>
            <div className="mt-2 space-y-2">
              <p>We add up each ingredient by weight, using raw-food values from the US Department of Agriculture (USDA FoodData Central). Real food differs by crop, brand and cooking.</p>
              {view === "eaten"
                ? <p>We count foods you logged that match one of our recipes or ingredients. Foods we don&apos;t have a recipe for, and foods read by AI or typed in by hand, count only for calories.
                    {" "}{counted ? "Supplements count on the days you ticked them as taken." : "Supplements count when you tick them as taken in Today and add their vitamins and minerals in Profile."}</p>
                : <p>This shows your planned meals{counted ? ", plus the vitamins and minerals you entered for your supplements" : ". To count supplements too, add their vitamins and minerals in Profile"}.</p>}
              <p>Safe upper limits come from the {UL_SOURCE}. They matter most for supplements: food alone rarely goes over them.</p>
              {noRecipe.length > 0 && <p>No recipe for: {noRecipe.slice(0, 12).join(", ")}{noRecipe.length > 12 ? " and more" : ""}.</p>}
              <p>Goals for adults come from ICMR-NIN (2020). Different goals apply if you&apos;re pregnant or breastfeeding, so don&apos;t use these then.</p>
              <p>Our recipes don&apos;t list salt, so we don&apos;t show sodium.</p>
              {missing.length > 0 && <p>No data yet for: {missing.join(", ")}. We leave them out rather than guess, so totals may be a little low.</p>}
              {similar.length > 0 && <>
                <p>Where USDA doesn&apos;t have the exact food, we use a similar one:</p>
                <ul className="list-disc pl-5">{similar.map((x) => <li key={x.name}>{x.name}: {x.note}</li>)}</ul>
              </>}
            </div>
          </details>
        </>
      )}
    </div>
  );
}
