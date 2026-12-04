-- Studyo · Datenbank
-- In Supabase: SQL Editor → New query → diesen Inhalt einfügen → Run.

-- Fächer
create table if not exists public.faecher (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

alter table public.faecher add column if not exists zuletzt_verwendet timestamptz;

-- Dokumente inkl. KI-Auswertung
create table if not exists public.dokumente (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  fach_id uuid references public.faecher on delete cascade,
  name text not null,
  titel text,
  storage_path text,
  groesse bigint,
  mime text,
  text text,
  status text not null default 'neu',   -- neu | analyse | fertig | fehler
  fehler text,
  themen jsonb not null default '[]',
  links jsonb not null default '[]',
  szenarien jsonb not null default '[]',
  created_at timestamptz not null default now()
);

-- Einstellungen und Lernplan je Person
create table if not exists public.einstellungen (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  pruefung date,
  stunden int not null default 2,
  cross_links jsonb not null default '[]'
);

-- Jede Person sieht und ändert nur ihre eigenen Daten
alter table public.faecher enable row level security;
alter table public.dokumente enable row level security;
alter table public.einstellungen enable row level security;

drop policy if exists "eigene faecher" on public.faecher;
create policy "eigene faecher" on public.faecher
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "eigene dokumente" on public.dokumente;
create policy "eigene dokumente" on public.dokumente
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "eigene einstellungen" on public.einstellungen;
create policy "eigene einstellungen" on public.einstellungen
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.faecher, public.dokumente, public.einstellungen to authenticated;

-- Speicher für hochgeladene Dateien (privat, max. 50 MB)
insert into storage.buckets (id, name, public, file_size_limit)
values ('dokumente', 'dokumente', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "eigene dateien lesen" on storage.objects;
create policy "eigene dateien lesen" on storage.objects
  for select using (bucket_id = 'dokumente' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "eigene dateien hochladen" on storage.objects;
create policy "eigene dateien hochladen" on storage.objects
  for insert with check (bucket_id = 'dokumente' and (storage.foldername(name))[1] = auth.uid()::text);

-- Eigenes Konto löschen (löscht über "on delete cascade" auch alle Fächer, Dokumente und Einstellungen)
create or replace function public.konto_loeschen()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'nicht angemeldet';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.konto_loeschen() from public, anon;
grant execute on function public.konto_loeschen() to authenticated;

drop policy if exists "eigene dateien loeschen" on storage.objects;
create policy "eigene dateien loeschen" on storage.objects
  for delete using (bucket_id = 'dokumente' and (storage.foldername(name))[1] = auth.uid()::text);
