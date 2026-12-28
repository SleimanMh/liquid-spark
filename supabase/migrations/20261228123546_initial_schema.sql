-- Liquid Spark: tables, access rules and live updates.
--
-- Who can do what:
--   operator (a person)  reads everything about their boat, adds commands
--   boat (its own login) adds readings and detections, answers commands
--   anyone else          sees nothing


-- 1. Boats ------------------------------------------------------------------
create table public.devices (
  id            text primary key check (id ~ '^[a-z0-9-]{3,40}$'),
  name          text not null,
  boat_user_id  uuid unique references auth.users (id) on delete set null,
  operator_ids  uuid[] not null default '{}',
  created_at    timestamptz not null default now()
);

-- 2. Readings ---------------------------------------------------------------
create table public.telemetry (
  id           bigint generated always as identity primary key,
  device_id    text not null references public.devices (id) on delete cascade,
  recorded_at  timestamptz not null,                -- when the boat measured it
  received_at  timestamptz not null default now(),  -- when it reached the cloud
  lat          double precision not null check (lat between -90 and 90),
  lng          double precision not null check (lng between -180 and 180),
  heading      real check (heading >= 0 and heading < 360),   -- degrees, 0 = north
  speed        real check (speed >= 0),                       -- m/s
  battery      real check (battery between 0 and 100),        -- percent
  turbidity    real check (turbidity >= 0),                   -- NTU
  mode         text not null,                                 -- SEARCH, STOPPED, ...
  unique (device_id, recorded_at)                   -- a re-sent reading is not stored twice
);

-- 3. Commands ---------------------------------------------------------------
create table public.commands (
  id           bigint generated always as identity primary key,
  device_id    text not null references public.devices (id) on delete cascade,
  type         text not null check (type in ('stop', 'start')),
  status       text not null default 'pending'
               check (status in ('pending', 'received', 'done', 'failed', 'expired')),
  created_by   uuid default auth.uid() references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '30 seconds',
  received_at  timestamptz,
  done_at      timestamptz,
  note         text
);
create index commands_open on public.commands (device_id, id)
  where status in ('pending', 'received');

-- 4. Debris the camera finds (filled later by the AI model) -----------------
create table public.detections (
  id           bigint generated always as identity primary key,
  device_id    text not null references public.devices (id) on delete cascade,
  detected_at  timestamptz not null,
  label        text not null check (label in ('debris', 'vegetation')),
  confidence   real not null check (confidence between 0 and 1),
  bearing      real,              -- degrees from the bow, negative = left
  distance     real,              -- metres, rough
  lat          double precision,
  lng          double precision,
  photo_path   text,
  created_at   timestamptz not null default now()
);
create index detections_recent on public.detections (device_id, detected_at desc);

-- Permissions ---------------------------------------------------------------
-- New Supabase projects expose no table to the app until it is granted.
revoke all on public.devices, public.telemetry, public.commands, public.detections
  from anon, authenticated;

grant select on public.devices, public.telemetry, public.commands, public.detections
  to authenticated;
grant insert on public.telemetry, public.detections to authenticated;
grant insert (device_id, type) on public.commands to authenticated;
grant update (status, received_at, done_at, note) on public.commands to authenticated;

alter table public.devices    enable row level security;
alter table public.telemetry  enable row level security;
alter table public.commands   enable row level security;
alter table public.detections enable row level security;

create policy "see my boats" on public.devices for select to authenticated
  using ((select auth.uid()) = boat_user_id or (select auth.uid()) = any (operator_ids));

-- The checks below read `devices`, so they only ever match a boat you may see.
create policy "read readings" on public.telemetry for select to authenticated
  using (device_id in (select id from public.devices));
create policy "boat adds readings" on public.telemetry for insert to authenticated
  with check (device_id in (select id from public.devices where boat_user_id = (select auth.uid())));

create policy "read detections" on public.detections for select to authenticated
  using (device_id in (select id from public.devices));
create policy "boat adds detections" on public.detections for insert to authenticated
  with check (device_id in (select id from public.devices where boat_user_id = (select auth.uid())));

create policy "read commands" on public.commands for select to authenticated
  using (device_id in (select id from public.devices));
create policy "operators add commands" on public.commands for insert to authenticated
  with check (device_id in (select id from public.devices where (select auth.uid()) = any (operator_ids)));
create policy "boat answers commands" on public.commands for update to authenticated
  using (device_id in (select id from public.devices where boat_user_id = (select auth.uid())))
  with check (device_id in (select id from public.devices where boat_user_id = (select auth.uid())));

-- Functions the boat calls --------------------------------------------------
-- Marks waiting commands as received and returns every unfinished one.
-- An old Start expires, so a boat coming back online never drives off by itself.
-- A Stop never expires, because stopping late is always safe.
create function public.claim_commands(p_device text)
returns setof public.commands
language plpgsql security invoker set search_path = ''
as $$
begin
  update public.commands set status = 'expired', note = 'Boat was offline'
   where device_id = p_device and status in ('pending', 'received')
     and type <> 'stop' and expires_at < now();

  update public.commands set status = 'received', received_at = now()
   where device_id = p_device and status = 'pending';

  return query
    select * from public.commands
     where device_id = p_device and status = 'received' order by id;
end $$;

create function public.finish_command(p_id bigint, p_ok boolean, p_note text default null)
returns void
language sql security invoker set search_path = ''
as $$
  update public.commands
     set status = case when p_ok then 'done' else 'failed' end, done_at = now(), note = p_note
   where id = p_id and status = 'received';
$$;

revoke execute on function public.claim_commands(text) from public, anon;
revoke execute on function public.finish_command(bigint, boolean, text) from public, anon;
grant execute on function public.claim_commands(text) to authenticated;
grant execute on function public.finish_command(bigint, boolean, text) to authenticated;

-- Live updates to the app ---------------------------------------------------
alter publication supabase_realtime
  add table public.telemetry, public.commands, public.detections;

