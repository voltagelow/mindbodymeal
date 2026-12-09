import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Icon, type IconName } from "@/components/Icon";
import { DeveloperInfo } from "@/components/DeveloperInfo";
import { LandingPreview } from "@/components/LandingPreview";

const STEPS: { icon: IconName; title: string; body: string }[] = [
  { icon: "leaf", title: "Tell us your goal", body: "Four quick steps: what you eat, your goal, a few dishes you like, and your body and activity." },
  { icon: "plan", title: "Get your meal plan", body: "Indian meals portioned to your calories and protein, checked for vitamins and minerals. Swap anything you don't like." },
  { icon: "mic", title: "Log in seconds", body: "Say or type what you ate in plain words, or tap once when you eat what was planned." },
];

const FAQ = [
  { q: "Do I need an account?", a: "No. Build your plan and log meals straight away: your data stays on this device. Sign in only if you want it on your other devices too." },
  { q: "Does it understand home-cooked Indian food?", a: "Yes. Type or say everyday dishes like dal, roti, poha, idli or paneer bhurji, and get calories, protein and key vitamins and minerals. All numbers are estimates." },
  { q: "What if I don't like a suggested meal?", a: "Tap Swap on any meal for another that fits your calories, protein and diet. Dishes you swipe right on come up more often." },
];

const DIETS = ["Vegetarian", "Eggetarian", "Non-vegetarian", "Vegan", "Jain"];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <header className="w-full border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-4 md:px-8">
          <Logo />
          <nav aria-label="Primary" className="flex items-center gap-6 text-[15px] font-semibold">
            <a href="#how-it-works" className="hidden text-muted hover:text-fg sm:block">How it works</a>
            <a href="#faq" className="hidden text-muted hover:text-fg sm:block">FAQ</a>
            <Link href="/signin" className="inline-flex min-h-11 items-center rounded-full border border-line bg-card px-5 hover:bg-soft">Sign in</Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-12 md:grid-cols-2 md:px-8 md:py-16">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              <h1 className="text-balance text-[32px] font-bold leading-[38px] tracking-tight md:text-[52px] md:leading-[58px]">
                Your Indian meal plan, ready in a minute.
                <span className="block text-brand-600">Built for your goal.</span>
              </h1>
              <p className="max-w-prose text-pretty text-lg leading-7 text-muted">
                Home-style Indian meals sized to your calories and protein, with vitamins and minerals checked automatically. Log what you eat by voice or text.
              </p>
            </div>

            <div className="flex flex-col items-start gap-2">
              <div className="flex flex-wrap items-center gap-4">
                <Link href="/app" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-600 px-8 text-[15px] font-semibold text-on-brand hover:bg-brand-700">
                  Build my meal plan <Icon name="arrowRight" className="h-4 w-4" />
                </Link>
                <a href="#how-it-works" className="px-2 py-2 text-[15px] font-semibold text-brand-600 hover:underline">See how it works</a>
              </div>
              <p className="text-[13px] text-muted">Free · No account needed · Your meals stay on this device unless you sign in</p>
            </div>

            <div className="flex flex-col gap-2 border-t border-line pt-3">
              <span className="text-[13px] font-medium text-muted">Made for your kitchen</span>
              <ul className="flex flex-wrap gap-2" aria-label="Diets we plan for">
                {DIETS.map((d) => <li key={d} className="rounded-full border border-line bg-card px-4 py-2 text-[13px] font-medium text-muted">{d}</li>)}
              </ul>
            </div>
          </div>

          <div className="flex justify-center md:justify-end">
            <LandingPreview />
          </div>
        </section>

        <section id="how-it-works" className="w-full border-y border-line bg-soft py-16">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 md:px-8">
            <div className="flex max-w-xl flex-col gap-1">
              <h2 className="text-[24px] font-bold leading-[30px] md:text-[34px] md:leading-10">How it works</h2>
              <p className="text-[15px] text-muted">Three steps from your goal to Indian meals you actually want to eat.</p>
            </div>
            <ol className="grid gap-6 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex h-full flex-col gap-4 rounded-2xl border border-line bg-card p-6">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700"><Icon name={s.icon} /></span>
                    <div>
                      <span className="block text-[11px] font-medium tracking-wide text-brand-600">Step {i + 1}</span>
                      <h3 className="font-display text-xl font-semibold">{s.title}</h3>
                    </div>
                  </div>
                  <p className="text-pretty text-[15px] text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="faq" className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-16 md:px-8">
          <div className="flex max-w-xl flex-col gap-1">
            <h2 className="text-[24px] font-bold leading-[30px] md:text-[34px] md:leading-10">Common questions</h2>
            <p className="text-[15px] text-muted">Built to fit Indian kitchens, with no sign-up needed.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {FAQ.map((f) => (
              <article key={f.q} className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-card p-6">
                <h3 className="text-base font-semibold">{f.q}</h3>
                <p className="text-pretty text-[15px] text-muted">{f.a}</p>
              </article>
            ))}
          </div>
        </section>

        <DeveloperInfo />
      </main>

      <footer className="w-full border-t border-line bg-soft">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 text-[13px] text-muted md:flex-row md:items-center md:justify-between md:px-8">
          <div className="flex flex-col gap-1">
            <p>© 2026 MindBodyMeal · Built by Shubham Joshi</p>
            <p>Nutrition estimates are approximate and not medical advice.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-6 font-medium">
            <a href="https://www.linkedin.com/in/shubham-joshi92/" target="_blank" rel="noopener noreferrer" className="hover:text-fg">LinkedIn</a>
            <a href="https://shubham-joshi.com/" target="_blank" rel="noopener noreferrer" className="hover:text-fg">Developer profile</a>
            <Link href="/privacy" className="hover:text-fg">Privacy</Link>
            <Link href="/terms" className="hover:text-fg">Terms</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
