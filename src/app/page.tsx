import Link from "next/link";
import { Logo } from "@/components/Logo";
import { DeveloperInfo } from "@/components/DeveloperInfo";

const STEPS = [
  ["Tell us your goal", "Four quick steps: your goal, your body, how you move and what you eat."],
  ["Get your meal plan", "Indian meals sized to your calories and protein, checked for vitamins and minerals. Swap anything you don't like."],
  ["Log in seconds", "Say or type what you ate, or tap one button when you eat what was planned."],
];

export default function Home() {
  return (
    <div className="flex-1">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-6 text-sm">
          <a href="#how" className="hidden text-muted hover:text-fg sm:block">How it works</a>
          <Link href="/signin" className="rounded-full bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700">Sign in</Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 md:grid-cols-2 md:pt-20">
        <div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
            Your meal plan, ready in a minute.<br /><span className="text-brand-600">Built for your goal.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted">
            Indian meals that fit your calories and protein, with vitamins and minerals checked. Log what you eat by voice or text.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signin" className="rounded-full bg-brand-600 px-6 py-3 font-medium text-white shadow-sm hover:bg-brand-700">Sign in or sign up</Link>
            <Link href="/app" className="rounded-full border border-line bg-card px-6 py-3 font-medium hover:border-brand-400">Continue without an account</Link>
          </div>
          <p className="mt-4 text-sm text-muted">Free. An account saves your meals across devices. Without one, they stay on this device.</p>
        </div>
        <PhoneMock />
      </section>

      <section id="how" className="mx-auto max-w-6xl border-t border-line px-5 py-16">
        <h2 className="text-3xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map(([t, b], i) => (
            <li key={t} className="rounded-2xl border border-line bg-card p-6">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">{i + 1}</span>
              <h3 className="mt-4 font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-muted">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      <DeveloperInfo />

      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        © 2026 MindBodyMeal · Nutrition estimates are approximate and not medical advice.
        <span className="mt-2 block"><Link href="/privacy" className="underline">Privacy</Link> · <Link href="/terms" className="underline">Terms</Link></span>
      </footer>
    </div>
  );
}

function PhoneMock() {
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div className="absolute -inset-8 -z-10 rounded-full bg-brand-400/20 blur-3xl" />
      <div className="rounded-[2.5rem] border border-line bg-card p-5 shadow-2xl">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">Today</span><span className="text-muted">🔥 6-day streak</span>
        </div>
        <div className="mt-5 flex items-center gap-5">
          <svg viewBox="0 0 120 120" className="h-28 w-28 -rotate-90" aria-hidden>
            <circle cx="60" cy="60" r="50" fill="none" stroke="var(--line)" strokeWidth="12" />
            <circle cx="60" cy="60" r="50" fill="none" stroke="var(--color-brand-500)" strokeWidth="12" strokeLinecap="round" strokeDasharray="314" strokeDashoffset="110" />
          </svg>
          <div>
            <div className="text-3xl font-semibold">1,240</div>
            <div className="text-sm text-muted">of 1,900 kcal</div>
          </div>
        </div>
        <div className="mt-5 space-y-2 text-xs">
          {[["Protein", "var(--color-protein)", 72], ["Carbs", "var(--color-carbs)", 55], ["Fat", "var(--color-fat)", 61]].map(([l, c, p]) => (
            <div key={l as string}>
              <div className="mb-1 flex justify-between text-muted"><span>{l}</span><span>{p}%</span></div>
              <div className="h-2 rounded-full bg-line"><div className="h-2 rounded-full" style={{ width: `${p}%`, background: c as string }} /></div>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-2xl bg-bg p-4 text-sm">
          <div className="text-xs text-muted">You said</div>
          <p className="mt-1 italic">“Greek yogurt with berries and a handful of almonds”</p>
          <div className="mt-3 flex justify-between text-xs"><span>3 items</span><span className="font-medium text-brand-600">+384 kcal logged ✓</span></div>
        </div>
        <div className="mt-5 flex justify-center">
          <span className="pulse-ring relative isolate flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-2xl text-white">🎙️</span>
        </div>
      </div>
    </div>
  );
}
