"use client";
import Link from "next/link";
import { actions, useStore } from "@/lib/store";
import { dayKey, streak, sum, targets } from "@/lib/nutrition";
import { Card, MacroBar, Ring } from "@/components/ui";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import type { MealType } from "@/lib/types";

const MEALS: MealType[] = ["breakfast", "lunch", "snack", "dinner"];
const WATER_GOAL = 8;

export default function Today() {
  const { profile, logs, water } = useStore();
  if (!profile) return null;
  const t = targets(profile);
  const entries = logs[dayKey()] ?? [];
  const eaten = sum(entries);
  const left = t.kcal - eaten.kcal;
  const glasses = water[dayKey()] ?? 0;
  const s = streak(logs);
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between">
        <div>
          <p className="text-sm text-muted">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
          <div className="mt-1 flex items-center gap-3">
            <ProfileAvatar avatarId={profile.avatarId} />
            <h1 className="text-2xl font-semibold">{greet}, {profile.name}</h1>
          </div>
        </div>
        {s > 0 && <span className="rounded-full bg-card px-3 py-1 text-sm ring-1 ring-line">🔥 {s}-day streak</span>}
      </header>

      <Card className="flex flex-col items-center gap-6 sm:flex-row">
        <Ring value={eaten.kcal} max={t.kcal} label={Math.abs(left).toLocaleString()} sub={left >= 0 ? "kcal left" : "kcal over"} />
        <div className="w-full flex-1 space-y-3">
          <MacroBar label="Protein" value={eaten.protein} max={t.protein} color="var(--color-protein)" />
          <MacroBar label="Carbs" value={eaten.carbs} max={t.carbs} color="var(--color-carbs)" />
          <MacroBar label="Fat" value={eaten.fat} max={t.fat} color="var(--color-fat)" />
          <p className="text-xs text-muted">{eaten.kcal.toLocaleString()} eaten · {t.kcal.toLocaleString()} kcal goal</p>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Water</h2>
            <p className="text-sm text-muted">{glasses} of {WATER_GOAL} glasses</p>
          </div>
          <div className="flex items-center gap-2">
            <button aria-label="Remove a glass" onClick={() => actions.addWater(-1)} className="h-9 w-9 rounded-full border border-line text-lg">−</button>
            <button aria-label="Add a glass" onClick={() => actions.addWater(1)} className="h-9 w-9 rounded-full bg-carbs text-lg text-white">+</button>
          </div>
        </div>
        <div className="mt-4 flex gap-1.5">
          {Array.from({ length: WATER_GOAL }, (_, i) => (
            <div key={i} className={`h-8 flex-1 rounded-md ${i < glasses ? "bg-carbs" : "bg-line"}`} />
          ))}
        </div>
      </Card>

      {!profile.supplements?.length && (
        <Card>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold">Supplements (optional)</h2>
              <p className="mt-1 text-sm text-muted">Add your current stack whenever you’re ready.</p>
            </div>
            <Link href="/app/profile/supplements" className="shrink-0 text-sm font-medium text-brand-600">Add stack</Link>
          </div>
        </Card>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Meals</h2>
          <Link href="/app/log" className="text-sm font-medium text-brand-600">+ Log a meal</Link>
        </div>
        {MEALS.map((m) => {
          const es = entries.filter((e) => e.meal === m);
          const k = sum(es).kcal;
          return (
            <Card key={m} className="!p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium capitalize">{m}</h3>
                <span className="text-sm tabular-nums text-muted">{k ? `${k} kcal` : "—"}</span>
              </div>
              {es.length === 0 ? (
                <Link href={`/app/log?meal=${m}`} className="mt-1 block text-sm text-muted hover:text-brand-600">Nothing yet. Tap to log</Link>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {es.map((e) => (
                    <li key={e.id} className="group flex items-start justify-between gap-3 text-sm">
                      <span>{e.items.map((i) => i.name).join(", ") || e.text}</span>
                      <button onClick={() => actions.removeEntry(e.id)} aria-label="Delete entry"
                        className="text-muted opacity-60 hover:text-protein group-hover:opacity-100">✕</button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          );
        })}
      </section>
    </div>
  );
}
