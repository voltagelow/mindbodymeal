"use client";
import Link from "next/link";
import { useState } from "react";
import { actions } from "@/lib/store";
import { isOwnItem, matchChecks, planEntryId, type PlanItem } from "@/lib/dayPlan";
import type { Check, DayRecord, Entry, MealType } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { MealCalories } from "@/components/MealCalories";
import { Card } from "@/components/ui";

const MEALS: MealType[] = ["breakfast", "lunch", "snack", "dinner"];
const STATUS = { done: "Done", changed: "Changed", skipped: "Skipped" };

export function PlanChecklist({ day, items, record, entries, onRemove }: { day: string; items: PlanItem[]; record: DayRecord; entries: Entry[]; onRemove: (id: string) => void }) {
  const { byItem, left } = matchChecks(items, record.checks);
  const [asking, setAsking] = useState<{ id: string; status: "changed" | "skipped" } | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const extras = (item: PlanItem) => entries.filter((e) => e.meal === item.meal && e.id !== planEntryId(day, item.id));
  function done(item: PlanItem) {
    if (item.meal && extras(item).length) setConfirming(item.id);
    else mark(item, "done");
  }
  function replace(item: PlanItem) {
    const old = extras(item);
    mark(item, "done");
    old.forEach((e) => onRemove(e.id));
  }

  function mark(item: PlanItem, status: Check["status"], text = "") {
    setError("");
    try {
      const entryId = planEntryId(day, item.id);
      if (item.meal && item.foods) {
        if (status === "done") actions.addEntry({ id: entryId, time: Date.now(), meal: item.meal, text: item.title, items: item.foods }, day);
        else actions.removeEntry(entryId, day);
      }
      actions.patchDay({ checks: { [item.id]: { status, title: item.title.slice(0, 120), at: Date.now(), ...(status === "done" && item.supplement?.protein !== undefined ? { protein: item.supplement.protein, kcal: item.supplement.kcal ?? 0 } : {}), ...(text.trim() ? { note: text.trim().slice(0, 200) } : {}) } } }, day);
      setAsking(null); setNote(""); setConfirming(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
  }
  function undo(item: PlanItem) {
    setError("");
    try {
      if (item.meal) actions.removeEntry(planEntryId(day, item.id), day);
      actions.patchDay({ checks: { [byItem[item.id]?.id ?? item.id]: null } }, day);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
  }

  const finished = Object.keys(byItem).length;
  const pill = "rounded-full border border-line px-3 py-1.5 text-sm hover:border-brand-400";

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Checklist</h2>
        <span className="text-sm text-muted">{finished} of {items.length} marked</span>
      </div>
      {error && <p role="alert" className="text-sm text-protein">{error}</p>}
      {items.map((item) => {
        const check = byItem[item.id]?.check;
        return (
          <Card key={item.id} className="!p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-700/20 dark:text-brand-400"><Icon name={item.kind} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">{item.when}{isOwnItem(item.id) ? " · added by you" : " · from my plan"}</p>
                {!(check && item.meal && entries.some((e) => e.meal === item.meal)) && <h3 className="font-medium">
                  {item.supplement
                    ? <Link href={`/app/profile/supplements#supplement-${item.supplement.index}`} className="underline decoration-line underline-offset-4 hover:text-brand-600">{check?.title ?? item.title}</Link>
                    : check?.title ?? item.title}
                </h3>}
                {!check && item.detail && <p className="text-sm text-muted">{item.detail}</p>}
                {!check && item.kcal && <p className="text-xs text-muted">≈ {item.kcal} kcal planned</p>}
                {item.meal && <MealCalories entries={entries} meal={item.meal} day={day} onRemove={onRemove} />}
                {item.supplement?.protein !== undefined && <p className="text-xs text-muted">{[item.supplement.protein ? `${item.supplement.protein} g protein` : "", item.supplement.kcal ? `${item.supplement.kcal} kcal` : ""].filter(Boolean).join(" · ")}</p>}
                {check?.note && <p className="text-sm text-muted">{check.note}</p>}
              </div>
              {check && (
                <div className="shrink-0 text-right text-sm">
                  <span className={check.status === "skipped" ? "text-muted" : "font-medium text-brand-600"}>{check.status === "done" ? "✓ " : ""}{STATUS[check.status]}</span>
                  <button type="button" aria-label={`Undo ${item.title}`} onClick={() => undo(item)} className="block w-full text-right text-xs text-muted underline">Undo</button>
                </div>
              )}
            </div>
            {!check && confirming === item.id && (
              <div role="alert" className="mt-3 rounded-xl bg-bg p-3 text-sm">
                <p>You already added food for this meal. Add the planned meal to it, or replace what you added?</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => mark(item, "done")} className="rounded-full bg-brand-600 px-4 py-1.5 text-sm text-white">Add to it</button>
                  <button type="button" onClick={() => replace(item)} className={pill}>Replace it</button>
                  <button type="button" onClick={() => setConfirming(null)} className={pill}>Cancel</button>
                </div>
              </div>
            )}
            {!check && confirming !== item.id && asking?.id !== item.id && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" aria-label={`Done: ${item.title}`} onClick={() => done(item)} className="rounded-full bg-brand-600 px-4 py-1.5 text-sm text-white hover:bg-brand-700">Done</button>
                {item.meal
                  ? <Link href={`/app/log?meal=${item.meal}&day=${day}&plan=${item.id}`} className={pill}>Changed</Link>
                  : <button type="button" onClick={() => { setNote(""); setAsking({ id: item.id, status: "changed" }); }} className={pill}>Changed</button>}
                <button type="button" onClick={() => { setNote(""); setAsking({ id: item.id, status: "skipped" }); }} className={pill}>Skip</button>
              </div>
            )}
            {!check && asking?.id === item.id && (
              <form className="mt-3" onSubmit={(e) => { e.preventDefault(); mark(item, asking.status, note); }}>
                <label className="text-xs text-muted">{asking.status === "changed" ? "What did you do instead?" : "Why? (optional)"}
                  <input autoFocus maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg" />
                </label>
                <div className="mt-2 flex gap-2">
                  <button disabled={asking.status === "changed" && !note.trim()} className="rounded-full bg-brand-600 px-4 py-1.5 text-sm text-white disabled:opacity-50">Save</button>
                  <button type="button" onClick={() => setAsking(null)} className={pill}>Cancel</button>
                </div>
              </form>
            )}
          </Card>
        );
      })}
      {MEALS.filter((m) => entries.some((e) => e.meal === m) && !items.some((i) => i.meal === m)).map((m) => (
        <Card key={m} className="!p-4">
          <p className="text-xs capitalize text-muted">{m}</p>
          <MealCalories entries={entries} meal={m} day={day} onRemove={onRemove} />
        </Card>
      ))}
      {left.map(([id, c]) => <p key={id} className="px-1 text-sm text-muted">{c.title}: {STATUS[c.status].toLowerCase()} (you removed it from your list later)</p>)}
    </section>
  );
}
