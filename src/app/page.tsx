import Link from "next/link";
import { Logo } from "@/components/Logo";
import { DeveloperInfo } from "@/components/DeveloperInfo";

const FEATURES = [
  { icon: "🎙️", title: "Just say what you ate", body: "“Two eggs, toast with butter and a latte.” Calories and macros are logged in seconds. No searching, no scanning." },
  { icon: "🎯", title: "Targets built for you", body: "Your calories and protein, carbs and fat are calculated from your body, activity level and goal, then refined as you go." },
  { icon: "🥗", title: "A plan for today", body: "Meals that match your diet (vegan, vegetarian, pescatarian or anything) plus a workout that fits your goal." },
  { icon: "💬", title: "Ask a coach anytime", body: "“What’s a high-protein vegetarian snack?” Get short, practical answers based on what you’ve eaten today." },
  { icon: "📈", title: "See your progress", body: "Weekly calorie trends, macro balance, hydration and streaks show you habits, not just numbers." },
  { icon: "🔒", title: "Private by default", body: "No account, no ads. Your data stays on your device." },
];

const STEPS = [
  ["Set your goal", "Answer 6 quick questions: lose, maintain or gain."],
  ["Talk to log", "Tap the mic after each meal. Edit anything with a tap."],
  ["Follow the plan", "Hit your targets with meals and workouts made for you."],
];

export default function Home() {
  return (
    <div className="flex-1">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-6 text-sm">
          <a href="#features" className="hidden text-muted hover:text-fg sm:block">Features</a>
          <a href="#how" className="hidden text-muted hover:text-fg sm:block">How it works</a>
          <a href="#developer" className="hidden text-muted hover:text-fg sm:block">Developer</a>
          <Link href="/app" className="rounded-full bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700">Open app</Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 md:grid-cols-2 md:pt-20">
        <div>
          <p className="mb-4 inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-700 dark:bg-brand-700/30 dark:text-brand-100">Voice-first · Free · No sign-up</p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
            Say what you ate.<br /><span className="text-brand-600">We&apos;ll handle the numbers.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted">
            MindBodyMeal is your nutrition and fitness companion. Log meals by voice, get a daily plan for your body and goal, and ask a coach anything.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/app" className="rounded-full bg-brand-600 px-6 py-3 font-medium text-white shadow-sm hover:bg-brand-700">Get started free</Link>
            <Link href="/app?demo=1" className="rounded-full border border-line bg-card px-6 py-3 font-medium hover:border-brand-400">Try with demo data</Link>
          </div>
        </div>
        <PhoneMock />
      </section>

      <section id="features" className="border-y border-line bg-card py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-3xl font-semibold tracking-tight">Everything you need, nothing you don&apos;t</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl border border-line bg-bg p-6">
                <div className="text-2xl" aria-hidden>{f.icon}</div>
                <h3 className="mt-3 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 py-20">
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
        <div className="mt-14 rounded-3xl bg-brand-600 px-8 py-12 text-center text-white">
          <h2 className="text-3xl font-semibold">Start in under a minute</h2>
          <p className="mx-auto mt-2 max-w-md text-brand-100">No download, no account. Works in your browser and installs on your phone.</p>
          <Link href="/app" className="mt-6 inline-block rounded-full bg-white px-6 py-3 font-medium text-brand-700 hover:bg-brand-50">Open MindBodyMeal</Link>
        </div>
      </section>

      <DeveloperInfo />

      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        © 2026 MindBodyMeal · Nutrition estimates are approximate and not medical advice.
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
