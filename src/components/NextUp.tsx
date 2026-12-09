"use client";
import Link from "next/link";
import { useState } from "react";
import type { PlanItem } from "@/lib/dayPlan";
import { matchChecks } from "@/lib/dayPlan";
import { mealAmounts, nutrientRows, richFoods } from "@/lib/nutrition/analyse";
import { gapsOf } from "@/lib/nutrition/suggest";
import { supplementNutrients } from "@/lib/supplements";
import type { DayRecord, Entry, Macros, Profile } from "@/lib/types";
import { Card } from "@/components/ui";
import { markPlanItem } from "@/components/markPlanItem";

interface Props { profile: Profile; day: string; items: PlanItem[]; record: DayRecord; entries: Entry[]; eaten: Macros; target: Macros }

/** What to do next today: the next planned meal, what's left after it, and one tip for the day's biggest nutrient gap. */
export function NextUp({ profile, day, items, record, entries, eaten, target }: Props) {
  const [error, setError] = useState("");
  const { byItem } = matchChecks(items, record.checks);
  const meals = items.filter((i) => i.kind === "meal" && i.planned);
  // The next meal is the first one not yet ticked or logged.
  const next = meals.find((i) => !byItem[i.id] && !entries.some((e) => e.meal === i.meal));
  const proteinLeft = Math.round(target.protein - eaten.protein);
  const kcalLeft = Math.round(target.kcal - eaten.kcal);

  // One tip: the nutrient the day's plan is most short of, and a food that has it.
  const who = profile.food ? { diet: profile.diet, food: profile.food } : null;
  const rows = meals.length ? nutrientRows(mealAmounts(meals.map((i) => i.planned!)), profile.sex, supplementNutrients(profile.supplements)) : [];
  const gap = gapsOf(rows).find((r) => r.status === "low") ?? gapsOf(rows)[0];
  const idea = gap && who && gap.info.kind.type !== "kcalShareMax" ? richFoods(gap.info.key, who, 1)[0] : undefined;

  if (!next && !gap) return null;
  return (
    <Card className="!p-4 space-y-3">
      {next ? (
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-brand-600">Next · {next.when}</p>
          <p className="mt-1 font-semibold">{next.title}</p>
          <p className="text-sm text-muted tabular-nums">≈ {next.kcal} kcal · {Math.round(next.protein ?? 0)} g protein</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => { try { setError(""); markPlanItem(day, next, "done"); } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); } }}
              className="min-h-11 rounded-full bg-brand-600 px-4 text-sm font-medium text-on-brand hover:bg-brand-700">I ate this</button>
            <Link href={`/app/log?day=${day}&meal=${next.meal}`} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-medium hover:border-brand-400">I ate something else</Link>
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-protein">{error}</p>}
        </div>
      ) : (
        <p className="font-medium">
          {proteinLeft > 5 ? `Meals done. You still have ${proteinLeft} g protein to go: a glass of milk or a bowl of curd helps.`
            : kcalLeft > 150 ? `Meals done, and protein is on track. You have ${kcalLeft.toLocaleString()} kcal left.` : "Meals done, and you're on track for today."}
        </p>
      )}
      {gap && (
        <p className="border-t border-line pt-3 text-sm">
          <span className="font-medium">Tip:</span> today&apos;s plan is {gap.status === "high" ? "high" : "low"} in {gap.info.name[0].toLowerCase() + gap.info.name.slice(1)}.
          {idea ? ` ${idea.name} (${idea.grams} g) gives ${Math.round((idea.amount / gap.target) * 100)}% of what you need.` : ""}
          {" "}<Link href="/app/plan" className="font-medium text-brand-600">See ideas</Link>
        </p>
      )}
    </Card>
  );
}
