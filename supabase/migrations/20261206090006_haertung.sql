-- Sicherheits-Härtung nach Review (Phase 1)

-- ---------------------------------------------------------------------------
-- 1. Auth-Benutzer erst mit Mitarbeiter verknüpfen, wenn die E-Mail bestätigt ist
--    (schützt, falls Registrierung oder ein OAuth-Anbieter je aktiviert wird)
-- ---------------------------------------------------------------------------
drop trigger if exists nach_auth_benutzer_angelegt on auth.users;

create trigger nach_auth_benutzer_bestaetigt
  after insert or update of email_confirmed_at on auth.users
  for each row
  when (new.email_confirmed_at is not null)
  execute function private.verknuepfe_auth_benutzer();

-- ---------------------------------------------------------------------------
-- 2. PIN-Zugang (6 Ziffern) nur für Fahrer – auch bei späterer Beförderung
-- ---------------------------------------------------------------------------
create function private.pruefe_pin_nur_fahrer()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.zugang = 'pin' and new.rolle <> 'fahrer' then
    raise exception 'PIN-Zugang ist nur für Fahrer erlaubt. Bitte zuerst E-Mail-Zugang vergeben oder Zugang entziehen.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger pin_nur_fahrer
  before insert or update of rolle, zugang on public.mitarbeiter
  for each row execute function private.pruefe_pin_nur_fahrer();

-- ---------------------------------------------------------------------------
-- 3. Trigger-Funktionen sind nicht direkt aufrufbar
-- ---------------------------------------------------------------------------
revoke all on function private.verknuepfe_auth_benutzer() from public, anon, authenticated;
revoke all on function private.setze_aktualisiert_am() from public, anon, authenticated;
revoke all on function private.pruefe_pin_nur_fahrer() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Künftige Objekte in public nicht automatisch für anon freigeben
--    (z. B. Führerscheindaten in Phase 3 – Rechte immer explizit vergeben)
-- ---------------------------------------------------------------------------
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;
alter default privileges for role postgres in schema public revoke all on functions from anon, public;

-- ---------------------------------------------------------------------------
-- 5. Nachweis-Pfade nur im Format <fahrzeug-uuid>/<uuid>.<endung>
-- ---------------------------------------------------------------------------
alter table public.pruefungen
  add constraint pruefungen_dokument_pfad_format
  check (dokument_pfad is null or dokument_pfad ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.[a-z0-9]{1,5}$');
