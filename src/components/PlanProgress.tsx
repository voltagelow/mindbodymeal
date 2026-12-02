"use client";
import Link from "next/link";
import { doneRate, planTotals, type DayTotals } from "@/lib/adherence";
import { MOODS } from "@/lib/dayData";
import type { DayRecord, Profile } from "@/lib/types";
import { Card } from "@/components/ui";
import { dayLabel } from "@/components/DayPicker";

const PARTS: { key: "done" | "changed" | "skipped" | "unmarked"; label: string; color: string }[] = [
  { key: "done", label: "Done", color: "var(--color-brand-500)" },
  { key: "changed", label: "Changed", color: "var(--color-carbs)" },
  { key: "skipped", label: "Skipped", color: "var(--color-protein)" },
  { key: "unmarked", label: "Not marked", color: "var(--line)" },
];
const size = (t: DayTotals) => t.done + t.changed + t.skipped + t.unmarked;
const summary = (t: DayTotals) => PARTS.filter((p) => t[p.key]).map((p) => `${p.label} ${t[p.key]}`).join(", ");

export function PlanProgress({ profile, records, dayKeys, today }: { profile: Profile; records: Record<string, DayRecord>; dayKeys: string[]; today: string }) {
  const totals = planTotals(profile, records, dayKeys);
  const rate = doneRate(totals, today);
  const max = Math.max(1, ...totals.map(size));
  return (
    <Card>
      <h2 className="font-semibold">Planned vs. done · last 14 days</h2>
      {!totals.length ? (
        <p className="mt-2 text-sm text-muted">Nothing to show yet. <Link href="/app" className="text-brand-600">Mark an item in Today</Link> to start.</p>
      ) : (
        <>
          {rate !== null && <p className="mt-2"><span className="text-3xl font-semibold">{rate}%</span> <span className="text-sm text-muted">done as planned</span></p>}
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {PARTS.map((p) => <li key={p.key} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />{p.label}</li>)}
          </ul>
          <div className="mt-8 flex h-36 items-end gap-1.5">
            {dayKeys.map((k) => {
              const t = totals.find((x) => x.day === k);
              return (
                <div key={k} tabIndex={t ? 0 : undefined} role={t ? "img" : undefined} aria-label={t ? `${dayLabel(k)}: ${summary(t)}` : undefined} className="group relative flex h-full flex-1 justify-center">
                  {t && (
                    <>
                      <div className="flex w-full max-w-6 flex-col-reverse gap-0.5 self-end overflow-hidden rounded-t" style={{ height: `${(size(t) / max) * 100}%` }}>
                        {PARTS.filter((p) => t[p.key]).map((p) => <div key={p.key} style={{ flexGrow: t[p.key], flexBasis: 0, background: p.color }} />)}
                      </div>
                      <span className="pointer-events-none absolute -top-8 right-1/2 z-10 hidden w-max max-w-40 translate-x-1/2 rounded bg-fg px-2 py-1 text-xs text-bg group-last:right-0 group-last:translate-x-0 group-hover:block group-focus:block">{dayLabel(k)}: {summary(t)}</span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-1.5 text-center text-[10px] text-muted">
            {dayKeys.map((k) => { const [y, m, d] = k.split("-").map(Number); return <span key={k} className="flex-1">{new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "narrow" })}</span>; })}
          </div>
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-brand-600">See the numbers</summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead><tr className="text-muted"><th className="py-1 font-medium">Day</th>{PARTS.map((p) => <th key={p.key} className="px-1 font-medium">{p.label}</th>)}</tr></thead>
                <tbody>{[...totals].reverse().map((t) => <tr key={t.day} className="border-t border-line"><td className="py-1.5"><Link href={`/app?day=${t.day}`} className="text-brand-600">{dayLabel(t.day)}</Link></td>{PARTS.map((p) => <td key={p.key} className="px-1 tabular-nums">{t[p.key]}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </details>
          <p className="mt-3 text-xs text-muted">Unmarked items for today don&apos;t lower your score. Past plans use your current profile.</p>
        </>
      )}
    </Card>
  );
}

export function BodyProgress({ records, dayKeys }: { records: Record<string, DayRecord>; dayKeys: string[] }) {
  const all = dayKeys.map((k) => records[k]).filter((r) => r !== undefined);
  const average = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const sleep = average(all.flatMap((r) => r.sleepHours ?? []));
  const mood = average(all.flatMap((r) => r.mood ?? []));
  const weights = all.flatMap((r) => r.weightKg ?? []);
  const minutes = all.flatMap((r) => Object.values(r.activities)).reduce((n, a) => n + a.minutes, 0);
  const change = weights.length > 1 ? +(weights[weights.length - 1] - weights[0]).toFixed(1) : null;
  const tiles: [string, string, string][] = [
    ["Average sleep", sleep === null ? "—" : `${+sleep.toFixed(1)} h`, ""],
    ["Average mood", mood === null ? "—" : MOODS[Math.round(mood) - 1], ""],
    ["Latest weight", weights.length ? `${weights[weights.length - 1]} kg` : "—", change === null ? "" : `${change > 0 ? "+" : ""}${change} kg in 14 days`],
    ["Extra activity", `${minutes} min`, ""],
  ];
  return (
    <div>
      <h2 className="mb-3 font-semibold">Body and mind · last 14 days</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(([l, v, sub]) => <Card key={l} className="!p-4"><div className="text-xs text-muted">{l}</div><div className="mt-1 text-xl font-semibold">{v}</div>{sub && <div className="text-xs text-muted">{sub}</div>}</Card>)}
      </div>
    </div>
  );
}
