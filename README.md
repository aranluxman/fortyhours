# FortyHours

**Your 40 volunteer hours, handled.**

Ontario high school students need 40 hours of community involvement to earn their OSSD (diploma). Most track them on paper forms that get lost. FortyHours lets a student log hours in seconds, find new places to volunteer with AI, and send a clean summary to themselves and their guidance office.

**Live:** https://fortyhours.pages.dev. Press **Try the demo** on the login page to look around with sample data, no account needed.

Built for **Cosmo Hacks** (theme: tech for student and community life, High School division).

## Features

- **Email sign-in:** password, or a one-tap magic link.
- **Demo mode:** the whole app with sample data, kept only in the browser tab. No account, no database writes, no AI calls and no emails.
- **Progress ring:** hours done out of 40, a pace line worked out from your own dates, and a small celebration every 10 hours.
- **Log activities:** organization, date, hours, description, supervisor name and email. Undo, edit, delete, search and filter them, grouped by school year.
- **AI opportunity finder:** enter your city and interests to get 5 kinds of local volunteer roles, with where to look and a first step for this week. These are clearly labelled as suggestions, not real listings.
- **Summary PDF:** formatted for a guidance office. It has student info, every activity, a total, a supervisor signature column and a student declaration.
- **Email it:** send the PDF to yourself any time, with an optional copy to your guidance counsellor.
- **Auto-congrats at 40 hours:** the server emails a congratulations message with the PDF attached, exactly once.

## Tech stack

| Layer | Tool |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, Motion, Lucide icons |
| Hosting | Cloudflare Pages |
| Auth + database | Supabase (email auth, Postgres with row level security) |
| Server code | Supabase Edge Functions (Deno) |
| AI | OpenAI API (`gpt-6-luna`), called only from an edge function |
| Email | Resend, called only from an edge function |
| PDF | pdf-lib, generated on the server |

## How it works

```
 1. LOG            2. TRACK            3. FIND              4. SEND
 A shift takes     The ring fills      City + interests     One PDF for you
 ~30 seconds  ──►  toward 40 hours ──► become 5 role   ──►  and your guidance
                                       ideas from AI        office
```

```
Browser (React)  ──►  Supabase Auth + Postgres (RLS: you only see your own rows)
       │
       └──►  Edge functions (check your login first)
               ├─ fh-find-opportunities ──► OpenAI
               └─ fh-summary ──► PDF + Resend email
```

- **No API keys in the browser.** The OpenAI and Resend keys live only in Supabase secrets. The browser holds just the public Supabase URL and anon key, and RLS protects those.
- **Row level security** on `fh_profiles` and `fh_activities`: a student can only read, add, change or delete their own rows. Column grants stop the browser from writing server-only fields like `congrats_sent_at`.
- **The server re-adds the hours itself** before sending the 40-hour email, so a tampered browser can't trigger it. A one-time database claim makes sure it sends only once, and the claim is undone if the send fails so it can retry.
- **Demo mode reuses the real pages.** The two data providers (`auth.jsx`, `activities.jsx`) swap in an in-memory source (`demo.js`), so there is no second copy of the app to maintain.
- **Limits on the server:** one AI request per student every 10 seconds and one summary email per minute, using timestamps the browser can't write.
- **Only our own site can call the edge functions from a browser** (CORS allow-list).
- **Database checks:** hours must be more than 0 and at most 24 a day, and dates can't be in the future (Toronto time).

## Setup

### 1. Supabase

1. Create a Supabase project (or use an existing one: every table and function is prefixed `fh_` / `fh-` so it can share).
2. Run the SQL files in `supabase/migrations/` in order, in the SQL editor or with the CLI:
   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   ```
   ```bash
   supabase db push
   ```
3. Deploy the edge functions. They check the user's login themselves:
   ```bash
   supabase functions deploy fh-find-opportunities --no-verify-jwt
   ```
   ```bash
   supabase functions deploy fh-summary --no-verify-jwt
   ```
4. Add secrets in **Project Settings → Edge Functions → Secrets** (or `supabase secrets set NAME=value`):

   | Secret | Required | What it is |
   |---|---|---|
   | `OPENAI_API_KEY` | Yes | OpenAI API key for the opportunity finder |
   | `OPENAI_MODEL` | No | Defaults to `gpt-6-luna` |
   | `RESEND_API_KEY` | For email | Resend API key |
   | `RESEND_FROM` | For email | An address on a domain you verified in Resend, like `FortyHours <hours@send.yourdomain.com>` |
   | `FH_ALLOWED_ORIGIN` | No | Your site URL. Defaults to `https://fortyhours.pages.dev`. `http://localhost:5173` is always allowed. |

   **Email needs a verified domain.** Resend's test sender (`onboarding@resend.dev`) only delivers to the Resend account owner, so FortyHours treats it as "not set up". Until `RESEND_FROM` is a real domain, students see "Email isn't set up yet. The PDF download still works."

5. In **Authentication → URL Configuration**, set the Site URL to `https://fortyhours.pages.dev` and add `https://fortyhours.pages.dev/**` and `http://localhost:5173/**` to Redirect URLs. Magic links and confirmation emails need these.

### 2. Run locally

```bash
cp .env.example .env.local
```

Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase → Project Settings → API), then:

```bash
npm install
```
```bash
npm run dev
```

### 3. Deploy to Cloudflare Pages

1. In Cloudflare → Workers & Pages → Create → Pages → connect this GitHub repo.
2. Build command: `npm run build`. Output folder: `dist`.
3. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for both Production and Preview, then redeploy.
4. `public/_redirects` already sends every route to `index.html`, so deep links like `/report` work.

## Project layout

```
src/
  pages/        Dashboard, Activities, LogActivity, Discover, Report, AuthPage, NotFound
  components/   AppShell (nav), ProgressRing, ActivityRow, PdfPreview, Toast, Skeleton
  lib/          supabase client, auth + activities context, demo data, pace and hour helpers
supabase/
  migrations/   tables, RLS policies, grants, triggers
  functions/    fh-find-opportunities, fh-summary
```

## Notes

- Hours are self-reported. The PDF has a supervisor signature column so the guidance office can verify them, as most Ontario schools ask.
- AI suggestions describe *kinds* of roles and where to look. The prompt tells the model never to invent organizations, phone numbers or links. It may name public places every city has, like its public library.

## AI tools used

AI tools helped build this project. Claude Code (Anthropic) helped write and test the code, the database schema and this README. The app itself uses the OpenAI API for the opportunity finder. All code was written new for this hackathon.
