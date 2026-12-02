"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { actions, useStore } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { saveAccountProfile } from "@/lib/profileCloud";
import { ALLERGENS, DIET_LABELS, DIETS, REGIONS } from "@/lib/foodPrefs";
import { INGREDIENTS, matchIngredients, type IngredientId } from "@/lib/meals";
import type { Diet, Profile } from "@/lib/types";
import { Btn, Card } from "@/components/ui";

const pill = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm ${on ? "border-brand-500 bg-brand-50 dark:bg-brand-700/20" : "border-line"}`;
const toggle = (xs: string[], x: string) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

export default function FoodPage() {
  const { profile } = useStore();
  const router = useRouter();
  const saved = profile?.food;
  // A diet saved before this page existed is asked again: "vegetarian" used to include eggs.
  const [diet, setDiet] = useState<Diet | null>(saved ? profile!.diet : null);
  const [noAllergy, setNoAllergy] = useState(!!saved && saved.allergies.length === 0);
  const [allergies, setAllergies] = useState(saved?.allergies ?? []);
  const [regions, setRegions] = useState(saved?.regions ?? []);
  const [avoid, setAvoid] = useState(saved?.avoid ?? []);
  const [unavailable, setUnavailable] = useState(saved?.unavailable ?? []);
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!profile) return null;
  const answered = diet !== null && (noAllergy || allergies.length > 0);

  function addWord() {
    const w = word.trim().slice(0, 40);
    if (w && avoid.length < 20 && !avoid.includes(w)) setAvoid([...avoid, w]);
    setWord("");
  }
  async function save() {
    if (!profile || !diet || !answered || busy) return;
    setBusy(true); setError("");
    try {
      const pending = word.trim().slice(0, 40);
      const words = pending && avoid.length < 20 ? [...new Set([...avoid, pending])] : avoid;
      const next: Profile = { ...profile, diet, food: { allergies, avoid: words, regions, unavailable } };
      const user = getFirebaseAuth()?.currentUser;
      if (user) await saveAccountProfile(user.uid, next);
      actions.setProfile(next);
      router.push("/app/plan");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Food and allergies</h1>
      <Card>
        <h2 className="font-semibold">What do you eat?</h2>
        <div className="mt-3 flex flex-wrap gap-2">{DIETS.map((d) => <button key={d} type="button" aria-pressed={diet === d} onClick={() => setDiet(d)} className={pill(diet === d)}>{DIET_LABELS[d]}</button>)}</div>
      </Card>
      <Card>
        <h2 className="font-semibold">Any allergies?</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-pressed={noAllergy} onClick={() => { setNoAllergy(!noAllergy); setAllergies([]); }} className={pill(noAllergy)}>None</button>
          {Object.entries(ALLERGENS).map(([id, label]) => <button key={id} type="button" aria-pressed={allergies.includes(id)} onClick={() => { setNoAllergy(false); setAllergies(toggle(allergies, id)); }} className={pill(allergies.includes(id))}>{label}</button>)}
        </div>
        <p className="mt-3 text-xs text-muted">We leave out meals known to contain these. Beta: our allergy labels haven&apos;t been checked by a dietitian yet, so don&apos;t rely on them alone. Always check labels and ask how food was made. Traces can still be present.</p>
      </Card>
      <Card>
        <h2 className="font-semibold">Foods to avoid <span className="text-sm font-normal text-muted">(optional)</span></h2>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); addWord(); }}>
          <input aria-label="Food to avoid" maxLength={40} value={word} onChange={(e) => setWord(e.target.value)} placeholder="Onion, baingan…" className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2" />
          <button disabled={!word.trim() || avoid.length >= 20} className={pill(false)}>Add</button>
        </form>
        <ul className="mt-3 space-y-2 text-sm">
          {avoid.map((w) => {
            const hit = matchIngredients(w);
            return (
              <li key={w} className="flex justify-between gap-3">
                <span>{w} <span className={`text-xs ${hit.length ? "text-muted" : "text-protein"}`}>{hit.length ? `Removes: ${hit.map((i) => INGREDIENTS[i].name).join(", ")}` : "Not in our ingredient list, so check meals yourself"}</span></span>
                <button type="button" aria-label={`Remove ${w}`} onClick={() => setAvoid(avoid.filter((x) => x !== w))} className="text-muted">✕</button>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card>
        <h2 className="font-semibold">Food you like <span className="text-sm font-normal text-muted">(optional)</span></h2>
        <div className="mt-3 flex flex-wrap gap-2">{Object.entries(REGIONS).map(([id, label]) => <button key={id} type="button" aria-pressed={regions.includes(id)} onClick={() => setRegions(toggle(regions, id))} className={pill(regions.includes(id))}>{label}</button>)}</div>
      </Card>
      {unavailable.length > 0 && (
        <Card>
          <h2 className="font-semibold">Not available to you</h2>
          <div className="mt-3 flex flex-wrap gap-2">{unavailable.map((id) => <button key={id} type="button" aria-label={`Available again: ${INGREDIENTS[id as IngredientId]?.name ?? id}`} onClick={() => setUnavailable(unavailable.filter((x) => x !== id))} className={pill(false)}>{INGREDIENTS[id as IngredientId]?.name ?? id} ✕</button>)}</div>
        </Card>
      )}
      {error && <p role="alert" className="text-sm text-protein">{error}</p>}
      {!answered && <p className="text-sm text-muted">Choose what you eat, and pick your allergies or None.</p>}
      <div className="flex items-center justify-between"><Link href="/app" className="text-sm text-muted underline">Cancel</Link><Btn disabled={!answered || busy} onClick={() => void save()}>{busy ? "Saving…" : "Save"}</Btn></div>
    </div>
  );
}
