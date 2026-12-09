"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { actions, useStore } from "@/lib/store";
import { dayKey, streak, sum, targets } from "@/lib/nutrition";
import { burned } from "@/lib/activity";
import { EMPTY_DAY, MOODS, withSupplements } from "@/lib/dayData";
import { matchChecks, planItemOf, proteinGap, todayItems } from "@/lib/dayPlan";
import { supplementNutrients } from "@/lib/supplements";
import type { Profile } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { DIET_LABELS } from "@/lib/foodPrefs";
import { Card, MacroBar, Ring } from "@/components/ui";
import { DayPicker, dayFromUrl, dayLabel } from "@/components/DayPicker";
import { FoodPrompt } from "@/components/FoodPrompt";
import { PlanChecklist } from "@/components/PlanChecklist";
import { NextUp } from "@/components/NextUp";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { GoalBar } from "@/components/GoalBar";
import { PlanNutrition } from "@/components/PlanNutrition";
import { PlanTag } from "@/components/PlanTag";
import { AddTo } from "@/components/AddTo";
import { usePlanEditor } from "@/components/usePlanEditor";

/** How many days ahead the person can plan. */
const PLAN_AHEAD = 6;
const MEAL_TYPES = ["breakfast", "lunch", "snack", "dinner"] as const;

const WATER_GOAL = 8;

export default function TodayPage() {
  return <Suspense><TodayForUrl /></Suspense>;
}

function TodayForUrl() {
  const params = useSearchParams();
  const day = dayFromUrl(params, PLAN_AHEAD);
  return <TodayForUrlProfile key={day} initialDay={day} supplementsChanged={params.get("changed") === "supplements"} />;
}

function TodayForUrlProfile(props: { initialDay: string; supplementsChanged: boolean }) {
  const { profile } = useStore();
  return profile ? <Today profile={profile} {...props} /> : null;
}

function Today({ profile, initialDay, supplementsChanged }: { profile: Profile; initialDay: string; supplementsChanged: boolean }) {
  const { logs, water, days } = useStore();
  const [day, setDay] = useState(initialDay);
  const editor = usePlanEditor(profile, day, days[day]);
  const ahead = day > dayKey();
  const t = targets(profile);
  const entries = logs[day] ?? [];
  const record = days[day] ?? EMPTY_DAY;
  const eaten = withSupplements(sum(entries), record, entries);
  const burn = burned(record);
  const left = t.kcal - eaten.kcal;
  const glasses = water[day] ?? 0;
  const s = streak(logs);
  const items = todayItems(profile, day, record);
  const mealItems = items.filter((i) => i.meal);
  const mealCount = mealItems.length;
  const { byItem } = matchChecks(items, record.checks);
  const mealsDone = mealItems.filter((i) => byItem[i.id] || entries.some((e) => e.meal === i.meal)).length;
  const plannedKcal = Math.round(items.reduce((n, i) => n + (i.kcal ?? 0) + (i.supplement?.kcal ?? 0), 0));
  const plannedProtein = Math.round(items.reduce((n, i) => n + (i.protein ?? 0) + (i.supplement?.protein ?? 0), 0));
  const gap = profile.food ? proteinGap(profile, items) : null;
  const missing = profile.food ? MEAL_TYPES.filter((m) => !editor.plan.items.some((i) => i.meal === m)) : [];
  const hasBody = record.weightKg !== undefined || record.mood !== undefined || record.sleepHours !== undefined || record.note;

  function removeEntry(id: string) {
    const item = planItemOf(id, day);
    actions.removeEntry(id, day);
    if (item) actions.patchDay({ checks: { [item]: null } }, day);
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ProfileAvatar avatarId={profile.avatarId} />
          <div>
            <h1 className="text-2xl font-semibold">{day === dayKey() ? `Hi, ${profile.name}` : dayLabel(day)}</h1>
            {s > 0 && <p className="text-sm text-muted">🔥 {s}-day streak</p>}
          </div>
        </div>
        <DayPicker day={day} onChange={setDay} ahead={PLAN_AHEAD} />
      </header>

      <section className="grid gap-4 md:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 rounded-3xl border border-line bg-card p-5 md:col-span-7 md:p-6">
          <div className="flex flex-col gap-2">
            <span className="inline-flex items-center gap-1 self-start rounded-full bg-brand-100 px-2 py-1 text-[13px] font-medium text-brand-700">
              <Icon name="shield" className="h-4 w-4" /> {DIET_LABELS[profile.diet]}
            </span>
            <h2 className="text-balance text-[28px] font-bold leading-[34px] md:text-[32px] md:leading-[38px]">{ahead ? "Plan this day" : "Your daily meal plan"}</h2>
            <p className="text-pretty text-[15px] text-muted">
              {ahead
                ? "Tap Edit on a meal to swap it, change amounts or add food. Changes are saved for this day only."
                : <>Tick a meal when you eat it. Tap <strong className="font-semibold text-fg">Edit</strong> to swap it, change amounts or add food. Use › to plan the next {PLAN_AHEAD} days.</>}
            </p>
          </div>
          <GoalBar profile={profile} />
          {!editor.canChange && <PlanTag source={editor.plan.source} />}
          {!ahead && <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-soft p-4">
            <div className="flex items-center gap-4">
              <Link href={`/app/log?day=${day}`} aria-label="Log a meal by voice or text"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-on-brand hover:bg-brand-700"><Icon name="mic" /></Link>
              <div className="flex flex-col">
                <span className="text-base font-semibold">Ate something off-plan?</span>
                <span className="text-[13px] text-muted">Say or type it, like “2 rotis and dal tadka”.</span>
              </div>
            </div>
            <Link href={`/app/log?day=${day}`} className="inline-flex min-h-11 items-center rounded-full border border-line bg-card px-4 text-[13px] font-semibold hover:bg-brand-50">Add a meal</Link>
          </div>}
        </div>

        {ahead ? (
          <div className="flex flex-col gap-4 rounded-3xl border border-line bg-card p-5 md:col-span-5 md:p-6">
            <h2 className="text-xl font-semibold">Day total</h2>
            <div className="flex items-center gap-6">
              <Ring value={plannedKcal} max={t.kcal} size={104} label={plannedKcal.toLocaleString()} sub="kcal planned" />
              <div className="flex flex-col gap-1">
                <p className="text-[13px] text-muted tabular-nums">of {t.kcal.toLocaleString()} kcal target</p>
                <p className="text-[13px] font-medium text-tertiary tabular-nums">{plannedProtein} g of {t.protein} g protein</p>
              </div>
            </div>
            <p className="text-[13px] text-muted">On the day, tick meals off here as you eat them.</p>
          </div>
        ) : (
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-line bg-card p-5 md:col-span-5 md:p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold">{day === dayKey() ? "Today's nutrition" : "Nutrition"}</h2>
            <span className="whitespace-nowrap rounded-full bg-brand-100 px-2 py-1 text-[13px] font-medium text-brand-700 tabular-nums">{mealsDone} of {mealCount} meals logged</span>
          </div>
          <div className="flex items-center gap-6">
            <Ring value={eaten.kcal} max={t.kcal} size={104} label={Math.abs(left).toLocaleString()} sub={left >= 0 ? "kcal left" : "kcal over"} />
            <div className="flex flex-col gap-1">
              <p><span className="font-display text-[34px] font-bold leading-10 tabular-nums">{Math.round(eaten.kcal).toLocaleString()}</span></p>
              <p className="text-[13px] text-muted tabular-nums">of {t.kcal.toLocaleString()} kcal target</p>
              <p className="text-[13px] font-medium text-tertiary tabular-nums">{Math.round(eaten.protein)} g of {t.protein} g protein</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 border-t border-line pt-3">
            <MacroBar label="Carbs" value={eaten.carbs} max={t.carbs} color="var(--color-carbs)" />
            <MacroBar label="Fat" value={eaten.fat} max={t.fat} color="var(--color-fat)" />
            <Link href={`/app/log?day=${day}&tab=activity`} className="self-start text-[13px] font-semibold text-brand-600">Add activity</Link>
          </div>
        </div>
        )}
      </section>

      {supplementsChanged && (
        <p role="status" className="rounded-2xl border border-line bg-card p-4 text-sm">
          We updated today&apos;s meals, because your supplements now give different protein or calories. Meals you already changed or ticked stay as they are.
        </p>
      )}
      {!profile.food && <FoodPrompt />}
      {profile.food && day === dayKey() && <NextUp profile={profile} day={day} items={items} record={record} entries={entries} eaten={eaten} target={t} />}

      <PlanChecklist key={day} day={day} items={items} record={record} entries={entries} onRemove={removeEntry} profile={profile} editor={editor} />
      {missing.length > 0 && <Card className="!p-4 text-sm">Nothing in our list fits your answers for {missing.join(", ")}. Add your own meal with Add a meal.</Card>}

      {gap && (
        <Card className="!p-4 text-sm">
          <p className="font-medium">This plan is about {gap.short} g short of your protein target</p>
          {gap.ideas.length > 0 && <>
            <p className="mt-1 text-muted">To close the gap, add one or two of these to a meal:</p>
            <ul className="mt-2 space-y-2">{gap.ideas.map((f) => (
              <li key={f.name}>{f.name}, {f.qty}: <span className="tabular-nums">+{Math.round(f.protein)} g protein, {f.kcal} kcal</span>
                {f.ref?.startsWith("d:") && <AddTo items={editor.plan.items.filter(editor.editable)} onAdd={(type) => editor.addTo(type, f.ref!.slice(2), f.refAmount ?? 1)} name={f.name} />}
              </li>
            ))}</ul>
          </>}
          <p className="mt-2 text-xs text-muted">A protein supplement in <Link href="/app/profile/supplements" className="underline">Supplements</Link> is counted automatically.</p>
        </Card>
      )}

      {profile.food && (
        <section id="plan-ideas" className="scroll-mt-24">
          <PlanNutrition items={editor.plan.items} supp={supplementNutrients(profile.supplements)} who={{ diet: profile.diet, food: profile.food }} sex={profile.sex}
            caption={ahead ? "Vitamins and minerals in this day's plan" : "Vitamins and minerals in today's plan"}
            kcalLeft={t.kcal - plannedKcal} locked={(i) => !editor.editable(i)} onSwap={(i, v) => editor.swap(i, v)} onAdd={editor.addTo} />
        </section>
      )}

      {!ahead && <div className="grid gap-4 md:grid-cols-3">
      <Card className="!p-4">
        <div className="flex items-center justify-between">
          <div><h2 className="font-semibold">Activity</h2>{burn > 0 && <p className="text-sm text-muted">{burn.toLocaleString()} kcal burned (estimate)</p>}</div>
          <Link href={`/app/log?day=${day}&tab=activity`} className="text-sm font-medium text-brand-600">Add</Link>
        </div>
        <ul className="divide-y divide-line">
          {Object.entries(record.activities).map(([id, a]) => (
            <li key={id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div><p>{a.name}</p><p className="text-xs text-muted">{a.minutes} min{a.kcal ? ` · ${a.kcal} kcal` : ""}</p></div>
              <button onClick={() => actions.patchDay({ activities: { [id]: null } }, day)} aria-label={`Delete ${a.name}`} className="text-xs text-muted hover:text-protein">Delete</button>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="!p-4">
        <div className="flex items-center justify-between">
          <div><h2 className="font-semibold">Water</h2><p className="text-sm text-muted">{glasses} of {WATER_GOAL} glasses</p></div>
          <div className="flex items-center gap-2">
            <button aria-label="Remove a glass" onClick={() => actions.addWater(-1, day)} className="h-9 w-9 rounded-full border border-line text-lg">−</button>
            <button aria-label="Add a glass" onClick={() => actions.addWater(1, day)} className="h-9 w-9 rounded-full bg-carbs text-lg text-white">+</button>
          </div>
        </div>
      </Card>

      <Card className="!p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Body and mind</h2>
          <Link href={`/app/log?day=${day}&tab=body`} className="text-sm font-medium text-brand-600">{hasBody ? "Edit" : "Add"}</Link>
        </div>
        {hasBody && (
          <p className="mt-2 text-sm text-muted">
            {[record.mood && `Mood: ${MOODS[record.mood - 1]}`, record.sleepHours !== undefined && `Sleep: ${record.sleepHours} h`, record.weightKg && `Weight: ${record.weightKg} kg`, record.note].filter(Boolean).join(" · ")}
          </p>
        )}
      </Card>
      </div>}
    </div>
  );
}
