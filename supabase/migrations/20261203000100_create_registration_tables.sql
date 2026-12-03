create extension if not exists pgcrypto;

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  matric_number text not null check (char_length(matric_number) between 2 and 40),
  matric_key text,
  edit_token_hash text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint registrations_matric_key_consistency
    check (
      (upper(matric_number) = 'NONE' and matric_key is null)
      or (upper(matric_number) <> 'NONE' and matric_key is not null)
    )
);

create unique index if not exists registrations_unique_matric_key
  on public.registrations (matric_key)
  where matric_key is not null;

create index if not exists registrations_created_at_idx
  on public.registrations (created_at desc);

create table if not exists public.admin_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.registrations enable row level security;
alter table public.admin_members enable row level security;

-- All record reads/writes pass through the registration-api Edge Function.
-- The secret key is used only in that trusted server function.
revoke all on table public.registrations from anon, authenticated;
revoke all on table public.admin_members from anon, authenticated;
grant all on table public.registrations to service_role;
grant all on table public.admin_members to service_role;

-- No public policies are created intentionally: browser clients cannot query
-- either table directly, even when they know the table names.