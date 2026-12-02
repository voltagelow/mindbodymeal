import { planAccess, type DayPlan } from "@/lib/dayPlan";

export function PlanTag({ source }: { source: DayPlan["source"] }) {
  const { label, help } = planAccess(source);
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
      <span className={`rounded-full px-3 py-1 text-xs font-medium ${source === "coach" ? "bg-fg text-bg" : "bg-brand-100 text-brand-700 dark:bg-brand-700/30 dark:text-brand-100"}`}>{label}</span>
      {help}
    </p>
  );
}
