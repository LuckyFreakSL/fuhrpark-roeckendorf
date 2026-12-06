-- Rechte: explizite Grants + Row Level Security
-- Admin: alles · Kolonnenführer: lesen + Kolonnen pflegen · Fahrer: lesen (eigener Mitarbeiter-Datensatz)
-- anon erhält keinerlei Zugriff auf Tabellen.

revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon, public;

grant select, insert, update, delete on
  public.kolonnen, public.mitarbeiter, public.fahrzeuge,
  public.pruefarten, public.fahrzeug_pruefarten, public.pruefungen
to authenticated;
grant select on public.v_offene_fristen to authenticated;
grant execute on function public.pruefung_erledigen to authenticated;
grant execute on function public.fahrzeug_kolonne_setzen to authenticated;

alter table public.kolonnen enable row level security;
alter table public.mitarbeiter enable row level security;
alter table public.fahrzeuge enable row level security;
alter table public.pruefarten enable row level security;
alter table public.fahrzeug_pruefarten enable row level security;
alter table public.pruefungen enable row level security;

-- Kolonnen ----------------------------------------------------------------
create policy "Kolonnen lesen" on public.kolonnen
  for select to authenticated using ((select private.ist_mitarbeiter()));
create policy "Kolonnen anlegen (Leitung)" on public.kolonnen
  for insert to authenticated with check ((select private.ist_leitung()));
create policy "Kolonnen ändern (Leitung)" on public.kolonnen
  for update to authenticated using ((select private.ist_leitung())) with check ((select private.ist_leitung()));
create policy "Kolonnen löschen (Admin)" on public.kolonnen
  for delete to authenticated using ((select private.ist_admin()));

-- Mitarbeiter -------------------------------------------------------------
create policy "Mitarbeiter lesen (Leitung oder eigener Datensatz)" on public.mitarbeiter
  for select to authenticated
  using ((select private.ist_leitung()) or user_id = (select auth.uid()));
create policy "Mitarbeiter anlegen (Admin)" on public.mitarbeiter
  for insert to authenticated with check ((select private.ist_admin()));
create policy "Mitarbeiter ändern (Admin)" on public.mitarbeiter
  for update to authenticated using ((select private.ist_admin())) with check ((select private.ist_admin()));
create policy "Mitarbeiter löschen (Admin)" on public.mitarbeiter
  for delete to authenticated using ((select private.ist_admin()));

-- Fahrzeuge, Prüfarten, Zuordnungen, Prüfungen: alle lesen, Admin schreibt ----
create policy "Fahrzeuge lesen" on public.fahrzeuge
  for select to authenticated using ((select private.ist_mitarbeiter()));
create policy "Fahrzeuge anlegen (Admin)" on public.fahrzeuge
  for insert to authenticated with check ((select private.ist_admin()));
create policy "Fahrzeuge ändern (Admin)" on public.fahrzeuge
  for update to authenticated using ((select private.ist_admin())) with check ((select private.ist_admin()));
create policy "Fahrzeuge löschen (Admin)" on public.fahrzeuge
  for delete to authenticated using ((select private.ist_admin()));

create policy "Prüfarten lesen" on public.pruefarten
  for select to authenticated using ((select private.ist_mitarbeiter()));
create policy "Prüfarten anlegen (Admin)" on public.pruefarten
  for insert to authenticated with check ((select private.ist_admin()));
create policy "Prüfarten ändern (Admin)" on public.pruefarten
  for update to authenticated using ((select private.ist_admin())) with check ((select private.ist_admin()));
create policy "Prüfarten löschen (Admin)" on public.pruefarten
  for delete to authenticated using ((select private.ist_admin()));

create policy "Zuordnungen lesen" on public.fahrzeug_pruefarten
  for select to authenticated using ((select private.ist_mitarbeiter()));
create policy "Zuordnungen anlegen (Admin)" on public.fahrzeug_pruefarten
  for insert to authenticated with check ((select private.ist_admin()));
create policy "Zuordnungen ändern (Admin)" on public.fahrzeug_pruefarten
  for update to authenticated using ((select private.ist_admin())) with check ((select private.ist_admin()));
create policy "Zuordnungen löschen (Admin)" on public.fahrzeug_pruefarten
  for delete to authenticated using ((select private.ist_admin()));

create policy "Prüfungen lesen" on public.pruefungen
  for select to authenticated using ((select private.ist_mitarbeiter()));
create policy "Prüfungen anlegen (Admin)" on public.pruefungen
  for insert to authenticated with check ((select private.ist_admin()));
create policy "Prüfungen ändern (Admin)" on public.pruefungen
  for update to authenticated using ((select private.ist_admin())) with check ((select private.ist_admin()));
create policy "Prüfungen löschen (Admin)" on public.pruefungen
  for delete to authenticated using ((select private.ist_admin()));

-- Storage: Nachweise -----------------------------------------------------
create policy "Nachweise lesen (Leitung)" on storage.objects
  for select to authenticated
  using (bucket_id = 'nachweise' and (select private.ist_leitung()));
create policy "Nachweise hochladen (Admin)" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'nachweise' and (select private.ist_admin()));
create policy "Nachweise ändern (Admin)" on storage.objects
  for update to authenticated
  using (bucket_id = 'nachweise' and (select private.ist_admin()));
create policy "Nachweise löschen (Admin)" on storage.objects
  for delete to authenticated
  using (bucket_id = 'nachweise' and (select private.ist_admin()));
