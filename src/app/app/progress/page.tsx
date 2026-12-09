"use client";
import { actions, useStore } from "@/lib/store";
import { dayKey, streak, sum, targets } from "@/lib/nutrition";
import { withSupplements } from "@/lib/dayData";
import { demoState } from "@/lib/demo";
import { BodyProgress, PlanProgress } from "@/components/PlanProgress";
import { Card, GhostBtn } from "@/components/ui";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { syncMyFoods } from "@/lib/meals";
import { takenSupplements } from "@/lib/dayPlan";
import { averageAmounts, itemAmounts, loggedDays, nutrientRows } from "@/lib/nutrition/analyse";

export default function Progress() {
  const { profile, logs, water, days: dayRecords, sync } = useStore();
  const onAccount = sync.status !== "off";
  if (!profile) return null;
  const t = targets(profile);

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - i));
    const k = dayKey(d);
    return { k, d, ...withSupplements(sum(logs[k] ?? []), dayRecords[k], logs[k]), water: water[k] ?? 0, logged: !!logs[k]?.length };
  });
  const week = days.slice(7).filter((d) => d.logged);
  const avg = (f: (d: (typeof days)[number]) => number) => (week.length ? Math.round(week.reduce((a, d) => a + f(d), 0) / week.length) : 0);
  const avgK = avg((d) => d.kcal), avgP = avg((d) => d.protein), avgC = avg((d) => d.carbs), avgF = avg((d) => d.fat);
  const onTarget = week.filter((d) => Math.abs(d.kcal - t.kcal) <= t.kcal * 0.1).length;
  const maxK = Math.max(t.kcal * 1.3, ...days.map((d) => d.kcal));
  const macroCals = avgP * 4 + avgC * 4 + avgF * 9 || 1;
  const s = streak(logs);
  const recent = days.slice().reverse().flatMap((d) => (logs[d.k] ?? []).slice().sort((a, b) => b.time - a.time).map((entry) => ({ day: d.k, entry }))).slice(0, 5);

  // Vitamins and minerals from the days logged in full this week, as on the Nutrition page.
  syncMyFoods(profile.myFoods);
  const eaten = loggedDays(logs, days.slice(7).map((d) => d.k).reverse(), t.kcal);
  const rows = eaten.used.length
    ? nutrientRows(averageAmounts(eaten.used.map((d) => itemAmounts((logs[d] ?? []).flatMap((e) => e.items)))), profile.sex, takenSupplements(profile, dayRecords, eaten.used, dayKey()))
    : [];
  const gaps = rows.filter((r) => r.status === "low");
  const pct = (amount: number, target: number) => (target ? Math.round((amount / target) * 100) : 0);
  const checks = [
    ...gaps.slice(0, 2).map((r) => ({ name: r.info.name, pct: pct(r.amount, r.target), low: true })),
    ...(week.length ? [{ name: "Protein", pct: pct(avgP, t.protein), low: avgP < t.protein * 0.9 }] : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-balance text-[28px] font-bold leading-[34px] md:text-[40px] md:leading-[46px]">Progress</h1>
          <p className="text-pretty text-[15px] text-muted">Your last 7 days of calories, protein, and vitamins and minerals, with dishes to fill what&apos;s missing.</p>
        </div>
        {s > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-4 py-2 text-[15px] font-semibold text-brand-700 tabular-nums">
            {s}-day logging streak
          </span>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-12">
        <article className="flex flex-col justify-between gap-6 rounded-3xl border border-line bg-card p-5 md:col-span-7 md:p-6">
          <header className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold">Last 7 days</h2>
              <p className="text-[13px] text-muted tabular-nums">{week.length ? `Average: ${avgK.toLocaleString()} kcal a day · ${avgP} g protein a day` : "No meals logged this week yet."}</p>
            </div>
            <span className="rounded-full bg-soft px-2 py-1 text-[13px] font-medium text-brand-600 tabular-nums">Target: {t.kcal.toLocaleString()} kcal</span>
          </header>
          <div className="grid h-44 grid-cols-7 items-end gap-2 md:gap-4" role="img" aria-label={`Calories for the last 7 days. ${days.slice(7).map((d) => `${d.d.toLocaleDateString(undefined, { weekday: "long" })}: ${d.logged ? `${d.kcal} kcal` : "nothing logged"}`).join(". ")}.`}>
            {days.slice(7).map((d) => {
              const isToday = d.k === dayKey();
              return (
                <div key={d.k} className="flex h-full flex-col items-center justify-end gap-1">
                  <span className={`text-[11px] tabular-nums ${isToday ? "font-semibold text-brand-600" : "text-muted"}`}>{d.logged ? d.kcal.toLocaleString() : "–"}</span>
                  <div className={`w-full rounded-md ${!d.logged ? "bg-line" : d.kcal > t.kcal * 1.1 ? "bg-tertiary" : isToday ? "bg-brand-500" : "bg-brand-600"}`}
                    style={{ height: d.logged ? `${Math.max((d.kcal / maxK) * 100, 3)}%` : "3%" }} />
                  <span className={`text-[11px] ${isToday ? "font-semibold text-brand-600" : "text-muted"}`}>{isToday ? "Today" : d.d.toLocaleDateString(undefined, { weekday: "short" })}</span>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-muted">Days over 110% of your target are shown in red.</p>
        </article>

        <article className="flex flex-col justify-between gap-4 rounded-3xl border border-line bg-soft p-5 md:col-span-5 md:p-6">
          <div className="flex flex-col gap-4">
            <header className="flex flex-col gap-1">
              <span className="text-[11px] font-medium uppercase tracking-wide text-tertiary">Weekly nutrient check</span>
              <h2 className="text-xl font-semibold">{gaps.length ? `Low on ${gaps.slice(0, 2).map((g) => g.info.name).join(" and ")}` : eaten.used.length ? "No big gaps this week" : "Log a few full days"}</h2>
              <p className="text-[13px] text-muted">
                {eaten.used.length
                  ? `From ${eaten.used.length} ${eaten.used.length === 1 ? "day" : "days"} you logged in full. Estimates only, not medical advice.`
                  : "We check vitamins and minerals once at least half a day's calories are logged."}
              </p>
            </header>
            {checks.length > 0 && (
              <ul className="flex flex-col gap-2">
                {checks.map((c) => (
                  <li key={c.name} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[13px] font-medium">
                      <span>{c.name}</span>
                      <span className={`tabular-nums ${c.low ? "text-tertiary" : "text-brand-600"}`}>{c.pct}% of goal{c.low ? "" : " ✓"}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-line">
                      <div className={`h-full rounded-full ${c.low ? "bg-tertiary" : "bg-brand-600"}`} style={{ width: `${Math.min(c.pct, 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link href={`/app/profile/dishes${gaps.length ? `?focus=${gaps.slice(0, 3).map((g) => g.info.key).join(",")}` : ""}`}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-6 text-[15px] font-semibold text-on-brand hover:bg-brand-700">
            <Icon name="heart" className="h-5 w-5" /> {gaps.length ? "Swipe dishes to fill gaps" : "Swipe dishes you like"}
          </Link>
        </article>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-semibold">Recent meal history</h2>
          <Link href="/app/log" className="text-[15px] font-semibold text-brand-600 hover:underline">+ Log a meal</Link>
        </div>
        {recent.length ? (
          <ul className="divide-y divide-line rounded-3xl border border-line bg-card">
            {recent.map(({ day, entry }) => (
              <li key={entry.id} className="flex items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 items-center gap-4">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700"><Icon name="meal" /></span>
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-base font-semibold">{entry.items.map((i) => i.name).join(", ") || entry.text}</span>
                    <span className="text-[13px] capitalize text-muted">{day === dayKey() ? "Today" : new Date(entry.time).toLocaleDateString(undefined, { weekday: "long" })} · {entry.meal}</span>
                  </div>
                </div>
                <span className="shrink-0 text-[13px] font-medium tabular-nums">{Math.round(entry.items.reduce((n, i) => n + i.kcal, 0))} kcal · {Math.round(entry.items.reduce((n, i) => n + i.protein, 0))} g protein</span>
              </li>
            ))}
          </ul>
        ) : <p className="rounded-3xl border border-line bg-card p-4 text-[15px] text-muted">Meals you log or tick as eaten show up here.</p>}
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Streak", `${s} days`], ["Avg calories (7d)", avgK.toLocaleString()], ["Avg protein (7d)", `${avgP} g`], ["Days on target", `${onTarget} / 7`]].map(([l, v]) => (
          <Card key={l} className="!p-4">
            <div className="text-xs text-muted">{l}</div>
            <div className="mt-1 font-display text-xl font-semibold tabular-nums">{v}</div>
          </Card>
        ))}
      </div>

      <PlanProgress profile={profile} records={dayRecords} dayKeys={days.map((d) => d.k)} today={dayKey()} />
      <BodyProgress records={dayRecords} dayKeys={days.map((d) => d.k)} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Macro balance (7-day avg)</h2>
          <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-line">
            <div style={{ width: `${(avgP * 4 / macroCals) * 100}%`, background: "var(--color-protein)" }} />
            <div style={{ width: `${(avgC * 4 / macroCals) * 100}%`, background: "var(--color-carbs)" }} />
            <div style={{ width: `${(avgF * 9 / macroCals) * 100}%`, background: "var(--color-fat)" }} />
          </div>
          <ul className="mt-4 space-y-1.5 text-sm">
            {[["Protein", avgP, t.protein, "var(--color-protein)"], ["Carbs", avgC, t.carbs, "var(--color-carbs)"], ["Fat", avgF, t.fat, "var(--color-fat)"]].map(([l, v, g, c]) => (
              <li key={l as string} className="flex items-center justify-between">
                <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c as string }} />{l}</span>
                <span className="tabular-nums text-muted">{v} g <span className="text-xs">/ {g} g goal</span></span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">Hydration (7 days)</h2>
          <div className="mt-4 flex h-28 items-end gap-2">
            {days.slice(7).map((d) => (
              <div key={d.k} className="flex flex-1 flex-col items-center gap-1">
                <div className="w-full rounded-t-md bg-carbs" style={{ height: `${Math.min(d.water / 8, 1) * 96}px`, minHeight: 2 }} />
                <span className="text-[10px] text-muted">{d.d.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Goal: 8 glasses a day</p>
        </Card>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Your data</h2>
          <p className="text-sm text-muted">{onAccount ? "Saved to your account. Export covers the last 90 days." : "Everything is stored only in this browser."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <GhostBtn onClick={() => {
            const blob = new Blob([JSON.stringify({ profile, logs, water, days: dayRecords }, null, 2)], { type: "application/json" });
            const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "mindbodymeal-data.json"; a.click();
          }}>Export</GhostBtn>
          {!onAccount && <GhostBtn onClick={() => actions.startDemo(demoState())}>Load demo</GhostBtn>}
          {!onAccount && <GhostBtn onClick={() => confirm("Delete all data and start over?") && actions.reset()} className="hover:!border-protein">Reset</GhostBtn>}
        </div>
      </Card>
    </div>
  );
}
