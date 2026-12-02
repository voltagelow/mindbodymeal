export interface StrengthLabel { unit: string; strength: { amount: number; unit: string } }

const GENERIC = new Set(["capsule", "tablet", "softgel", "supplement", "strength", "complex", "pack", "extra", "with", "for", "the", "and", "of", "natural", "organic", "powder", "oil", "vitamin", "high", "triple", "double", "ultimate", "pure", "nutrition", "women", "men", "health", "support", "acid"]);
const words = (t: string) => t.toLowerCase().split(/[^a-z0-9]+/).map((w) => w.replace(/s$/, "")).filter((w) => w.length > 1 && !/^\d+$/.test(w));
const FORM = "capsule|tablet|softgel|gummy|gummie|scoop|strip|sachet|serving|drop|spray|teaspoon";
const formOf = (f: string) => (/^gumm/i.test(f) ? "gummy" : f.toLowerCase());
const unitOf = (u: string) => (/^iu$/i.test(u) ? "IU" : /^(?:mcg|µg|ug)$/i.test(u) ? "mcg" : u.toLowerCase());

/** Reads the amount of the named ingredient in one capsule, serving and so on. Conflicting amounts are left out. */
export function readStrength(text: string, name: string): StrengthLabel | null {
  const wanted = words(name).filter((w) => !GENERIC.has(w));
  if (!wanted.length) return null;
  const found = new Map<string, StrengthLabel>();
  const add = (n: string, u: string, what: string, form: string) => {
    if (!words(what).some((w) => wanted.includes(w))) return;
    const amount = Number(n.replace(/,/g, ""));
    if (!(amount > 0) || amount > 100000) return;
    const label = { unit: formOf(form), strength: { amount, unit: unitOf(u) } };
    found.set(JSON.stringify(label), label);
  };
  const AMT = "(?<![\\d.,]|[-–]\\s?|to |least |up to )(\\d[\\d,]*(?:\\.\\d+)?)\\s*(mg|mcg|µg|ug|iu|g)\\b";
  const WHAT = "((?:\\s+(?:of\\s+)?[a-z][\\w-]*){1,5}?)";
  for (const m of text.matchAll(new RegExp(`${AMT}${WHAT}\\s+(?:per|in each|in every|in one)\\s+(${FORM})s?\\b`, "gi"))) add(m[1], m[2], m[3], m[4]);
  for (const m of text.matchAll(new RegExp(`\\b(?:each|every|one|1|per)\\s+(${FORM})\\s+(?:contains|provides|delivers|has|gives|offers)\\s+${AMT}((?:\\s+(?:of\\s+)?[a-z][\\w-]*){1,4})`, "gi"))) add(m[2], m[3], m[4], m[1]);
  for (const m of text.matchAll(new RegExp(`\\b([a-z][\\w-]*(?:\\s+[a-z][\\w-]*){0,2})\\s*[:–-]?\\s*${AMT}\\s+(?:per|in each|in every|in one)\\s+(${FORM})s?\\b`, "gi"))) add(m[2], m[3], m[1], m[4]);
  return found.size === 1 ? [...found.values()][0] : null;
}
