"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { actions } from "@/lib/store";
import { mealForTime } from "@/lib/nutrition";
import { useSpeech } from "@/lib/useSpeech";
import { Btn, Card, GhostBtn } from "@/components/ui";
import type { FoodItem, MealType } from "@/lib/types";

const MEALS: MealType[] = ["breakfast", "lunch", "snack", "dinner"];
const EXAMPLES = ["Two eggs, toast with butter and a coffee", "150g chicken with rice and broccoli", "Dal with 2 roti and salad", "Greek yogurt with berries"];

export default function Log() {
  const router = useRouter();
  const [text, setText] = useState("");
  // Pages under /app only render client-side (layout waits for the store), so window is safe here.
  const [meal, setMeal] = useState<MealType>(() => {
    const m = typeof window === "undefined" ? null : (new URLSearchParams(window.location.search).get("meal") as MealType | null);
    return m && MEALS.includes(m) ? m : mealForTime();
  });
  const [items, setItems] = useState<FoodItem[] | null>(null);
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
  const edit = (idx: number, kcal: number) =>
    setItems((xs) => xs && xs.map((x, i) => {
      if (i !== idx) return x;
      const r = x.kcal ? kcal / x.kcal : 1;
      return { ...x, kcal, protein: +(x.protein * r).toFixed(1), carbs: +(x.carbs * r).toFixed(1), fat: +(x.fat * r).toFixed(1) };
    }));

  function save() {
    if (!items?.length) return;
    try {
      actions.addEntry({ id: crypto.randomUUID(), time: Date.now(), meal, text, items });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save this meal.");
      return;
    }
    router.push("/app");
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Log a meal</h1>

      <div className="flex flex-wrap gap-2">
        {MEALS.map((m) => (
          <button key={m} onClick={() => setMeal(m)}
            className={`rounded-full px-4 py-1.5 text-sm capitalize ${meal === m ? "bg-brand-600 text-white" : "bg-card ring-1 ring-line"}`}>{m}</button>
        ))}
      </div>

      <Card className="flex flex-col items-center py-10 text-center">
        {speech.supported ? (
          <>
            <button onClick={speech.listening ? speech.stop : speech.start} aria-label={speech.listening ? "Stop listening" : "Start voice input"}
              className={`relative isolate flex h-24 w-24 items-center justify-center rounded-full text-4xl text-white shadow-lg transition ${speech.listening ? "pulse-ring bg-brand-500" : "bg-brand-600 hover:scale-105"}`}>
              {speech.listening ? "■" : "🎙️"}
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
            <h2 className="font-semibold">Here&apos;s what I found</h2>
            <span className="text-xs text-muted">{source === "ai" ? "AI estimate" : "Offline estimate"}</span>
          </div>
          <ul className="divide-y divide-line">
            {items.map((i, idx) => (
              <li key={idx} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="font-medium">{i.name}</div>
                  <div className="text-xs text-muted">{i.qty} · P {i.protein}g · C {i.carbs}g · F {i.fat}g</div>
                </div>
                <div className="flex items-center gap-2">
                  <input type="number" aria-label={`Calories for ${i.name}`} value={i.kcal} onChange={(e) => edit(idx, Number(e.target.value))}
                    className="w-20 rounded-lg border border-line bg-bg px-2 py-1 text-right tabular-nums" />
                  <span className="text-xs text-muted">kcal</span>
                  <button aria-label={`Remove ${i.name}`} onClick={() => setItems(items.filter((_, j) => j !== idx))} className="text-muted hover:text-protein">✕</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between">
            <span className="font-semibold tabular-nums">{total} kcal</span>
            <div className="flex gap-2">
              <GhostBtn onClick={() => { setItems(null); setText(""); }}>Discard</GhostBtn>
              <Btn onClick={save}>Add to {meal}</Btn>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
