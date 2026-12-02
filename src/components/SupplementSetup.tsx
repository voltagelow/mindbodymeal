"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { actions, useStore } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { saveAccountProfile } from "@/lib/profileCloud";
import { dailyTotal, DOSE_UNITS, MAX_SUPPLEMENTS, parseSupplement, STRENGTH_UNITS, SUPPLEMENT_TIMING_LABELS, SUPPLEMENT_TIMINGS, timesOf, type LabelInfo } from "@/lib/supplements";
import type { Profile, Supplement, SupplementTiming } from "@/lib/types";
import { Btn, Card, GhostBtn } from "@/components/ui";

const field = "mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg";
interface Found { title: string; url: string }

async function lookup(body: { name: string } | { url: string }) {
  const res = await fetch("/api/supplement", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data as { products?: Found[]; name?: string; url?: string; label?: LabelInfo | null };
}

export function SupplementSetup() {
  const { profile } = useStore();
  const router = useRouter();
  const [list, setList] = useState<Supplement[]>(() => profile?.supplements ?? []);
  const [find, setFind] = useState("");
  const [found, setFound] = useState<Found[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!profile) return null;
  const currentProfile = profile;
  const changed = JSON.stringify(list) !== JSON.stringify(profile.supplements ?? []);
  const full = list.length >= MAX_SUPPLEMENTS;

  const update = (i: number, patch: Partial<Supplement>) => setList((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const setTimes = (i: number, times: SupplementTiming[]) => update(i, { timing: times[0], timings: times });

  async function search(text: string) {
    if (!text.trim() || busy) return;
    setBusy(true); setNote(""); setFound([]);
    try {
      if (/^https?:\/\//i.test(text.trim())) {
        const r = await lookup({ url: text.trim() });
        setList((xs) => [...xs, {
          name: r.name || "Supplement", url: r.url, timing: r.label?.timings?.[0] ?? "unsure",
          ...(r.label?.timings ? { timings: r.label.timings } : {}),
          ...(r.label?.dose ? { dose: r.label.dose } : {}),
          ...(r.label ? { directions: r.label.directions } : {}),
        }]);
        setFind("");
        setNote(r.label ? "Added below. Check it against your bottle, then save." : "Added below, but we found no directions on that page. Fill them in from your bottle.");
      } else {
        const { products = [] } = await lookup({ name: text.trim().slice(0, 60) });
        setFound(products);
        if (!products.length) setNote("No match. Paste the product link, or add it by hand.");
      }
    } catch (e) {
      setNote(e instanceof Error && e.message ? e.message : "The lookup didn't work. You can add it by hand.");
    } finally { setBusy(false); }
  }

  async function save() {
    if (saving) return;
    const parsed = list.map(parseSupplement);
    if (parsed.some((p) => p === null)) {
      setError("Check each supplement: it needs a name (up to 60 characters), and amounts must be above 0.");
      return;
    }
    setSaving(true); setError("");
    try {
      const next: Profile = { ...currentProfile };
      if (parsed.length) next.supplements = parsed as Supplement[];
      else delete next.supplements;
      const user = getFirebaseAuth()?.currentUser;
      if (user) await saveAccountProfile(user.uid, next);
      actions.setProfile(next);
      router.replace("/app");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your supplements.");
    } finally { setSaving(false); }
  }

  return (
    <div className="mx-auto w-full max-w-md py-4">
      <h1 className="text-xl font-semibold">My supplements</h1>
      <p className="mt-2 text-sm text-muted">Add what you take. Today will show when to take it.</p>

      <Card className="mt-5">
        <form onSubmit={(e) => { e.preventDefault(); void search(find); }}>
          <label className="text-sm font-medium">Find a supplement
            <input value={find} maxLength={500} onChange={(e) => setFind(e.target.value)} className={field} placeholder="Zinc, or paste a product link" />
          </label>
          <p className="mt-2 text-xs text-muted">Names search Wellbeing Nutrition. Links can be from any brand. Only the name or link you enter is sent.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Btn disabled={busy || full || !find.trim()}>{busy ? "Looking…" : "Find"}</Btn>
            <GhostBtn type="button" disabled={full} onClick={() => { setNote(""); setList((xs) => [...xs, { name: "", timing: "unsure" }]); }}>Add by hand</GhostBtn>
          </div>
        </form>
        {found.length > 0 && (
          <ul className="mt-4 space-y-2">
            {found.map((p) => (
              <li key={p.url}><button type="button" disabled={busy || full} onClick={() => void search(p.url)}
                className="w-full rounded-xl border border-line px-3 py-2 text-left text-sm hover:border-brand-400">{p.title}</button></li>
            ))}
          </ul>
        )}
        {note && <p role="status" className="mt-3 text-sm">{note}</p>}
        {full && <p className="mt-3 text-sm text-muted">You can save up to {MAX_SUPPLEMENTS}.</p>}
      </Card>

      {list.map((s, i) => {
        const times = timesOf(s);
        const total = dailyTotal(s);
        return (
          <div key={i} id={`supplement-${i}`} className="scroll-mt-4">
          <Card className={`mt-4 ${s.paused ? "opacity-60" : ""}`}>
            <label className="text-xs text-muted">Name
              <input maxLength={60} value={s.name} onChange={(e) => update(i, { name: e.target.value })} className={field} />
            </label>
            {s.directions && <p className="mt-3 rounded-lg bg-bg p-3 text-xs"><span className="font-medium">From the product page:</span> {s.directions}</p>}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="text-xs text-muted">How many each time
                <input type="number" min="0" step="any" value={s.dose?.count || ""} className={field}
                  onChange={(e) => update(i, { dose: e.target.value ? { count: Number(e.target.value), unit: s.dose?.unit ?? "capsule" } : undefined })} />
              </label>
              <label className="text-xs text-muted">Type
                <select value={s.dose?.unit ?? "capsule"} disabled={!s.dose} className={field} onChange={(e) => s.dose && update(i, { dose: { ...s.dose, unit: e.target.value } })}>
                  {DOSE_UNITS.map((u) => <option key={u}>{u}</option>)}
                </select>
              </label>
              <label className="text-xs text-muted">Amount in one (see label)
                <input type="number" min="0" step="any" value={s.strength?.amount || ""} className={field}
                  onChange={(e) => update(i, { strength: e.target.value ? { amount: Number(e.target.value), unit: s.strength?.unit ?? "mg" } : undefined })} />
              </label>
              <label className="text-xs text-muted">Unit
                <select value={s.strength?.unit ?? "mg"} disabled={!s.strength} className={field} onChange={(e) => s.strength && update(i, { strength: { ...s.strength, unit: e.target.value } })}>
                  {STRENGTH_UNITS.map((u) => <option key={u}>{u}</option>)}
                </select>
              </label>
            </div>
            {times.map((t, n) => (
              <div key={n} className="mt-3 flex items-end gap-2">
                <label className="flex-1 text-xs text-muted">{n === 0 ? "When" : "And again"}
                  <select value={t} className={field} onChange={(e) => setTimes(i, times.map((x, k) => (k === n ? e.target.value as SupplementTiming : x)))}>
                    {SUPPLEMENT_TIMINGS.map((x) => <option key={x} value={x}>{SUPPLEMENT_TIMING_LABELS[x]}</option>)}
                  </select>
                </label>
                {n > 0 && <button type="button" aria-label="Remove this time" onClick={() => setTimes(i, times.filter((_, k) => k !== n))} className="px-2 py-2 text-muted">✕</button>}
              </div>
            ))}
            {times.length < 4 && <button type="button" onClick={() => setTimes(i, [...times, "unsure"])} className="mt-2 text-xs font-medium text-brand-600">+ Another time of day</button>}
            <p className="mt-3 text-sm">{total ? <>Daily total: <strong>{total}</strong></> : <span className="text-muted">Fill in how many and the amount to see your daily total.</span>}</p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              <button type="button" onClick={() => update(i, { paused: !s.paused })} className="text-brand-600">{s.paused ? "Resume" : "Pause"}</button>
              <button type="button" onClick={() => setList((xs) => xs.filter((_, j) => j !== i))} className="text-muted hover:text-fg">Remove</button>
              {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-fg">View product</a>}
            </div>
          </Card>
          </div>
        );
      })}

      <p className="mt-5 text-xs text-muted">This tracks what you enter. It doesn&apos;t say what&apos;s safe for you or check if supplements or medicines mix well. Ask a doctor or pharmacist.</p>
      {(changed || list.length > 0) && (
        <div className="sticky bottom-24 z-10 mt-4 rounded-2xl border border-line bg-card p-3 shadow-lg md:bottom-4">
          {error && <p role="alert" className="mb-2 text-sm text-red-700 dark:text-red-200">{error}</p>}
          <div className="flex items-center justify-between gap-3">
            <Link href="/app" className="text-sm text-muted underline underline-offset-4">{changed ? "Cancel" : "Back to Today"}</Link>
            <span className="text-xs text-muted">{changed ? "Not saved yet" : "All saved"}</span>
            <Btn disabled={saving || !changed} onClick={() => void save()}>{saving ? "Saving…" : "Save"}</Btn>
          </div>
        </div>
      )}
    </div>
  );
}
