"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { targets } from "@/lib/nutrition";
import { dailyPlan } from "@/lib/plan";
import { Card } from "@/components/ui";
import { SUPPLEMENT_TIMING_LABELS } from "@/lib/supplements";

export default function Plan() {
  const { profile } = useStore();
  if (!profile) return null;
  const t = targets(profile);
  const { meals, workout } = dailyPlan(profile.diet, profile.goal, t);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">Today&apos;s plan</h1>
        <p className="text-sm text-muted">Built for your goal ({profile.goal}) and diet ({profile.diet}) · {t.kcal} kcal · {t.protein} g protein</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        {meals.map((m) => (
          <Card key={m.type}>
            <div className="text-xs font-medium uppercase tracking-wide text-brand-600">{m.type}</div>
            <h2 className="mt-1 font-semibold">{m.name}</h2>
            <p className="mt-1 text-sm text-muted">{m.desc}</p>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="tabular-nums">≈ {m.kcal} kcal · {m.protein} g protein</span>
              <Link href={`/app/log?meal=${m.type}`} className="font-medium text-brand-600">Log</Link>
            </div>
          </Card>
        ))}
      </section>

      <Card>
        <div className="text-xs font-medium uppercase tracking-wide text-brand-600">Workout</div>
        <h2 className="mt-1 font-semibold">{workout.title}</h2>
        <ul className="mt-3 space-y-2">
          {workout.items.map((w) => (
            <li key={w} className="flex gap-3 text-sm"><span className="text-brand-600">✓</span>{w}</li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted">Warm up for 5 minutes first. Skip anything that hurts and talk to a professional if you have an injury.</p>
      </Card>

      {(profile.workHours || profile.supplements?.length) && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">Your routine</h2>
            <Link href="/app/profile/supplements" className="text-sm font-medium text-brand-600">
              {profile.supplements?.length ? "Edit supplements" : "Add supplements"}
            </Link>
          </div>
          {profile.workHours && <p className="mt-2 text-sm text-muted">Usual work hours: {profile.workHours.start}–{profile.workHours.end}</p>}
          {profile.supplements?.length ? (
            <ul className="mt-3 space-y-2 text-sm">
              {profile.supplements.map((supplement, index) => (
                <li key={`${supplement.name}-${index}`} className="flex justify-between gap-3">
                  <span>{supplement.name}</span>
                  <span className="text-muted">{SUPPLEMENT_TIMING_LABELS[supplement.timing]}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-3 text-xs text-muted">These are the preferences you entered, not supplement or medical recommendations.</p>
        </Card>
      )}

      <p className="text-center text-xs text-muted">A new plan every day. Want a swap? Ask the coach.</p>
    </div>
  );
}
