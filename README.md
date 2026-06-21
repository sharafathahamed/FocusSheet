# FocusSheet

A personal work logbook: check in, stay checked in for a full 8-hour stretch,
log your hours across **Explored / Learned / Developed / On Rest**, get
warned if you drift off-task on this tab for 30+ minutes, and unlock
milestones for consistency and focus. Built for a small group (you + a
friend) — not a public product.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind v4 · Drizzle ORM ·
Postgres · Auth.js (NextAuth v5, Credentials login) · Recharts.

---

## 1. Run it locally

### 1.1 Get a free Postgres database

You need a real Postgres instance — Vercel's serverless functions can't use
a local SQLite file (the filesystem doesn't persist). The easiest free
options:

- **[Neon](https://neon.tech)** — free tier, takes 2 minutes, gives you a
  connection string immediately.
- **[Supabase](https://supabase.com)** — also free, also gives a Postgres
  connection string (use the "connection pooling" string for serverless).

Either way, copy the connection string — it looks like:
```
postgresql://user:password@host/dbname?sslmode=require
```

### 1.2 Configure environment variables

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in:
- `DATABASE_URL` — the connection string from step 1.1
- `AUTH_SECRET` — generate one with `npx auth secret` (or `openssl rand -base64 32`)

### 1.3 Install dependencies and push the schema

```bash
npm install
npm run db:push
```

`db:push` creates all the tables (`users`, `sessions`, `timesheet_entries`,
`milestones`) directly from `src/db/schema.ts` — no manual SQL needed.

### 1.4 Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), click **Create
account**, and register your login. Repeat for your friend's account when
they're ready.

---

## 2. How the app works (quick tour)

- **Dashboard** — Check in to start an 8-hour session. The circular dial
  fills as time passes. Checkout stays locked until 8 hours have elapsed.
- **Distraction tracking** — while checked in, the app watches whether this
  browser tab is hidden or unfocused. If it stays away continuously for 30+
  minutes, you get an on-screen warning and it's logged against that
  session. (This tracks *this tab* — the same practical signal a browser app
  can use. It can't see other apps on your computer.)
- **Checkout** — once 8 hours are up, checkout opens a timesheet form. You
  must log hours across the four categories that sum to exactly 8.0 before
  you can confirm.
- **Leaderboard** — your personal badge case: first day, 7-day streak,
  30-day streak, distraction-free day/week, and category milestones (50h /
  100h cumulative in Explored, Learned, Developed).
- **Analytics** — day/week/month view of category hours and distraction
  stats, with a chart.
- **Print / Save PDF** — both the History page (per-day timesheet) and the
  Analytics page (per-range report) have a **Print / Save PDF** button. It
  uses your browser's native print dialog, so "Save as PDF" is built in on
  every OS — no extra library, no extra step.

---

## 3. Deploying to Vercel (so you and your friend can both use it)

### 3.1 Push this project to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
```
Create a new repo on GitHub and push it there (GitHub Desktop or
`git remote add origin <url> && git push -u origin main` both work).

### 3.2 Import into Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and sign in (GitHub login
   is easiest).
2. Import the repository you just pushed.
3. Vercel auto-detects Next.js — leave the build settings as default.
4. Before deploying, add Environment Variables (Project Settings →
   Environment Variables):
   - `DATABASE_URL` — same Neon/Supabase string from step 1.1 (or see 3.3
     below for an even easier option)
   - `AUTH_SECRET` — same value you generated locally
5. Click **Deploy**.

### 3.3 Easier alternative: Vercel Postgres (one click, no separate signup)

Instead of Neon/Supabase, you can add a database straight from the Vercel
dashboard:
1. In your deployed project, go to the **Storage** tab.
2. Click **Create Database** → choose the Postgres option.
3. Vercel automatically creates it and adds the connection env vars to your
   project for you — no copy-pasting a connection string.
4. After it's added, redeploy once so the new env vars take effect.

Either path works — Vercel Postgres is just the least manual.

### 3.4 Run the schema push against your production database

From your local machine, with `DATABASE_URL` in `.env.local` pointed at the
**same** production database:
```bash
npm run db:push
```
This only needs to be done once (and again any time you change
`src/db/schema.ts`).

---

## 4. Sharing it with your friend

Once deployed, Vercel gives you a URL like `https://focussheet-yourname.vercel.app`.

- Send your friend that link.
- They click **Create account** and register their own login — their data
  is private to their account (every check-in, timesheet entry, and
  milestone is scoped to the logged-in user).
- That's it — no separate hosting needed on their end, no invite system to
  build. Since registration is open to anyone with the link, the practical
  privacy boundary is **the link itself** — don't post it publicly. If you
  want a harder guarantee later, the easiest upgrade is disabling the
  `/register` route after both accounts exist (just delete
  `src/app/register/page.tsx` and `src/app/api/register/route.ts`, then
  redeploy) and creating any future accounts directly in the database.

### Custom domain (optional)
In Vercel → Project Settings → Domains, you can attach a domain you own if
you'd rather share `timesheet.yourdomain.com` than the default
`.vercel.app` URL.

---

## 5. Project structure

```
src/
  app/
    page.tsx                 landing page
    login/, register/        auth pages
    app/
      dashboard/              check-in/out + live timer
      history/                past sessions + print
      leaderboard/            milestones/badges
      analytics/              charts + print
    api/                      all backend routes (REST-ish, JSON)
  components/                 shared UI (AppShell, PunchDial, TimesheetForm)
  db/                         Drizzle schema + client
  lib/
    auth.ts                   Auth.js config
    tracking.ts                core check-in/timesheet/milestone logic
    useDistractionTracker.ts   client hook for tab-away detection
  proxy.ts                    route protection (Next.js 16's middleware equivalent)
```

---

## 6. Notes & honest limitations

- **Browser-tab distraction tracking, not phone tracking.** A website can't
  monitor your phone's screen time the way a native Android app can. What it
  *can* do — and what this app does — is detect when this browser tab loses
  focus for 30+ minutes while you're checked in, which is a reasonable
  proxy for "stepped away / got distracted" on the device you're working
  from.
- **Two-person scale by design.** There's no admin panel, invite system, or
  rate limiting — it's built to be simple for exactly the use case you
  described. If this ever needs to support more people, the things to add
  first would be an invite-only registration flow and per-user data export.
