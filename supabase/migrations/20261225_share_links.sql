-- Deellinks voor klanten. Voegt alleen kolommen toe: bestaande gegevens en de
-- huidige live versie blijven werken. Mag vaker worden uitgevoerd.
alter table public.shoots
  add column if not exists share_token uuid not null default gen_random_uuid(),
  add column if not exists shared_at   timestamptz,
  add column if not exists photo_names jsonb not null default '{}'::jsonb;

create unique index if not exists shoots_share_token_key on public.shoots (share_token);
