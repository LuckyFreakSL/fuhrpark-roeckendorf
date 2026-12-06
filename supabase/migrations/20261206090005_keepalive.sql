-- Free-Plan: Projekte werden nach 7 Tagen ohne Aktivität pausiert.
-- Die GitHub Action "keepalive" ruft diese Funktion zweimal pro Woche auf. Sie liest keine Daten.
create function public.ping()
returns integer
language sql
stable
set search_path = ''
as $$ select 1 $$;

revoke all on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;
