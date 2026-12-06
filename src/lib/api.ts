/** Gemeinsame Abfragen (TanStack Query). Schreiboperationen liegen bei den jeweiligen Seiten. */
import { useQuery } from '@tanstack/react-query'
import { heuteBerlin } from '@shared/fristen/datum.ts'
import { mitAmpel } from '@/features/fristen/fristen'
import { pruefe, supabase } from './supabase'

export const SCHLUESSEL = {
  fahrzeuge: ['fahrzeuge'] as const,
  fahrzeug: (id: string) => ['fahrzeuge', id] as const,
  kolonnen: ['kolonnen'] as const,
  mitarbeiter: ['mitarbeiter'] as const,
  pruefarten: ['pruefarten'] as const,
  zuordnungen: ['zuordnungen'] as const,
  offeneFristen: ['offene-fristen'] as const,
  pruefungenFahrzeug: (id: string) => ['pruefungen', id] as const,
}

/** Alles, was nach Änderungen an Fristen neu geladen werden muss. */
export const FRISTEN_ABHAENGIG = [SCHLUESSEL.offeneFristen, ['pruefungen'], SCHLUESSEL.fahrzeuge] as const

export function useFahrzeuge() {
  return useQuery({
    queryKey: SCHLUESSEL.fahrzeuge,
    queryFn: async () => pruefe(await supabase.from('fahrzeuge').select('*').order('interne_nr', { nullsFirst: false })),
  })
}

export function useFahrzeug(id: string | undefined) {
  return useQuery({
    queryKey: SCHLUESSEL.fahrzeug(id ?? ''),
    enabled: !!id,
    queryFn: async () => pruefe(await supabase.from('fahrzeuge').select('*').eq('id', id!).single()),
  })
}

export function useKolonnen() {
  return useQuery({
    queryKey: SCHLUESSEL.kolonnen,
    staleTime: 5 * 60_000,
    queryFn: async () => pruefe(await supabase.from('kolonnen').select('*').order('name')),
  })
}

/** Nur für Leitung lesbar (RLS) – Fahrer erhalten nur sich selbst. */
export function useMitarbeiterListe(aktiviert = true) {
  return useQuery({
    queryKey: SCHLUESSEL.mitarbeiter,
    enabled: aktiviert,
    queryFn: async () => pruefe(await supabase.from('mitarbeiter').select('*').order('nachname').order('vorname')),
  })
}

export function usePruefarten() {
  return useQuery({
    queryKey: SCHLUESSEL.pruefarten,
    staleTime: 5 * 60_000,
    queryFn: async () => pruefe(await supabase.from('pruefarten').select('*').order('sortierung').order('name')),
  })
}

export function useZuordnungen() {
  return useQuery({
    queryKey: SCHLUESSEL.zuordnungen,
    queryFn: async () => pruefe(await supabase.from('fahrzeug_pruefarten').select('*')),
  })
}

export function useOffeneFristen() {
  return useQuery({
    queryKey: SCHLUESSEL.offeneFristen,
    queryFn: async () => {
      const zeilen = pruefe(await supabase.from('v_offene_fristen').select('*'))
      const heute = heuteBerlin()
      return zeilen
        .map((z) => mitAmpel(z, heute))
        .sort((a, b) => (a.tageRest ?? Number.MAX_SAFE_INTEGER) - (b.tageRest ?? Number.MAX_SAFE_INTEGER))
    },
  })
}

export function usePruefungenFahrzeug(fahrzeugId: string) {
  return useQuery({
    queryKey: SCHLUESSEL.pruefungenFahrzeug(fahrzeugId),
    queryFn: async () =>
      pruefe(
        await supabase
          .from('pruefungen')
          .select('*')
          .eq('fahrzeug_id', fahrzeugId)
          .order('erledigt_am', { ascending: false, nullsFirst: true })
          .order('faellig_am', { ascending: true }),
      ),
  })
}
