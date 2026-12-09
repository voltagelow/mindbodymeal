"use client";
import Link from "next/link";
import { lastWeek, weekGaps } from "@/lib/gaps";
import { loggedDays, foodsWithoutRecipe, partsOf, richFoods, similarFoods, unmeasuredFoods } from "@/lib/nutrition/analyse";
import { targets } from "@/lib/nutrition";
import { UL_SOURCE } from "@/lib/nutrition/nutrients";
import type { DayRecord, Entry, Profile } from "@/lib/types";
import { GoalsSummary, GROUP, groupOf, NutrientRow } from "@/components/NutrientViews";
import { Estimates } from "@/components/Estimates";

const GROUPS = ["attention", "improve", "good", "unknown"] as const;
const fmt = (n: number) => (n >= 100 ? Math.round(n).toLocaleString() : String(+n.toFixed(1)));

/** Every vitamin and mineral in what the person ate this week, with foods that help where it's low. */
export function EatenNutrients({ profile, logs, days }: { profile: Profile; logs: Record<string, Entry[]>; days: Record<string, DayRecord> }) {
  const { rows, days: counted } = weekGaps(profile, logs, days);
  const { used, skipped } = loggedDays(logs, lastWeek(), targets(profile).kcal);
  const items = used.flatMap((d) => (logs[d] ?? []).flatMap((e) => e.items));
  const parts = partsOf([], items);
  const missing = unmeasuredFoods(parts), similar = similarFoods(parts), noRecipe = foodsWithoutRecipe(items);
  const who = profile.food ? { diet: profile.diet, food: profile.food } : null;
  const supplements = rows.some((r) => r.supplement > 0);

  return (
    <section id="nutrients" className="flex scroll-mt-24 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold">Vitamins and minerals you ate</h2>
        <p className="text-[15px] text-muted">
          {counted
            ? `Daily average of ${counted} ${counted === 1 ? "day" : "days"} you logged in full this week.`
            : <>No day this week has at least half your calories logged yet. <Link href="/app" className="font-medium text-brand-600">Log your meals in Today</Link> to see this.</>}
          {counted > 0 && skipped.length > 0 && ` We left out ${skipped.length} ${skipped.length === 1 ? "day" : "days"} with less than half your calories logged, because ${skipped.length === 1 ? "it" : "they"} would make everything look low.`}
        </p>
      </div>
      <Estimates />
      {counted > 0 && (
        <div className="rounded-3xl border border-line bg-card p-5">
          <GoalsSummary rows={rows} caption="What you ate, daily average">
            {noRecipe.length > 0 && (
              <p className="mt-3 rounded-xl bg-soft p-3 text-sm">
                We count these only for calories, because they aren&apos;t in our food list: {noRecipe.slice(0, 6).join(", ")}{noRecipe.length > 6 ? " and more" : ""}.
                {" "}<Link href="/app/profile/foods" className="font-medium text-brand-600">Add one as your own food</Link> to count its vitamins and minerals.
              </p>
            )}
          </GoalsSummary>
          <details className="mt-4 border-t border-line pt-3">
            <summary className="cursor-pointer text-sm font-medium text-brand-600">See each vitamin and mineral</summary>
            {GROUPS.map((g) => {
              const inGroup = rows.filter((r) => groupOf(r.status) === g);
              if (!inGroup.length) return null;
              return (
                <div key={g} className="mt-3">
                  <h3 className="text-sm font-semibold">{GROUP[g].label} <span className="font-normal text-muted">({inGroup.length})</span></h3>
                  <ul className="mt-1 divide-y divide-line">
                    {inGroup.map((r) => {
                      const ideas = who && (r.status === "low" || r.status === "improve") ? richFoods(r.info.key, who).filter((f) => f.amount >= r.target * 0.1) : [];
                      return (
                        <NutrientRow key={r.info.key} row={r}>
                          {ideas.length > 0 && <p><span className="text-muted">Good sources you can eat: </span>{ideas.map((f) => `${f.name} (${f.grams} g gives ${fmt(f.amount)} ${r.info.unit})`).join(", ")}</p>}
                        </NutrientRow>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </details>
        </div>
      )}
      <details className="rounded-3xl border border-line bg-card p-5 text-sm text-muted">
        <summary className="cursor-pointer font-semibold text-fg">How we work this out</summary>
        <div className="mt-2 space-y-2">
          <p>We add up each ingredient by weight, using raw-food values from the US Department of Agriculture (USDA FoodData Central). Real food differs by crop, brand and cooking.</p>
          <p>We count foods you logged that match one of our recipes or ingredients. Foods we don&apos;t have a recipe for, and foods read by AI or typed in by hand, count only for calories.
            {" "}{supplements ? "Supplements count on the days you ticked them as taken." : "Supplements count when you tick them as taken in Today and add their vitamins and minerals in Profile."}</p>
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
    </section>
  );
}
