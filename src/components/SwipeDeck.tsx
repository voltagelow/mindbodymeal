"use client";
import { useRef, useState } from "react";
import type { TasteCard } from "@/lib/taste";
import type { MealType } from "@/lib/types";
import { Icon, type IconName } from "./Icon";

const TYPE: Record<MealType, { label: string; icon: IconName }> = {
  breakfast: { label: "Breakfast", icon: "sunrise" }, lunch: { label: "Lunch", icon: "sun" },
  snack: { label: "Snack", icon: "sunset" }, dinner: { label: "Dinner", icon: "moon" },
};
/** How far a card must be dragged to count as a swipe. */
const SWIPE_PX = 80;

/**
 * Cards of meals to like or skip: drag, use the buttons, or press the arrow keys while the deck has focus.
 * Each swipe is reported straight away, so nothing is lost if the person stops part way.
 */
export function SwipeDeck({ cards, onSwipe, onUndo, done }: {
  cards: TasteCard[];
  onSwipe: (card: TasteCard, liked: boolean) => void;
  onUndo: (card: TasteCard) => void;
  /** Shown when every card has been swiped. */
  done: (liked: TasteCard[]) => React.ReactNode;
}) {
  const [history, setHistory] = useState<{ card: TasteCard; liked: boolean }[]>([]);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<number | null>(null);
  const index = history.length;
  const card = cards[index];
  const liked = history.filter((h) => h.liked).map((h) => h.card);

  const swipe = (like: boolean) => {
    if (!card) return;
    onSwipe(card, like);
    setHistory((h) => [...h, { card, liked: like }]);
    setDx(0);
  };
  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    onUndo(last.card);
    setHistory((h) => h.slice(0, -1));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="relative mx-auto flex min-h-[300px] w-full max-w-md items-center justify-center outline-none" tabIndex={card ? 0 : -1}
        aria-label="Meal cards. Press the right arrow to love a meal or the left arrow to skip it."
        onKeyDown={(e) => { if (e.key === "ArrowRight") swipe(true); if (e.key === "ArrowLeft") swipe(false); }}>
        {card ? (
          <>
            {cards[index + 1] && <div aria-hidden className="pointer-events-none absolute inset-x-4 bottom-0 top-3 rounded-3xl border border-line bg-soft opacity-80" />}
            <article
              key={card.mealId}
              className="relative z-10 flex min-h-[290px] w-full cursor-grab touch-none select-none flex-col justify-between gap-6 rounded-3xl border border-line bg-card p-6 shadow-float active:cursor-grabbing sm:p-8"
              style={{ transform: `translateX(${dx}px) rotate(${dx * 0.05}deg)`, transition: dragging ? "none" : "transform .16s ease-out" }}
              onPointerDown={(e) => { start.current = e.clientX; setDragging(true); e.currentTarget.setPointerCapture(e.pointerId); }}
              onPointerMove={(e) => { if (start.current !== null) setDx(e.clientX - start.current); }}
              onPointerUp={() => {
                const moved = dx;
                start.current = null;
                setDragging(false);
                if (moved > SWIPE_PX) swipe(true); else if (moved < -SWIPE_PX) swipe(false); else setDx(0);
              }}
              onPointerCancel={() => { start.current = null; setDragging(false); setDx(0); }}>
              <span aria-hidden className="pointer-events-none absolute left-6 top-6 -rotate-[10deg] rounded-md border-2 border-brand-600 bg-card px-4 py-1 font-display font-semibold uppercase tracking-wider text-brand-600"
                style={{ opacity: dx > 35 ? Math.min(1, (dx - 35) / 60) : 0 }}>Love it</span>
              <span aria-hidden className="pointer-events-none absolute right-6 top-6 rotate-[10deg] rounded-md border-2 border-tertiary bg-card px-4 py-1 font-display font-semibold uppercase tracking-wider text-tertiary"
                style={{ opacity: dx < -35 ? Math.min(1, (-dx - 35) / 60) : 0 }}>Skip</span>

              <header className="flex items-center justify-between gap-4">
                <span className="rounded-full bg-brand-100 px-2 py-1 text-[13px] font-medium text-brand-700">{TYPE[card.type].label}</span>
                <span className="text-[13px] font-medium text-muted tabular-nums">{index + 1} of {cards.length}</span>
              </header>
              <div className="flex flex-col gap-2">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-soft text-brand-600"><Icon name={TYPE[card.type].icon} className="h-6 w-6" /></span>
                <h2 className="text-balance text-2xl font-semibold" aria-live="polite">{card.title}</h2>
              </div>
              <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                <span className="text-[13px] font-medium tabular-nums">{card.kcal} kcal · {card.protein} g protein</span>
                {card.fills.length > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2 py-1 text-[11px] font-semibold text-brand-700">
                    <Icon name="sparkle" className="h-3.5 w-3.5" /> Helps your low {card.fills.join(" and ")}
                  </span>
                ) : card.richIn.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2 py-1 text-[11px] font-medium text-muted">
                    <Icon name="shield" className="h-3.5 w-3.5" /> Rich in {card.richIn.join(" and ")}
                  </span>
                )}
              </footer>
            </article>
          </>
        ) : done(liked)}
      </div>

      {card && (
        <div className="flex items-center justify-center gap-6">
          <button type="button" onClick={() => swipe(false)} aria-label={`Skip ${card.title}`}
            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-card px-6 text-[15px] font-semibold hover:bg-soft">
            <Icon name="close" className="h-5 w-5 text-tertiary" /> Skip
          </button>
          <button type="button" onClick={undo} disabled={!history.length} aria-label="Undo last swipe"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-soft text-muted hover:bg-line disabled:opacity-40">
            <Icon name="undo" />
          </button>
          <button type="button" onClick={() => swipe(true)} aria-label={`Love ${card.title}`}
            className="inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full bg-brand-600 px-5 text-[15px] font-semibold text-on-brand hover:bg-brand-700">
            <Icon name="heart" className="h-5 w-5" /> Love it
          </button>
        </div>
      )}

      <div className="flex flex-col gap-1 rounded-2xl border border-line bg-soft p-4">
        <span className="text-[13px] font-medium tabular-nums">Favourites picked: {liked.length}</span>
        <p className="text-[13px] text-muted">{liked.length ? liked.map((c) => c.title).join(" · ") : "Swipe right on dishes you enjoy to see them here."}</p>
      </div>
      <p className="text-center text-[11px] text-muted">Portions on these cards are for a typical 2,000 kcal day. Your plan sizes them to your own targets. Numbers are estimates.</p>
    </div>
  );
}
