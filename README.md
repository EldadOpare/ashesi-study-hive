# Ashesi Study Hive

The week before exams, finding an empty classroom, lab or lounge on campus is
guesswork. Study Hive shows what's free **right now**, live, from the real
Fall 2026 class timetable.

Built for GDG Ashesi's hackathon.

## How it works

- **Rooms** (`rooms` table): classrooms, labs and informal study spaces
  (e.g. Greene Lounge), pulled from the actual Ashesi timetable export.
- **Schedule** (`schedule_blocks`): the recurring weekly class slots that
  occupy each room — parsed straight from `Timetable_2026_2027.xlsx`.
- **Live reports** (`bookings`): a crowd-sourced "actually busy / actually
  free" signal anyone can add for today, pushed to every viewer instantly
  over Supabase Realtime.

The dashboard computes each room's status client-side from the current time:
**Free**, **Free (ending soon)**, or **Busy until HH:MM**.

## Stack

Vite + React + TypeScript + Tailwind + shadcn/ui, Supabase (Postgres +
Realtime), deployed on Vercel.

## Setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier).
2. **Run the schema**: Project → SQL Editor → paste and run `supabase/schema.sql`.
3. **Seed real room data**: paste and run `supabase/seed.sql` (generated from
   the real timetable by `scripts/generate-seed.mjs` — re-run that script if
   the timetable changes).
4. **Env vars**: copy `.env.example` to `.env.local` and fill in your
   project's URL and anon public key (Project → Settings → API).
5. `npm install && npm run dev`

## Deploy

Push to GitHub, import into Vercel, set `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` as Vercel project env vars, deploy.
