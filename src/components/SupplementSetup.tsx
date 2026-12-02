"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { actions, useStore } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { saveAccountProfile } from "@/lib/profileCloud";
import { SUPPLEMENT_TIMING_LABELS, SUPPLEMENT_TIMINGS } from "@/lib/supplements";
import type { Profile, Supplement } from "@/lib/types";
import { Btn, Card } from "@/components/ui";

export function SupplementSetup() {
  const { profile } = useStore();
  const router = useRouter();
  const [supplements, setSupplements] = useState<Supplement[]>(() => profile?.supplements ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!profile) return null;
  const currentProfile = profile;

  function updateSupplement(index: number, patch: Partial<Supplement>) {
    setSupplements((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item));
  }

  async function save() {
    if (saving) return;
    if (supplements.length > 10 || supplements.some((item) => !item.name.trim() || item.name.length > 60)) {
      setError("Enter a name for each supplement (up to 60 characters), or remove the empty row.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const nextProfile: Profile = { ...currentProfile };
      const savedSupplements = supplements.map((item) => ({ ...item, name: item.name.trim() }));
      if (savedSupplements.length) nextProfile.supplements = savedSupplements;
      else delete nextProfile.supplements;

      const user = getFirebaseAuth()?.currentUser;
      if (user) await saveAccountProfile(user.uid, nextProfile);
      actions.setProfile(nextProfile);
      router.replace("/app/plan");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your supplement preferences.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-5 py-8">
      <Card>
        <h1 className="text-xl font-semibold">Supplements (optional)</h1>
        <p className="mt-2 text-sm text-muted">Add them now or skip for later. You can update this anytime. We save names and usual timing only, not dosages or medical details.</p>

        <div className="mt-5 space-y-3">
          {supplements.map((supplement, index) => (
            <div key={index} className="rounded-xl border border-line p-3">
              <div className="flex gap-2">
                <label className="flex-1 text-xs text-muted">Supplement name
                  <input
                    maxLength={60}
                    value={supplement.name}
                    onChange={(event) => updateSupplement(index, { name: event.target.value })}
                    className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg"
                    placeholder="e.g. Vitamin D"
                  />
                </label>
                <button
                  type="button"
                  aria-label={`Remove supplement ${index + 1}`}
                  onClick={() => setSupplements((current) => current.filter((_, i) => i !== index))}
                  className="self-end rounded-lg px-2 py-2 text-sm text-muted hover:text-fg"
                >Remove</button>
              </div>
              <label className="mt-3 block text-xs text-muted">Usual timing
                <select
                  value={supplement.timing}
                  onChange={(event) => updateSupplement(index, { timing: event.target.value as Supplement["timing"] })}
                  className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg"
                >
                  {SUPPLEMENT_TIMINGS.map((timing) => (
                    <option key={timing} value={timing}>{SUPPLEMENT_TIMING_LABELS[timing]}</option>
                  ))}
                </select>
              </label>
            </div>
          ))}
        </div>

        {supplements.length < 10 && (
          <button
            type="button"
            onClick={() => setSupplements((current) => [...current, { name: "", timing: "unsure" }])}
            className="mt-4 text-sm font-medium text-brand-600 hover:text-brand-700"
          >+ Add a supplement</button>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-200">{error}</p>}

        <div className="mt-6 flex items-center justify-between">
          <Link href="/app" className="text-sm text-muted underline underline-offset-4">Skip for now</Link>
          <Btn disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : "Save supplements"}</Btn>
        </div>
      </Card>
    </div>
  );
}
