-- Class view: students join with a code, and the teacher sees totals for the class, never one student's result.
-- Safe to run more than once.

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  map_id uuid not null references public.maps on delete cascade,
  title text not null check (length(title) between 1 and 80),
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists classes_user on public.classes(user_id);

create table if not exists public.class_members (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  map_id uuid references public.maps on delete set null, -- the student's own copy of the class map
  target_node text,
  root_node text,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  unique (class_id, user_id)
);
create index if not exists class_members_map on public.class_members(map_id);

alter table public.classes enable row level security;
alter table public.class_members enable row level security;

-- A teacher can only make a class from their own map: students are given a copy of it.
drop policy if exists own_rows on public.classes;
create policy own_rows on public.classes for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.maps m where m.id = map_id and m.user_id = auth.uid()));

-- class_members has no policies on purpose. Only the server reads it, and it hands the teacher counts.
