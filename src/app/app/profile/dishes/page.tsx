"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { actions, useStore } from "@/lib/store";
import { getFirebaseAuth } from "@/lib/firebase";
import { saveAccountProfile } from "@/lib/profileCloud";
import { NUTRIENTS, type NutrientKey } from "@/lib/nutrition/nutrients";
import { tasteDeck, withSwipe, withoutSwipe } from "@/lib/taste";
import { gapFocus, weekGaps } from "@/lib/gaps";
import { DISHES, MEALS } from "@/lib/meals";
import type { FoodPrefs } from "@/lib/types";
import { FoodPrompt } from "@/components/FoodPrompt";
import { Icon } from "@/components/Icon";
import { SwipeDeck } from "@/components/SwipeDeck";
import { Btn } from "@/components/ui";

export default function DishesPage() {
  return <Suspense><Dishes /></Suspense>;
}

/**
 * Swipe more meals any time. Meals rich in what the person has been low on this week come first,
 * or in the nutrients named by ?focus=iron,vitB12.
 */
function Dishes() {
  const { profile, logs, days } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const asked = (params.get("focus") ?? "").split(",").filter((k): k is NutrientKey => NUTRIENTS.some((n) => n.key === k)).slice(0, 3);
  // Worked out once per visit, with the deck, so the cards don't change while the person swipes.
  const [gaps] = useState(() => (profile ? weekGaps(profile, logs, days) : null));
  const focus = asked.length ? asked : gaps ? gapFocus(gaps) : [];
  const nameOf = (k: NutrientKey) => NUTRIENTS.find((n) => n.key === k)!.name;
  const list = (keys: NutrientKey[]) => { const n = keys.map(nameOf); return n.length > 1 ? `${n.slice(0, -1).join(", ")} and ${n.at(-1)}` : n.join(""); };
  const [food, setFood] = useState<FoodPrefs | undefined>(profile?.food);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Made once per visit, so the cards stay put while the person swipes. Meals already swiped are left out.
  const [cards] = useState(() => {
    if (!profile?.food) return [];
    const { food: f, diet, sex } = profile;
    return tasteDeck({ diet, food: f }, sex, 8, focus, [...(f.liked ?? []), ...(f.skipped ?? [])]);
  });
  if (!profile) return null;
  if (!profile.food || !food) return <FoodPrompt />;

  const names = (ids: string[] = []) => ids.map((id) => MEALS.find((m) => m.id === id)?.dishes.map(([d]) => DISHES[d]?.name ?? d).join(", ") ?? id);
  const changed = JSON.stringify(food) !== JSON.stringify(profile.food);

  async function save() {
    if (!profile || !food || busy) return;
    setBusy(true); setError("");
    try {
      const next = { ...profile, food };
      const user = getFirebaseAuth()?.currentUser;
      if (user) await saveAccountProfile(user.uid, next);
      actions.setProfile(next);
      router.push("/app/plan");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/app/profile" className="inline-flex min-h-11 items-center gap-1 self-start text-[15px] font-semibold text-muted hover:text-fg"><Icon name="arrowLeft" className="h-4 w-4" /> Profile</Link>
      <header className="flex flex-col gap-1 text-center">
        <h1 className="text-balance text-[28px] font-bold leading-[34px] md:text-[40px] md:leading-[46px]">
          {focus.length ? "Dishes to fill your gaps" : "Swipe right on meals you'd love"}
        </h1>
        <p className="mx-auto max-w-prose text-pretty text-[15px] text-muted">
          {focus.length
            ? `${asked.length ? "" : `From the food you logged this week, you've been low on ${list(focus)}. `}Meals rich in ${asked.length ? list(focus) : "them"} come first. Favourites come up more often in your plan.`
            : "Favourites come up more often in your plan. Skipped meals come up less, but you can still swap to them."}
        </p>
        <p className="mx-auto max-w-prose text-pretty text-[13px] text-muted">
          {focus.length
            ? "Estimates from your logs, not a medical test. Speak to a doctor before changing your diet for a health reason."
            : gaps?.days ? "No big gaps in what you logged this week." : "Log a few full days and the cards will start with dishes for anything you're low on."}
        </p>
      </header>

      <SwipeDeck cards={cards}
        onSwipe={(card, liked) => setFood((f) => f && withSwipe(f, card.mealId, liked))}
        onUndo={(card) => setFood((f) => f && withoutSwipe(f, card.mealId))}
        done={() => (
          <div className="flex min-h-[290px] w-full flex-col items-center justify-center gap-4 rounded-3xl border border-line bg-card p-8 text-center shadow-float">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700"><Icon name="checkCircle" className="h-7 w-7" /></span>
            <h2 className="text-2xl font-semibold">{cards.length ? "That's all for now" : "You've seen every meal"}</h2>
            <p className="max-w-sm text-[15px] text-muted">{changed ? "Save to update your plan." : "Come back later for more."}</p>
          </div>
        )} />

      {error && <p role="alert" className="text-sm text-protein">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <Link href="/app/plan" className="text-[15px] font-semibold text-muted hover:text-fg">Cancel</Link>
        <Btn disabled={!changed || busy} onClick={() => void save()}>{busy ? "Saving…" : "Save and update my plan"}</Btn>
      </div>

      {(food.liked?.length || food.skipped?.length) ? (
        <section className="grid gap-4 md:grid-cols-2">
          {([["liked", "Your favourites"], ["skipped", "Skipped"]] as const).map(([key, title]) => (
            <div key={key} className="rounded-3xl border border-line bg-card p-5">
              <h2 className="text-base font-semibold">{title} ({food[key]?.length ?? 0})</h2>
              <ul className="mt-2 flex flex-col gap-1">
                {names(food[key]).map((n, i) => (
                  <li key={food[key]![i]} className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="min-w-0 truncate">{n}</span>
                    <button type="button" aria-label={`Forget ${n}`} onClick={() => setFood((f) => f && withoutSwipe(f, f[key]![i]))} className="shrink-0 text-muted underline underline-offset-4 hover:text-fg">Forget</button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
