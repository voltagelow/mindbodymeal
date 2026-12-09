"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { actions } from "@/lib/store";
import { demoState } from "@/lib/demo";
import { ALLERGENS, DIET_LABELS, DIETS, REGIONS, type Allergen, type Region } from "@/lib/foodPrefs";
import { tasteDeck, withSwipe, withoutSwipe, type TasteCard } from "@/lib/taste";
import { targets, targetWarnings } from "@/lib/nutrition";
import type { Activity, AvatarId, Diet, FoodPrefs, Gender, Goal, Macros, Profile, Supplement } from "@/lib/types";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { SwipeDeck } from "./SwipeDeck";
import { GhostBtn } from "./ui";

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
  /** null until the person answers: no allergies is [], never assumed. */
  allergies: Allergen[] | null;
  food?: FoodPrefs;
};

interface OnboardingProps {
  initialProfile?: Profile | null;
  isEditing?: boolean;
  allowDemoSkip?: boolean;
  onSave?: (profile: Profile) => Promise<void>;
  onCancel?: () => void;
}

const GOALS: Opt<Goal>[] = [
  { v: "lose", label: "Lose weight", sub: "A steady calorie deficit with filling dal, sabzi and protein." },
  { v: "gain", label: "Build muscle", sub: "A small surplus with more protein for training recovery." },
  { v: "maintain", label: "Maintain", sub: "Balanced daily energy, vitamins and minerals." },
];
const DIET_NOTES: Record<Diet, string> = {
  vegetarian: "No meat or eggs. Includes paneer, curd and dals.", eggetarian: "Vegetarian meals plus eggs for easy protein.",
  omnivore: "Chicken, fish and eggs alongside veg meals.", pescatarian: "Fish and eggs alongside veg meals, no meat.",
  vegan: "No animal foods at all, including milk and ghee.", jain: "Pure veg without onion, garlic or root vegetables.",
};
const DIET_OPTIONS: Opt<Diet>[] = DIETS.map((v) => ({ v, label: DIET_LABELS[v], sub: DIET_NOTES[v] }));
const ACTS: Opt<Activity>[] = [
  { v: "sedentary", label: "Mostly sitting", sub: "Desk work and little exercise." },
  { v: "light", label: "Lightly active", sub: "Walks, or 1–2 workouts a week." },
  { v: "moderate", label: "Active", sub: "Exercise 3–4 days a week." },
  { v: "active", label: "Very active", sub: "Daily training or physical work." },
];
const AVATARS: { id: AvatarId; icon: string; label: string }[] = [
  { id: "woman", icon: "👩", label: "Woman" },
  { id: "man", icon: "👨", label: "Man" },
  { id: "person", icon: "🧑", label: "Person" },
  { id: "fox", icon: "🦊", label: "Fox" },
  { id: "cat", icon: "🐈", label: "Cat" },
  { id: "panda", icon: "🐼", label: "Panda" },
  { id: "sun", icon: "☀️", label: "Sun" },
  { id: "leaf", icon: "🌿", label: "Leaf" },
  { id: "moon", icon: "🌙", label: "Moon" },
  { id: "mountain", icon: "⛰️", label: "Mountain" },
  { id: "wave", icon: "🌊", label: "Wave" },
];
const MACRO_FIELDS: { key: MacroKey; label: string; unit: string; min: number; max: number }[] = [
  { key: "kcal", label: "Calories", unit: "kcal", min: 1000, max: 5000 },
  { key: "protein", label: "Protein", unit: "g", min: 0, max: 400 },
  { key: "carbs", label: "Carbs", unit: "g", min: 0, max: 800 },
  { key: "fat", label: "Fat", unit: "g", min: 0, max: 300 },
];

function draftFromProfile(profile?: Profile | null, linkDiet: Diet | null = null): ProfileDraft {
  return {
    name: profile?.name ?? "",
    sex: profile?.sex ?? null,
    age: profile ? String(profile.age) : "",
    heightCm: profile ? String(profile.heightCm) : "",
    weightKg: profile ? String(profile.weightKg) : "",
    goal: profile?.goal ?? null,
    diet: profile?.diet ?? linkDiet,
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
    allergies: profile?.food ? (profile.food.allergies as Allergen[]) : null,
    food: profile?.food,
  };
}

export function Onboarding({ initialProfile, isEditing = false, allowDemoSkip = true, onSave, onCancel }: OnboardingProps) {
  const [step, setStep] = useState(0);
  // The landing page can pass a diet the person tapped, as /app?diet=vegetarian.
  const fromLink = useSearchParams().get("diet");
  const [p, setP] = useState(() => draftFromProfile(initialProfile, fromLink && fromLink in DIET_LABELS ? (fromLink as Diet) : null));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const up = (patch: Partial<ProfileDraft>) => setP((x) => ({ ...x, ...patch }));
  const profile = toProfile(p);
  const suggested = profile ? targets({ ...profile, targetOverrides: undefined }) : null;
  const currentTargets = suggested ? { ...suggested, ...profile?.targetOverrides } : null;
  const validTargets = isValidTargets(p.targetInputs);

  const [editNumbers, setEditNumbers] = useState(!!initialProfile?.targetOverrides);
  const chip = (on: boolean) => `inline-flex min-h-10 items-center gap-1 rounded-full px-4 py-2 text-[13px] font-medium ${on ? "bg-brand-100 text-brand-700" : "border border-line bg-card text-muted hover:bg-soft"}`;
  const food: FoodPrefs = { avoid: [], regions: [], unavailable: [], ...p.food, allergies: p.allergies ?? [] };
  const who = p.diet ? { diet: p.diet, food } : null;
  // The deck depends only on what the person can eat, so it stays the same while they swipe.
  const deckKey = who ? `${who.diet}|${food.allergies.join(",")}|${food.regions.join(",")}` : "";
  const cards = useMemo<TasteCard[]>(() => {
    if (!deckKey) return [];
    const [diet, allergies, regions] = deckKey.split("|");
    const list = (x: string) => (x ? x.split(",") : []);
    return tasteDeck({ diet: diet as Diet, food: { allergies: list(allergies), avoid: [], regions: list(regions), unavailable: [] } }, "female");
  }, [deckKey]);
  const swiped = (p.food?.liked?.length ?? 0) + (p.food?.skipped?.length ?? 0);
  const avatars = (
    <fieldset>
      <legend className="mb-2 text-[15px] font-semibold">Avatar</legend>
      <div className="flex flex-wrap gap-2">
        {AVATARS.map((avatar) => (
          <button key={avatar.id} type="button" aria-label={avatar.label} aria-pressed={p.avatarId === avatar.id} onClick={() => up({ avatarId: avatar.id })}
            className={`flex h-12 w-12 items-center justify-center rounded-full border text-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${p.avatarId === avatar.id ? "border-2 border-brand-600 bg-brand-100" : "border-line"}`}>
            {avatar.icon}
          </button>
        ))}
      </div>
    </fieldset>
  );
  const chipGroup = (label: string, hint: string, body: React.ReactNode, note?: string) => (
    <fieldset className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <legend className="text-[15px] font-semibold">{label}</legend>
        <span className="text-[13px] text-muted">{hint}</span>
      </div>
      <div className="flex flex-wrap gap-2">{body}</div>
      {note && <p className="text-[13px] text-muted">{note}</p>}
    </fieldset>
  );

  // Four short steps, then the plan. Supplements, work hours and the avatar can be set later in Profile.
  const steps = [
    { name: "Dietary preferences", title: "What does your kitchen look like?", lead: "Pick your eating style so every meal we suggest fits your daily routine.",
      next: "Next: Your goal", valid: p.diet !== null && p.allergies !== null, body: (
      <>
        <section className="flex flex-col gap-2" aria-labelledby="diet-label">
          <h2 id="diet-label" className="font-sans text-[15px] font-semibold tracking-normal">Main eating style</h2>
          <Choices opts={DIET_OPTIONS} value={p.diet} onPick={(diet) => up({ diet })} cols label="Main eating style" />
        </section>
        {chipGroup("Regional dishes you enjoy", "Optional", (Object.keys(REGIONS) as Region[]).map((r) => {
          const on = food.regions.includes(r);
          return <button key={r} type="button" aria-pressed={on} className={chip(on)}
            onClick={() => up({ food: { ...food, regions: on ? food.regions.filter((x) => x !== r) : [...food.regions, r] } })}>{on && <Icon name="check" className="h-4 w-4" />}{REGIONS[r]}</button>;
        }), "We still mix in dishes from everywhere.")}
        {chipGroup("Any food allergies?", "Pick one or more", <>
          <button type="button" aria-pressed={p.allergies?.length === 0} onClick={() => up({ allergies: [] })} className={chip(p.allergies?.length === 0)}>{p.allergies?.length === 0 && <Icon name="check" className="h-4 w-4" />}No allergies</button>
          {(Object.keys(ALLERGENS) as Allergen[]).map((a) => {
            const on = !!p.allergies?.includes(a);
            return <button key={a} type="button" aria-pressed={on} onClick={() => up({ allergies: on ? p.allergies!.filter((x) => x !== a) : [...(p.allergies ?? []), a] })} className={chip(on)}>{on && <Icon name="check" className="h-4 w-4" />}{ALLERGENS[a]}</button>;
          })}
        </>, "We leave out meals known to contain these. Our allergy labels haven't been checked by a dietitian, so always check labels too.")}
      </>
    ) },
    { name: "Your goal", title: "What are you aiming for?", lead: "We'll size your daily calories, protein and meal portions around this goal.",
      next: "Next: Dishes you like", valid: p.name.trim().length > 0 && p.goal !== null, body: (
      <>
        <label htmlFor="onboarding-name" className="flex flex-col gap-1">
          <span className="text-[15px] font-semibold">What should we call you?</span>
          <input id="onboarding-name" autoFocus required maxLength={50} value={p.name} onChange={(e) => up({ name: e.target.value })} placeholder="Your first name"
            className="w-full rounded-2xl border border-line bg-soft px-4 py-3 text-base outline-none focus:border-brand-600" />
        </label>
        <section className="flex flex-col gap-2" aria-labelledby="goal-label">
          <h2 id="goal-label" className="font-sans text-[15px] font-semibold tracking-normal">Main goal</h2>
          <Choices opts={GOALS} value={p.goal} onPick={(goal) => up({ goal })} cols label="Main goal" />
        </section>
        {isEditing && avatars}
      </>
    ) },
    { name: "Dishes you like", title: "Swipe right on meals you'd love", lead: "Drag each card right to add it to your favourites or left to skip, or use the buttons. Favourites come up more often in your plan.",
      next: swiped ? "Next: Body & activity" : "Skip for now", valid: true, body: who ? (
      <SwipeDeck key={deckKey} cards={cards}
        onSwipe={(card, liked) => setP((x) => ({ ...x, food: withSwipe({ avoid: [], regions: [], unavailable: [], ...x.food, allergies: x.allergies ?? [] }, card.mealId, liked) }))}
        onUndo={(card) => setP((x) => ({ ...x, food: x.food && withoutSwipe(x.food, card.mealId) }))}
        done={(liked) => (
          <div className="flex min-h-[290px] w-full flex-col items-center justify-center gap-4 rounded-3xl border border-line bg-card p-8 text-center shadow-float">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700"><Icon name="checkCircle" className="h-7 w-7" /></span>
            <h2 className="text-2xl font-semibold">Your taste profile is ready</h2>
            <p className="max-w-sm text-[15px] text-muted">You picked {liked.length} {liked.length === 1 ? "favourite" : "favourites"}. We&apos;ll build your daily plan around {liked.length === 1 ? "it" : "them"}.</p>
          </div>
        )} />
    ) : <p className="text-[15px] text-muted">Pick your eating style first, so we only show meals you eat.</p> },
    { name: "Body & activity", title: "A few quick numbers", lead: "Used only to work out your daily calorie and protein targets. Never shared.",
      next: isEditing ? "Save changes" : "See my meal plan", valid: isValidDetails(p) && p.activity !== null && !!currentTargets && validTargets, body: (
      <>
        <section className="grid grid-cols-3 gap-3" aria-label="Body measurements">
          <Num id="onboarding-age" label="Age" unit="years" value={p.age} min={18} max={120} step={1} onChange={(age) => up({ age })} />
          <Num id="onboarding-height" label="Height" unit="cm" value={p.heightCm} min={100} max={250} step={0.1} onChange={(heightCm) => up({ heightCm })} />
          <Num id="onboarding-weight" label="Weight" unit="kg" value={p.weightKg} min={30} max={350} step={0.1} onChange={(weightKg) => up({ weightKg })} />
        </section>
        {p.age !== "" && Number(p.age) < 18 && <p role="alert" className="-mt-4 text-sm text-red-700">Personalized nutrition targets are available for adults 18 and over.</p>}
        {chipGroup("Sex", "For the calorie estimate", (["female", "male"] as const).map((sex) => (
          <button key={sex} type="button" aria-pressed={p.sex === sex} onClick={() => up({ sex })} className={chip(p.sex === sex)}>{p.sex === sex && <Icon name="check" className="h-4 w-4" />}{sex === "male" ? "Male" : "Female"}</button>
        )), "Only used to estimate how many calories you burn.")}
        <section className="flex flex-col gap-2" aria-labelledby="activity-label">
          <h2 id="activity-label" className="font-sans text-[15px] font-semibold tracking-normal">How active is your typical week?</h2>
          <Choices opts={ACTS} value={p.activity} onPick={(activity) => up({ activity })} cols label="How active is your typical week?" />
        </section>
        {currentTargets && (
          <section className="rounded-2xl bg-soft p-4" aria-label="Your daily targets">
            {!editNumbers ? (
              <>
                <p className="text-[13px] font-medium text-muted">Your daily targets</p>
                <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{currentTargets.kcal.toLocaleString()} <span className="font-sans text-base font-normal text-muted">kcal a day</span></p>
                <p className="mt-1 tabular-nums"><strong>{currentTargets.protein} g</strong> protein · {currentTargets.carbs} g carbs · {currentTargets.fat} g fat</p>
                <button type="button" onClick={() => setEditNumbers(true)} className="mt-2 text-[15px] font-semibold text-brand-600">Change numbers</button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {MACRO_FIELDS.map(({ key, label, unit, min, max }) => (
                  <label key={key} className="rounded-xl bg-card p-3">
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
            {editNumbers && Object.values(p.targetInputs).some(Boolean) && (
              <button type="button" onClick={() => up({ targetInputs: { kcal: "", protein: "", carbs: "", fat: "" } })}
                className="mt-3 text-sm font-medium text-brand-600 hover:text-brand-700">Use suggested targets</button>
            )}
            <p className="mt-3 text-xs text-muted">Worked out from your details with the Mifflin-St Jeor equation. A starting point, not medical advice. You can change them any time in My Plan.</p>
            {profile && targetWarnings(profile).map((w) => <p key={w} role="alert" className="mt-3 rounded-xl border border-protein p-3 text-sm">{w}</p>)}
            {!validTargets && <p role="alert" className="mt-2 text-sm text-red-700">Check targets: calories 1,000–5,000; protein 0–400 g; carbs 0–800 g; fat 0–300 g.</p>}
          </section>
        )}
      </>
    ) },
  ];
  const s = steps[step];
  const last = step === steps.length - 1;
  const percent = Math.round(((step + 1) / steps.length) * 100);
  const back = () => { setError(""); setStep(step - 1); };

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

  return (
    <div className="flex min-h-screen w-full flex-1 flex-col">
      <header className="w-full border-b border-line">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4 md:px-8">
          <div className="flex items-center gap-4">
            {step > 0 && (
              <>
                <button type="button" onClick={back} className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-[15px] font-semibold text-muted hover:text-fg">
                  <Icon name="arrowLeft" className="h-4 w-4" /> Back
                </button>
                <span aria-hidden className="h-5 w-px bg-line" />
              </>
            )}
            <Logo small />
          </div>
          <span className="hidden text-[13px] text-muted sm:block">{isEditing ? "Editing your profile" : "No account needed · Saved on this device"}</span>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-8 md:px-8 md:py-16">
        <div className="flex w-full max-w-2xl flex-col gap-6 md:gap-8">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-4 text-[13px] font-medium">
              <span className="text-brand-600">Step {step + 1} of {steps.length} · {s.name}</span>
              <span className="text-muted tabular-nums">{percent}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={`Step ${step + 1} of ${steps.length}`}>
              <div className="h-full rounded-full bg-brand-600 transition-[width] duration-200" style={{ width: `${percent}%` }} />
            </div>
          </div>

          <article className="flex flex-col gap-8 rounded-3xl border border-line bg-card p-5 shadow-float sm:p-8">
            <header className="flex flex-col gap-1">
              <h1 className="text-balance text-[28px] font-bold leading-[34px] md:text-[40px] md:leading-[46px]">{s.title}</h1>
              <p className="text-pretty text-base leading-7 text-muted md:text-lg">{s.lead}</p>
            </header>
            {s.body}
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
              {isEditing && onCancel ? <GhostBtn onClick={onCancel}>Cancel</GhostBtn>
                : step > 0 ? <button type="button" onClick={back} className="px-2 py-2 text-[15px] font-semibold text-muted hover:text-fg">Previous step</button>
                  : allowDemoSkip
                    ? <button onClick={() => actions.startDemo(demoState())} className="text-[13px] text-muted underline underline-offset-4 hover:text-fg">Skip, use demo data</button>
                    : <span className="text-[13px] text-muted">You can change any of this later.</span>}
              <button type="button" disabled={!s.valid || saving} onClick={() => (last ? void save() : (setError(""), setStep(step + 1)))}
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-600 px-8 text-[15px] font-semibold text-on-brand hover:bg-brand-700 disabled:opacity-40">
                {saving ? "Saving…" : s.next} {!saving && <Icon name="arrowRight" className="h-4 w-4" />}
              </button>
            </footer>
          </article>
        </div>
      </main>
    </div>
  );
}

function Choices<T extends string>({ opts, value, onPick, cols, label }: { opts: Opt<T>[]; value: T | null; onPick: (v: T) => void; cols?: boolean; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cols ? "grid gap-3 sm:grid-cols-2" : "flex flex-col gap-3"}>
      {opts.map((o) => {
        const on = value === o.v;
        return (
          <button key={o.v} type="button" role="radio" aria-checked={on} onClick={() => onPick(o.v)}
            className={`flex h-full w-full flex-col gap-1 rounded-2xl p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${on ? "border-2 border-brand-600 bg-brand-100" : "border border-line bg-soft hover:bg-brand-50"}`}>
            <span className="flex items-start justify-between gap-2">
              <span className="text-base font-semibold">{o.label}</span>
              <span aria-hidden className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${on ? "bg-brand-600 text-on-brand" : "border border-line bg-card text-transparent"}`}><Icon name="check" className="h-4 w-4" /></span>
            </span>
            {o.sub && <span className={`text-[13px] ${on ? "text-brand-700" : "text-muted"}`}>{o.sub}</span>}
          </button>
        );
      })}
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
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[13px] font-medium">{label} ({unit})</label>
      <input id={id} type="number" inputMode="decimal" required min={min} max={max} step={step} value={value} onChange={(e) => onChange(e.target.value)}
        aria-describedby={`${id}-hint`}
        className="w-full min-w-0 rounded-2xl border border-line bg-soft px-3 py-3 text-base font-semibold tabular-nums outline-none focus:border-brand-600" />
      <p id={`${id}-hint`} className="text-[11px] text-muted">{min}–{max}</p>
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
    // Diet and allergies answered here, so meals can be planned straight away.
    ...(p.allergies ? { food: { avoid: [], regions: [], unavailable: [], ...p.food, allergies: p.allergies } } : {}),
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
