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
  created_at timestamptz not null default now()
);
create index if not exists schedule_blocks_room_day_idx on schedule_blocks (room_id, day_of_week);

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
