import test from "node:test";
import assert from "node:assert/strict";
import { aiNotice } from "./aiNotice.ts";
import { CANT_ANSWER, fallbackAnswer, SEE_PROFESSIONAL } from "./askFallback.ts";

test("gaining and losing get the right advice", () => {
  for (const q of ["What should I eat to gain weight?", "best foods for bulking up muscle", "how to build muscle"]) assert.match(fallbackAnswer(q), /To gain muscle/, q);
  for (const q of ["how do I lose weight", "Tips for losing belly fat", "weight loss tips"]) assert.match(fallbackAnswer(q), /To lose fat/, q);
});

test("unclear questions aren't guessed", () => {
  for (const q of ["Should I lose fat or gain muscle weight first?", "How do I stop gaining weight?", "How many calories in 2 roti and dal?", "how much fat is in paneer"]) assert.equal(fallbackAnswer(q), CANT_ANSWER, q);
});

test("health conditions go to a professional", () => {
  for (const q of ["How much protein with kidney disease?", "Can I take whey if I am lactose intolerant?", "lose weight while pregnant"]) assert.equal(fallbackAnswer(q), SEE_PROFESSIONAL, q);
});

test("common lifter questions", () => {
  assert.match(fallbackAnswer("Is creatine safe every day?"), /3–5 g/);
  assert.match(fallbackAnswer("How much protein do I need to gain muscle?"), /1\.6–2\.2 g/);
});

test("every non-AI reply says why", () => {
  assert.equal(aiNotice({ source: "ai" }, "answer"), "");
  assert.match(aiNotice({ source: "offline", access: "off" }, "answer"), /isn't available/);
  assert.match(aiNotice({ source: "offline", access: "busy" }, "estimate"), /last hour/);
});
