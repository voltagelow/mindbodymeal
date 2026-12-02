"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { actions, useStore } from "@/lib/store";
import { estimateBurn } from "@/lib/activity";
import { EMPTY_DAY, MOODS } from "@/lib/dayData";
import { Btn, Card } from "@/components/ui";

const field = "mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-fg";
const ACTIVITIES = ["Walk", "Run", "Cycling", "Strength", "Yoga", "Sport"];

export function ActivityForm({ day }: { day: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const { profile, days } = useStore();
  const [minutes, setMinutes] = useState("");
  const [typed, setTyped] = useState<string | null>(null);
  const weight = days[day]?.weightKg ?? profile?.weightKg;
  const estimate = weight ? estimateBurn(name, Number(minutes), weight) : null;
  const kcal = typed ?? (estimate === null ? "" : String(estimate));
  const [error, setError] = useState("");
  function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      actions.patchDay({ activities: { [crypto.randomUUID()]: { name: name.trim(), minutes: Number(minutes), at: Date.now(), ...(kcal !== "" ? { kcal: Number(kcal) } : {}) } } }, day);
      router.push(`/app?day=${day}`);
    } catch { setError("Enter an activity, 1 to 1,440 minutes, and 0 to 5,000 calories."); }
  }
  return (
    <Card>
      <form onSubmit={save} className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {ACTIVITIES.map((a) => <button key={a} type="button" aria-pressed={name === a} onClick={() => setName(a)} className={`rounded-full border px-3 py-1.5 text-sm ${name === a ? "border-brand-500" : "border-line"}`}>{a}</button>)}
        </div>
        <label className="block text-sm">What did you do?<input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
        <label className="block text-sm">How many minutes?<input required type="number" min="1" max="1440" value={minutes} onChange={(e) => setMinutes(e.target.value)} className={field} /></label>
        <label className="block text-sm">Calories burned (estimate)<input type="number" min="0" max="5000" value={kcal} onChange={(e) => setTyped(e.target.value)} className={field} /></label>
        <p className="text-xs text-muted">{name && minutes && estimate === null && typed === null ? "We can’t estimate this activity. Enter the calories, or leave it blank." : "You can change this, for example to match your watch."} This is only shown. It doesn’t change your food calories.</p>
        {error && <p role="alert" className="text-sm text-protein">{error}</p>}
        <Btn>Save activity</Btn>
      </form>
    </Card>
  );
}

export function BodyForm({ day }: { day: string }) {
  const router = useRouter();
  const { days } = useStore();
  const saved = days[day] ?? EMPTY_DAY;
  const [mood, setMood] = useState<number | null>(saved.mood ?? null);
  const [sleep, setSleep] = useState(saved.sleepHours === undefined ? "" : String(saved.sleepHours));
  const [weight, setWeight] = useState(saved.weightKg === undefined ? "" : String(saved.weightKg));
  const [note, setNote] = useState(saved.note ?? "");
  const [error, setError] = useState("");
  function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      actions.patchDay({ mood, sleepHours: sleep === "" ? null : Number(sleep), weightKg: weight === "" ? null : Number(weight), note: note.trim() || null }, day);
      router.push(`/app?day=${day}`);
    } catch { setError("Check your numbers: sleep 0–24 hours, weight 30–350 kg."); }
  }
  return (
    <Card>
      <form onSubmit={save} className="space-y-4">
        <fieldset>
          <legend className="text-sm">How did you feel?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {MOODS.map((m, i) => <button key={m} type="button" aria-pressed={mood === i + 1} onClick={() => setMood(mood === i + 1 ? null : i + 1)} className={`rounded-full border px-3 py-1.5 text-sm ${mood === i + 1 ? "border-brand-500 bg-brand-50 dark:bg-brand-700/20" : "border-line"}`}>{m}</button>)}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">Sleep (hours)<input type="number" min="0" max="24" step="any" value={sleep} onChange={(e) => setSleep(e.target.value)} className={field} /></label>
          <label className="text-sm">Weight (kg)<input type="number" min="30" max="350" step="any" value={weight} onChange={(e) => setWeight(e.target.value)} className={field} /></label>
        </div>
        <label className="block text-sm">Note<textarea maxLength={500} rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={field} /></label>
        <p className="text-xs text-muted">All optional. Never sent to AI.</p>
        {error && <p role="alert" className="text-sm text-protein">{error}</p>}
        <Btn>Save</Btn>
      </form>
    </Card>
  );
}
