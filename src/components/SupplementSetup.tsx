"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { actions, useStore } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { saveAccountProfile } from "@/lib/profileCloud";
import { dailyTotal, doseText, howOften, WEEKDAYS, DOSE_UNITS, groupsOf, isProtein, servingNutrition, STACK_GROUPS, MAX_SUPPLEMENTS, parseSupplement, STRENGTH_UNITS, SUPPLEMENT_TIMING_LABELS, SUPPLEMENT_TIMINGS, timesOf, type LabelInfo, type StackGroup } from "@/lib/supplements";
import type { ProteinLabel } from "@/lib/proteinLabel";
import type { StrengthLabel } from "@/lib/strengthLabel";
import type { Profile, Supplement, SupplementTiming } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { SupplementNutrients } from "@/components/SupplementNutrients";
import { Btn, Card, GhostBtn } from "@/components/ui";

const field = "mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg";
interface Found { title: string; url: string; brand: string }

async function lookup(body: { name: string } | { url: string }) {
  const res = await fetch("/api/supplement", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data as { products?: Found[]; product?: string; unknownBrand?: string; name?: string; url?: string; label?: LabelInfo | null; protein?: ProteinLabel | null; strength?: StrengthLabel | null };
}

interface Open { index: number; group: StackGroup }

export function SupplementSetup() {
  const { profile } = useStore();
  const router = useRouter();
  const [list, setList] = useState<Supplement[]>(() => profile?.supplements ?? []);
  const [open, setOpen] = useState<Open | null>(null);
  const [profileAtStart] = useState(() => profile?.supplements);
  const [find, setFind] = useState("");
  const [found, setFound] = useState<Found[]>([]);
  const [notFound, setNotFound] = useState<{ name: string; product: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // A link from Today opens that supplement.
  useEffect(() => {
    const m = window.location.hash.match(/^#supplement-(\d+)$/);
    if (!m) return;
    const t = setTimeout(() => {
      const saved = profileAtStart?.[Number(m[1])];
      if (saved) setOpen({ index: Number(m[1]), group: groupsOf(saved)[0] });
      document.getElementById(m[0].slice(1))?.scrollIntoView();
    });
    return () => clearTimeout(t);
  }, [profileAtStart]);

  if (!profile) return null;
  const currentProfile = profile;
  const changed = JSON.stringify(list) !== JSON.stringify(profile.supplements ?? []);
  const full = list.length >= MAX_SUPPLEMENTS;

  const update = (i: number, patch: Partial<Supplement>) => setList((xs) => xs.map((x, j) => (j === i ? { ...x, unchecked: undefined, ...patch } : x)));
  const setTimes = (i: number, times: SupplementTiming[]) => update(i, { timing: times[0], timings: times });

  async function search(text: string) {
    if (!text.trim() || busy) return;
    setBusy(true); setNote(""); setFound([]); setNotFound(null);
    try {
      if (/^https?:\/\//i.test(text.trim())) {
        const r = await lookup({ url: text.trim() });
        setOpen(null);
        // An amount per serving is only used when it matches how the page says to take it.
        const dose = r.protein?.unit === "serving" ? { count: 1, unit: "serving" } : r.label?.dose ?? (r.protein ? { count: 1, unit: "scoop" } : r.strength ? { count: 1, unit: r.strength.unit } : undefined);
        const strength = r.strength && dose && (r.strength.unit === dose.unit || (r.strength.unit === "serving" && dose.count === 1)) ? r.strength.strength : undefined;
        const filled = !!(dose || strength || r.protein || r.label);
        setList((xs) => [...xs, {
          name: r.name || "Supplement", url: r.url, timing: r.label?.timings?.[0] ?? "unsure",
          ...(r.label?.timings ? { timings: r.label.timings } : {}),
          ...(dose ? { dose } : {}),
          ...(strength ? { strength } : {}),
          ...(filled ? { unchecked: true } : {}),
          ...(r.protein?.proteinG ? { proteinG: r.protein.proteinG } : {}),
          ...(r.protein?.kcal ? { kcal: r.protein.kcal } : {}),
          ...(r.label ? { directions: r.label.directions } : {}),
        }]);
        setFind("");
        const missing = r.protein ? (r.protein.kcal ? "" : "calories") : [!dose && "how many", !strength && "the amount in one", !r.label?.timings && "the time"].filter(Boolean).join(", ");
        setNote(filled ? `Added below with what we found online. Check it against your label${missing ? `, and add ${missing}` : ""}.` : "Added below, but we found no details on that page. Tap it to fill them in from your label.");
      } else {
        const { products = [], product = text.trim(), unknownBrand } = await lookup({ name: text.trim().slice(0, 60) });
        setFound(products);
        if (unknownBrand) setNotFound({ name: `${unknownBrand} ${product}`.slice(0, 60), product });
        if (unknownBrand) setNote(`We can't search ${unknownBrand}. Paste its product link, or choose below.`);
        else if (!products.length) setNote("No match. Paste the product link, or add it by hand.");
      }
    } catch (e) {
      setNote(e instanceof Error && e.message ? e.message : "The lookup didn't work. You can add it by hand.");
    } finally { setBusy(false); }
  }

  async function save() {
    if (saving) return;
    const parsed = list.map(parseSupplement);
    if (parsed.some((p) => p === null)) {
      { const bad = parsed.indexOf(null); setOpen({ index: bad, group: groupsOf(list[bad])[0] }); }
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
      // Meals are sized around what supplements give, so say so when that changed.
      const fills = (xs: Supplement[] = []) => JSON.stringify(xs.filter((x) => !x.paused).map((x) => [servingNutrition(x), timesOf(x).length, x.every ?? "", x.on ?? ""]));
      router.replace(fills(currentProfile.supplements) !== fills(next.supplements) ? "/app?changed=supplements" : "/app");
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
            <input value={find} maxLength={4000} onChange={(e) => setFind(e.target.value)} className={field} placeholder="Zinc, or paste a product link" />
          </label>
          <p className="mt-2 text-xs text-muted">Names search six brands: Wellbeing Nutrition, Carbamide Forte, Neuherbs, Miduty, Setu and Fast&amp;Up. Links can be from any brand. Only the name or link you enter is sent to them.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Btn disabled={busy || full || !find.trim()}>{busy ? "Looking…" : "Find"}</Btn>
            <GhostBtn type="button" disabled={full} onClick={() => { setNote(""); setList((xs) => [...xs, { name: "", timing: "unsure" }]); setOpen({ index: list.length, group: "unsure" }); }}>Add by hand</GhostBtn>
          </div>
        </form>
        {found.length > 0 && (
          <ul className="mt-4 space-y-2">
            {found.map((p) => (
              <li key={p.url}><button type="button" disabled={busy || full} onClick={() => void search(p.url)}
                className="w-full rounded-xl border border-line px-3 py-2 text-left text-sm hover:border-brand-400">{p.title}<span className="block text-xs text-muted">{p.brand}</span></button></li>
            ))}
          </ul>
        )}
        {note && <p role="status" className="mt-3 text-sm">{note}</p>}
        {notFound && (
          <div className="mt-3 flex flex-wrap gap-2">
            <GhostBtn type="button" disabled={full} onClick={() => { setList((xs) => [...xs, { name: notFound.name, timing: "unsure" }]); setOpen({ index: list.length, group: "unsure" }); setNotFound(null); setFind(""); setNote("Added below. Fill it in from your bottle, then save."); }}>Add “{notFound.name}” by hand</GhostBtn>
            <GhostBtn type="button" disabled={busy} onClick={() => { setFind(notFound.product); void search(notFound.product); }}>See {notFound.product} from other brands</GhostBtn>
          </div>
        )}
        {full && <p className="mt-3 text-sm text-muted">You can save up to {MAX_SUPPLEMENTS}.</p>}
      </Card>

      {STACK_GROUPS.map((g) => {
        // An open card stays in its section while its time is being edited.
        const members = list.flatMap((s, i) => ((open?.index === i ? open.group === g.id : groupsOf(s).includes(g.id)) ? [i] : []));
        if (!members.length) return null;
        return (
      <section key={g.id} aria-label={g.label} className="mt-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><span className="text-brand-600 dark:text-brand-400"><Icon name={g.icon} /></span>{g.label}<span className="font-normal text-muted">{members.length}</span></h2>
      {members.map((i) => {
        const s = list[i];
        const isOpen = open?.index === i;
        const home = isOpen || groupsOf(s)[0] === g.id;
        const times = timesOf(s);
        const total = dailyTotal(s);
        const serving = servingNutrition(s);
        return (
          <div key={i} id={home ? `supplement-${i}` : undefined} className="scroll-mt-4">
          <Card className={`mt-3 !p-0 ${s.paused ? "opacity-60" : ""}`}>
            <button type="button" aria-expanded={isOpen} aria-controls={`supplement-${i}-details`} aria-label={`${isOpen ? "Close" : "Open"} ${s.name || "new supplement"}`} onClick={() => setOpen(isOpen ? null : { index: i, group: g.id })}
              className="flex w-full items-center gap-3 p-4 text-left">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-700/20 dark:text-brand-400"><Icon name="supplement" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{s.name || "New supplement"}</span>
                <span className="block text-xs text-muted">{[s.paused && "Paused", howOften(s), times.map((t) => SUPPLEMENT_TIMING_LABELS[t]).join(", "), doseText(s)].filter(Boolean).join(" · ")}</span>
                {s.unchecked && <span className="block text-xs text-protein">Found online. Check your label.</span>}
                {!isOpen && (!s.dose || times.includes("unsure")) && <span className="block text-xs text-brand-600">{!s.dose && times.includes("unsure") ? "Add the amount and time" : !s.dose ? "Add the amount" : "Choose a time"}</span>}
              </span>
              <Icon name="chevron" className={`h-5 w-5 text-muted ${isOpen ? "rotate-180" : ""}`} />
            </button>
            {isOpen && <div id={`supplement-${i}-details`} className="border-t border-line p-4">
            {s.unchecked && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-bg p-3 text-xs">
                <span>We filled this in from the product page. It may be wrong, so check your label and correct it.</span>
                <button type="button" onClick={() => update(i, {})} className="rounded-full border border-line px-3 py-1.5 text-sm">It&apos;s right</button>
              </div>
            )}
            <label className="text-xs text-muted">Name
              <input maxLength={60} value={s.name} onChange={(e) => update(i, { name: e.target.value })} className={field} />
            </label>
            {s.directions && <p className="mt-3 rounded-lg bg-bg p-3 text-xs"><span className="font-medium">From the product page:</span> {s.directions}</p>}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="text-xs text-muted">How many each time
                <input type="number" min="0" step="any" value={s.dose?.count || ""} className={field}
                  onChange={(e) => update(i, { dose: e.target.value ? { count: Number(e.target.value), unit: s.dose?.unit ?? (isProtein(s) ? "scoop" : "capsule") } : undefined })} />
              </label>
              <label className="text-xs text-muted">Type
                <select value={s.dose?.unit ?? (isProtein(s) ? "scoop" : "capsule")} className={field} onChange={(e) => update(i, { dose: { count: s.dose?.count ?? 1, unit: e.target.value } })}>
                  {DOSE_UNITS.map((u) => <option key={u}>{u}</option>)}
                </select>
              </label>
              {isProtein(s) ? ([["proteinG", "Protein in one (g)"], ["kcal", "Calories in one"]] as const).map(([k, label]) => (
                <label key={k} className="text-xs text-muted">{label}
                  <input type="number" min="0" step="any" value={s[k] || ""} className={field} onChange={(e) => update(i, { [k]: e.target.value ? Number(e.target.value) : undefined })} />
                </label>
              )) : <>
              <label className="text-xs text-muted">Amount in one (see label)
                <input type="number" min="0" step="any" value={s.strength?.amount || ""} className={field}
                  onChange={(e) => update(i, { strength: e.target.value ? { amount: Number(e.target.value), unit: s.strength?.unit ?? "mg" } : undefined })} />
              </label>
              <label className="text-xs text-muted">Unit
                <select value={s.strength?.unit ?? "mg"} disabled={!s.strength} className={field} onChange={(e) => s.strength && update(i, { strength: { ...s.strength, unit: e.target.value } })}>
                  {STRENGTH_UNITS.map((u) => <option key={u}>{u}</option>)}
                </select>
              </label>
              </>}
            </div>
            {!isProtein(s) && <SupplementNutrients value={s.nutrients} unit={s.dose?.unit ?? "capsule"} onChange={(v) => update(i, { nutrients: v })} />}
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
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="text-xs text-muted">How often
                <select aria-label="How often" value={s.every ?? "day"} className={field}
                  onChange={(e) => update(i, e.target.value === "day" ? { every: undefined, on: undefined } : { every: e.target.value as "week" | "month", on: e.target.value === "week" ? 0 : 1 })}>
                  <option value="day">Every day</option>
                  <option value="week">Once a week</option>
                  <option value="month">Once a month</option>
                </select>
              </label>
              {s.every && (
                <label className="text-xs text-muted">On
                  <select aria-label="On" value={s.on ?? (s.every === "week" ? 0 : 1)} className={field} onChange={(e) => update(i, { on: Number(e.target.value) })}>
                    {s.every === "week"
                      ? WEEKDAYS.map((d, n) => <option key={d} value={n}>{d}</option>)
                      : Array.from({ length: 28 }, (_, n) => <option key={n} value={n + 1}>Day {n + 1}</option>)}
                  </select>
                </label>
              )}
            </div>
            {s.every && <p className="mt-2 text-xs text-muted">Today shows it only on that day. For nutrient goals, we spread it over the {s.every}.</p>}
            <p className="mt-3 text-sm">{isProtein(s) ? (serving ? <>Each time: <strong>{serving.protein} g protein{serving.kcal ? `, ${serving.kcal} kcal` : ""}</strong>. Counts when you mark it Done.</> : <span className="text-muted">Copy the protein and calories from your label.</span>) : total ? <>{s.every ? "Each time you take it" : "Daily total"}: <strong>{total}</strong></> : <span className="text-muted">Fill in how many and the amount to see your daily total.</span>}</p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              <button type="button" onClick={() => update(i, { paused: !s.paused, unchecked: s.unchecked })} className="text-brand-600">{s.paused ? "Resume" : "Pause"}</button>
              <button type="button" onClick={() => { setList((xs) => xs.filter((_, j) => j !== i)); setOpen(null); }} className="text-muted hover:text-fg">Remove</button>
              {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-fg">View product</a>}
            </div>
            </div>}
          </Card>
          </div>
        );
      })}
      </section>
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
