"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { actions, useStore } from "@/lib/store";
import { allergyWarnings } from "@/lib/allergyCheck";
import { stepItem, stepOf } from "@/lib/portions";
import { dishFood, syncMyFoods } from "@/lib/meals";
import { aiNotice } from "@/lib/aiNotice";
import { hasNegative, unusualAmounts } from "@/lib/mealCheck";
import { authHeader } from "@/lib/authHeader";
import { dayKey, mealForTime } from "@/lib/nutrition";
import { recentMeals } from "@/lib/recent";
import { planEntryId, planItemOf } from "@/lib/dayPlan";
import { DayPicker, dayFromUrl } from "@/components/DayPicker";
import { BodyForm, ActivityForm } from "@/components/DayForms";
import { useSpeech } from "@/lib/useSpeech";
import { Icon } from "@/components/Icon";
import { Btn, Card, GhostBtn } from "@/components/ui";
import type { FoodItem, MealType } from "@/lib/types";

const MEALS: MealType[] = ["breakfast", "lunch", "snack", "dinner"];
const EXAMPLES = ["Two eggs, toast with butter and a coffee", "150g chicken with rice and broccoli", "Dal with 2 roti and salad", "Greek yogurt with berries"];

type Tab = "food" | "activity" | "body";
const TITLES: Record<Tab, string> = { food: "Add a meal", activity: "Add activity", body: "Body and mind" };
const now = () => Date.now();
const newId = () => crypto.randomUUID();

export default function LogPage() {
  return <Suspense><LogForUrl /></Suspense>;
}

// A new address starts a fresh form.
function LogForUrl() {
  const query = useSearchParams().toString();
  return <Log key={query} query={query} />;
}

function Log({ query }: { query: string }) {
  const params = new URLSearchParams(query);
  const param = (name: string) => params.get(name);
  const router = useRouter();
  const { logs, profile } = useStore();
  const [day, setDay] = useState(() => dayFromUrl(params));
  const tab: Tab = (["activity", "body"] as const).find((t) => t === param("tab")) ?? "food";
  const [editing] = useState(() => (logs[dayFromUrl(params)] ?? []).find((e) => e.id === param("edit")) ?? null);
  const [planItem] = useState(() => { const id = param("plan"); return id && /^meal-(breakfast|lunch|snack|dinner)$/.test(id) ? id : null; });
  const locked = !!editing || !!planItem; // an edit or a plan change belongs to its own day
  const [text, setText] = useState(editing?.text ?? "");
  const [meal, setMeal] = useState<MealType>(() => {
    if (editing) return editing.meal;
    const m = param("meal") as MealType | null;
    return m && MEALS.includes(m) ? m : mealForTime();
  });
  const [items, setItems] = useState<FoodItem[] | null>(editing?.items ?? null);
  const recent = recentMeals(logs, dayKey(), meal);
  const [source, setSource] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const [big, setBig] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function analyze(input = text) {
    if (!input.trim()) return;
    setBusy(true); setErr(""); setItems(null); setNotes([]); setOpen(null); setBig([]); setAsking(false);
    try {
      const res = await fetch("/api/parse", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeader()) }, body: JSON.stringify({ text: input }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setItems(data.items); setSource(data.source); setNotes([...(data.notes ?? []), ...[aiNotice(data, "estimate")].filter(Boolean)]);
      if (!data.items.length) setErr("Couldn't recognise any foods. Try naming them more simply, e.g. “2 eggs and toast”.");
    } catch (e) {
      setErr(e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }

  const speech = useSpeech((t) => { setText(t); analyze(t); });
  const total = items?.reduce((a, i) => a + i.kcal, 0) ?? 0;
  // A new name or amount typed by hand may no longer be the recipe we know, so its vitamins aren't counted.
  const change = (idx: number, patch: Partial<FoodItem>) => setItems((xs) => xs && xs.map((x, i) => {
    if (i !== idx) return x;
    const next = { ...x, ...patch };
    if ("name" in patch || "qty" in patch) { delete next.ref; delete next.refAmount; }
    return next;
  }));
  const addRow = () => { setErr(""); setOpen(items?.length ?? 0); setItems((xs) => [...(xs ?? []), { name: "", qty: "1 serving", kcal: 0, protein: 0, carbs: 0, fat: 0 }]); };

  const others = (logs[day] ?? []).filter((e) => e.meal === meal && e.id !== editing?.id && !(planItem && e.id === planEntryId(day, planItem)));
  const warnings = items && profile?.food ? allergyWarnings(items, profile.food.allergies) : [];

  function save(choice?: "add" | "replace", amountsOk = false) {
    if (!items?.length) return;
    setErr("");
    if (items.some((i) => !i.name.trim())) return setErr("Give each food a name, or remove it.");
    if (hasNegative(items)) return setErr("Calories, protein, carbs and fat can't be below 0.");
    const unusual = unusualAmounts(items);
    if (unusual.length && !amountsOk && !choice) return setBig(unusual);
    setBig([]);
    if (!editing && others.length && !choice) return setAsking(true);
    const id = editing?.id ?? (planItem ? planEntryId(day, planItem) : newId());
    const source = planItem ?? planItemOf(id, day);
    const names = items.map((i) => i.name.trim()).join(", ");
    try {
      actions.addEntry({ id, time: editing?.time ?? now(), meal, text: text.slice(0, 500), items }, day);
      // Saving an edit without changing the food keeps its current mark.
      const changed = !editing || JSON.stringify(editing.items) !== JSON.stringify(items);
      if (choice === "replace") for (const o of others) {
        actions.removeEntry(o.id, day);
        const item = planItemOf(o.id, day);
        if (item && item !== source) actions.patchDay({ checks: { [item]: { status: "changed", title: names.slice(0, 120), at: now() } } }, day);
      }
      if (source && changed) actions.patchDay({ checks: { [source]: { status: "changed", title: names.slice(0, 120), at: now() } } }, day);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save this meal.");
      return;
    }
    router.push(`/app?day=${day}`);
  }

  return (
    <div className="space-y-5">
      <Link href={`/app?day=${day}`} className="text-sm text-muted hover:text-fg">← Back to Today</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{editing ? "Edit meal" : planItem ? "What did you have instead?" : TITLES[tab]}</h1>
        {!locked && <DayPicker day={day} onChange={setDay} />}
      </div>

      {tab === "activity" && !locked && <ActivityForm key={day} day={day} />}
      {tab === "body" && !locked && <BodyForm key={day} day={day} />}

      {(tab === "food" || locked) && <>

      <div className="flex flex-wrap gap-2">
        {MEALS.map((m) => (
          <button key={m} disabled={!!planItem} onClick={() => { setMeal(m); setAsking(false); }}
            className={`min-h-11 rounded-full px-4 text-sm capitalize ${meal === m ? "bg-brand-600 text-white" : "bg-card ring-1 ring-line"}`}>{m}</button>
        ))}
      </div>

      <Card className="flex flex-col items-center py-8 text-center">
        {speech.supported ? (
          <>
            <button onClick={speech.listening ? speech.stop : speech.start} aria-label={speech.listening ? "Stop listening" : "Start voice input"}
              className={`relative isolate flex h-24 w-24 items-center justify-center rounded-full text-4xl text-white shadow-lg transition ${speech.listening ? "pulse-ring bg-brand-500" : "bg-brand-600 hover:scale-105"}`}>
              {speech.listening ? "■" : <Icon name="mic" className="h-10 w-10" />}
            </button>
            <p className="mt-5 min-h-6 text-muted">
              {speech.listening ? (speech.interim || "Listening… say what you ate") : "Tap and say what you ate"}
            </p>
            {speech.error && <p className="mt-1 text-sm text-protein">{speech.error}</p>}
          </>
        ) : (
          <p className="text-sm text-muted">Voice input isn&apos;t supported in this browser. Type below instead (Chrome, Edge and Safari support voice).</p>
        )}
      </Card>

      <form onSubmit={(e) => { e.preventDefault(); analyze(); }} className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="…or type it: 2 eggs and a banana"
          className="flex-1 rounded-full border border-line bg-card px-5 py-3 outline-none focus:border-brand-500" />
        <Btn disabled={busy || !text.trim()}>{busy ? "…" : "Analyze"}</Btn>
      </form>

      {!busy && (profile?.myFoods?.length ?? 0) > 0 && (
        <div>
          <p className="text-sm font-medium">Your foods</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {profile!.myFoods!.map((f) => (
              <button key={f.id} type="button" onClick={() => { syncMyFoods(profile!.myFoods); setErr(""); setItems((xs) => [...(xs ?? []), dishFood(f.id, 1)]); }}
                className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-brand-400">+ {f.name}</button>
            ))}
          </div>
        </div>
      )}

      {!items && !busy && !locked && recent.length > 0 && (
        <div>
          <p className="text-sm font-medium">Eat this again</p>
          <ul className="mt-2 space-y-2">
            {recent.map((r) => (
              <li key={r.label}>
                <button type="button" onClick={() => { setErr(""); setText(r.label); setItems(r.items); setSource(""); setNotes([]); }}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 text-left text-sm hover:border-brand-400">
                  <span className="min-w-0 truncate">{r.label}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted">{r.kcal} kcal</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!items && !busy && <GhostBtn onClick={addRow}>Enter it by hand</GhostBtn>}

      {!items && !busy && (
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex} onClick={() => { setText(ex); analyze(ex); }} className="rounded-full bg-bg px-3 py-1.5 text-xs text-muted ring-1 ring-line hover:text-fg">“{ex}”</button>
          ))}
        </div>
      )}

      {busy && <Card className="animate-pulse text-muted">Working out the nutrition…</Card>}
      {err && <p role="alert" className="text-sm text-protein">{err}</p>}

      {items && items.length > 0 && (
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">{source ? "Check your meal" : "Your food"}</h2>
            <span className="text-xs text-muted">{source === "ai" ? "AI estimate" : source ? "Estimate" : ""}</span>
          </div>
          {notes.length > 0 && <ul role="status" className="mb-2 space-y-1 rounded-xl bg-bg p-3 text-sm">{notes.map((n) => <li key={n}>{n}</li>)}</ul>}
          <ul className="divide-y divide-line">
            {items.map((i, idx) => {
              const step = stepOf(i.qty);
              const showAll = open === idx || !i.name.trim();
              return (
                <li key={idx} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{i.name || "New food"}</p>
                      <p className="text-sm text-muted">{i.kcal} kcal · {i.protein} g protein</p>
                    </div>
                    {step ? (
                      <div className="flex shrink-0 items-center gap-2">
                        <button type="button" aria-label={`Less ${i.name}`} disabled={step.n <= step.step} onClick={() => setItems(items.map((x, k) => (k === idx ? stepItem(x, -1) : x)))} className="h-9 w-9 rounded-full border border-line text-lg disabled:opacity-30">−</button>
                        <span className="min-w-20 text-center text-sm">{i.qty}</span>
                        <button type="button" aria-label={`More ${i.name}`} onClick={() => setItems(items.map((x, k) => (k === idx ? stepItem(x, 1) : x)))} className="h-9 w-9 rounded-full border border-line text-lg">+</button>
                      </div>
                    ) : <span className="shrink-0 text-sm">{i.qty}</span>}
                  </div>
                  <div className="mt-2 flex gap-4 text-sm">
                    <button type="button" aria-label={`Edit ${i.name}`} aria-expanded={showAll} onClick={() => setOpen(open === idx ? null : idx)} className="text-brand-600">{showAll ? "Hide details" : "Edit"}</button>
                    <button type="button" aria-label={`Remove ${i.name || "food"}`} onClick={() => { setItems(items.filter((_, k) => k !== idx)); setOpen(null); }} className="text-muted hover:text-protein">Remove</button>
                  </div>
                  {showAll && (
                    <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-bg p-3">
                      {([["name", "Food name"], ["qty", "Amount"]] as const).map(([k, label]) => (
                        <label key={k} className="text-xs text-muted">{label}
                          <input aria-label={label} maxLength={200} value={i[k]} onFocus={() => setOpen(idx)} onChange={(e) => change(idx, { [k]: e.target.value })} className="mt-1 w-full rounded-lg border border-line bg-card px-2 py-1.5 text-sm text-fg" />
                        </label>
                      ))}
                      {([["kcal", "Calories"], ["protein", "Protein (g)"], ["carbs", "Carbs (g)"], ["fat", "Fat (g)"]] as const).map(([k, label]) => (
                        <label key={k} className="text-xs text-muted">{label}
                          <input type="number" min="0" step="any" value={i[k] || ""} placeholder="0" onChange={(e) => change(idx, { [k]: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-line bg-card px-2 py-1.5 text-sm text-fg tabular-nums" />
                        </label>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={addRow} className="text-sm font-medium text-brand-600">+ Add another food</button>
          {warnings.length > 0 && (
            <div role="alert" className="mt-4 rounded-xl border border-protein p-3 text-sm">
              <p className="font-medium">Allergy warning</p>
              {warnings.map((w) => <p key={w}>{w}</p>)}
              <p className="mt-1 text-xs text-muted">We can&apos;t catch everything. Always check the label.</p>
            </div>
          )}
          {asking && (
            <div role="alert" className="mt-4 rounded-xl bg-bg p-3 text-sm">
              <p>You already have {others.map((o) => o.items.map((i) => i.name).join(", ")).join("; ")} for {meal}. Add to it or replace it?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Btn type="button" onClick={() => save("add")}>Add to it</Btn>
                <GhostBtn type="button" onClick={() => save("replace")}>Replace it</GhostBtn>
                <GhostBtn type="button" onClick={() => setAsking(false)}>Cancel</GhostBtn>
              </div>
            </div>
          )}
          {big.length > 0 && (
            <div role="alert" className="mt-4 rounded-xl border border-protein p-3 text-sm">
              <p className="font-medium">Is this right?</p>
              {big.map((b) => <p key={b}>{b}</p>)}
              <div className="mt-3 flex flex-wrap gap-2">
                <Btn type="button" onClick={() => setBig([])}>Fix it</Btn>
                <GhostBtn type="button" onClick={() => save(undefined, true)}>Yes, save it</GhostBtn>
              </div>
            </div>
          )}
          {!asking && !big.length && <div className="mt-4 flex items-center justify-between">
            <span className="text-lg font-semibold tabular-nums">Total {total} kcal</span>
            <div className="flex gap-2">
              <GhostBtn onClick={() => { if (locked) router.push(`/app?day=${day}`); else { setItems(null); setText(""); setNotes([]); setOpen(null); } }}>Discard</GhostBtn>
              <Btn onClick={() => save()}>{editing ? "Save changes" : `Add to ${meal}`}</Btn>
            </div>
          </div>}
        </Card>
      )}
      </>}
    </div>
  );
}
