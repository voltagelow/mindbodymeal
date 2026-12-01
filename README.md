# MindBodyMeal

**Voice-first nutrition & fitness companion.** Say what you ate, get calories and macros instantly, follow a personalised daily meal and workout plan, and ask an AI coach anything.

Live: https://mindbodymeal.com

## Features
- **Voice logging:** "two eggs, toast with butter and a latte" becomes itemised calories, protein, carbs and fat (Web Speech API, editable before saving)
- **Personalised targets:** Mifflin-St Jeor BMR × activity, adjusted for the goal (lose, maintain or gain)
- **Daily plan:** meals filtered by diet (omnivore, vegetarian, vegan, pescatarian) plus a goal-specific workout
- **AI coach:** answers use today's intake as context; voice or text
- **Progress:** 14-day calorie chart vs. goal, macro balance, hydration, streaks
- **Private and local-first:** no account; data lives in `localStorage`, with export and reset
- **Installable PWA**, dark mode, responsive (bottom nav on mobile, sidebar on desktop)
- **Always works:** with no AI key, or when the free quota runs out, it falls back to a built-in food table of about 65 common foods (including Indian staples) and canned coach answers

## Stack (all free tier)
| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) · React 19 · TypeScript |
| Styling | Tailwind CSS v4 |
| Voice | Browser Web Speech API |
| AI | Google Gemini free tier via REST, behind server routes with per-IP rate limiting |
| Storage | `localStorage` (`useSyncExternalStore` store) |
| Hosting | Vercel Hobby |

```
src/
  app/
    page.tsx            landing page
    app/                the app: Today, Log, Plan, Ask, Progress (+ onboarding gate in layout)
    api/parse/route.ts  meal text -> food items (Gemini JSON mode, offline parser fallback)
    api/ask/route.ts    coach Q&A (Gemini, keyword fallback)
  lib/
    nutrition.ts        targets, totals, streaks
    foods.ts, parse.ts  offline food table + natural-language parser
    plan.ts             deterministic daily meal and workout plan
    store.ts            local-first state
    useSpeech.ts        speech-to-text hook
```

## Run locally
```bash
npm install
cp .env.example .env.local   # optional: add GEMINI_API_KEY
npm run dev                  # http://localhost:3000
```
Open `/app?demo=1` to load two weeks of sample data.

## Deploy for free
1. Push to GitHub, then on vercel.com choose **Add New → Project** and import the repo.
2. Add `GEMINI_API_KEY` under Settings → Environment Variables (optional).
3. Under Settings → Domains, add `mindbodymeal.com` and `www.mindbodymeal.com`.
4. In GoDaddy, go to **DNS** for the domain:
   - Remove the Website Builder connection, or the `A @` record that points to it.
   - Add `A  @  76.76.21.21`
   - Add `CNAME  www  cname.vercel-dns.com`
   - Use the exact values Vercel shows if they differ.

_Nutrition values are estimates and not medical advice._
