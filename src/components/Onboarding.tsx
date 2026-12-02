"use client";
import { useState } from "react";
import { actions } from "@/lib/store";
import { demoState } from "@/lib/demo";
import { targets } from "@/lib/nutrition";
import type { Activity, AvatarId, Diet, Gender, Goal, Macros, Profile, Supplement, SupplementTiming } from "@/lib/types";
import { Logo } from "./Logo";
import { Btn, Card, GhostBtn } from "./ui";

type Opt<T> = { v: T; label: string; sub?: string };
type MacroKey = keyof Macros;
type ProfileDraft = {
  name: string;
  sex: Profile["sex"] | null;
  age: string;
  heightCm: string;
  weightKg: string;
  goal: Goal | null;
  diet: Diet | null;
  activity: Activity | null;
  gender: Gender | null;
  avatarId: AvatarId;
  targetInputs: Record<MacroKey, string>;
  workStart: string;
  workEnd: string;
  supplements: Supplement[];
};

interface OnboardingProps {
  initialProfile?: Profile | null;
  isEditing?: boolean;
  allowDemoSkip?: boolean;
  onSave?: (profile: Profile) => Promise<void>;
  onCancel?: () => void;
}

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
const AVATARS: { id: AvatarId; icon: string; label: string }[] = [
  { id: "sun", icon: "☀️", label: "Sun" },
  { id: "leaf", icon: "🌿", label: "Leaf" },
  { id: "moon", icon: "🌙", label: "Moon" },
  { id: "mountain", icon: "⛰️", label: "Mountain" },
  { id: "wave", icon: "🌊", label: "Wave" },
];
const SUPPLEMENT_TIMES: Opt<SupplementTiming>[] = [
  { v: "morning", label: "Morning" },
  { v: "with-meal", label: "With a meal" },
  { v: "before-workout", label: "Before workout" },
  { v: "evening", label: "Evening" },
  { v: "unsure", label: "Not sure" },
];
const GENDER_OPTIONS: Opt<Gender>[] = [
  { v: "woman", label: "Woman" },
  { v: "man", label: "Man" },
  { v: "nonbinary", label: "Non-binary" },
  { v: "prefer-not-to-say", label: "Prefer not to say" },
];
const MACRO_FIELDS: { key: MacroKey; label: string; unit: string; min: number; max: number }[] = [
  { key: "kcal", label: "Calories", unit: "kcal", min: 1000, max: 5000 },
  { key: "protein", label: "Protein", unit: "g", min: 0, max: 400 },
  { key: "carbs", label: "Carbs", unit: "g", min: 0, max: 800 },
  { key: "fat", label: "Fat", unit: "g", min: 0, max: 300 },
];

function draftFromProfile(profile?: Profile | null): ProfileDraft {
  return {
    name: profile?.name ?? "",
    sex: profile?.sex ?? null,
    age: profile ? String(profile.age) : "",
    heightCm: profile ? String(profile.heightCm) : "",
    weightKg: profile ? String(profile.weightKg) : "",
    goal: profile?.goal ?? null,
    diet: profile?.diet ?? null,
    activity: profile?.activity ?? null,
    gender: profile?.gender ?? null,
    avatarId: profile?.avatarId ?? "sun",
    targetInputs: {
      kcal: profile?.targetOverrides?.kcal === undefined ? "" : String(profile.targetOverrides.kcal),
      protein: profile?.targetOverrides?.protein === undefined ? "" : String(profile.targetOverrides.protein),
      carbs: profile?.targetOverrides?.carbs === undefined ? "" : String(profile.targetOverrides.carbs),
      fat: profile?.targetOverrides?.fat === undefined ? "" : String(profile.targetOverrides.fat),
    },
    workStart: profile?.workHours?.start ?? "",
    workEnd: profile?.workHours?.end ?? "",
    supplements: profile?.supplements ?? [],
  };
}

export function Onboarding({ initialProfile, isEditing = false, allowDemoSkip = true, onSave, onCancel }: OnboardingProps) {
  const [step, setStep] = useState(0);
  const [p, setP] = useState(() => draftFromProfile(initialProfile));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const up = (patch: Partial<ProfileDraft>) => setP((x) => ({ ...x, ...patch }));
  const profile = toProfile(p);
  const suggested = profile ? targets({ ...profile, targetOverrides: undefined }) : null;
  const currentTargets = suggested ? { ...suggested, ...profile?.targetOverrides } : null;
  const validTargets = isValidTargets(p.targetInputs);

  const steps = [
    { title: "What should we call you?", valid: p.name.trim().length > 0, body: (
      <div className="space-y-5">
        <label htmlFor="onboarding-name" className="block">
          <span className="sr-only">Your first name</span>
          <input id="onboarding-name" autoFocus required maxLength={50} value={p.name} onChange={(e) => up({ name: e.target.value })} placeholder="Your first name"
            className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-lg outline-none focus:border-brand-500" />
        </label>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Choose an avatar</legend>
          <div className="flex flex-wrap gap-2">
            {AVATARS.map((avatar) => (
              <button key={avatar.id} type="button" aria-label={avatar.label} aria-pressed={p.avatarId === avatar.id} onClick={() => up({ avatarId: avatar.id })}
                className={`flex h-12 w-12 items-center justify-center rounded-full border text-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${p.avatarId === avatar.id ? "border-brand-500 bg-brand-50 dark:bg-brand-700/20" : "border-line"}`}>
                {avatar.icon}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Preset avatars only. No photo is uploaded or stored.</p>
        </fieldset>
        <label className="block text-sm">Gender <span className="text-muted">(optional)</span>
          <select value={p.gender ?? ""} onChange={(e) => up({ gender: GENDER_OPTIONS.find((option) => option.v === e.target.value)?.v ?? null })}
            className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2">
            <option value="">Select an option</option>
            {GENDER_OPTIONS.map((option) => <option key={option.v} value={option.v}>{option.label}</option>)}
          </select>
          <span className="mt-1 block text-xs text-muted">This is not used to calculate targets.</span>
        </label>
      </div>
    ) },
    { title: "What's your main goal?", valid: p.goal !== null, body: <Choices opts={GOALS} value={p.goal} onPick={(goal) => up({ goal })} /> },
    { title: "A few details", valid: isValidDetails(p), body: (
      <div className="space-y-4">
        <div role="group" aria-label="Sex used for the calorie estimate" className="grid grid-cols-2 gap-2">
          {(["female", "male"] as const).map((sex) => (
            <button key={sex} type="button" aria-pressed={p.sex === sex} onClick={() => up({ sex })}
              className={`rounded-xl border px-4 py-3 capitalize focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${p.sex === sex ? "border-brand-500 bg-brand-50 dark:bg-brand-700/20" : "border-line"}`}>{sex}</button>
          ))}
        </div>
        <p className="-mt-2 text-xs text-muted">Used only to estimate energy needs. Your targets remain editable.</p>
        <Num id="onboarding-age" label="Age" unit="years" value={p.age} min={18} max={120} step={1} onChange={(age) => up({ age })} />
        {p.age !== "" && Number(p.age) < 18 && <p role="alert" className="text-sm text-red-700 dark:text-red-200">Personalized nutrition targets are available for adults 18 and over.</p>}
        <Num id="onboarding-height" label="Height" unit="cm" value={p.heightCm} min={100} max={250} step={0.1} onChange={(heightCm) => up({ heightCm })} />
        <Num id="onboarding-weight" label="Weight" unit="kg" value={p.weightKg} min={30} max={350} step={0.1} onChange={(weightKg) => up({ weightKg })} />
      </div>
    ) },
    { title: "Movement and food", valid: p.activity !== null && p.diet !== null, body: (
      <div className="space-y-5">
        <div><h2 className="mb-2 text-sm font-medium">How active are you?</h2><Choices opts={ACTS} value={p.activity} onPick={(activity) => up({ activity })} /></div>
        <div><h2 className="mb-2 text-sm font-medium">Any diet preference?</h2><Choices opts={DIETS} value={p.diet} onPick={(diet) => up({ diet })} cols /></div>
      </div>
    ) },
    { title: "Your routine (optional)", valid: isValidRoutine(p) && isValidSupplements(p.supplements), body: (
      <div className="space-y-5">
        <fieldset>
          <legend className="text-sm font-medium">Usual work or office hours</legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <label className="text-sm">Start
              <input type="time" value={p.workStart} onChange={(e) => up({ workStart: e.target.value })}
                className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" />
            </label>
            <label className="text-sm">End
              <input type="time" value={p.workEnd} onChange={(e) => up({ workEnd: e.target.value })}
                className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2" />
            </label>
          </div>
          <p className="mt-2 text-xs text-muted">Leave both blank if they don&apos;t apply. Saved for future meal-timing personalization.</p>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium">Supplements you already take</legend>
          <p className="mt-1 text-xs text-muted">Names and your usual timing only; no dosages or medical details.</p>
          <div className="mt-3 space-y-3">
            {p.supplements.map((supplement, index) => (
              <div key={index} className="rounded-xl border border-line p-3">
                <div className="flex gap-2">
                  <label className="flex-1 text-xs text-muted">Supplement name
                    <input maxLength={60} value={supplement.name} onChange={(e) => updateSupplement(index, { name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg" placeholder="e.g. Vitamin D" />
                  </label>
                  <button type="button" aria-label={`Remove supplement ${index + 1}`} onClick={() => up({ supplements: p.supplements.filter((_, i) => i !== index) })}
                    className="self-end rounded-lg px-2 py-2 text-sm text-muted hover:text-fg">Remove</button>
                </div>
                <label className="mt-3 block text-xs text-muted">Usual timing
                  <select value={supplement.timing} onChange={(e) => updateSupplement(index, { timing: e.target.value as SupplementTiming })}
                    className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg">
                    {SUPPLEMENT_TIMES.map((option) => <option key={option.v} value={option.v}>{option.label}</option>)}
                  </select>
                </label>
              </div>
            ))}
          </div>
          {p.supplements.length < 10 && <button type="button" onClick={() => up({ supplements: [...p.supplements, { name: "", timing: "unsure" }] })}
            className="mt-3 text-sm font-medium text-brand-600 hover:text-brand-700">+ Add a supplement</button>}
        </fieldset>
      </div>
    ) },
    { title: `Your daily targets, ${p.name || "friend"}`, valid: !!currentTargets && validTargets, body: (
      <div>
        {currentTargets && (
          <div className="grid grid-cols-2 gap-3">
            {MACRO_FIELDS.map(({ key, label, unit, min, max }) => (
              <label key={key} className="rounded-xl bg-bg p-3">
                <span className="text-xs text-muted">{label}</span>
                <span className="mt-1 flex items-center gap-1">
                  <input type="number" inputMode="decimal" min={min} max={max} step={key === "kcal" ? 10 : 1}
                    value={p.targetInputs[key] || String(currentTargets[key])}
                    onChange={(e) => up({ targetInputs: { ...p.targetInputs, [key]: e.target.value } })}
                    className="w-full min-w-0 bg-transparent text-xl font-semibold tabular-nums outline-none" aria-label={`${label} daily target`} />
                  <span className="text-xs text-muted">{unit}</span>
                </span>
              </label>
            ))}
          </div>
        )}
        {p.targetInputs && Object.values(p.targetInputs).some(Boolean) && (
          <button type="button" onClick={() => up({ targetInputs: { kcal: "", protein: "", carbs: "", fat: "" } })}
            className="mt-3 text-sm font-medium text-brand-600 hover:text-brand-700">Use suggested targets</button>
        )}
        <p className="mt-4 text-xs text-muted">Suggested using the Mifflin-St Jeor equation. A starting point, not medical advice. Adjust any value to suit your needs.</p>
        {!validTargets && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-200">Check targets: calories 1,000–5,000; protein 0–400 g; carbs 0–800 g; fat 0–300 g.</p>}
      </div>
    ) },
  ];
  const s = steps[step];
  const last = step === steps.length - 1;

  async function save() {
    if (!profile || !s.valid || saving) return;
    setSaving(true);
    setError("");
    try {
      if (onSave) await onSave({ ...profile, name: p.name.trim() });
      else actions.setProfile({ ...profile, name: p.name.trim() });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function updateSupplement(index: number, patch: Partial<Supplement>) {
    up({ supplements: p.supplements.map((supplement, i) => i === index ? { ...supplement, ...patch } : supplement) });
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
      <Logo />
      <div className="mt-8 flex gap-1.5" role="group" aria-label={`Step ${step + 1} of ${steps.length}`}>
        {steps.map((_, i) => <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-brand-500" : "bg-line"}`} />)}
      </div>
      <Card className="mt-6">
        <h1 className="mb-5 text-xl font-semibold">{s.title}</h1>
        {s.body}
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>}
      </Card>
      <div className="mt-6 flex items-center justify-between">
        {isEditing && onCancel ? <GhostBtn onClick={onCancel}>Cancel</GhostBtn>
          : step > 0 ? <GhostBtn onClick={() => { setError(""); setStep(step - 1); }}>Back</GhostBtn>
            : allowDemoSkip
              ? <button onClick={() => actions.replace(demoState())} className="text-sm text-muted underline underline-offset-4 hover:text-fg">Skip, use demo data</button>
              : <span />}
        <Btn disabled={!s.valid || saving} onClick={() => (last ? void save() : (setError(""), setStep(step + 1)))}>
          {saving ? "Saving…" : last ? (isEditing ? "Save changes" : "Create profile") : "Continue"}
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
    && p.age.trim() !== "" && Number.isInteger(age) && age >= 18 && age <= 120
    && p.heightCm.trim() !== "" && Number.isFinite(heightCm) && heightCm >= 100 && heightCm <= 250
    && p.weightKg.trim() !== "" && Number.isFinite(weightKg) && weightKg >= 30 && weightKg <= 350;
}

function isValidRoutine(p: ProfileDraft) {
  return (p.workStart === "" && p.workEnd === "")
    || (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(p.workStart) && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(p.workEnd));
}

function isValidSupplements(supplements: Supplement[]) {
  return supplements.length <= 10 && supplements.every((item) => item.name.trim().length > 0 && item.name.length <= 60);
}

function isValidTargets(inputs: Record<MacroKey, string>) {
  return MACRO_FIELDS.every(({ key, min, max }) => {
    const value = inputs[key];
    if (!value) return true;
    const n = Number(value);
    return Number.isFinite(n) && n >= min && n <= max;
  });
}

function toProfile(p: ProfileDraft): Profile | null {
  if (!p.name.trim() || !isValidDetails(p) || p.sex === null || p.goal === null || p.activity === null || p.diet === null
    || !isValidRoutine(p) || !isValidSupplements(p.supplements)) return null;

  const profile: Profile = {
    name: p.name.trim(),
    sex: p.sex,
    age: Number(p.age),
    heightCm: Number(p.heightCm),
    weightKg: Number(p.weightKg),
    goal: p.goal,
    activity: p.activity,
    diet: p.diet,
    avatarId: p.avatarId,
    ...(p.gender ? { gender: p.gender } : {}),
    ...(p.workStart && p.workEnd ? { workHours: { start: p.workStart, end: p.workEnd } } : {}),
    ...(p.supplements.length ? { supplements: p.supplements.map((item) => ({ ...item, name: item.name.trim() })) } : {}),
  };
  const suggested = targets(profile);
  const targetOverrides = Object.fromEntries(MACRO_FIELDS.flatMap(({ key, min, max }) => {
    const value = p.targetInputs[key];
    const target = Number(value);
    if (!value || !Number.isFinite(target) || target < min || target > max || target === suggested[key]) return [];
    return [[key, target]];
  })) as Partial<Macros>;
  return Object.keys(targetOverrides).length ? { ...profile, targetOverrides } : profile;
}
