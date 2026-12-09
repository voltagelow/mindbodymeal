import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl border border-line bg-card p-5 ${className}`}>{children}</div>;
}

export function Ring({ value, max, size = 132, label, sub }: { value: number; max: number; size?: number; label: string; sub: string }) {
  const r = 52, c = 2 * Math.PI * r;
  const pct = max ? Math.min(value / max, 1) : 0;
  const over = value > max;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="-rotate-90" width={size} height={size} role="img" aria-label={`${label} ${sub}`}>
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--line)" strokeWidth="11" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={over ? "var(--tertiary)" : "var(--brand-600)"} strokeWidth="11"
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: "stroke-dashoffset .6s ease" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-2xl font-semibold tabular-nums">{label}</span>
        <span className="text-xs text-muted">{sub}</span>
      </div>
    </div>
  );
}

export function MacroBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className="tabular-nums text-muted">{Math.round(value)} / {max} g</span>
      </div>
      <div className="h-2.5 rounded-full bg-line">
        <div className="h-2.5 rounded-full" style={{ width: `${pct}%`, background: color, transition: "width .6s ease" }} />
      </div>
    </div>
  );
}

export const Btn = ({ className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button {...p} className={`min-h-11 rounded-full bg-brand-600 px-6 py-2.5 text-[15px] font-semibold text-on-brand hover:bg-brand-700 disabled:opacity-40 ${className}`} />
);

export const GhostBtn = ({ className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button {...p} className={`min-h-11 rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold hover:bg-soft disabled:opacity-40 ${className}`} />
);
