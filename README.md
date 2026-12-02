# MindBodyMeal

**Voice-first nutrition & fitness companion.** Say what you ate, get calories and macros instantly, follow a personalised daily meal and workout plan, and ask an AI coach anything.

Live: https://mindbodymeal.vercel.app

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

## Sign-in (Firebase email link, Spark plan)
Optional account sign-in lives at `/signin`. Without Firebase config the page shows a setup message and the app stays fully local.
1. In the [Firebase console](https://console.firebase.google.com) create a project on the **Spark (free)** plan. Do not add billing or upgrade to Blaze.
2. **Build → Authentication → Sign-in method**: enable **Email/Password** and turn on **Email link (passwordless sign-in)**.
3. **Authentication → Settings → Authorized domains**: add `localhost`, your `*.vercel.app` domain, `mindbodymeal.com` and `www.mindbodymeal.com`.
4. **Project settings → Your apps**: register a Web app and copy its config.
5. Set these variables in `.env.local` and in Vercel (**Settings → Environment Variables**, all environments), then redeploy:
   `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`.

The email is kept in `localStorage` on the requesting device only, never in the link URL. If the link is opened on another device the user is asked to re-enter the email. Sessions persist in the browser until sign-out. Run unit tests with `npm test`.

## Deploy for free
1. Push to GitHub, then on vercel.com choose **Add New → Project** and import the repo.
2. Set the production framework preset to **Next.js** and leave build settings at their detected defaults.
3. Add `GEMINI_API_KEY` under **Settings → Environment Variables** for all environments (optional).
4. Deploy, then run a production smoke test at the generated `*.vercel.app` URL:
   - `/` renders the landing page
   - `/app` renders the onboarding flow
   - `/manifest.webmanifest` returns the PWA manifest
   - `/api/parse` and `/api/ask` return offline responses when no key is configured
5. Under **Settings → Domains**, add `mindbodymeal.com` and `www.mindbodymeal.com`.
6. In the domain DNS provider:
   - Replace the existing apex `A` records with `A  @  216.198.79.1`.
   - Replace the `www` record with `CNAME  www  8bd873f2e77397d8.vercel-dns-017.com`.
   - Keep existing `MX` and `TXT` records for email and domain verification.
   - Use the exact values shown in the Vercel project's **Settings → Domains** if they differ.
7. In Vercel, set `mindbodymeal.com` as the canonical/primary domain and enable redirects for `www`.

_Nutrition values are estimates and not medical advice._

## Feature roadmap and Claude automation

Track shipped and proposed features in the [MindBodyMeal Feature Roadmap](https://github.com/users/voltagelow/projects/1/views/1). To ask Claude to implement an issue, add the `ai-ready` label after reviewing its requirements and acceptance criteria.

Before the workflow can run:
1. Install the [Claude GitHub App](https://github.com/apps/claude) for this repository.
2. Sign in to Claude Code with your Pro account and run `claude setup-token` locally. Add the generated token as a `CLAUDE_CODE_OAUTH_TOKEN` repository secret under **Settings → Secrets and variables → Actions**. Never paste the token into chat or commit it.
3. Ensure the workflow files are merged into `main`.

This uses your Pro plan's Claude Code allowance, subject to its usage limits. Don't enable paid usage credits if you want to avoid additional charges. Claude opens a pull request but does not merge it. Review the changes and CI checks, inspect the Vercel preview, then merge to deploy to production. The workflows are in `.github/workflows/claude-feature.yml` and `.github/workflows/ci.yml`.
