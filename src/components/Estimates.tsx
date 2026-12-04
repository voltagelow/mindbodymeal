/** Shown wherever the app gives nutrition numbers or suggestions. */
export const ESTIMATES_TEXT =
  "Estimates only. These numbers use typical food values, so what you really get can be quite different. They are suggestions, not medical advice. This is not a medical service, and no doctor or dietitian has checked them.";

export function Estimates({ className = "" }: { className?: string }) {
  return (
    <p role="note" className={`rounded-xl border border-fat/40 bg-fat/10 p-3 text-sm ${className}`}>
      <strong>{ESTIMATES_TEXT.split(". ")[0]}.</strong> {ESTIMATES_TEXT.split(". ").slice(1).join(". ")} Talk to a doctor before you change your diet for a health reason or start a supplement.
    </p>
  );
}
