/** Minimal Gemini REST client (free tier). Server-only. Returns null when no key is configured. */
export async function gemini(prompt: string, opts: { json?: boolean; system?: string } = {}): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: opts.system ? { parts: [{ text: opts.system }] } : undefined,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 800, ...(opts.json ? { responseMimeType: "application/json" } : {}) },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") || null;
}

/** Simple in-memory per-IP limiter (per serverless instance — good enough to protect a free quota). */
const hits = new Map<string, number[]>();
export function rateLimited(req: Request, feature: string, max = 20, windowMs = 60 * 60 * 1000): boolean {
  // Counted per feature, so logging meals never uses up questions.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const who = `${feature}:${ip}`;
  const now = Date.now();
  const list = (hits.get(who) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(who, list);
  return list.length > max;
}
