export interface Brand { name: string; site: string; match: RegExp }
/** Brands whose own sites offer a public product search. */
export const BRANDS: Brand[] = [
  { name: "Wellbeing Nutrition", site: "https://wellbeingnutrition.com", match: /\bwell\s?being(?:\s*nutrition)?\b/i },
  { name: "Carbamide Forte", site: "https://www.carbamideforte.com", match: /\bcarbamide(?:\s*forte)?\b/i },
  { name: "Neuherbs", site: "https://www.neuherbs.com", match: /\bneu\s?herbs\b/i },
  { name: "Miduty", site: "https://www.miduty.in", match: /\bmiduty\b/i },
  { name: "Setu", site: "https://www.setu.in", match: /\bsetu\b/i },
  { name: "Fast&Up", site: "https://www.fastandup.in", match: /\bfast\s*(?:&|and|n)\s*up\b/i },
];
/** Well-known brands we can't search, so we can say so. */
const OTHERS: [string, RegExp][] = [
  ["TrueBasics", /\btrue\s?basics?\b/i], ["MuscleBlaze", /\bmuscle\s?blaze\b/i], ["OZiva", /\boziva\b/i], ["HealthKart", /\bhealth\s?kart\b/i], ["HK Vitals", /\bhk\s?vitals?\b/i],
  ["Himalaya", /\bhimalaya\b/i], ["Nordic Naturals", /\bnordic\s?naturals?\b/i], ["Boldfit", /\bboldfit\b/i], ["Plix", /\bplix\b/i], ["Kapiva", /\bkapiva\b/i], ["Nutrabay", /\bnutrabay\b/i], ["Optimum Nutrition", /\boptimum\s?nutrition\b|\bby ON$|\bfrom ON$/i],
];

export interface Query { product: string; brands: Brand[]; unknownBrand: string | null }

export function readQuery(text: string): Query {
  let product = text;
  const strip = (re: RegExp) => { product = product.replace(re, " "); };
  const brands = BRANDS.filter((b) => b.match.test(text));
  let unknownBrand: string | null = null;
  if (brands.length) brands.forEach((b) => strip(b.match));
  else {
    const known = OTHERS.find(([, re]) => re.test(text));
    const named = text.match(/\b(?:from|by)\s+([a-z0-9&.' -]{2,40})$/i);
    if (known) { unknownBrand = known[0]; strip(known[1]); }
    else if (named) { unknownBrand = named[1].trim(); strip(/\b(?:from|by)\s+.*$/i); }
  }
  product = product.replace(/\b(?:from|by)\b/gi, " ").replace(/\s+/g, " ").trim();
  return { product: product || text.trim(), brands: brands.length ? brands : unknownBrand ? [] : BRANDS, unknownBrand };
}

const SAME: Record<string, string> = { omega: "fish", vit: "vitamin" };
const words = (t: string) => t.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1).map((w) => w.replace(/s$/, ""));

/** Keeps products whose names match the search, best first, mixing brands. */
export function rank<T extends { title: string; brand: string }>(product: string, found: T[], limit = 8): T[] {
  const want = words(product);
  const scored = found.map((item) => {
    const have = words(item.title);
    return { item, hits: want.filter((w) => have.includes(w) || (SAME[w] && have.includes(SAME[w])) || Object.entries(SAME).some(([a, b]) => b === w && have.includes(a))).length };
  }).filter((s) => s.hits > 0);
  const best = Math.max(0, ...scored.map((s) => s.hits));
  const groups = new Map<string, T[]>();
  for (const s of scored) if (s.hits === best) groups.set(s.item.brand, [...(groups.get(s.item.brand) ?? []), s.item]);
  const out: T[] = [];
  for (let i = 0; out.length < limit && [...groups.values()].some((g) => i < g.length); i++) for (const g of groups.values()) if (g[i] && out.length < limit) out.push(g[i]);
  return out;
}
