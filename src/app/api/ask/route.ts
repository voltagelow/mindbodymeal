import { claimAi } from "@/lib/aiQuota";
import { gemini, rateLimited } from "@/lib/ai";
import { fallbackAnswer } from "@/lib/askFallback";

const SYSTEM = `You are MindBodyMeal, a friendly, evidence-based nutrition and fitness coach.
Answer in under 120 words, practical and specific, using short bullet points when listing.
You are not a doctor: for medical conditions, pregnancy, eating disorders or medication questions, suggest a professional.`;

export async function POST(req: Request) {
  const { question } = await req.json().catch(() => ({}));
  if (typeof question !== "string" || !question.trim() || question.length > 800)
    return Response.json({ error: "Please ask a shorter question." }, { status: 400 });

  const access = rateLimited(req, "ask", 20) ? "busy" : await claimAi(req);
  if (access === "ok") {
    const answer = await gemini(question, { system: SYSTEM }).catch(() => null);
    if (answer) return Response.json({ answer, source: "ai" });
  }
  return Response.json({ answer: fallbackAnswer(question), source: "offline", access });
}
