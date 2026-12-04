"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { dayKey } from "@/lib/nutrition";
import { EMPTY_DAY } from "@/lib/dayData";
import { suggestedPlan } from "@/lib/dayPlan";
import type { PlannedMeal } from "@/lib/meals";
import { averageAmounts, mealAmounts, nutrientRows, richFoods, similarFoods, unmeasuredFoods, type Row } from "@/lib/nutrition/analyse";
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

export default function Nutrition() {
  const { profile, days } = useStore();
  const [view, setView] = useState<"week" | "today">("week");
  if (!profile) return null;
  if (!profile.food) return <div className="space-y-5"><h1 className="text-2xl font-semibold">Nutrition</h1><FoodPrompt /></div>;
  const who = { diet: profile.diet, food: profile.food };

  const today = dayKey();
  const mealsOn = (day: string): PlannedMeal[] => suggestedPlan(profile, day, days[day] ?? (day === today ? EMPTY_DAY : undefined))
    .items.flatMap((i) => (i.planned ? [i.planned] : []));
  const week = Array.from({ length: 7 }, (_, i) => mealsOn(addDays(today, i)));
  const meals = view === "week" ? week.flat() : week[0];
  const amounts = view === "week" ? averageAmounts(week.map(mealAmounts)) : mealAmounts(week[0]);
  const rows = nutrientRows(amounts, profile.sex);
  const count = (s: Status[]) => rows.filter((r) => s.includes(r.status)).length;
  const missing = unmeasuredFoods(meals);
  const similar = similarFoods(meals);

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Nutrition</h1>
        <p className="text-sm text-muted">Vitamins, minerals and fibre in the meals from <Link href="/app/plan" className="underline">My Plan</Link>, compared with daily targets for Indian adults.</p>
      </header>
      <Estimates />

      <div role="group" aria-label="Which days" className="flex gap-2">
        {(["week", "today"] as const).map((v) => (
          <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${view === v ? "border-brand-500 bg-brand-100 text-brand-700 dark:bg-brand-700/30 dark:text-brand-100" : "border-line text-muted"}`}>
            {v === "week" ? "Next 7 days (average)" : "Today"}
          </button>
        ))}
      </div>

      {meals.length === 0 ? <Card className="!p-4 text-sm">There are no planned meals to check yet.</Card> : (
        <>
          <Card className="!p-4">
            <p className="font-medium">{count(["good"])} of {rows.length} on target</p>
            <p className="mt-1 text-sm text-muted">
              {count(["low", "high"])} need attention · {count(["improve"])} could improve · {count(["unknown"])} not enough data
            </p>
            {view === "week" && <p className="mt-2 text-xs text-muted">What matters is your average over several days, not one day.</p>}
          </Card>

          <ul className="space-y-3">{rows.map((r) => <NutrientCard key={r.info.key} row={r} ideas={r.status === "low" || r.status === "improve" ? richFoods(r.info.key, who).filter((f) => f.amount >= r.target * 0.1) : []} />)}</ul>

          <Card className="!p-4 space-y-2 text-sm text-muted">
            <h2 className="font-semibold text-fg">How we work this out</h2>
            <p>We add up each ingredient in your planned meals by weight, using raw-food values from the US Department of Agriculture (USDA FoodData Central). Real food differs by crop, brand and cooking.</p>
            <p>Only your planned meals count here. Food you log yourself and your supplements aren&apos;t counted yet.</p>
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
