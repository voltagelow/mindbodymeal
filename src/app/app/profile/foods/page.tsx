"use client";
import Link from "next/link";
import { useState } from "react";
import { actions, useStore } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { saveAccountProfile } from "@/lib/profileCloud";
import { parseProfile } from "@/lib/profileData";
import { INGREDIENTS, matchIngredients, type IngredientId } from "@/lib/meals";
import { INGREDIENT_SOURCES } from "@/lib/nutrition/ingredientNutrients";
import { MAX_MY_FOODS, MAX_PARTS, MY_UNITS, newMyFoodId } from "@/lib/myFoods";
import type { Macros, MyFood, Profile } from "@/lib/types";
import { Btn, Card, GhostBtn } from "@/components/ui";

const field = "mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm";
const num = (v: string) => v.replace(/[^\d.]/g, "");

/** Calories and protein for one unit of a food. */
function perUnit(f: Pick<MyFood, "parts" | "label">): { kcal: number; protein: number } {
  if (f.label) return { kcal: f.label.kcal, protein: f.label.protein };
  let kcal = 0, protein = 0;
  for (const [id, g] of f.parts ?? []) {
    const ing = INGREDIENTS[id as IngredientId];
    if (!ing) continue;
    kcal += (ing.n[0] * g) / 100; protein += (ing.n[1] * g) / 100;
  }
  return { kcal: Math.round(kcal), protein: Math.round(protein * 10) / 10 };
}

export default function MyFoods() {
  const { profile } = useStore();
  const [making, setMaking] = useState<"recipe" | "label" | null>(null);
  const [error, setError] = useState("");
  if (!profile) return null;
  const me = profile;
  const foods = me.myFoods ?? [];

  async function save(next: MyFood[]) {
    setError("");
    const checked = parseProfile({ ...me, myFoods: next } satisfies Profile);
    if (!checked) throw new Error("Check the food: it needs a name and sensible amounts.");
    const user = getFirebaseAuth()?.currentUser;
    if (user) await saveAccountProfile(user.uid, checked);
    actions.setProfile(checked);
  }

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <Link href="/app/profile" className="text-sm text-muted">‹ Profile</Link>
        <h1 className="text-2xl font-semibold">My foods</h1>
        <p className="text-sm text-muted">Foods you eat that aren&apos;t in our list. Add them to meals in My Plan, or log them in Today.</p>
      </header>

      {foods.length > 0 && (
        <Card className="!p-4">
          <ul className="divide-y divide-line">
            {foods.map((f) => {
              const u = perUnit(f);
              return (
                <li key={f.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{f.name}</p>
                    <p className="text-muted">1 {f.unit} · {u.kcal} kcal · {u.protein} g protein</p>
                    <p className="text-xs text-muted">{f.parts ? "Made from our ingredients: vitamins and minerals are counted." : "From a label: counts for calories and protein only."}</p>
                  </div>
                  <button type="button" aria-label={`Delete ${f.name}`} className="shrink-0 text-xs text-muted underline"
                    onClick={() => void save(foods.filter((x) => x.id !== f.id)).catch((e: Error) => setError(e.message))}>Delete</button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {error && <p role="alert" className="text-sm text-protein">{error}</p>}

      {!making && (foods.length >= MAX_MY_FOODS
        ? <p className="text-sm text-muted">You have {MAX_MY_FOODS} foods, the most we keep. Delete one to add another.</p>
        : (
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => setMaking("recipe")} className="rounded-2xl border border-line bg-card p-4 text-left hover:border-brand-400">
              <span className="font-semibold">Make it from ingredients</span>
              <span className="mt-1 block text-sm text-muted">For home cooking, like your own sambar. We work out calories, protein and all vitamins and minerals.</span>
            </button>
            <button type="button" onClick={() => setMaking("label")} className="rounded-2xl border border-line bg-card p-4 text-left hover:border-brand-400">
              <span className="font-semibold">Copy it from a label</span>
              <span className="mt-1 block text-sm text-muted">For packed food, like a protein bar. Counts for calories and protein only.</span>
            </button>
          </div>
        ))}

      {making && (
        <FoodForm kind={making} onCancel={() => setMaking(null)}
          onSave={async (f) => { await save([...foods, { ...f, id: newMyFoodId(foods.map((x) => x.id)) }]); setMaking(null); }} />
      )}
    </div>
  );
}

function FoodForm({ kind, onSave, onCancel }: { kind: "recipe" | "label"; onSave: (f: Omit<MyFood, "id">) => Promise<void>; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [unit, setUnit] = useState<string>(kind === "recipe" ? "katori" : "serving");
  const [parts, setParts] = useState<[IngredientId, string][]>([]);
  const [find, setFind] = useState("");
  const [label, setLabel] = useState<Record<keyof Macros, string>>({ kcal: "", protein: "", carbs: "", fat: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const recipe = parts.filter(([, g]) => Number(g) > 0).map(([id, g]): [string, number] => [id, Number(g)]);
  const u = kind === "recipe" ? perUnit({ parts: recipe }) : { kcal: Number(label.kcal) || 0, protein: Number(label.protein) || 0 };
  const noData = kind === "recipe" ? parts.filter(([id]) => INGREDIENT_SOURCES[id].match === "missing").map(([id]) => INGREDIENTS[id].name) : [];
  const found = find.trim() ? [...new Set([
    ...(Object.keys(INGREDIENTS) as IngredientId[]).filter((id) => INGREDIENTS[id].name.toLowerCase().includes(find.trim().toLowerCase())),
    ...matchIngredients(find),
  ])].filter((id) => !parts.some(([p]) => p === id)).slice(0, 8) : [];

  async function submit() {
    setError("");
    if (!name.trim()) return setError("Give the food a name.");
    if (kind === "recipe" && !recipe.length) return setError("Add at least one ingredient with its grams.");
    if (kind === "label" && (label.kcal === "" || label.protein === "")) return setError("Enter at least calories and protein from the label.");
    setBusy(true);
    try {
      await onSave(kind === "recipe"
        ? { name: name.trim(), unit, parts: recipe }
        : { name: name.trim(), unit, label: { kcal: Number(label.kcal), protein: Number(label.protein), carbs: Number(label.carbs) || 0, fat: Number(label.fat) || 0 } });
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
    finally { setBusy(false); }
  }

  return (
    <Card className="!p-4 space-y-4">
      <h2 className="font-semibold">{kind === "recipe" ? "Make a food from ingredients" : "Copy a food from a label"}</h2>
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <label className="text-sm">Name<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={kind === "recipe" ? "e.g. Mom's sambar" : "e.g. Protein bar"} className={field} /></label>
        <label className="text-sm">One unit is 1
          <select value={unit} onChange={(e) => setUnit(e.target.value)} className={field}>{MY_UNITS.map((x) => <option key={x}>{x}</option>)}</select>
        </label>
      </div>

      {kind === "recipe" ? (
        <div>
          <p className="text-sm font-medium">What goes into 1 {unit}, raw, in grams</p>
          {parts.length > 0 && (
            <ul className="mt-2 space-y-2">
              {parts.map(([id, g], k) => (
                <li key={id} className="flex items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{INGREDIENTS[id].name}</span>
                  <input aria-label={`Grams of ${INGREDIENTS[id].name}`} inputMode="decimal" value={g} placeholder="g"
                    onChange={(e) => setParts(parts.map((p, i) => (i === k ? [p[0], num(e.target.value)] : p)))} className="w-20 rounded-xl border border-line bg-bg px-2 py-1.5 text-right tabular-nums" />
                  <span className="text-muted">g</span>
                  <button type="button" aria-label={`Remove ${INGREDIENTS[id].name}`} onClick={() => setParts(parts.filter((_, i) => i !== k))} className="text-xs text-muted underline">Remove</button>
                </li>
              ))}
            </ul>
          )}
          {parts.length < MAX_PARTS && (
            <>
              <input aria-label="Find an ingredient" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find an ingredient, e.g. toor or drumstick" className={field} />
              {found.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {found.map((id) => <button key={id} type="button" onClick={() => { setParts([...parts, [id, ""]]); setFind(""); }} className="rounded-full border border-line px-3 py-1 text-sm hover:border-brand-400">+ {INGREDIENTS[id].name}</button>)}
                </div>
              )}
              {find.trim() && !found.length && <p className="mt-2 text-xs text-muted">Not in our ingredients. Pick the closest one, or copy the food from a label instead.</p>}
            </>
          )}
          {noData.length > 0 && <p className="mt-2 text-xs text-muted">We have no vitamin data for {noData.join(", ")}, so vitamins will count as partly unknown.</p>}
        </div>
      ) : (
        <div>
          <p className="text-sm font-medium">From the label, for 1 {unit}</p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {([["kcal", "Calories (kcal)"], ["protein", "Protein (g)"], ["carbs", "Carbs (g)"], ["fat", "Fat (g)"]] as const).map(([k, l]) => (
              <label key={k} className="text-sm">{l}<input inputMode="decimal" value={label[k]} onChange={(e) => setLabel({ ...label, [k]: num(e.target.value) })} className={field} /></label>
            ))}
          </div>
        </div>
      )}

      <p role="status" className="rounded-xl bg-bg p-3 text-sm tabular-nums">1 {unit}: about <strong>{u.kcal} kcal</strong> and <strong>{u.protein} g protein</strong>.</p>
      {error && <p role="alert" className="text-sm text-protein">{error}</p>}
      <div className="flex items-center gap-4">
        <Btn onClick={submit} disabled={busy}>{busy ? "Saving…" : "Save food"}</Btn>
        <GhostBtn onClick={onCancel}>Cancel</GhostBtn>
      </div>
    </Card>
  );
}
