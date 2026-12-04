"use client";
import Link from "next/link";
import { useState } from "react";
import { actions, useStore } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { saveAccountProfile } from "@/lib/profileCloud";
import { dayKey, targets } from "@/lib/nutrition";
import { EMPTY_DAY } from "@/lib/dayData";
import { planAccess, proteinGap, suggestedPlan, todayItems, type PlanItem } from "@/lib/dayPlan";
import { ALLERGENS } from "@/lib/foodPrefs";
import type { IngredientId } from "@/lib/meals";
import type { MealSwap as Swap, MealType, Profile } from "@/lib/types";
import { Btn, Card, GhostBtn } from "@/components/ui";
import { FoodPrompt } from "@/components/FoodPrompt";
import { MealSwap } from "@/components/MealSwap";
import { PlanTag } from "@/components/PlanTag";
import { ESTIMATES_TEXT } from "@/components/Estimates";
import { PlanNutrition } from "@/components/PlanNutrition";

const MARKED = { done: "Done", changed: "Changed", skipped: "Skipped" };
const MEALS: MealType[] = ["breakfast", "lunch", "snack", "dinner"];

export default function Plan() {
  const { profile, days } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState("");
  if (!profile) return null;
  const day = dayKey();
  const record = days[day] ?? EMPTY_DAY;
  const t = targets(profile);
  const plan = suggestedPlan(profile, day, record);
  const { canChange } = planAccess(plan.source);
  const total = plan.items.reduce((n, i) => n + (i.kcal ?? 0), 0);
  const protein = plan.items.reduce((n, i) => n + (i.protein ?? 0), 0);
  const withSupplements = todayItems(profile, day, record);
  const supplementProtein = Math.round(withSupplements.reduce((n, i) => n + (i.supplement?.protein ?? 0), 0));
  const gap = proteinGap(profile, withSupplements);
  const missing = profile.food ? MEALS.filter((m) => !plan.items.some((i) => i.meal === m)) : [];

  // A finished meal keeps showing what was eaten, even if the food answers change later.
  const done = (i: PlanItem) => (i.meal && record.checks[i.id]?.status === "done" ? record.checks[i.id].title : null);

  function swap(item: PlanItem, value: Swap) {
    setError("");
    if (record.checks[item.id]) { setOpen(null); return setError("This meal is already marked in Today. Undo it there to change it."); }
    try {
      actions.patchDay({ swaps: { [item.meal!]: value } }, day);
      setOpen(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save the swap."); }
  }
  async function notAvailable(ingredient: IngredientId) {
    if (!profile?.food) return;
    if (profile.food.unavailable.length >= 60) throw new Error("Your unavailable list is full. Remove some in Profile.");
    const next: Profile = { ...profile, food: { ...profile.food, unavailable: [...new Set([...profile.food.unavailable, ingredient])] } };
    const user = getFirebaseAuth()?.currentUser;
    if (user) await saveAccountProfile(user.uid, next);
    actions.setProfile(next);
    setOpen(null);
  }

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">My Plan</h1>
        <PlanTag source={plan.source} />
        {total > 0 && <p className="text-sm text-muted">Meals ≈ {total.toLocaleString()} kcal and {protein + supplementProtein} g protein{supplementProtein > 0 && ` (${supplementProtein} g from your supplements)`}. Your target is {t.kcal.toLocaleString()} kcal and {t.protein} g protein.</p>}
      </header>
      {!profile.food && <FoodPrompt />}
      {profile.food && (
        <PlanNutrition items={plan.items} who={{ diet: profile.diet, food: profile.food }} sex={profile.sex}
          kcalLeft={t.kcal - total - withSupplements.reduce((n, i) => n + (i.supplement?.kcal ?? 0), 0)}
          locked={(i) => !canChange || !!record.checks[i.id]} onSwap={swap} />
      )}
      {gap && (
        <Card className="!p-4 text-sm">
          <p className="font-medium">This plan is about {gap.short} g short of your protein target</p>
          {gap.ideas.length > 0 && <>
            <p className="mt-1 text-muted">To close the gap, add one or two of these to a meal:</p>
            <ul className="mt-2 space-y-1">{gap.ideas.map((f) => <li key={f.name}>{f.name}, {f.qty}: <span className="tabular-nums">+{Math.round(f.protein)} g protein, {f.kcal} kcal</span></li>)}</ul>
          </>}
          <p className="mt-2 text-xs text-muted">Log what you add in Today, so it counts. A protein supplement in <Link href="/app/profile/supplements" className="underline">Supplements</Link> is counted automatically.</p>
        </Card>
      )}
      {error && <p role="alert" className="text-sm text-protein">{error}</p>}
      {missing.length > 0 && <Card className="!p-4 text-sm">Nothing in our list fits your answers for {missing.join(", ")}. Add your own meal in Today.</Card>}
      <ol className="space-y-3">
        {plan.items.map((i) => (
          <li key={i.id}>
            <Card className="!p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-brand-600">{i.when}</p>
                  <h2 className="mt-1 font-semibold">{done(i) ?? i.title}</h2>
                </div>
                {i.planned && canChange && !record.checks[i.id] && open !== i.id && <GhostBtn aria-label={`Swap ${i.when}`} onClick={() => setOpen(i.id)}>Swap</GhostBtn>}
                {i.planned && record.checks[i.id] && <span className="shrink-0 rounded-full border border-line px-3 py-1 text-xs text-muted">{MARKED[record.checks[i.id].status]} · Locked</span>}
              </div>
              {done(i) !== null && done(i) !== i.title.slice(0, 120) ? null : i.planned
                ? <ul className="mt-2 text-sm text-muted">{i.planned.portions.map((p) => <li key={p.dish}>{p.food.name}: {p.food.qty}</li>)}</ul>
                : i.detail && <p className="mt-1 text-sm text-muted">{i.detail}</p>}
              {i.planned && (done(i) === null || done(i) === i.title.slice(0, 120)) && <p className="mt-2 text-sm tabular-nums">≈ {i.kcal} kcal · {i.protein} g protein</p>}
              {i.planned && (done(i) === null || done(i) === i.title.slice(0, 120)) && i.planned.allergens.length > 0 && <p className="text-xs text-muted">Contains {i.planned.allergens.map((a) => ALLERGENS[a].toLowerCase()).join(", ")}</p>}
              {open === i.id && canChange && !record.checks[i.id] && profile.food && <MealSwap item={i} who={{ diet: profile.diet, food: profile.food }} saved={record.swaps?.[i.meal!]} onSwap={(v) => swap(i, v)} onMissing={notAvailable} onClose={() => setOpen(null)} />}
            </Card>
          </li>
        ))}
      </ol>
      <Link href="/app"><Btn className="w-full">Go to Today</Btn></Link>
      <p className="text-xs text-muted">{ESTIMATES_TEXT} Calories and allergy labels can be wrong, so check labels if you have an allergy. Skip any exercise that hurts. See vitamins and minerals in <Link href="/app/nutrition" className="underline">Nutrition</Link>.</p>
    </div>
  );
}
