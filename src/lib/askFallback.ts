// Short prepared answers for when AI can't be used. Saying "I can't answer" is better than a wrong match.
export const CANT_ANSWER = "I can't answer that one without AI. I can help with: protein, creatine, gaining or losing weight, snacks, water and sleep.";
export const SEE_PROFESSIONAL = "Please ask a doctor or dietitian about this. It depends on your health, and a general answer could be wrong for you.";

const MEDICAL = /\b(?:pregnan\w*|breast ?feed\w*|kidney\w*|liver|heart|diabet\w*|thyroid|blood pressure|medicines?|medications?|tablets? for|allerg\w*|intoleran\w*|anorexi\w*|bulimi\w*|purg\w*|starv\w*|eating disorder|chest pain|faint\w*)\b/i;
const NEGATED = /\b(?:stop|avoid|prevent|without|not|don'?t|never|no)\b/i;
const GAIN = /\b(?:gain\w*|bulk\w*|put on|build\w*)\b/i;
const LOSE = /\b(?:los(?:e|ing)|cut(?:ting)?|fat loss|weight loss|reduce|burn)\b/i;
const BODY = /\b(?:weight|muscles?|mass|size|fat|kgs?|kilos?|bulk\w*|cut(?:ting)?)\b/i;

const TOPICS: [RegExp, string][] = [
  [/\bcreatine\b/i, "Creatine monohydrate is well studied in healthy adults. 3–5 g a day is usual, at any time of day. A small rise in body weight from water is common. If you have a health condition or take medicine, ask a doctor first."],
  [/\bprotein\b.*\bsnacks?\b|\bsnacks?\b.*\bprotein\b/i, "High-protein snacks: Greek yogurt, paneer cubes, roasted chana, sprouts chaat, boiled eggs or a whey shake. Pick ones that fit your diet and allergies."],
  [/\bhow much protein\b|\bprotein\b.*\b(?:need|target|day|daily)\b/i, "For people who lift, 1.6–2.2 g of protein per kg of body weight a day is a common range. For 75 kg, that is about 120–165 g. Your own target is on the Today page."],
];
const GENERAL: [RegExp, string][] = [
  [/\bprotein\b/i, "Good protein sources: eggs, Greek yogurt, chicken, fish, tofu, paneer, lentils and chickpeas. Pick ones that fit your diet and allergies, and spread them across 3–4 meals."],
  [/\bsnack/i, "Easy snacks under 200 kcal: an apple with a few almonds, Greek yogurt with berries, hummus with vegetables, or a boiled egg and fruit. Pick ones that fit your diet and allergies."],
  [/\bwater\b|\bhydrat/i, "A common starting point is 30–35 ml per kg of body weight a day, and more when it is hot or you train. Pale-yellow urine is a simple check."],
  [/\bsleep/i, "Aim for 7–9 hours. Keep a regular bedtime, avoid caffeine after about 2 pm, and finish big meals 2–3 hours before bed."],
];

export function fallbackAnswer(question: string): string {
  if (MEDICAL.test(question)) return SEE_PROFESSIONAL;
  const topic = TOPICS.find(([re]) => re.test(question));
  if (topic) return topic[1];
  if (BODY.test(question)) {
    const gain = GAIN.test(question), lose = LOSE.test(question);
    if (gain !== lose && !NEGATED.test(question)) return gain
      ? "To gain muscle: eat about 200–300 kcal above what you burn, get 1.6–2.2 g of protein per kg of body weight, and train with gradually heavier weights. Filling, higher-calorie foods that help: rice, roti, oats, milk, paneer, eggs, nuts and peanut butter. Aim to gain about 0.25–0.5% of your body weight a week."
      : "To lose fat steadily: eat about 300–500 kcal below what you burn, keep protein high, lift 2–3 times a week, sleep 7–9 hours and walk daily. About 0.5% of body weight a week is a sensible pace.";
    if (gain || lose) return CANT_ANSWER;
  }
  return GENERAL.find(([re]) => re.test(question))?.[1] ?? CANT_ANSWER;
}
