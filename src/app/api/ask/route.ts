import { gemini, rateLimited } from "@/lib/ai";

const SYSTEM = `You are MindBodyMeal, a friendly, evidence-based nutrition and fitness coach.
Answer in under 120 words, practical and specific, using short bullet points when listing.
Use the user's context (goals, targets, today's intake) when relevant.
You are not a doctor: for medical conditions, pregnancy, eating disorders or medication questions, suggest a professional.`;

const FALLBACK: [RegExp, string][] = [
  [/protein/i, "Good protein sources: eggs, Greek yogurt, chicken, fish, tofu, paneer, lentils and chickpeas. Aim to spread protein across 3–4 meals, roughly 25–40 g each."],
  [/snack/i, "Easy snacks under 200 kcal: an apple with a few almonds, Greek yogurt with berries, hummus with veg sticks, or a boiled egg and fruit."],
  [/water|hydrat/i, "A good baseline is ~30–35 ml per kg of bodyweight per day, more when it's hot or you train. Pale-yellow urine is a simple check."],
  [/weight|lose|fat/i, "Sustainable fat loss: a moderate deficit (~300–500 kcal/day), high protein, strength training 2–3×/week, 7–9 h sleep and daily steps. Expect ~0.5% bodyweight per week."],
  [/sleep/i, "Sleep strongly affects hunger hormones. Keep a consistent schedule, avoid caffeine after ~2 pm, and finish big meals 2–3 h before bed."],
];

export async function POST(req: Request) {
  const { question, context } = await req.json().catch(() => ({}));
  if (typeof question !== "string" || !question.trim() || question.length > 800)
    return Response.json({ error: "Please ask a shorter question." }, { status: 400 });

  if (!rateLimited(req, 20)) {
    const ctx = typeof context === "string" ? context.slice(0, 1000) : "";
    const answer = await gemini(`User context: ${ctx}\n\nQuestion: ${question}`, { system: SYSTEM }).catch(() => null);
    if (answer) return Response.json({ answer, source: "ai" });
  }
  const hit = FALLBACK.find(([re]) => re.test(question));
  return Response.json({
    answer: hit?.[1] ?? "I'm running in offline mode right now, so I can answer common topics: protein, snacks, hydration, weight loss and sleep. Try asking about one of those!",
    source: "offline",
  });
}
