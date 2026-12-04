"use client";
import { useState } from "react";
import { NUTRIENTS, type NutrientKey } from "@/lib/nutrition/nutrients";
import { LABEL_NUTRIENTS, labelUnits } from "@/lib/supplements";

const field = "mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg";
const info = (k: NutrientKey) => NUTRIENTS.find((n) => n.key === k)!;
const fmt = (n: number) => String(+n.toFixed(2));

type Amounts = Partial<Record<NutrientKey, number>>;

/**
 * The vitamins and minerals in one unit of a supplement, copied from its label.
 * Saved in our own units, so they add up with food.
 */
export function SupplementNutrients({ value, unit, onChange }: { value?: Amounts; unit: string; onChange: (v: Amounts | undefined) => void }) {
  const [key, setKey] = useState<NutrientKey | "">("");
  const [amount, setAmount] = useState("");
  const [from, setFrom] = useState(0);
  const listed = Object.entries(value ?? {}) as [NutrientKey, number][];
  const left = LABEL_NUTRIENTS.filter((k) => value?.[k] === undefined);
  const units = key ? labelUnits(key) : [];

  function add() {
    if (!key || !(Number(amount) > 0)) return;
    onChange({ ...value, [key]: +(Number(amount) * units[from].factor).toFixed(3) });
    setKey(""); setAmount(""); setFrom(0);
  }
  function remove(k: NutrientKey) {
    const next = { ...value };
    delete next[k];
    onChange(Object.keys(next).length ? next : undefined);
  }

  return (
    <details className="mt-3 rounded-lg border border-line p-3" open={listed.length > 0}>
      <summary className="cursor-pointer text-sm font-medium">Vitamins and minerals (optional)</summary>
      <p className="mt-1 text-xs text-muted">Copy them from the label, for 1 {unit}. We add them to what your food gives and warn you if you go over a safe limit. We never suggest how much to take.</p>
      {listed.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm">
          {listed.map(([k, n]) => (
            <li key={k} className="flex items-center justify-between gap-2">
              <span>{info(k).name}: <span className="tabular-nums">{fmt(n)} {info(k).unit}{k === "vitD" ? ` (${Math.round(n * 40).toLocaleString()} IU)` : ""}{k === "folate" ? " DFE" : ""}</span></span>
              <button type="button" aria-label={`Remove ${info(k).name}`} onClick={() => remove(k)} className="text-xs text-muted underline">Remove</button>
            </li>
          ))}
        </ul>
      )}
      {left.length > 0 && (
        <div className="mt-2 grid grid-cols-[1fr_5rem_auto] items-end gap-2">
          <label className="text-xs text-muted">Nutrient
            <select aria-label="Nutrient" value={key} className={field} onChange={(e) => { setKey(e.target.value as NutrientKey | ""); setFrom(0); }}>
              <option value="">Choose…</option>
              {left.map((k) => <option key={k} value={k}>{info(k).name}</option>)}
            </select>
          </label>
          <label className="text-xs text-muted">Amount
            <input aria-label="Amount" inputMode="decimal" value={amount} disabled={!key} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} className={field} />
          </label>
          {units.length > 1
            ? <label className="text-xs text-muted">Unit
                <select aria-label="Unit" value={from} className={field} onChange={(e) => setFrom(Number(e.target.value))}>
                  {units.map((u, n) => <option key={u.unit} value={n}>{u.unit}</option>)}
                </select>
              </label>
            : <span className="pb-2 text-sm text-muted">{units[0]?.unit ?? ""}</span>}
          <button type="button" disabled={!key || !(Number(amount) > 0)} onClick={add}
            className="col-span-3 justify-self-start rounded-full border border-line px-3 py-1.5 text-sm disabled:opacity-50">Add</button>
        </div>
      )}
      {key && ["magnesium", "zinc", "calcium", "iron"].includes(key) && <p className="mt-2 text-xs text-muted">Enter the mineral itself. Labels often say something like &quot;magnesium glycinate 400 mg (elemental magnesium 80 mg)&quot;: enter 80.</p>}
      {key === "folate" && <p className="mt-2 text-xs text-muted">Labels usually say folic acid. Your body takes in more of it than folate from food, so we count it 1.7 times.</p>}
    </details>
  );
}
