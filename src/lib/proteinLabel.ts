export interface ProteinLabel { unit: "scoop" | "serving"; proteinG?: number; kcal?: number }

/** Reads protein and calories only where the page ties them to one scoop or serving. Conflicting numbers are left out. */
export function readProteinLabel(text: string): ProteinLabel | null {
  const found: { unit: "scoop" | "serving"; kind: "proteinG" | "kcal"; n: number }[] = [];
  const unitOf = (u: string) => (/scoop/i.test(u) ? "scoop" : "serving") as ProteinLabel["unit"];
  const NUM = "(?<![\\d.]|[-–]\\s?|to |least |up to )(\\d{1,4}(?:\\.\\d+)?)";
  const G = "\\s*(?:g|gm|gms|grams?)\\b";
  const add = (re: string, kind: "proteinG" | "kcal", n: number, u: number) => {
    for (const m of text.matchAll(new RegExp(re, "gi"))) found.push({ unit: unitOf(m[u]), kind, n: Number(m[n]) });
  };
  const protein = `${NUM}${G}\\s*(?:of\\s+)?(?:[\\w-]+\\s+){0,3}?protein`;
  add(`${protein}\\s+(?:per|in each|in every)\\s+(scoop|serving)`, "proteinG", 1, 2);
  add(`(?:each|every|per|one)\\s*(scoop|serving)\\s+(?:\\w+\\s+){0,3}?(?:delivers|provides|contains|gives|has|offers|of)?[^.\\d]{0,30}?${protein}`, "proteinG", 2, 1);
  add(`${NUM}\\s*(?:k?cal|calories)\\s+(?:per|in each|in every)\\s+(scoop|serving)`, "kcal", 1, 2);
  // A nutrition table headed "Per serving (37g scoop)".
  for (const m of text.matchAll(/\bper\s+(serving|scoop)\s*\(([^)]{1,30})\)(.{0,220})/gi)) {
    if (/per\s+100/i.test(m[3].slice(0, 40))) continue; // two columns: can't tell which is which
    const p = m[3].match(/\bprotein\s*(?:\(g\))?\s*:?\s*(\d{1,3}(?:\.\d+)?)\s*g\b/i);
    const e = m[3].match(/\b(?:energy|calories)\s*(?:\(kcal\))?\s*:?\s*(\d{1,4}(?:\.\d+)?)\s*k?cal/i);
    if (p) found.push({ unit: unitOf(m[1]), kind: "proteinG", n: Number(p[1]) });
    if (e) found.push({ unit: unitOf(m[1]), kind: "kcal", n: Number(e[1]) });
  }
  const pick = (unit: ProteinLabel["unit"], kind: "proteinG" | "kcal", max: number) => {
    const ns = [...new Set(found.filter((f) => f.unit === unit && f.kind === kind).map((f) => f.n))];
    return ns.length === 1 && ns[0] > 0 && ns[0] <= max ? ns[0] : undefined;
  };
  for (const unit of ["serving", "scoop"] as const) {
    const proteinG = pick(unit, "proteinG", 100);
    if (proteinG === undefined) continue;
    const kcal = pick(unit, "kcal", 1500);
    // Calories can't be lower than the protein alone would give.
    return { unit, proteinG, ...(kcal !== undefined && kcal >= proteinG * 3.5 ? { kcal } : {}) };
  }
  return null;
}
