"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { actions, useStore } from "@/lib/store";
import { dayKey, streak, sum, targets } from "@/lib/nutrition";
import { burned } from "@/lib/activity";
import { EMPTY_DAY, MOODS, withSupplements } from "@/lib/dayData";
import { planItemOf, todayItems } from "@/lib/dayPlan";
import { Icon } from "@/components/Icon";
import { Card, MacroBar, Ring } from "@/components/ui";
import { DayPicker, dayFromUrl, dayLabel } from "@/components/DayPicker";
import { FoodPrompt } from "@/components/FoodPrompt";
import { PlanChecklist } from "@/components/PlanChecklist";
import { NextUp } from "@/components/NextUp";
import { ProfileAvatar } from "@/components/ProfileAvatar";

const WATER_GOAL = 8;

export default function TodayPage() {
  return <Suspense><TodayForUrl /></Suspense>;
}

function TodayForUrl() {
  const params = useSearchParams();
  const day = dayFromUrl(params);
  return <Today key={day} initialDay={day} supplementsChanged={params.get("changed") === "supplements"} />;
}

function Today({ initialDay, supplementsChanged }: { initialDay: string; supplementsChanged: boolean }) {
  const { profile, logs, water, days } = useStore();
  const [day, setDay] = useState(initialDay);
  if (!profile) return null;
  const t = targets(profile);
  const entries = logs[day] ?? [];
  const record = days[day] ?? EMPTY_DAY;
  const eaten = withSupplements(sum(entries), record, entries);
  const burn = burned(record);
  const left = t.kcal - eaten.kcal;
  const glasses = water[day] ?? 0;
  const s = streak(logs);
  const items = todayItems(profile, day, record);
  const hasBody = record.weightKg !== undefined || record.mood !== undefined || record.sleepHours !== undefined || record.note;

  function removeEntry(id: string) {
    const item = planItemOf(id, day);
    actions.removeEntry(id, day);
    if (item) actions.patchDay({ checks: { [item]: null } }, day);
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ProfileAvatar avatarId={profile.avatarId} />
          <div>
            <h1 className="text-2xl font-semibold">{day === dayKey() ? `Hi, ${profile.name}` : dayLabel(day)}</h1>
            {s > 0 && <p className="text-sm text-muted">🔥 {s}-day streak</p>}
          </div>
        </div>
        <DayPicker day={day} onChange={setDay} />
      </header>

      <Card className="space-y-4">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <Ring value={eaten.kcal} max={t.kcal} label={Math.abs(left).toLocaleString()} sub={left >= 0 ? "kcal left" : "kcal over"} />
          <div className="w-full flex-1 space-y-3">
            <MacroBar label="Protein" value={eaten.protein} max={t.protein} color="var(--color-protein)" />
            <MacroBar label="Carbs" value={eaten.carbs} max={t.carbs} color="var(--color-carbs)" />
            <MacroBar label="Fat" value={eaten.fat} max={t.fat} color="var(--color-fat)" />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Link href={`/app/log?day=${day}`} className="flex items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-2.5 text-center font-medium text-white hover:bg-brand-700"><Icon name="mic" />Add a meal</Link>
        <Link href={`/app/log?day=${day}&tab=activity`} className="rounded-full border border-line bg-card px-4 py-2.5 text-center font-medium hover:border-brand-400">Add activity</Link>
      </div>

      {supplementsChanged && (
        <p role="status" className="rounded-2xl border border-line bg-card p-4 text-sm">
          We updated today&apos;s meals, because your supplements now give different protein or calories. Meals you already changed or ticked stay as they are.
        </p>
      )}
      {!profile.food && <FoodPrompt />}
      {profile.food && day === dayKey() && <NextUp profile={profile} day={day} items={items} record={record} entries={entries} eaten={eaten} target={t} />}

      <PlanChecklist key={day} day={day} items={items} record={record} entries={entries} onRemove={removeEntry} />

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
    </div>
  );
}
