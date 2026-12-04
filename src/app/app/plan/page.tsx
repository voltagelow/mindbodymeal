"use client";
import Link from "next/link";
import { useState } from "react";
import { actions, useStore } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { saveAccountProfile } from "@/lib/profileCloud";
import { dayKey, targets } from "@/lib/nutrition";
import { EMPTY_DAY, MAX_EXTRAS } from "@/lib/dayData";
import { planAccess, proteinGap, suggestedPlan, todayItems, type PlanItem } from "@/lib/dayPlan";
import { supplementNutrients } from "@/lib/supplements";
import { ALLERGENS } from "@/lib/foodPrefs";
import { DISHES, type IngredientId, type PlannedMeal } from "@/lib/meals";
import type { MealSwap as Swap, MealType, Profile } from "@/lib/types";
import { Btn, Card, GhostBtn } from "@/components/ui";
import { FoodPrompt } from "@/components/FoodPrompt";
import { MealSwap } from "@/components/MealSwap";
import { PlanTag } from "@/components/PlanTag";
import { ESTIMATES_TEXT } from "@/components/Estimates";
import { PlanNutrition } from "@/components/PlanNutrition";
import { AddFood } from "@/components/AddFood";
import { AddTo } from "@/components/AddTo";
import { GoalBar } from "@/components/GoalBar";
import { dayLabel, shiftDay } from "@/components/DayPicker";

const MARKED = { done: "Done", changed: "Changed", skipped: "Skipped" };
const MEALS: MealType[] = ["breakfast", "lunch", "snack", "dinner"];

/** Today and the next 6 days. */
const label = (day: string) => (day === shiftDay(dayKey(), 1) ? "Tomorrow" : dayLabel(day));
const step = (btn: string) => `h-8 w-8 shrink-0 rounded-full border border-line text-base leading-none disabled:opacity-30 ${btn}`;

export default function Plan() {
  const { profile, days } = useStore();
  const [open, setOpen] = useState<{ id: string; mode: "swap" | "add" } | null>(null);
  const [error, setError] = useState("");
  const [day, setDay] = useState(dayKey);
  if (!profile) return null;
  const today = dayKey();
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(today, i));
  const record = days[day] ?? EMPTY_DAY;
  const t = targets(profile);
  const plan = suggestedPlan(profile, day, record);
  const supp = supplementNutrients(profile.supplements);
  const { canChange } = planAccess(plan.source);
  const total = plan.items.reduce((n, i) => n + (i.kcal ?? 0), 0);
  const protein = plan.items.reduce((n, i) => n + (i.protein ?? 0), 0);
  const withSupplements = todayItems(profile, day, record);
  const supplementProtein = Math.round(withSupplements.reduce((n, i) => n + (i.supplement?.protein ?? 0), 0));
  const gap = proteinGap(profile, withSupplements);
  const missing = profile.food ? MEALS.filter((m) => !plan.items.some((i) => i.meal === m)) : [];

  // A finished meal keeps showing what was eaten, even if the food answers change later.
  const done = (i: PlanItem) => (i.meal && record.checks[i.id]?.status === "done" ? record.checks[i.id].title : null);

  const editable = (i: PlanItem) => !!(i.planned && i.meal && canChange && !record.checks[i.id]);
  /** The person's saved version of this meal, if it's still the meal shown. */
  const saved = (i: PlanItem): Swap => {
    const s = record.swaps?.[i.meal!];
    return s && s.meal === i.planned!.id ? s : { meal: i.planned!.id };
  };

  function swap(item: PlanItem, value: Swap, keepOpen = false) {
    setError("");
    if (record.checks[item.id]) { setOpen(null); return setError("This meal is already marked in Today. Undo it there to change it."); }
    // Changing a dish, or the whole meal, keeps the foods the person added.
    const before = saved(item);
    if (!value.extras && before.extras) value = { ...value, extras: before.extras };
    try {
      actions.patchDay({ swaps: { [item.meal!]: value } }, day);
      if (!keepOpen) setOpen(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save the change."); }
  }
  /** Sets one portion's amount. Positions past the meal's own dishes are foods the person added. */
  function resize(item: PlanItem, index: number, n: number) {
    const s = saved(item);
    const own = item.planned!.portions.filter((p) => !p.extra).length;
    if (index < own) return swap(item, { ...s, sizes: { ...s.sizes, [index]: n } }, true);
    const extras = [...(s.extras ?? [])];
    extras[index - own] = { ...extras[index - own], n };
    swap(item, { ...s, extras }, true);
  }
  function removeExtra(item: PlanItem, index: number) {
    const s = saved(item);
    const own = item.planned!.portions.filter((p) => !p.extra).length;
    swap(item, { ...s, extras: (s.extras ?? []).filter((_, k) => k !== index - own) }, true);
  }
  function addExtra(item: PlanItem, dish: string, n: number) {
    const s = saved(item);
    if ((s.extras?.length ?? 0) >= MAX_EXTRAS) return setError(`You can add up to ${MAX_EXTRAS} foods to one meal.`);
    swap(item, { ...s, extras: [...(s.extras ?? []), { dish, n }] });
  }
  const addTo = (type: MealType, dish: string, n: number) => {
    const item = plan.items.find((i) => i.meal === type);
    if (item) addExtra(item, dish, n);
  };
  const others = (i: PlanItem): PlannedMeal[] => plan.items.filter((x) => x.planned && x.id !== i.id).map((x) => x.planned!);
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
        <div role="group" aria-label="Day to plan" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {week.map((d) => (
            <button key={d} type="button" onClick={() => { setDay(d); setOpen(null); setError(""); }} aria-pressed={d === day}
              className={`min-h-11 shrink-0 rounded-full border px-3 text-sm font-medium ${d === day ? "border-brand-500 bg-brand-100 text-brand-700 dark:bg-brand-700/30 dark:text-brand-100" : "border-line text-muted"}`}>
              {label(d)}
            </button>
          ))}
        </div>
        <GoalBar profile={profile} />
        {total > 0 && <p className="text-sm text-muted">This plan gives ≈ <strong className="text-fg">{total.toLocaleString()} of {t.kcal.toLocaleString()} kcal</strong> and <strong className="text-fg">{protein + supplementProtein} of {t.protein} g protein</strong>{supplementProtein > 0 && ` (${supplementProtein} g from your supplements)`}.</p>}
      </header>
      {!profile.food && <FoodPrompt />}
      {profile.food && (
        <PlanNutrition items={plan.items} supp={supp} who={{ diet: profile.diet, food: profile.food }} sex={profile.sex} caption={day === today ? "Today's plan" : `Plan for ${label(day)}`}
          kcalLeft={t.kcal - total - withSupplements.reduce((n, i) => n + (i.supplement?.kcal ?? 0), 0)}
          locked={(i) => !editable(i)} onSwap={swap} onAdd={addTo} />
      )}
      {gap && (
        <Card className="!p-4 text-sm">
          <p className="font-medium">This plan is about {gap.short} g short of your protein target</p>
          {gap.ideas.length > 0 && <>
            <p className="mt-1 text-muted">To close the gap, add one or two of these to a meal:</p>
            <ul className="mt-2 space-y-2">{gap.ideas.map((f) => (
              <li key={f.name}>{f.name}, {f.qty}: <span className="tabular-nums">+{Math.round(f.protein)} g protein, {f.kcal} kcal</span>
                {f.ref?.startsWith("d:") && <AddTo items={plan.items.filter(editable)} onAdd={(type) => addTo(type, f.ref!.slice(2), f.refAmount ?? 1)} name={f.name} />}
              </li>
            ))}</ul>
          </>}
          <p className="mt-2 text-xs text-muted">A protein supplement in <Link href="/app/profile/supplements" className="underline">Supplements</Link> is counted automatically.</p>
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
                {editable(i) && open?.id !== i.id && <GhostBtn aria-label={`Swap ${i.when}`} onClick={() => setOpen({ id: i.id, mode: "swap" })}>Swap</GhostBtn>}
                {i.planned && record.checks[i.id] && <span className="shrink-0 rounded-full border border-line px-3 py-1 text-xs text-muted">{MARKED[record.checks[i.id].status]} · Locked</span>}
              </div>
              {done(i) !== null && done(i) !== i.title.slice(0, 120) ? null : i.planned
                ? <ul className="mt-2 space-y-1 text-sm text-muted">{i.planned.portions.map((p, k) => (
                    <li key={`${p.dish}-${k}`} className="flex items-center justify-between gap-3">
                      <span className="min-w-0">{p.extra && <span className="mr-1 rounded bg-brand-100 px-1.5 text-xs text-brand-700 dark:bg-brand-700/30 dark:text-brand-100">Added</span>}{p.food.name}: {p.food.qty}</span>
                      {editable(i) && (
                        <span className="flex shrink-0 items-center gap-1.5">
                          <button type="button" aria-label={`Less ${p.food.name}`} disabled={p.n <= DISHES[p.dish].step} onClick={() => resize(i, k, p.n - DISHES[p.dish].step)} className={step("")}>−</button>
                          <button type="button" aria-label={`More ${p.food.name}`} disabled={p.n >= DISHES[p.dish].max} onClick={() => resize(i, k, p.n + DISHES[p.dish].step)} className={step("")}>+</button>
                          {p.extra && <button type="button" aria-label={`Remove ${p.food.name}`} onClick={() => removeExtra(i, k)} className="ml-1 text-xs underline">Remove</button>}
                        </span>
                      )}
                    </li>
                  ))}</ul>
                : i.detail && <p className="mt-1 text-sm text-muted">{i.detail}</p>}
              {i.planned && (done(i) === null || done(i) === i.title.slice(0, 120)) && <p className="mt-2 text-sm tabular-nums">≈ {i.kcal} kcal · {i.protein} g protein</p>}
              {i.planned && (done(i) === null || done(i) === i.title.slice(0, 120)) && i.planned.allergens.length > 0 && <p className="text-xs text-muted">Contains {i.planned.allergens.map((a) => ALLERGENS[a].toLowerCase()).join(", ")}</p>}
              {editable(i) && open?.id !== i.id && <button type="button" onClick={() => setOpen({ id: i.id, mode: "add" })} className="mt-2 text-sm font-medium text-brand-600">+ Add food</button>}
              {open?.id === i.id && editable(i) && profile.food && (open.mode === "swap"
                ? <MealSwap item={i} who={{ diet: profile.diet, food: profile.food }} saved={record.swaps?.[i.meal!]} onSwap={(v) => swap(i, v)} onMissing={notAvailable} onClose={() => setOpen(null)} others={others(i)} sex={profile.sex} supp={supp} />
                : <AddFood who={{ diet: profile.diet, food: profile.food }} onAdd={(d, n) => addExtra(i, d, n)} onClose={() => setOpen(null)} />)}
            </Card>
          </li>
        ))}
      </ol>
      {day === today
        ? <Link href="/app"><Btn className="w-full">Go to Today</Btn></Link>
        : <p className="text-sm text-muted">Changes are saved for {label(day)}. On the day, tick meals off in Today.</p>}
      <p className="text-xs text-muted">{ESTIMATES_TEXT} Calories and allergy labels can be wrong, so check labels if you have an allergy. Skip any exercise that hurts. See vitamins and minerals in <Link href="/app/nutrition" className="underline">Nutrition</Link>.</p>
    </div>
  );
}

