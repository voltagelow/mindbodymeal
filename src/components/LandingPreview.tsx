"use client";
import { useState } from "react";
import { MEALS, sizeMeal } from "@/lib/meals";
import { parseMeal } from "@/lib/parse";
import { Icon } from "./Icon";

// An example day on the landing page. Numbers come from the app's own food data, worked out here in the browser.
const TARGET = { kcal: 1900, protein: 90, carbs: 230, fat: 60 };
const BREAKFAST = "2 moong dal chillas and chai";
const SAMPLES = ["2 rotis and dal tadka", "masala oats and 2 boiled eggs", "1 bowl poha with peanuts"];
const LUNCHES = ["paneer_bhurji-roti", "rajma-rice-salad", "palak_tofu-roti", "chole-roti-salad"];

const totals = (text: string) => parseMeal(text).reduce((t, i) => ({ kcal: t.kcal + (i.kcal ?? 0), protein: t.protein + (i.protein ?? 0), carbs: t.carbs + (i.carbs ?? 0), fat: t.fat + (i.fat ?? 0), items: t.items + 1 }), { kcal: 0, protein: 0, carbs: 0, fat: 0, items: 0 });
const lunchOf = (i: number) => {
  const meal = MEALS.find((m) => m.id === LUNCHES[i % LUNCHES.length]) ?? MEALS[0];
  return sizeMeal(meal, 600);
};

export function LandingPreview() {
  const [said, setSaid] = useState(SAMPLES[0]);
  const [lunch, setLunch] = useState(0);
  const breakfast = totals(BREAKFAST), logged = totals(said);
  const eaten = { kcal: Math.round(breakfast.kcal + logged.kcal), protein: Math.round(breakfast.protein + logged.protein), carbs: breakfast.carbs + logged.carbs, fat: breakfast.fat + logged.fat };
  const share = (n: number, of: number) => Math.min(Math.round((n / of) * 100), 100);
  const macros = [
    { label: "Protein", pct: share(eaten.protein, TARGET.protein), bar: "bg-brand-600" },
    { label: "Carbs", pct: share(eaten.carbs, TARGET.carbs), bar: "bg-secondary" },
    { label: "Fat", pct: share(eaten.fat, TARGET.fat), bar: "bg-tertiary" },
  ];
  const planned = lunchOf(lunch);
  const r = 32, c = 2 * Math.PI * r, pct = Math.min(eaten.kcal / TARGET.kcal, 1);

  return (
    <article className="flex w-full max-w-lg flex-col gap-4 rounded-3xl border border-line bg-card p-5 shadow-float sm:p-6" aria-label="Example of a day in the app">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="font-display text-xl font-semibold">Today</span>
          <span className="rounded-full bg-soft px-2 py-0.5 text-[11px] font-medium text-muted">Example day</span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2 py-1 text-[13px] font-medium text-brand-700">
          <Icon name="shield" className="h-4 w-4" /> Vitamins checked
        </span>
      </header>

      <div className="flex items-center gap-4 rounded-2xl bg-soft p-4">
        <svg viewBox="0 0 80 80" className="h-20 w-20 shrink-0 -rotate-90" aria-hidden>
          <circle cx="40" cy="40" r={r} fill="none" stroke="var(--line)" strokeWidth="8" />
          <circle cx="40" cy="40" r={r} fill="none" stroke="var(--brand-600)" strokeWidth="8" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: "stroke-dashoffset .24s cubic-bezier(.2,0,0,1)" }} />
        </svg>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p><span className="font-display text-2xl font-semibold tabular-nums">{eaten.kcal.toLocaleString("en-IN")}</span> <span className="text-[13px] text-muted tabular-nums">of {TARGET.kcal.toLocaleString("en-IN")} kcal</span></p>
          {macros.map((m) => (
            <div key={m.label}>
              <div className="flex justify-between text-[13px] font-medium"><span>{m.label}</span><span className="text-muted tabular-nums">{m.pct}%</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                <div className={`h-full rounded-full ${m.bar}`} style={{ width: `${m.pct}%`, transition: "width .24s cubic-bezier(.2,0,0,1)" }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-soft p-4">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-brand-600">Planned lunch</span>
          <h3 className="text-base font-semibold">{planned.title}</h3>
          <p className="text-[13px] text-muted tabular-nums">{planned.kcal} kcal · {planned.protein} g protein</p>
        </div>
        <button type="button" onClick={() => setLunch((i) => i + 1)}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-line bg-card px-4 text-[13px] font-medium hover:bg-soft">
          <Icon name="swap" className="h-4 w-4" /> Swap
        </button>
      </div>

      <div className="flex flex-col gap-2 rounded-2xl bg-soft p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-muted">You said</span>
            <p className="font-medium" aria-live="polite">“{said}”</p>
          </div>
          <button type="button" aria-label="Try another example" onClick={() => setSaid((s) => SAMPLES[(SAMPLES.indexOf(s) + 1) % SAMPLES.length])}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-on-brand hover:bg-brand-700">
            <Icon name="mic" />
          </button>
        </div>
        <div className="flex justify-between text-[13px] font-medium tabular-nums">
          <span className="text-muted">{logged.items} {logged.items === 1 ? "item" : "items"}</span>
          <span className="text-brand-600">+{Math.round(logged.kcal)} kcal logged ✓</span>
        </div>
        <div className="flex flex-col gap-1 border-t border-line pt-2">
          <span className="text-[11px] font-medium text-muted">Tap a meal to try logging it:</span>
          <div className="flex flex-wrap gap-1">
            {SAMPLES.map((s) => (
              <button key={s} type="button" aria-pressed={s === said} onClick={() => setSaid(s)}
                className={`rounded-full border px-3 py-2 text-[13px] font-medium ${s === said ? "border-transparent bg-brand-100 text-brand-700" : "border-line bg-card hover:bg-brand-50"}`}>
                “{s}”
              </button>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
