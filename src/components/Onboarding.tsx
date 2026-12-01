"use client";
import { useState } from "react";
import { actions } from "@/lib/store";
import { demoState } from "@/lib/demo";
import { targets } from "@/lib/nutrition";
import type { Activity, Diet, Goal, Profile } from "@/lib/types";
import { Logo } from "./Logo";
import { Btn, Card, GhostBtn } from "./ui";

type Opt<T> = { v: T; label: string; sub?: string };
type ProfileDraft = Pick<Profile, "name"> & {
  sex: Profile["sex"] | null;
  age: string;
  heightCm: string;
  weightKg: string;
  goal: Profile["goal"] | null;
  diet: Profile["diet"] | null;
  activity: Profile["activity"] | null;
};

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
  const [p, setP] = useState<ProfileDraft>({
    name: "", sex: null, age: "", heightCm: "", weightKg: "", goal: null, diet: null, activity: null,
  });
  const up = (patch: Partial<ProfileDraft>) => setP((x) => ({ ...x, ...patch }));
  const profile = toProfile(p);
  const t = profile ? targets(profile) : null;

  const steps = [
    { title: "What should we call you?", valid: p.name.trim().length > 0, body: (
      <label htmlFor="onboarding-name" className="block">
        <span className="sr-only">Your first name</span>
        <input id="onboarding-name" autoFocus required maxLength={50} value={p.name} onChange={(e) => up({ name: e.target.value })} placeholder="Your first name"
        className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-lg outline-none focus:border-brand-500" />
      </label>
    ) },
    { title: "What's your main goal?", valid: p.goal !== null, body: <Choices opts={GOALS} value={p.goal} onPick={(goal) => up({ goal })} /> },
    { title: "A few details", valid: isValidDetails(p), body: (
      <div className="space-y-4">
        <div role="group" aria-label="Sex used to estimate energy needs" className="grid grid-cols-2 gap-2">
          {(["female", "male"] as const).map((sex) => (
            <button key={sex} type="button" aria-pressed={p.sex === sex} onClick={() => up({ sex })}
              className={`rounded-xl border px-4 py-3 capitalize focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${p.sex === sex ? "border-brand-500 bg-brand-50 dark:bg-brand-700/20" : "border-line"}`}>{sex}</button>
          ))}
        </div>
        <Num id="onboarding-age" label="Age" unit="years" value={p.age} min={13} max={120} step={1} onChange={(age) => up({ age })} />
        <Num id="onboarding-height" label="Height" unit="cm" value={p.heightCm} min={100} max={250} step={0.1} onChange={(heightCm) => up({ heightCm })} />
        <Num id="onboarding-weight" label="Weight" unit="kg" value={p.weightKg} min={30} max={350} step={0.1} onChange={(weightKg) => up({ weightKg })} />
        <p className="text-xs text-muted">Enter your details to calculate an estimate. Used only for energy needs and stored on this device.</p>
      </div>
    ) },
    { title: "How active are you?", valid: p.activity !== null, body: <Choices opts={ACTS} value={p.activity} onPick={(activity) => up({ activity })} /> },
    { title: "Any diet preference?", valid: p.diet !== null, body: <Choices opts={DIETS} value={p.diet} onPick={(diet) => up({ diet })} cols /> },
    { title: `Your daily targets, ${p.name || "friend"}`, valid: profile !== null, body: (
      <div className="grid grid-cols-2 gap-3">
        {t && [["Calories", `${t.kcal}`, "kcal"], ["Protein", `${t.protein}`, "g"], ["Carbs", `${t.carbs}`, "g"], ["Fat", `${t.fat}`, "g"]].map(([l, v, u]) => (
          <div key={l} className="rounded-xl bg-bg p-4">
            <div className="text-xs text-muted">{l}</div>
            <div className="text-2xl font-semibold tabular-nums">{v}<span className="ml-1 text-sm font-normal text-muted">{u}</span></div>
          </div>
        ))}
        <p className="col-span-2 text-xs text-muted">Estimates based on the Mifflin-St Jeor equation. They are a starting point, not medical advice.</p>
      </div>
    ) },
  ];
  const s = steps[step];
  const last = step === steps.length - 1;

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
      <Logo />
      <div className="mt-8 flex gap-1.5" role="group" aria-label={`Step ${step + 1} of ${steps.length}`}>
        {steps.map((_, i) => <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-brand-500" : "bg-line"}`} />)}
      </div>
      <Card className="mt-6">
        <h1 className="mb-5 text-xl font-semibold">{s.title}</h1>
        {s.body}
      </Card>
      <div className="mt-6 flex items-center justify-between">
        {step > 0 ? <GhostBtn onClick={() => setStep(step - 1)}>Back</GhostBtn>
          : <button onClick={() => actions.replace(demoState())} className="text-sm text-muted underline underline-offset-4 hover:text-fg">Skip, use demo data</button>}
        <Btn disabled={!s.valid} onClick={() => (last && profile ? actions.setProfile({ ...profile, name: p.name.trim() }) : setStep(step + 1))}>
          {last ? "Start tracking" : "Continue"}
        </Btn>
      </div>
    </div>
  );
}

function Choices<T extends string>({ opts, value, onPick, cols }: { opts: Opt<T>[]; value: T | null; onPick: (v: T) => void; cols?: boolean }) {
  return (
    <div className={cols ? "grid grid-cols-2 gap-2" : "space-y-2"}>
      {opts.map((o) => (
        <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onPick(o.v)}
          className={`block w-full rounded-xl border px-4 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${value === o.v ? "border-brand-500 bg-brand-50 dark:bg-brand-700/20" : "border-line hover:border-brand-400"}`}>
          <div className="font-medium">{o.label}</div>
          {o.sub && <div className="text-sm text-muted">{o.sub}</div>}
        </button>
      ))}
    </div>
  );
}

function Num({ id, label, unit, value, min, max, step, onChange }: {
  id: string;
  label: string;
  unit: string;
  value: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="flex items-center justify-between gap-4">
        <span>{label}</span>
        <span className="flex items-center gap-2">
          <input id={id} type="number" inputMode="decimal" required min={min} max={max} step={step} value={value} onChange={(e) => onChange(e.target.value)}
            aria-describedby={`${id}-hint`}
            className="w-24 rounded-xl border border-line bg-bg px-3 py-2 text-right tabular-nums outline-none focus:border-brand-500" />
          <span className="w-10 text-sm text-muted">{unit}</span>
        </span>
      </label>
      <p id={`${id}-hint`} className="mt-1 text-right text-xs text-muted">Between {min} and {max} {unit}</p>
    </div>
  );
}

function isValidDetails(p: ProfileDraft) {
  const age = Number(p.age);
  const heightCm = Number(p.heightCm);
  const weightKg = Number(p.weightKg);
  return p.sex !== null
    && p.age.trim() !== "" && Number.isFinite(age) && age >= 13 && age <= 120
    && p.heightCm.trim() !== "" && Number.isFinite(heightCm) && heightCm >= 100 && heightCm <= 250
    && p.weightKg.trim() !== "" && Number.isFinite(weightKg) && weightKg >= 30 && weightKg <= 350;
}

function toProfile(p: ProfileDraft): Profile | null {
  if (!p.name.trim() || !isValidDetails(p) || p.sex === null || p.goal === null || p.activity === null || p.diet === null) return null;
  return {
    name: p.name.trim(),
    sex: p.sex,
    age: Number(p.age),
    heightCm: Number(p.heightCm),
    weightKg: Number(p.weightKg),
    goal: p.goal,
    activity: p.activity,
    diet: p.diet,
  };
}
