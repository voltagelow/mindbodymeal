"use client";
import { actions, useStore } from "@/lib/store";
import { dayKey, streak, sum, targets } from "@/lib/nutrition";
import { withSupplements } from "@/lib/dayData";
import { demoState } from "@/lib/demo";
import { BodyProgress, PlanProgress } from "@/components/PlanProgress";
import { Card, GhostBtn } from "@/components/ui";

export default function Progress() {
  const { profile, logs, water, days: dayRecords, sync } = useStore();
  const onAccount = sync.status !== "off";
  if (!profile) return null;
  const t = targets(profile);

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - i));
    const k = dayKey(d);
    return { k, d, ...withSupplements(sum(logs[k] ?? []), dayRecords[k]), water: water[k] ?? 0, logged: !!logs[k]?.length };
  });
  const week = days.slice(7).filter((d) => d.logged);
  const avg = (f: (d: (typeof days)[number]) => number) => (week.length ? Math.round(week.reduce((a, d) => a + f(d), 0) / week.length) : 0);
  const avgK = avg((d) => d.kcal), avgP = avg((d) => d.protein), avgC = avg((d) => d.carbs), avgF = avg((d) => d.fat);
  const onTarget = week.filter((d) => Math.abs(d.kcal - t.kcal) <= t.kcal * 0.1).length;
  const maxK = Math.max(t.kcal * 1.3, ...days.map((d) => d.kcal));
  const macroCals = avgP * 4 + avgC * 4 + avgF * 9 || 1;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Progress</h1>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Streak", `${streak(logs)} days`], ["Avg calories (7d)", avgK.toLocaleString()], ["Avg protein (7d)", `${avgP} g`], ["Days on target", `${onTarget} / 7`]].map(([l, v]) => (
          <Card key={l} className="!p-4">
            <div className="text-xs text-muted">{l}</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">{v}</div>
          </Card>
        ))}
      </div>

      <PlanProgress profile={profile} records={dayRecords} dayKeys={days.map((d) => d.k)} today={dayKey()} />
      <BodyProgress records={dayRecords} dayKeys={days.map((d) => d.k)} />

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Calories · last 14 days</h2>
          <span className="flex items-center gap-2 text-xs text-muted"><span className="inline-block h-0 w-4 border-t-2 border-dashed border-muted" />Goal {t.kcal}</span>
        </div>
        <div className="relative mt-6 h-48">
          <div className="absolute inset-x-0 border-t-2 border-dashed border-muted/50" style={{ bottom: `${(t.kcal / maxK) * 100}%` }} />
          <div className="flex h-full items-end gap-1.5">
            {days.map((d) => (
              <div key={d.k} className="group relative flex h-full flex-1 flex-col justify-end">
                <div className={`rounded-t-md ${d.kcal > t.kcal * 1.1 ? "bg-protein" : "bg-brand-500"} ${d.logged ? "" : "opacity-0"}`}
                  style={{ height: `${(d.kcal / maxK) * 100}%`, minHeight: d.logged ? 4 : 0 }} />
                <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-fg px-2 py-0.5 text-xs text-bg group-hover:block">
                  {d.logged ? `${d.kcal} kcal` : "No log"}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-2 flex gap-1.5 text-center text-[10px] text-muted">
          {days.map((d) => <span key={d.k} className="flex-1">{d.d.toLocaleDateString(undefined, { weekday: "narrow" })}</span>)}
        </div>
      </Card>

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
          {!onAccount && <GhostBtn onClick={() => confirm("Replace your data with demo data?") && actions.replace(demoState())}>Load demo</GhostBtn>}
          {!onAccount && <GhostBtn onClick={() => confirm("Delete all data and start over?") && actions.reset()} className="hover:!border-protein">Reset</GhostBtn>}
        </div>
      </Card>
    </div>
  );
}
