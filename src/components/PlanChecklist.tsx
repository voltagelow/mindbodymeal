"use client";
import { proteinPowderLogged } from "@/lib/dayData";
import Link from "next/link";
import { useState } from "react";
import { actions } from "@/lib/store";
import { isOwnItem, matchChecks, planEntryId, type PlanItem } from "@/lib/dayPlan";
import type { Check, DayRecord, Entry, MealType, Profile } from "@/lib/types";
import { Icon } from "@/components/Icon";
import { MealCalories } from "@/components/MealCalories";
import { markPlanItem } from "@/components/markPlanItem";
import { Card } from "@/components/ui";
import { dayKey } from "@/lib/nutrition";
import { MealEditor } from "@/components/MealEditor";
import type { PlanEditor } from "@/components/usePlanEditor";

const MEALS: MealType[] = ["breakfast", "lunch", "snack", "dinner"];
const STATUS = { done: "Done", changed: "Changed", skipped: "Skipped" };

interface Props {
  day: string; items: PlanItem[]; record: DayRecord; entries: Entry[]; onRemove: (id: string) => void;
  /** Lets the person change planned meals right on their card. */
  profile?: Profile; editor?: PlanEditor;
}

export function PlanChecklist({ day, items, record, entries, onRemove, profile, editor }: Props) {
  // A day still to come can be planned, but nothing on it can be marked yet.
  const ahead = day > dayKey();
  const [editing, setEditing] = useState<string | null>(null);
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
      markPlanItem(day, item, status, text);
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
  const pill = "inline-flex min-h-11 items-center gap-1 rounded-full border border-line bg-card px-4 text-[13px] font-semibold hover:bg-soft";

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-semibold">Planned for {dayKey() === day ? "today" : "this day"}</h2>
        {!ahead && <span className="text-[13px] text-muted tabular-nums">{finished} of {items.length} marked</span>}
      </div>
      {(error || editor?.error) && <p role="alert" className="text-sm text-protein">{error || editor?.error}</p>}
      <div className="grid items-start gap-4 md:grid-cols-2">
      {items.map((item) => {
        const check = byItem[item.id]?.check;
        return (
          <article key={item.id} className={`flex h-full flex-col justify-between gap-4 rounded-3xl p-5 ${check?.status === "done" ? "border-2 border-brand-600 bg-soft" : "border border-line bg-card"}`}>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700"><Icon name={item.kind} /></span>
              <div className="min-w-0 flex-1">
                <p className={`text-[13px] font-medium uppercase tracking-wide ${check?.status === "done" ? "text-brand-600" : "text-muted"}`}>{item.when}<span className="normal-case tracking-normal">{isOwnItem(item.id) ? " · added by you" : " · from my plan"}</span></p>
                {!(check && item.meal && entries.some((e) => e.meal === item.meal)) && <h3 className="font-display text-xl font-semibold">
                  {item.supplement
                    ? <Link href={`/app/profile/supplements#supplement-${item.supplement.index}`} className="underline decoration-line underline-offset-4 hover:text-brand-600">{check?.title ?? item.title}</Link>
                    : check?.title ?? item.title}
                </h3>}
                {!check && item.detail && <p className="text-sm text-muted">{item.detail}</p>}
                {!check && item.kcal && <p className="text-[15px] text-muted tabular-nums">≈ {item.kcal} kcal{item.protein ? ` · ${Math.round(item.protein)} g protein` : ""}</p>}
                {item.meal && <MealCalories entries={entries} meal={item.meal} day={day} onRemove={onRemove} />}
                {item.supplement?.protein !== undefined && <p className="text-xs text-muted">{[item.supplement.protein ? `${item.supplement.protein} g protein` : "", item.supplement.kcal ? `${item.supplement.kcal} kcal` : ""].filter(Boolean).join(" · ")}</p>}
                {!!item.supplement?.protein && proteinPowderLogged(entries) > 0 && <p className="text-xs text-muted">You logged protein powder in a meal, so we count it once.</p>}
                {check?.note && <p className="text-sm text-muted">{check.note}</p>}
              </div>
              {profile?.food && editor?.editable(item) && editing !== item.id && (
                <button type="button" aria-label={`Edit ${item.when}`} onClick={() => { setEditing(item.id); editor.setError(""); }}
                  className="min-h-11 shrink-0 rounded-full px-3 text-[13px] font-semibold text-brand-600 hover:bg-soft">Edit</button>
              )}
            </div>
            {profile?.food && editor?.editable(item) && editing === item.id && (
              <MealEditor item={item} profile={profile} editor={editor} onClose={() => setEditing(null)} />
            )}
            {check && (
              <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                <button type="button" aria-label={`Undo ${item.title}`} onClick={() => undo(item)} className="text-[13px] font-medium text-muted underline underline-offset-4">Undo</button>
                <span className={`inline-flex min-h-11 items-center gap-1 rounded-full px-4 text-[13px] font-semibold ${check.status === "done" ? "bg-brand-600 text-on-brand" : "bg-soft text-muted"}`}>
                  {check.status === "done" && <Icon name="check" className="h-4 w-4" />}{check.status === "done" ? "Logged" : STATUS[check.status]}
                </span>
              </div>
            )}
            {!check && confirming === item.id && (
              <div role="alert" className="rounded-xl bg-soft p-3 text-sm">
                <p>You already added food for this meal. Add the planned meal to it, or replace what you added?</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => mark(item, "done")} className="min-h-11 rounded-full bg-brand-600 px-4 text-sm text-on-brand">Add to it</button>
                  <button type="button" onClick={() => replace(item)} className={pill}>Replace it</button>
                  <button type="button" onClick={() => setConfirming(null)} className={pill}>Cancel</button>
                </div>
              </div>
            )}
            {!check && !ahead && confirming !== item.id && asking?.id !== item.id && editing !== item.id && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <div className="flex flex-wrap gap-2">
                  {item.meal
                    ? <Link href={`/app/log?meal=${item.meal}&day=${day}&plan=${item.id}`} className={pill}>Ate something else</Link>
                    : <button type="button" onClick={() => { setNote(""); setAsking({ id: item.id, status: "changed" }); }} className={pill}>Did something else</button>}
                  <button type="button" onClick={() => { setNote(""); setAsking({ id: item.id, status: "skipped" }); }} className={pill}>Skip</button>
                </div>
                <button type="button" aria-label={`Done: ${item.title}`} onClick={() => done(item)} className="inline-flex min-h-11 items-center gap-1 rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-on-brand hover:bg-brand-700"><Icon name="checkCircle" className="h-4 w-4" />{item.meal ? "Mark eaten" : "Done"}</button>
              </div>
            )}
            {!check && asking?.id === item.id && (
              <form onSubmit={(e) => { e.preventDefault(); mark(item, asking.status, note); }}>
                <label className="text-xs text-muted">{asking.status === "changed" ? "What did you do instead?" : "Why? (optional)"}
                  <input autoFocus maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg" />
                </label>
                <div className="mt-2 flex gap-2">
                  <button disabled={asking.status === "changed" && !note.trim()} className="rounded-full bg-brand-600 px-4 py-1.5 text-sm text-on-brand disabled:opacity-50">Save</button>
                  <button type="button" onClick={() => setAsking(null)} className={pill}>Cancel</button>
                </div>
              </form>
            )}
          </article>
        );
      })}
      </div>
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
