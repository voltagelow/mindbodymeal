"use client";
import { useState } from "react";
import { actions } from "@/lib/store";
import { demoState } from "@/lib/demo";
import { targets } from "@/lib/nutrition";
import type { Activity, Diet, Goal, Profile } from "@/lib/types";
import { Logo } from "./Logo";
import { Btn, Card, GhostBtn } from "./ui";

type Opt<T> = { v: T; label: string; sub?: string };
const GOALS: Opt<Goal>[] = [
  { v: "lose", label: "Lose weight", sub: "Gentle calorie deficit" },
  { v: "maintain", label: "Maintain", sub: "Eat for energy & health" },
  { v: "gain", label: "Build muscle", sub: "Small surplus, high protein" },
];
const DIETS: Opt<Diet>[] = [
  { v: "omnivore", label: "Everything" }, { v: "vegetarian", label: "Vegetarian" },
  { v: "vegan", label: "Vegan" }, { v: "pescatarian", label: "Pescatarian" },
];
const ACTS: Opt<Activity>[] = [
  { v: "sedentary", label: "Mostly sitting", sub: "Desk job, little exercise" },
  { v: "light", label: "Lightly active", sub: "Walks, 1–2 workouts/week" },
  { v: "moderate", label: "Active", sub: "3–4 workouts/week" },
  { v: "active", label: "Very active", sub: "Daily training or physical job" },
];

export function Onboarding() {
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({ name: "", sex: "female", age: 30, heightCm: 168, weightKg: 68, goal: "lose", diet: "omnivore", activity: "light" });
  const up = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));
  const t = targets(p);

  const steps = [
    { title: "What should we call you?", valid: p.name.trim().length > 0, body: (
      <input autoFocus value={p.name} onChange={(e) => up({ name: e.target.value })} placeholder="Your first name"
        className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-lg outline-none focus:border-brand-500" />
    ) },
    { title: "What's your main goal?", valid: true, body: <Choices opts={GOALS} value={p.goal} onPick={(goal) => up({ goal })} /> },
    { title: "A few details", valid: p.age > 12 && p.heightCm > 100 && p.weightKg > 30, body: (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(["female", "male"] as const).map((s) => (
            <button key={s} onClick={() => up({ sex: s })}
              className={`rounded-xl border px-4 py-3 capitalize ${p.sex === s ? "border-brand-500 bg-brand-50 dark:bg-brand-700/20" : "border-line"}`}>{s}</button>
          ))}
        </div>
        <Num label="Age" unit="years" value={p.age} onChange={(age) => up({ age })} />
        <Num label="Height" unit="cm" value={p.heightCm} onChange={(heightCm) => up({ heightCm })} />
        <Num label="Weight" unit="kg" value={p.weightKg} onChange={(weightKg) => up({ weightKg })} />
        <p className="text-xs text-muted">Used only to estimate your energy needs. Stored on this device only.</p>
      </div>
    ) },
    { title: "How active are you?", valid: true, body: <Choices opts={ACTS} value={p.activity} onPick={(activity) => up({ activity })} /> },
    { title: "Any diet preference?", valid: true, body: <Choices opts={DIETS} value={p.diet} onPick={(diet) => up({ diet })} cols /> },
    { title: `Your daily targets, ${p.name || "friend"}`, valid: true, body: (
      <div className="grid grid-cols-2 gap-3">
        {[["Calories", `${t.kcal}`, "kcal"], ["Protein", `${t.protein}`, "g"], ["Carbs", `${t.carbs}`, "g"], ["Fat", `${t.fat}`, "g"]].map(([l, v, u]) => (
          <div key={l} className="rounded-xl bg-bg p-4">
            <div className="text-xs text-muted">{l}</div>
            <div className="text-2xl font-semibold tabular-nums">{v}<span className="ml-1 text-sm font-normal text-muted">{u}</span></div>
          </div>
        ))}
        <p className="col-span-2 text-xs text-muted">Based on the Mifflin-St Jeor equation. You can change these later by redoing setup.</p>
      </div>
    ) },
  ];
  const s = steps[step];
  const last = step === steps.length - 1;

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
      <Logo />
      <div className="mt-8 flex gap-1.5" aria-label={`Step ${step + 1} of ${steps.length}`}>
        {steps.map((_, i) => <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-brand-500" : "bg-line"}`} />)}
      </div>
      <Card className="mt-6">
        <h1 className="mb-5 text-xl font-semibold">{s.title}</h1>
        {s.body}
      </Card>
      <div className="mt-6 flex items-center justify-between">
        {step > 0 ? <GhostBtn onClick={() => setStep(step - 1)}>Back</GhostBtn>
          : <button onClick={() => actions.replace(demoState())} className="text-sm text-muted underline underline-offset-4 hover:text-fg">Skip, use demo data</button>}
        <Btn disabled={!s.valid} onClick={() => (last ? actions.setProfile({ ...p, name: p.name.trim() }) : setStep(step + 1))}>
          {last ? "Start tracking" : "Continue"}
        </Btn>
      </div>
    </div>
  );
}

function Choices<T extends string>({ opts, value, onPick, cols }: { opts: Opt<T>[]; value: T; onPick: (v: T) => void; cols?: boolean }) {
  return (
    <div className={cols ? "grid grid-cols-2 gap-2" : "space-y-2"}>
      {opts.map((o) => (
        <button key={o.v} onClick={() => onPick(o.v)}
          className={`block w-full rounded-xl border px-4 py-3 text-left ${value === o.v ? "border-brand-500 bg-brand-50 dark:bg-brand-700/20" : "border-line hover:border-brand-400"}`}>
          <div className="font-medium">{o.label}</div>
          {o.sub && <div className="text-sm text-muted">{o.sub}</div>}
        </button>
      ))}
    </div>
  );
}

function Num({ label, unit, value, onChange }: { label: string; unit: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="flex items-center justify-between gap-4">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <input type="number" inputMode="decimal" value={value || ""} onChange={(e) => onChange(Number(e.target.value))}
          className="w-24 rounded-xl border border-line bg-bg px-3 py-2 text-right tabular-nums outline-none focus:border-brand-500" />
        <span className="w-10 text-sm text-muted">{unit}</span>
      </span>
    </label>
  );
}
