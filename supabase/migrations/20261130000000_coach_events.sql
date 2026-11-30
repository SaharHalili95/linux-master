-- Anonymous counts of how each exercise went on one day, sent by learn-data.js. A row has no learner id and no time
-- of day, so rows cannot be tied to a person or to each other. The page may only add rows; only the report reads them.
create table public.coach_events (
  id uuid primary key default gen_random_uuid(),
  day date not null check (day >= date '2026-11-01'),
  uid text not null check (uid ~ '^[A-Za-z0-9:._-]{1,40}$'),
  tries smallint not null check (tries between 1 and 200),
  "right" smallint not null default 0 check ("right" between 0 and 200),
  typo smallint not null default 0 check (typo between 0 and 200),
  forgot smallint not null default 0 check (forgot between 0 and 200),
  wrong smallint not null default 0 check (wrong between 0 and 200),
  helped smallint not null default 0 check (helped between 0 and 200),
  cmds text[] not null default '{}' check (cardinality(cmds) <= 3 and length(array_to_string(cmds, '')) <= 180)
);
create index coach_events_day on public.coach_events (day);

alter table public.coach_events enable row level security;
revoke all on public.coach_events from anon, authenticated;
grant insert (day, uid, tries, "right", typo, forgot, wrong, helped, cmds) on public.coach_events to anon, authenticated;
create policy "anyone adds counts" on public.coach_events for insert to anon, authenticated with check (true);
