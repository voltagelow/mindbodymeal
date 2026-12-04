import { claimAi } from "@/lib/aiQuota";
import { gemini, rateLimited } from "@/lib/ai";
import { readMeal } from "@/lib/parse";
import type { FoodItem } from "@/lib/types";

const SYSTEM = `You are a nutrition parser. Convert the user's description of what they ate into JSON:
{"items":[{"name":string,"qty":string,"kcal":number,"protein":number,"carbs":number,"fat":number}]}
Use typical USDA values, grams for macros, realistic portion sizes when unspecified. Only food the user said they ate. No commentary.`;

export async function POST(req: Request) {
  const { text } = await req.json().catch(() => ({ text: "" }));
  if (typeof text !== "string" || !text.trim() || text.length > 500)
    return Response.json({ error: "Describe your meal in under 500 characters." }, { status: 400 });

  const local = readMeal(text);
  const access = rateLimited(req, "parse", 40) ? "busy" : await claimAi(req);
  if (access === "ok") {
    try {
      const out = await gemini(text, { json: true, system: SYSTEM });
      const items = out ? (JSON.parse(out).items as FoodItem[]) : null;
      if (Array.isArray(items) && items.length)
        return Response.json({ items: items.map(clean), source: "ai" });
    } catch { /* fall through to offline parser */ }
  }
  return Response.json({ ...local, source: "offline", access });
}

const num = (n: unknown) => (typeof n === "number" && isFinite(n) ? Math.max(0, Math.round(n * 10) / 10) : 0);
const clean = (i: FoodItem): FoodItem => ({
  name: String(i.name ?? "Food").slice(0, 60), qty: String(i.qty ?? "1 serving").slice(0, 40),
  kcal: Math.round(num(i.kcal)), protein: num(i.protein), carbs: num(i.carbs), fat: num(i.fat),
});
