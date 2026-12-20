# FortyHours

**Your 40 volunteer hours, handled.**

Ontario high school students need 40 hours of community involvement to earn their OSSD (diploma). Most track them on paper forms that get lost. FortyHours lets a student log hours in seconds, find new places to volunteer with AI, and send a clean summary to themselves and their guidance office.

Built for **Cosmo Hacks** (theme: tech for student and community life, High School division).

## Features

- **Email sign-in:** password, or a one-tap magic link.
- **Progress ring:** hours done out of 40, how many to go, and a shift estimate.
- **Log activities:** organization, date, hours, description, supervisor name and email. Edit and delete them, grouped by school year.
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

## How it's built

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
   | `RESEND_API_KEY` | Yes, for email | Resend API key |
   | `RESEND_FROM` | No | For example `FortyHours <hours@yourdomain.com>`. Defaults to Resend's test sender, which can only email the Resend account owner. Verify a domain in Resend to email real students. |
   | `FH_ALLOWED_ORIGIN` | No | Your site URL, to lock down CORS. Defaults to `*`. |

5. In **Authentication → URL Configuration**, set the Site URL to your Cloudflare Pages URL and add `http://localhost:5173` and your Pages URL to Redirect URLs. Magic links and confirmation emails need these.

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
3. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. `public/_redirects` already sends every route to `index.html`, so deep links like `/report` work.

## Project layout

```
src/
  pages/        Dashboard, Activities, LogActivity, Discover, Report, AuthPage
  components/   AppShell (nav), ProgressRing, ActivityRow, Toast, Logo
  lib/          supabase client, auth + activities context, hour helpers
supabase/
  migrations/   tables, RLS policies, grants, triggers
  functions/    fh-find-opportunities, fh-summary
```

## Notes

- Hours are self-reported. The PDF has a supervisor signature column so the guidance office can verify them, as most Ontario schools ask.
- AI suggestions describe *kinds* of roles and where to look. The prompt tells the model never to invent organizations, phone numbers or links.

## AI tools used

AI tools helped build this project. Claude Code (Anthropic) helped write and test the code, the database schema and this README. The app itself uses the OpenAI API for the opportunity finder. All code was written new for this hackathon.
