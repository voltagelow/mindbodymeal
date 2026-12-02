"use client";
import Link from "next/link";
import { useState } from "react";
import { actions } from "@/lib/store";
import { isOwnItem, planEntryId, type PlanItem } from "@/lib/dayPlan";
import type { Check, DayRecord } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { Card } from "@/components/ui";

const STATUS = { done: "Done", changed: "Changed", skipped: "Skipped" };

export function PlanChecklist({ day, items, record }: { day: string; items: PlanItem[]; record: DayRecord }) {
  const [asking, setAsking] = useState<{ id: string; status: "changed" | "skipped" } | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  function mark(item: PlanItem, status: Check["status"], text = "") {
    setError("");
    try {
      const entryId = planEntryId(day, item.id);
      if (item.meal && item.food) {
        if (status === "done") actions.addEntry({ id: entryId, time: Date.now(), meal: item.meal, text: item.title, items: [item.food] }, day);
        else actions.removeEntry(entryId, day);
      }
      actions.patchDay({ checks: { [item.id]: { status, title: item.title.slice(0, 120), at: Date.now(), ...(text.trim() ? { note: text.trim().slice(0, 200) } : {}) } } }, day);
      setAsking(null); setNote("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
  }
  function undo(item: PlanItem) {
    setError("");
    try {
      if (item.meal) actions.removeEntry(planEntryId(day, item.id), day);
      actions.patchDay({ checks: { [item.id]: null } }, day);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
  }

  const finished = items.filter((i) => record.checks[i.id]).length;
  // Items marked earlier that are no longer in the plan stay visible.
  const old = Object.entries(record.checks).filter(([id]) => !items.some((i) => i.id === id));
  const pill = "rounded-full border border-line px-3 py-1.5 text-sm hover:border-brand-400";

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Checklist</h2>
        <span className="text-sm text-muted">{finished} of {items.length} marked</span>
      </div>
      {error && <p role="alert" className="text-sm text-protein">{error}</p>}
      {items.map((item) => {
        const check = record.checks[item.id];
        return (
          <Card key={item.id} className="!p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-700/20 dark:text-brand-400"><Icon name={item.kind} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">{item.when}{isOwnItem(item.id) ? " · added by you" : " · from my plan"}</p>
                <h3 className="font-medium">
                  {item.supplement
                    ? <Link href={`/app/profile/supplements#supplement-${item.supplement.index}`} className="underline decoration-line underline-offset-4 hover:text-brand-600">{check?.title ?? item.title}</Link>
                    : check?.title ?? item.title}
                </h3>
                {!check && item.detail && <p className="text-sm text-muted">{item.detail}</p>}
                {!check && item.food && <p className="text-xs text-muted">≈ {item.food.kcal} kcal</p>}
                {check?.note && <p className="text-sm text-muted">{check.note}</p>}
              </div>
              {check && (
                <div className="shrink-0 text-right text-sm">
                  <span className={check.status === "skipped" ? "text-muted" : "font-medium text-brand-600"}>{check.status === "done" ? "✓ " : ""}{STATUS[check.status]}</span>
                  <button type="button" aria-label={`Undo ${item.title}`} onClick={() => undo(item)} className="block w-full text-right text-xs text-muted underline">Undo</button>
                </div>
              )}
            </div>
            {!check && asking?.id !== item.id && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" aria-label={`Done: ${item.title}`} onClick={() => mark(item, "done")} className="rounded-full bg-brand-600 px-4 py-1.5 text-sm text-white hover:bg-brand-700">Done</button>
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
      {old.map(([id, c]) => <p key={id} className="px-1 text-sm text-muted">{c.title}: {STATUS[c.status].toLowerCase()} (no longer on your list)</p>)}
    </section>
  );
}
