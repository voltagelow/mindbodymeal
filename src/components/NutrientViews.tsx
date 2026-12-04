// Shared pieces for showing nutrient goals: a headline, a status bar, and one row per nutrient.
import type { ReactNode } from "react";
import type { Row } from "@/lib/nutrition/analyse";
import { UL_SOURCE, type Status } from "@/lib/nutrition/nutrients";

/** Low and too-high are both "needs attention". Colour always comes with an icon and a word. */
type Group = "attention" | "improve" | "good" | "unknown";
export const GROUP: Record<Group, { label: string; icon: string; fill: string; chip: string }> = {
  attention: { label: "Needs attention", icon: "!", fill: "bg-bad", chip: "bg-bad/15 text-fg" },
  improve: { label: "Could improve", icon: "~", fill: "bg-warn", chip: "bg-warn/25 text-fg" },
  good: { label: "On target", icon: "✓", fill: "bg-good", chip: "bg-good/15 text-fg" },
  unknown: { label: "Not enough data", icon: "?", fill: "bg-muted/40", chip: "bg-line text-muted" },
};
export const groupOf = (s: Status): Group => (s === "low" || s === "high" || s === "over" ? "attention" : s);
const ORDER: Group[] = ["attention", "improve", "good", "unknown"];

const fmt = (n: number) => (n >= 100 ? Math.round(n).toLocaleString() : String(+n.toFixed(1)));
/** "Vitamin D" becomes "vitamin D", in the middle of a sentence. */
const lower = (name: string) => name[0].toLowerCase() + name.slice(1);
const list = (names: string[]) => names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** One sentence that says what matters most. */
export function headline(rows: Row[]): string {
  const over = rows.filter((r) => r.status === "over").map((r) => lower(r.info.name));
  if (over.length) return `Above the safe upper limit for ${list(over)}. Talk to your doctor before taking more.`;
  const low = rows.filter((r) => r.status === "low").map((r) => r.info.name);
  const high = rows.filter((r) => r.status === "high").map((r) => lower(r.info.name));
  const parts = [low.length ? `Low in ${list(low.slice(0, 3))}${low.length > 3 ? ` and ${low.length - 3} more` : ""}.` : "", high.length ? `Too much ${list(high)}.` : ""].filter(Boolean);
  if (parts.length) return parts.join(" ");
  if (rows.every((r) => r.status === "unknown")) return "We can't tell yet: too much of this food isn't in our list.";
  return rows.some((r) => r.status === "improve") ? "No big gaps. A few could be a little higher." : "You hit every goal we can measure.";
}

/** The big number, one sentence, and a bar split by status. */
export function GoalsSummary({ rows, caption, children }: { rows: Row[]; caption: string; children?: ReactNode }) {
  const count = (g: Group) => rows.filter((r) => groupOf(r.status) === g).length;
  const good = count("good");
  return (
    <div>
      <p className="text-sm text-muted">{caption}</p>
      <p className="mt-1 flex items-baseline gap-2">
        <span className="text-5xl font-semibold">{good}</span>
        <span className="text-lg text-muted">of {rows.length} nutrient goals hit</span>
      </p>
      <p className="mt-2 font-medium">{headline(rows)}</p>
      <div className="mt-3 flex h-3 gap-0.5" role="img" aria-label={ORDER.map((g) => `${count(g)} ${GROUP[g].label.toLowerCase()}`).join(", ")}>
        {ORDER.filter((g) => count(g)).map((g) => (
          <div key={g} title={`${GROUP[g].label}: ${count(g)}`} className={`h-full rounded ${GROUP[g].fill}`} style={{ flexGrow: count(g) }} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {ORDER.filter((g) => count(g)).map((g) => (
          <li key={g} className="flex items-center gap-1.5">
            <span aria-hidden className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-white ${GROUP[g].fill}`}>{GROUP[g].icon}</span>
            {count(g)} {GROUP[g].label.toLowerCase()}
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}

/** How far along the goal is: the bar is full at the target (or at the limit). */
export function percentOf(r: Row) {
  if (!r.target) return 0;
  const pct = Math.round((r.amount / r.target) * 100);
  // Just under the goal shouldn't read "100%" next to "Could improve".
  return r.amount < r.target && pct >= 100 ? 99 : pct;
}

/** A short row with a bar. Tap it to see the details. */
export function NutrientRow({ row: r, children }: { row: Row; children?: ReactNode }) {
  const g = GROUP[groupOf(r.status)];
  const limit = r.info.kind.type === "kcalShareMax";
  const pct = percentOf(r);
  // The upper limit matters once supplements are involved, or if it's crossed.
  const ul = !!r.info.ul && (r.supplement > 0 || r.status === "over");
  return (
    <li>
      <details className="group rounded-xl px-1 py-2 open:bg-bg">
        <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
          <span aria-hidden className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${g.fill}`}>{g.icon}</span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-2">
              <span className="truncate font-medium">{r.info.name}</span>
              <span className="shrink-0 text-sm tabular-nums">
                {r.status === "unknown" ? <span className="text-muted">No data</span> : <>{pct}%<span className="text-muted">{limit ? " of limit" : ""}</span></>}
              </span>
            </span>
            {r.status !== "unknown" && (
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
                <span className={`block h-full rounded-full ${g.fill}`} style={{ width: `${Math.min(100, pct)}%` }} />
              </span>
            )}
          </span>
          <span className="sr-only">{g.label}</span>
        </summary>
        <div className="mt-2 space-y-2 pl-8 text-sm">
          <p><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${g.chip}`}>{g.label}</span></p>
          {r.status === "unknown"
            ? <p className="text-muted">We only have data for about {Math.round(r.measured * 100)}% of this food, so we can&apos;t say.</p>
            : <p className="tabular-nums">About {fmt(r.amount)} {r.info.unit} a day. {limit ? "Keep under" : "Goal"}: {fmt(r.target)} {r.info.unit}.
                {r.measured < 0.995 && <span className="text-muted"> Based on about {Math.round(r.measured * 100)}% of the food.</span>}</p>}
          {r.supplement > 0 && <p className="tabular-nums">From food: {fmt(r.food)} {r.info.unit}. From supplements: {fmt(r.supplement)} {r.info.unit}.</p>}
          {r.sources.length > 1 && <p>This comes from {r.sources.length} of your supplements: {list(r.sources)}.</p>}
          {r.status === "over" && <p role="alert" className="font-medium">This is above the safe upper limit. Talk to your doctor before taking more.</p>}
          {ul && (
            <p className="tabular-nums">
              Safe upper limit{r.info.ul!.supplementOnly ? " from supplements" : ""}: {fmt(r.info.ul!.amount)} {r.info.unit} a day.
              {r.info.ul!.note && ` ${r.info.ul!.note}`}
              {r.info.ul!.supplementOnly && !r.info.ul!.note && <span className="text-muted"> This limit is for supplements only, because food doesn&apos;t reach it.</span>}
            </p>
          )}
          <p className="text-muted">{r.info.why}{r.info.caution && ` ${r.info.caution}`}</p>
          {children}
          <p className="text-xs text-muted">Goal from {r.info.source}{ul && `. Upper limit from the ${UL_SOURCE}`}.</p>
        </div>
      </details>
    </li>
  );
}
