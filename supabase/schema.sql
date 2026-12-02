-- Ashesi Room Radar — schema
-- Run this once in the Supabase SQL editor (Project > SQL Editor > New query).

create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  building text not null,
  room_type text not null default 'classroom'
    check (room_type in ('classroom', 'lab', 'hall', 'study_room', 'other')),
  created_at timestamptz not null default now()
);

-- Recurring weekly class blocks, imported from the university timetable.
-- day_of_week: 0 = Monday … 6 = Sunday (matches the timetable's own convention).
create table if not exists schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  from_date date not null,
  to_date date not null,
  course_code text,
  course_name text,
  enrollment integer,
  created_at timestamptz not null default now()
);
create index if not exists schedule_blocks_room_day_idx on schedule_blocks (room_id, day_of_week);

-- Re-running this file against an existing database (schema.sql predates this
-- column): add it without touching anything else.
alter table schedule_blocks add column if not exists enrollment integer;

-- One-off blocks: exams, and crowd-sourced "this room is actually busy/free" reports.
create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  date date not null,
  start_time time not null,
  end_time time not null,
  label text,
  source text not null default 'manual' check (source in ('exam', 'manual', 'report')),
  created_at timestamptz not null default now()
);
create index if not exists bookings_room_date_idx on bookings (room_id, date);

alter table rooms enable row level security;
alter table schedule_blocks enable row level security;
alter table bookings enable row level security;

-- Read-only public app: anyone can read everything.
create policy "public read rooms" on rooms for select using (true);
create policy "public read schedule_blocks" on schedule_blocks for select using (true);
create policy "public read bookings" on bookings for select using (true);

-- Crowd-sourced accuracy: anyone can report a room's status for *today only*
-- (no auth in this hackathon build — keep the blast radius small by
-- construction instead of relying on application-level checks).
create policy "public report today" on bookings for insert
  with check (
    source = 'report'
    and date = current_date
    and end_time > start_time
  );

-- Turn on Realtime so the dashboard updates live when a report comes in.
alter publication supabase_realtime add table bookings;

-- Admin accounts. Anyone can sign up (Login page restricts new accounts to
-- @ashesi.edu.gh client-side), but only rows with is_admin = true can write
-- to rooms/schedule_blocks — flip that on manually in the table editor for
-- whoever's running the Admin panel.
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table profiles enable row level security;
create policy "read own profile" on profiles for select using (auth.uid() = id);

-- Auto-create a profile row on signup.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email);
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Admins manage the rooms list and the recurring weekly schedule (used by
-- the Admin panel's "Upload Schedule" and "Manage Spaces" tabs).
create policy "admin write rooms" on rooms for all
  using (exists (select 1 from profiles where id = auth.uid() and is_admin))
  with check (exists (select 1 from profiles where id = auth.uid() and is_admin));

create policy "admin write schedule_blocks" on schedule_blocks for all
  using (exists (select 1 from profiles where id = auth.uid() and is_admin))
  with check (exists (select 1 from profiles where id = auth.uid() and is_admin));

-- Live headcount: no sensors or Wi-Fi presence data exist, so this is
-- self-reported — a "I'm here" / "I left" toggle on the Calendar page calls
-- adjust_occupancy(room_id, +1 or -1). Honour system, clamped at 0.
create table if not exists room_occupancy (
  room_id uuid primary key references rooms(id) on delete cascade,
  count integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table room_occupancy enable row level security;
create policy "public read occupancy" on room_occupancy for select using (true);

create or replace function public.adjust_occupancy(p_room_id uuid, p_delta integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  insert into room_occupancy (room_id, count, updated_at)
  values (p_room_id, greatest(0, p_delta), now())
  on conflict (room_id) do update
    set count = greatest(0, room_occupancy.count + p_delta),
        updated_at = now()
  returning count into new_count;
  return new_count;
end;
$$;
grant execute on function public.adjust_occupancy(uuid, integer) to anon, authenticated;

alter publication supabase_realtime add table room_occupancy;
