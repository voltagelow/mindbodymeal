"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { dayKey, targets } from "@/lib/nutrition";
import { suggestedPlan } from "@/lib/dayPlan";
import { Btn, Card } from "@/components/ui";

export default function Plan() {
  const { profile } = useStore();
  if (!profile) return null;
  const t = targets(profile);
  const plan = suggestedPlan(profile, dayKey());
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">My Plan</h1>
        <p className="mt-1 text-sm text-muted">Suggested plan for today · {t.kcal} kcal · {t.protein} g protein</p>
        <p className="mt-1 text-sm text-muted">You can&apos;t change the plan here. Record what you did in Today.</p>
      </header>
      <ol className="space-y-3">
        {plan.items.map((i) => (
          <li key={i.id}>
            <Card className="!p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-brand-600">{i.when}</p>
              <h2 className="mt-1 font-semibold">{i.kind === "supplement" ? "💊 " : ""}{i.title}</h2>
              {i.detail && <p className="mt-1 text-sm text-muted">{i.detail}</p>}
              {i.food && <p className="mt-2 text-sm tabular-nums">≈ {i.food.kcal} kcal · {i.food.protein} g protein</p>}
            </Card>
          </li>
        ))}
      </ol>
      <Link href="/app"><Btn className="w-full">Go to Today</Btn></Link>
      <p className="text-xs text-muted">General guidance, not medical advice. Supplements are the ones you entered. Skip any exercise that hurts.</p>
    </div>
  );
}
