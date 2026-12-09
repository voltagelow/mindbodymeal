"use client";
import Link from "next/link";
import { useState } from "react";
import type { Diet } from "@/lib/types";
import { Icon } from "./Icon";

// Landing hero buttons and diet chips. Picking a diet here pre-selects it in the first setup step.
const DIETS: { v: Diet; label: string }[] = [
  { v: "vegetarian", label: "Vegetarian" },
  { v: "eggetarian", label: "Eggetarian" },
  { v: "omnivore", label: "Non-vegetarian" },
  { v: "vegan", label: "Vegan" },
  { v: "jain", label: "Jain" },
];

export function HeroActions() {
  const [diet, setDiet] = useState<Diet | null>(null);
  return (
    <>
      <div className="flex flex-col items-start gap-2">
        <div className="flex flex-wrap items-center gap-4">
          <Link href={diet ? `/app?diet=${diet}` : "/app"} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-600 px-8 text-[15px] font-semibold text-on-brand transition-colors duration-[120ms] ease-out hover:bg-brand-500">
            Build my meal plan <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
          <a href="#how-it-works" className="px-2 py-2 text-[15px] font-semibold text-brand-600 hover:underline">See how it works</a>
        </div>
        <p className="text-[13px] text-muted">Free · No account needed · Your meals stay on this device unless you sign in</p>
      </div>

      <div className="flex flex-col gap-2 border-t border-line pt-3">
        <span id="diet-chips" className="text-[13px] font-medium text-muted">Tailored to your kitchen</span>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="diet-chips">
          {DIETS.map(({ v, label }) => {
            const on = diet === v;
            return (
              <button key={v} type="button" aria-pressed={on} onClick={() => setDiet(on ? null : v)}
                className={`inline-flex min-h-10 items-center gap-1 rounded-full px-4 text-[13px] font-medium transition-colors duration-[120ms] ease-out ${on ? "bg-brand-100 text-brand-700" : "border border-line bg-card text-muted hover:bg-soft"}`}>
                {on && <Icon name="check" className="h-4 w-4" />}{label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
