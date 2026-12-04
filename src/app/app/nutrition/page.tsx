"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { dayKey, targets } from "@/lib/nutrition";
import { EMPTY_DAY } from "@/lib/dayData";
import { suggestedPlan } from "@/lib/dayPlan";
import type { PlannedMeal } from "@/lib/meals";
import { averageAmounts, foodsWithoutRecipe, itemAmounts, loggedDays, mealAmounts, nutrientRows, partsOf, richFoods, similarFoods, unmeasuredFoods, type Row } from "@/lib/nutrition/analyse";
import type { FoodItem } from "@/lib/types";
import { STATUS_LABEL, type Status } from "@/lib/nutrition/nutrients";
import { Card } from "@/components/ui";
import { Estimates } from "@/components/Estimates";
import { FoodPrompt } from "@/components/FoodPrompt";

const BADGE: Record<Status, string> = {
  low: "bg-protein/15 text-protein", high: "bg-protein/15 text-protein", improve: "bg-fat/20 text-fg",
  good: "bg-brand-100 text-brand-700 dark:bg-brand-700/30 dark:text-brand-100", unknown: "bg-line text-muted",
};
const BAR: Record<Status, string> = { low: "bg-protein", high: "bg-protein", improve: "bg-fat", good: "bg-brand-500", unknown: "bg-line" };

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

  const today = dayKey();
  const mealsOn = (day: string): PlannedMeal[] => suggestedPlan(profile, day, days[day] ?? (day === today ? EMPTY_DAY : undefined))
    .items.flatMap((i) => (i.planned ? [i.planned] : []));

  let meals: PlannedMeal[] = [], items: FoodItem[] = [], amounts, eaten = { used: [] as string[], skipped: [] as string[] };
  if (view === "eaten") {
    eaten = loggedDays(logs, Array.from({ length: 7 }, (_, i) => addDays(today, -i)), targets(profile).kcal);
    const byDay = eaten.used.map((d) => (logs[d] ?? []).flatMap((e) => e.items));
    items = byDay.flat();
    amounts = averageAmounts(byDay.map(itemAmounts));
  } else {
    const week = (view === "week" ? [0, 1, 2, 3, 4, 5, 6] : [0]).map((i) => mealsOn(addDays(today, i)));
    meals = week.flat();
    amounts = averageAmounts(week.map(mealAmounts));
  }
  const rows = nutrientRows(amounts, profile.sex);
  const count = (s: Status[]) => rows.filter((r) => s.includes(r.status)).length;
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
            <p className="font-medium">{count(["good"])} of {rows.length} on target</p>
            <p className="mt-1 text-sm text-muted">
              {count(["low", "high"])} need attention · {count(["improve"])} could improve · {count(["unknown"])} not enough data
            </p>
            {view !== "today" && <p className="mt-2 text-xs text-muted">What matters is your average over several days, not one day.</p>}
          </Card>

          <ul className="space-y-3">{rows.map((r) => <NutrientCard key={r.info.key} row={r} ideas={r.status === "low" || r.status === "improve" ? richFoods(r.info.key, who).filter((f) => f.amount >= r.target * 0.1) : []} />)}</ul>

          <Card className="!p-4 space-y-2 text-sm text-muted">
            <h2 className="font-semibold text-fg">How we work this out</h2>
            <p>We add up each ingredient by weight, using raw-food values from the US Department of Agriculture (USDA FoodData Central). Real food differs by crop, brand and cooking.</p>
            {view === "eaten"
              ? <p>We count foods you logged that match one of our recipes or ingredients. Foods we don&apos;t have a recipe for, and foods read by AI or typed in by hand, count only for calories. Your supplements aren&apos;t counted yet.</p>
              : <p>This shows your planned meals only. Your supplements aren&apos;t counted yet.</p>}
            {noRecipe.length > 0 && <p>No recipe for: {noRecipe.slice(0, 12).join(", ")}{noRecipe.length > 12 ? " and more" : ""}.</p>}
            <p>Targets for adults come from ICMR-NIN (2020). Different targets apply if you&apos;re pregnant or breastfeeding, so don&apos;t use these then.</p>
            <p>Our recipes don&apos;t list salt, so we don&apos;t show sodium.</p>
            {missing.length > 0 && <p>No data yet for: {missing.join(", ")}. We leave them out rather than guess, so totals may be a little low.</p>}
            {similar.length > 0 && <>
              <p>Where USDA doesn&apos;t have the exact food, we use a similar one:</p>
              <ul className="list-disc pl-5">{similar.map((s) => <li key={s.name}>{s.name}: {s.note}</li>)}</ul>
            </>}
          </Card>
        </>
      )}
    </div>
  );
}

function NutrientCard({ row: r, ideas }: { row: Row; ideas: ReturnType<typeof richFoods> }) {
  const limit = r.info.kind.type === "kcalShareMax";
  const pct = Math.min(100, (r.amount / (r.target || 1)) * 100);
  return (
    <li>
      <Card className="!p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-semibold">{r.info.name}</h2>
          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${BADGE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
        </div>
        {r.status === "unknown" ? (
          <p className="mt-1 text-sm text-muted">We only have data for about {Math.round(r.measured * 100)}% of this food by weight, so we can&apos;t say.</p>
        ) : (
          <>
            <p className="mt-1 text-sm tabular-nums">
              About {fmt(r.amount)} {r.info.unit} a day · {limit ? "keep under" : "target"} {fmt(r.target)} {r.info.unit}
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" aria-hidden><div className={`h-full rounded-full ${BAR[r.status]}`} style={{ width: `${pct}%` }} /></div>
            {r.measured < 0.995 && <p className="mt-1 text-xs text-muted">Based on about {Math.round(r.measured * 100)}% of this food by weight.</p>}
          </>
        )}
        <p className="mt-2 text-sm text-muted">{r.info.why}{r.info.caution && ` ${r.info.caution}`}</p>
        {ideas.length > 0 && (
          <p className="mt-2 text-sm">
            <span className="text-muted">Foods that suit you and have more of it: </span>
            {ideas.map((f) => `${f.name} (${f.grams} g: ${fmt(f.amount)} ${r.info.unit})`).join(", ")}
          </p>
        )}
        <p className="mt-2 text-xs text-muted">Target source: {r.info.source}</p>
      </Card>
    </li>
  );
}
