# Njaro Home

The digital home for Tanzanian VICOBA, Vikoba, youth and community savings
groups. Manage members, savings (michango), loans (mikopo), meetings,
dividends, finances and reports in one place.

## Stack

React 19, Vite 7, Tailwind CSS 4, react-router-dom, Recharts, Framer Motion,
Lucide icons, and Supabase (Auth, Postgres, Storage, Edge Functions).

## Run locally

```bash
npm install
cp .env.example .env.local
# Fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/migrations/20261218000000_init.sql` in the SQL editor.
3. Deploy the edge function in `supabase/functions/api/index.ts` with slug `api`.
4. Enable email auto-confirm for signup, or confirm emails manually.
5. Add these environment variables in Vercel (and locally in `.env.local`):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

The app signs up the first user as `admin` with membership number `NJH-0001`.
Later users get the `member` role by default.
