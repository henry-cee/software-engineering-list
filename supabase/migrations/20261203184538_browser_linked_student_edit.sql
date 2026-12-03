alter table public.registrations
  add column if not exists browser_key_hash text;

alter table public.registrations
  alter column edit_token_hash drop not null;

create unique index if not exists registrations_browser_key_hash_unique
  on public.registrations (browser_key_hash)
  where browser_key_hash is not null;

comment on column public.registrations.browser_key_hash is
  'SHA-256 hash of the persistent per-browser editing credential; the raw credential is stored only in that browser.';

comment on column public.registrations.edit_token_hash is
  'Legacy edit-code hash retained only for records created before browser-linked editing. New registrations do not generate edit codes.';
