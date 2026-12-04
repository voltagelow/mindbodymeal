"use client";
import { useState } from "react";
import { actions } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { saveAccountProfile } from "@/lib/profileCloud";
import { parseProfile } from "@/lib/profileData";
import { targets, targetWarnings } from "@/lib/nutrition";
import type { Goal, Profile } from "@/lib/types";
import { Btn, GhostBtn } from "@/components/ui";

export const GOALS: Record<Goal, string> = { lose: "Lose weight", maintain: "Maintain", gain: "Build muscle" };

/** The goal the plan aims for, with a way to change it right here. */
export function GoalBar({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false);
  const [goal, setGoal] = useState<Goal>(profile.goal);
  const [kcal, setKcal] = useState(profile.targetOverrides?.kcal?.toString() ?? "");
  const [protein, setProtein] = useState(profile.targetOverrides?.protein?.toString() ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const t = targets(profile);

  // What the new goal would give, before saving.
  const overrides = { ...profile.targetOverrides, kcal: kcal ? Number(kcal) : undefined, protein: protein ? Number(protein) : undefined };
  for (const k of ["kcal", "protein"] as const) if (overrides[k] === undefined) delete overrides[k];
  const next: Profile = { ...profile, goal, targetOverrides: Object.keys(overrides).length ? overrides : undefined };
  if (!next.targetOverrides) delete next.targetOverrides;
  const preview = targets(next);
  const recommended = targets({ ...next, targetOverrides: undefined });

  async function save() {
    setError("");
    const checked = parseProfile(next);
    if (!checked) return setError("Calories must be 1,000 to 5,000, and protein 0 to 400 g.");
    setBusy(true);
    try {
      const user = getFirebaseAuth()?.currentUser;
      if (user) await saveAccountProfile(user.uid, checked);
      actions.setProfile(checked);
      setOpen(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save your goal."); }
    finally { setBusy(false); }
  }

  if (!open) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3">
        <p className="min-w-0 text-sm">
          <span className="font-semibold">Goal: {GOALS[profile.goal]}</span>
          <span className="text-muted"> · {t.kcal.toLocaleString()} kcal · {t.protein} g protein{profile.targetOverrides && " (your own numbers)"}</span>
        </p>
        <GhostBtn className="shrink-0" onClick={() => setOpen(true)}>Change</GhostBtn>
      </div>
    );
  }

  const field = "mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm tabular-nums";
  return (
    <div className="space-y-4 rounded-2xl border border-line bg-card p-4">
      <fieldset>
        <legend className="text-sm font-semibold">Your goal</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(Object.keys(GOALS) as Goal[]).map((g) => (
            <button key={g} type="button" aria-pressed={goal === g} onClick={() => setGoal(g)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium ${goal === g ? "border-brand-500 bg-brand-100 text-brand-700 dark:bg-brand-700/30 dark:text-brand-100" : "border-line text-muted"}`}>{GOALS[g]}</button>
          ))}
        </div>
      </fieldset>
      <div>
        <p className="text-sm font-semibold">Daily numbers</p>
        <p className="text-xs text-muted">Leave a box empty to use our number: {recommended.kcal.toLocaleString()} kcal and {recommended.protein} g protein.</p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <label className="text-sm">Calories (kcal)<input inputMode="numeric" value={kcal} placeholder={String(recommended.kcal)} onChange={(e) => setKcal(e.target.value.replace(/\D/g, ""))} className={field} /></label>
          <label className="text-sm">Protein (g)<input inputMode="numeric" value={protein} placeholder={String(recommended.protein)} onChange={(e) => setProtein(e.target.value.replace(/\D/g, ""))} className={field} /></label>
        </div>
        {(kcal || protein) && <button type="button" onClick={() => { setKcal(""); setProtein(""); }} className="mt-2 text-sm font-medium text-brand-600">Use recommended</button>}
      </div>
      <p role="status" className="rounded-xl bg-bg p-3 text-sm">
        Your plan will aim for <strong>{preview.kcal.toLocaleString()} kcal</strong> and <strong>{preview.protein} g protein</strong> a day.
        Meals you&apos;ve changed or ticked stay as they are.
      </p>
      {targetWarnings(next).map((w) => <p key={w} className="rounded-xl border border-protein p-3 text-sm">{w}</p>)}
      {error && <p role="alert" className="text-sm text-protein">{error}</p>}
      <div className="flex items-center gap-4">
        <Btn onClick={save} disabled={busy}>{busy ? "Saving…" : "Save goal"}</Btn>
        <button type="button" onClick={() => { setOpen(false); setGoal(profile.goal); setError(""); }} className="text-sm text-muted underline">Cancel</button>
      </div>
    </div>
  );
}
