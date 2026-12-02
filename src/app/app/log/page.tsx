"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { actions, useStore } from "@/lib/store";
import { mealForTime } from "@/lib/nutrition";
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
  const { logs } = useStore();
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
  const [source, setSource] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function analyze(input = text) {
    if (!input.trim()) return;
    setBusy(true); setErr(""); setItems(null);
    try {
      const res = await fetch("/api/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: input }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setItems(data.items); setSource(data.source);
      if (!data.items.length) setErr("Couldn't recognise any foods. Try naming them more simply, e.g. “2 eggs and toast”.");
    } catch (e) {
      setErr(e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }

  const speech = useSpeech((t) => { setText(t); analyze(t); });
  const total = items?.reduce((a, i) => a + i.kcal, 0) ?? 0;
  const change = (idx: number, patch: Partial<FoodItem>) => setItems((xs) => xs && xs.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
  const portion = (idx: number, r: number) => setItems((xs) => xs && xs.map((x, i) => (i === idx
    ? { ...x, qty: `${x.qty} ×${r}`.slice(0, 200), kcal: Math.round(x.kcal * r), protein: +(x.protein * r).toFixed(1), carbs: +(x.carbs * r).toFixed(1), fat: +(x.fat * r).toFixed(1) } : x)));
  const addRow = () => { setErr(""); setItems((xs) => [...(xs ?? []), { name: "", qty: "1 serving", kcal: 0, protein: 0, carbs: 0, fat: 0 }]); };

  function save() {
    if (!items?.length) return;
    if (items.some((i) => !i.name.trim())) return setErr("Give each food a name, or remove it.");
    const id = editing?.id ?? (planItem ? planEntryId(day, planItem) : crypto.randomUUID());
    const source = planItem ?? planItemOf(id, day);
    const names = items.map((i) => i.name.trim()).join(", ");
    try {
      actions.addEntry({ id, time: editing?.time ?? Date.now(), meal, text: text.slice(0, 500), items }, day);
      // Saving an edit without changing the food keeps its current mark.
      const changed = !editing || JSON.stringify(editing.items) !== JSON.stringify(items);
      if (source && changed) actions.patchDay({ checks: { [source]: { status: "changed", title: names.slice(0, 120), at: Date.now() } } }, day);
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
          <button key={m} disabled={!!planItem} onClick={() => setMeal(m)}
            className={`rounded-full px-4 py-1.5 text-sm capitalize ${meal === m ? "bg-brand-600 text-white" : "bg-card ring-1 ring-line"}`}>{m}</button>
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

      {!items && !busy && <GhostBtn onClick={addRow}>Enter it by hand</GhostBtn>}

      {!items && !busy && (
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex} onClick={() => { setText(ex); analyze(ex); }} className="rounded-full bg-bg px-3 py-1.5 text-xs text-muted ring-1 ring-line hover:text-fg">“{ex}”</button>
          ))}
        </div>
      )}

      {busy && <Card className="animate-pulse text-muted">Working out the nutrition…</Card>}
      {err && <p className="text-sm text-protein">{err}</p>}

      {items && items.length > 0 && (
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">{source ? "Check and save" : "Your food"}</h2>
            <span className="text-xs text-muted">{source === "ai" ? "AI estimate" : source ? "Offline estimate" : ""}</span>
          </div>
          <ul className="divide-y divide-line">
            {items.map((i, idx) => (
              <li key={idx} className="py-3">
                <div className="flex items-center gap-2">
                  <input aria-label="Food name" maxLength={200} placeholder="Food name" value={i.name} onChange={(e) => change(idx, { name: e.target.value })} className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-2 py-1.5 font-medium" />
                  <input aria-label="Amount" maxLength={200} value={i.qty} onChange={(e) => change(idx, { qty: e.target.value })} className="w-28 rounded-lg border border-line bg-bg px-2 py-1.5 text-sm" />
                  <button aria-label={`Remove ${i.name || "food"}`} onClick={() => setItems(items.filter((_, j) => j !== idx))} className="text-muted hover:text-protein">✕</button>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {([["kcal", "Calories"], ["protein", "Protein g"], ["carbs", "Carbs g"], ["fat", "Fat g"]] as const).map(([k, label]) => (
                    <label key={k} className="text-xs text-muted">{label}
                      <input type="number" min="0" step="any" value={i[k] || ""} placeholder="0" onChange={(e) => change(idx, { [k]: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-line bg-bg px-2 py-1 text-fg tabular-nums" />
                    </label>
                  ))}
                </div>
                <div className="mt-2 flex gap-3 text-xs text-brand-600">
                  <button type="button" onClick={() => portion(idx, 0.5)}>Half portion</button>
                  <button type="button" onClick={() => portion(idx, 2)}>Double portion</button>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" onClick={addRow} className="text-sm font-medium text-brand-600">+ Add another food</button>
          <div className="mt-4 flex items-center justify-between">
            <span className="font-semibold tabular-nums">{total} kcal</span>
            <div className="flex gap-2">
              <GhostBtn onClick={() => { if (locked) router.push(`/app?day=${day}`); else { setItems(null); setText(""); } }}>Discard</GhostBtn>
              <Btn onClick={save}>{editing ? "Save changes" : `Add to ${meal}`}</Btn>
            </div>
          </div>
        </Card>
      )}
      </>}
    </div>
  );
}
