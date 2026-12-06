-- Grundlagen: Rollen, Kolonnen, Mitarbeiter, Hilfsfunktionen für Row Level Security

create schema if not exists private;
grant usage on schema private to authenticated;

create type public.rolle as enum ('admin', 'kolonnenfuehrer', 'fahrer');
create type public.zugang_art as enum ('keiner', 'email', 'pin');

-- aktualisiert_am automatisch pflegen
create function private.setze_aktualisiert_am()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.aktualisiert_am = now();
  return new;
end;
$$;

create table public.kolonnen (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0),
  aktiv boolean not null default true,
  erstellt_am timestamptz not null default now()
);
comment on table public.kolonnen is 'Arbeitskolonnen – wechseln häufig, Fahrzeuge werden der aktuellen Kolonne zugeordnet';

create table public.mitarbeiter (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  personalnummer text unique check (personalnummer ~ '^[A-Za-z0-9-]{1,20}$'),
  vorname text not null check (length(trim(vorname)) > 0),
  nachname text not null check (length(trim(nachname)) > 0),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefon text,
  rolle public.rolle not null default 'fahrer',
  ist_geschaeftsfuehrung boolean not null default false,
  kolonne_id uuid references public.kolonnen (id) on delete set null,
  zugang public.zugang_art not null default 'keiner',
  aktiv boolean not null default true,
  erstellt_am timestamptz not null default now(),
  aktualisiert_am timestamptz not null default now(),
  constraint gf_nur_bei_admin check (not ist_geschaeftsfuehrung or rolle = 'admin')
);
comment on column public.mitarbeiter.ist_geschaeftsfuehrung is 'Erhält Eskalationsstufe 3 (Fälligkeitstag ohne Nachweis)';
comment on column public.mitarbeiter.kolonne_id is 'Stammkolonne (optional) – Zuständigkeit für Fahrzeuge läuft über fahrzeuge.kolonne_id';

create unique index mitarbeiter_email_eindeutig on public.mitarbeiter (lower(email)) where email is not null;
create index mitarbeiter_kolonne_idx on public.mitarbeiter (kolonne_id);

create trigger mitarbeiter_aktualisiert
  before update on public.mitarbeiter
  for each row execute function private.setze_aktualisiert_am();

-- ---------------------------------------------------------------------------
-- Hilfsfunktionen für RLS (security definer, nicht über die API erreichbar)
-- ---------------------------------------------------------------------------
create function private.meine_rolle()
returns public.rolle
language sql
stable
security definer
set search_path = ''
as $$
  select m.rolle
  from public.mitarbeiter m
  where m.user_id = (select auth.uid()) and m.aktiv
$$;

create function private.meine_mitarbeiter_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.id
  from public.mitarbeiter m
  where m.user_id = (select auth.uid()) and m.aktiv
$$;

create function private.ist_mitarbeiter()
returns boolean
language sql
stable
set search_path = ''
as $$
  select private.meine_rolle() is not null
$$;

create function private.ist_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(private.meine_rolle() = 'admin', false)
$$;

-- Admin oder Kolonnenführer
create function private.ist_leitung()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(private.meine_rolle() in ('admin', 'kolonnenfuehrer'), false)
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Neue Auth-Benutzer per E-Mail mit vorhandenem Mitarbeiter verknüpfen
-- (z. B. erster Admin, im Supabase-Dashboard angelegt)
-- ---------------------------------------------------------------------------
create function private.verknuepfe_auth_benutzer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.mitarbeiter
     set user_id = new.id,
         zugang = case when zugang = 'keiner' then 'email'::public.zugang_art else zugang end
   where user_id is null
     and email is not null
     and lower(email) = lower(new.email);
  return new;
end;
$$;

create trigger nach_auth_benutzer_angelegt
  after insert on auth.users
  for each row execute function private.verknuepfe_auth_benutzer();
