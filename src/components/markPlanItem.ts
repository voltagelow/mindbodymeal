// Saves a plan item as done, changed or skipped. Shared by the checklist and the "Next" card on Today.
import { actions } from "@/lib/store";
import { planEntryId, type PlanItem } from "@/lib/dayPlan";
import type { Check } from "@/lib/types";

export function markPlanItem(day: string, item: PlanItem, status: Check["status"], text = "") {
  const entryId = planEntryId(day, item.id);
  if (item.meal && item.foods) {
    if (status === "done") actions.addEntry({ id: entryId, time: Date.now(), meal: item.meal, text: item.title, items: item.foods }, day);
    else actions.removeEntry(entryId, day);
  }
  actions.patchDay({ checks: { [item.id]: { status, title: item.title.slice(0, 120), at: Date.now(), ...(status === "done" && item.supplement?.protein !== undefined ? { protein: item.supplement.protein, kcal: item.supplement.kcal ?? 0 } : {}), ...(text.trim() ? { note: text.trim().slice(0, 200) } : {}) } } }, day);
}
