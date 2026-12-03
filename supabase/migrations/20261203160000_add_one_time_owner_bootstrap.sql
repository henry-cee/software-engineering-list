-- The plain-text bootstrap code is provided privately to the project owner.
-- Only its SHA-256 hash is kept in the database and source control.
create extension if not exists pgcrypto;

create table if not exists public.admin_bootstrap (
  id boolean primary key default true check (id),
  code_hash text not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.admin_bootstrap enable row level security;
revoke all on table public.admin_bootstrap from anon, authenticated;
grant all on table public.admin_bootstrap to service_role;

insert into public.admin_bootstrap (id, code_hash, used_at)
values (true, 'fb9c0eab56788ff7094f1b3b65c116b27d52685a130bf2b2066f10551daf6236', null)
on conflict (id) do update
set code_hash = excluded.code_hash,
    used_at = null;
