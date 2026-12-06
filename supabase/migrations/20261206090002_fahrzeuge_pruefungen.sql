-- Fahrzeuge, Prüfarten, Prüfungen (Fristen) mit Folgetermin-RPC

create type public.fahrzeug_art as enum (
  'pkw', 'transporter', 'lkw', 'lof_zugmaschine', 'kommunaltrecker',
  'radlader', 'bagger', 'anhaenger', 'brechanlage', 'sonstiges'
);
create type public.fahrzeug_status as enum ('aktiv', 'werkstatt', 'gesperrt', 'abgemeldet');
create type public.pruef_objekt as enum ('fahrzeug', 'geraet', 'mitarbeiter');
create type public.faelligkeit_quelle as enum ('berechnet', 'manuell', 'import');
create type public.pruef_ergebnis as enum ('ohne_maengel', 'geringe_maengel', 'erhebliche_maengel', 'nicht_bestanden');

-- ---------------------------------------------------------------------------
create table public.fahrzeuge (
  id uuid primary key default gen_random_uuid(),
  interne_nr text unique,
  kennzeichen text,
  art public.fahrzeug_art not null,
  hersteller text,
  modell text,
  fin text,
  erstzulassung date,
  zgm_kg integer check (zgm_kg > 0),
  bbh_kmh integer check (bbh_kmh > 0),
  fs_klasse text,
  status public.fahrzeug_status not null default 'aktiv',
  gesperrt_grund text,
  standort text,
  stammfahrer_id uuid references public.mitarbeiter (id) on delete set null,
  kolonne_id uuid references public.kolonnen (id) on delete set null,
  km_stand integer check (km_stand >= 0),
  bh_stand numeric(10, 1) check (bh_stand >= 0),
  versicherung text,
  tankkarte text,
  schluessel_info text,
  notizen text,
  -- nicht erratbarer Code für die öffentliche QR-Statusseite
  qr_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  erstellt_am timestamptz not null default now(),
  aktualisiert_am timestamptz not null default now(),
  constraint fahrzeug_identifizierbar check (interne_nr is not null or kennzeichen is not null)
);
comment on column public.fahrzeuge.zgm_kg is 'Zulässige Gesamtmasse in kg';
comment on column public.fahrzeuge.bbh_kmh is 'Bauartbedingte Höchstgeschwindigkeit in km/h';

create unique index fahrzeuge_kennzeichen_eindeutig
  on public.fahrzeuge (upper(replace(kennzeichen, ' ', '')))
  where kennzeichen is not null;
create index fahrzeuge_kolonne_idx on public.fahrzeuge (kolonne_id);
create index fahrzeuge_stammfahrer_idx on public.fahrzeuge (stammfahrer_id);

create trigger fahrzeuge_aktualisiert
  before update on public.fahrzeuge
  for each row execute function private.setze_aktualisiert_am();

-- ---------------------------------------------------------------------------
create table public.pruefarten (
  id uuid primary key default gen_random_uuid(),
  kurzname text not null unique check (kurzname ~ '^[A-Z0-9-]{2,20}$'),
  name text not null unique,
  objekt_typ public.pruef_objekt not null default 'fahrzeug',
  intervall_monate integer check (intervall_monate > 0),
  intervall_tage integer check (intervall_tage > 0),
  intervall_km integer check (intervall_km > 0),
  intervall_bh integer check (intervall_bh > 0),
  erstintervall_monate integer check (erstintervall_monate > 0),
  monatsende boolean not null default false,
  vorlauf_tage integer not null default 30 check (vorlauf_tage between 0 and 365),
  vorlauf_km integer check (vorlauf_km >= 0),
  vorlauf_bh integer check (vorlauf_bh >= 0),
  gilt_fuer_arten public.fahrzeug_art[] not null default '{}',
  zgm_min_kg integer,
  zgm_max_kg integer,
  bbh_min_kmh integer,
  bbh_max_kmh integer,
  auto_zuordnen boolean not null default true,
  beschreibung text,
  grundlage text,
  aktiv boolean not null default true,
  sortierung integer not null default 100,
  erstellt_am timestamptz not null default now(),
  aktualisiert_am timestamptz not null default now()
);
comment on column public.pruefarten.monatsende is 'Fälligkeit fällt auf das Monatsende (z. B. HU-Plakette)';
comment on column public.pruefarten.zgm_min_kg is 'Untergrenze exklusiv (> Wert)';
comment on column public.pruefarten.zgm_max_kg is 'Obergrenze inklusiv (≤ Wert)';

create trigger pruefarten_aktualisiert
  before update on public.pruefarten
  for each row execute function private.setze_aktualisiert_am();

-- Fahrzeugbezogene Zuordnung: Prüfart ab-/zuschalten und Intervall überschreiben
create table public.fahrzeug_pruefarten (
  fahrzeug_id uuid not null references public.fahrzeuge (id) on delete cascade,
  pruefart_id uuid not null references public.pruefarten (id) on delete cascade,
  aktiv boolean not null default true,
  intervall_monate integer check (intervall_monate > 0),
  intervall_tage integer check (intervall_tage > 0),
  intervall_km integer check (intervall_km > 0),
  intervall_bh integer check (intervall_bh > 0),
  notiz text,
  primary key (fahrzeug_id, pruefart_id)
);
comment on column public.fahrzeug_pruefarten.aktiv is 'false = automatisch vorgeschlagene Prüfart gilt für dieses Fahrzeug nicht';

-- ---------------------------------------------------------------------------
create table public.pruefungen (
  id uuid primary key default gen_random_uuid(),
  fahrzeug_id uuid not null references public.fahrzeuge (id) on delete cascade,
  pruefart_id uuid not null references public.pruefarten (id) on delete restrict,
  faellig_am date,
  faellig_km integer check (faellig_km >= 0),
  faellig_bh numeric(10, 1) check (faellig_bh >= 0),
  faellig_quelle public.faelligkeit_quelle not null default 'berechnet',
  erledigt_am date,
  km_bei_erledigung integer check (km_bei_erledigung >= 0),
  bh_bei_erledigung numeric(10, 1) check (bh_bei_erledigung >= 0),
  pruefer text,
  ergebnis public.pruef_ergebnis,
  maengel text,
  dokument_pfad text,
  notiz text,
  erstellt_von uuid references public.mitarbeiter (id) on delete set null,
  erledigt_von uuid references public.mitarbeiter (id) on delete set null,
  erstellt_am timestamptz not null default now(),
  aktualisiert_am timestamptz not null default now(),
  constraint frist_vorhanden check (faellig_am is not null or faellig_km is not null or faellig_bh is not null)
);

-- Pro Fahrzeug und Prüfart höchstens eine offene Frist
create unique index pruefungen_eine_offene
  on public.pruefungen (fahrzeug_id, pruefart_id)
  where erledigt_am is null;
create index pruefungen_offen_faellig_idx on public.pruefungen (faellig_am) where erledigt_am is null;
create index pruefungen_pruefart_idx on public.pruefungen (pruefart_id);

create trigger pruefungen_aktualisiert
  before update on public.pruefungen
  for each row execute function private.setze_aktualisiert_am();

-- ---------------------------------------------------------------------------
-- Offene Fristen inkl. Fahrzeug- und Prüfartdaten (Basis für Dashboard, Kalender, Erinnerungen)
-- ---------------------------------------------------------------------------
create view public.v_offene_fristen
with (security_invoker = true)
as
select
  p.id as pruefung_id,
  p.fahrzeug_id,
  p.pruefart_id,
  p.faellig_am,
  p.faellig_km,
  p.faellig_bh,
  p.faellig_quelle,
  a.name as pruefart_name,
  a.kurzname as pruefart_kurzname,
  a.vorlauf_tage,
  a.vorlauf_km,
  a.vorlauf_bh,
  f.interne_nr,
  f.kennzeichen,
  f.art,
  f.status,
  f.km_stand,
  f.bh_stand,
  f.kolonne_id
from public.pruefungen p
join public.pruefarten a on a.id = p.pruefart_id
join public.fahrzeuge f on f.id = p.fahrzeug_id
where p.erledigt_am is null
  and f.status <> 'abgemeldet';

-- ---------------------------------------------------------------------------
-- Prüfung erledigen + Folgetermin anlegen (eine Transaktion).
-- Der Folgetermin wird im Client vorgeschlagen (getestete Fristlogik) und vom
-- Admin bestätigt oder laut Prüfbericht überschrieben.
-- ---------------------------------------------------------------------------
create function public.pruefung_erledigen(
  p_pruefung_id uuid,
  p_erledigt_am date,
  p_pruefer text default null,
  p_ergebnis public.pruef_ergebnis default null,
  p_maengel text default null,
  p_dokument_pfad text default null,
  p_km integer default null,
  p_bh numeric default null,
  p_naechste_faellig_am date default null,
  p_naechste_faellig_km integer default null,
  p_naechste_faellig_bh numeric default null,
  p_naechste_quelle public.faelligkeit_quelle default 'berechnet'
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_alt public.pruefungen;
  v_neu uuid;
  v_ich uuid := private.meine_mitarbeiter_id();
begin
  if not private.ist_admin() then
    raise exception 'Nur Admins dürfen Prüfungen erledigen' using errcode = '42501';
  end if;
  if p_erledigt_am is null or p_erledigt_am > (now() at time zone 'Europe/Berlin')::date then
    raise exception 'Erledigungsdatum fehlt oder liegt in der Zukunft' using errcode = '22023';
  end if;

  select * into v_alt from public.pruefungen where id = p_pruefung_id for update;
  if not found then
    raise exception 'Prüfung nicht gefunden' using errcode = 'P0002';
  end if;
  if v_alt.erledigt_am is not null then
    raise exception 'Prüfung ist bereits erledigt' using errcode = '22023';
  end if;

  update public.pruefungen
     set erledigt_am = p_erledigt_am,
         pruefer = nullif(trim(p_pruefer), ''),
         ergebnis = p_ergebnis,
         maengel = nullif(trim(p_maengel), ''),
         dokument_pfad = p_dokument_pfad,
         km_bei_erledigung = p_km,
         bh_bei_erledigung = p_bh,
         erledigt_von = v_ich
   where id = p_pruefung_id;

  if p_naechste_faellig_am is not null or p_naechste_faellig_km is not null or p_naechste_faellig_bh is not null then
    insert into public.pruefungen (fahrzeug_id, pruefart_id, faellig_am, faellig_km, faellig_bh, faellig_quelle, erstellt_von)
    values (v_alt.fahrzeug_id, v_alt.pruefart_id, p_naechste_faellig_am, p_naechste_faellig_km, p_naechste_faellig_bh, p_naechste_quelle, v_ich)
    returning id into v_neu;
  end if;

  -- Zählerstände des Fahrzeugs nur vorwärts aktualisieren
  update public.fahrzeuge
     set km_stand = greatest(coalesce(km_stand, 0), p_km)
   where id = v_alt.fahrzeug_id and p_km is not null;
  update public.fahrzeuge
     set bh_stand = greatest(coalesce(bh_stand, 0), p_bh)
   where id = v_alt.fahrzeug_id and p_bh is not null;

  return v_neu;
end;
$$;

-- Kolonnenführer dürfen Fahrzeuge einer Kolonne zuordnen (ohne weitere Schreibrechte)
create function public.fahrzeug_kolonne_setzen(p_fahrzeug_id uuid, p_kolonne_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.ist_leitung() then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;
  update public.fahrzeuge set kolonne_id = p_kolonne_id where id = p_fahrzeug_id;
  if not found then
    raise exception 'Fahrzeug nicht gefunden' using errcode = 'P0002';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Storage für Prüfnachweise (privat)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'nachweise', 'nachweise', false, 20971520,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/webp']
)
on conflict (id) do nothing;
