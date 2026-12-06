/**
 * Fristberechnung: Folgetermin nach Erledigung, Ersttermin ab Erstzulassung
 * und automatische Zuordnung von Prüfarten zu Fahrzeugen.
 * Maßgeblich bleibt immer die Frist laut Prüfbericht – die Ergebnisse hier sind Vorschläge.
 */
import { addMonate, addTage, type IsoDatum } from './datum.ts'

export interface PruefartRegel {
  intervall_monate: number | null
  intervall_tage: number | null
  intervall_km: number | null
  intervall_bh: number | null
  erstintervall_monate: number | null
  monatsende: boolean
  gilt_fuer_arten: readonly string[]
  zgm_min_kg: number | null
  zgm_max_kg: number | null
  bbh_min_kmh: number | null
  bbh_max_kmh: number | null
}

/** Fahrzeugbezogene Abweichungen vom Standardintervall (z. B. Service laut Hersteller). */
export interface IntervallOverride {
  intervall_monate?: number | null
  intervall_tage?: number | null
  intervall_km?: number | null
  intervall_bh?: number | null
}

export interface Erledigung {
  erledigtAm: IsoDatum
  kmStand: number | null
  bhStand: number | null
}

export interface Termin {
  faelligAm: IsoDatum | null
  faelligKm: number | null
  faelligBh: number | null
}

export interface FahrzeugMerkmale {
  art: string
  zgm_kg: number | null
  bbh_kmh: number | null
}

function wert(override: number | null | undefined, standard: number | null): number | null {
  return override ?? standard
}

export function folgetermin(regel: PruefartRegel, erledigung: Erledigung, override: IntervallOverride = {}): Termin {
  const monate = wert(override.intervall_monate, regel.intervall_monate)
  const tage = wert(override.intervall_tage, regel.intervall_tage)
  const km = wert(override.intervall_km, regel.intervall_km)
  const bh = wert(override.intervall_bh, regel.intervall_bh)

  let faelligAm: IsoDatum | null = null
  if (monate) faelligAm = addMonate(erledigung.erledigtAm, monate, regel.monatsende)
  else if (tage) faelligAm = addTage(erledigung.erledigtAm, tage)

  return {
    faelligAm,
    faelligKm: km && erledigung.kmStand !== null ? erledigung.kmStand + km : null,
    faelligBh: bh && erledigung.bhStand !== null ? erledigung.bhStand + bh : null,
  }
}

/** Erster Termin eines Fahrzeugs ohne Prüfhistorie, gerechnet ab Erstzulassung. */
export function ersttermin(regel: PruefartRegel, erstzulassung: IsoDatum, override: IntervallOverride = {}): IsoDatum | null {
  const monate = regel.erstintervall_monate ?? wert(override.intervall_monate, regel.intervall_monate)
  return monate ? addMonate(erstzulassung, monate, regel.monatsende) : null
}

/**
 * Untergrenzen sind exklusiv ("> 3,5 t"), Obergrenzen inklusiv ("≤ 3,5 t").
 * Ist ein Merkmal unbekannt, aber für die Regel relevant, wird nicht automatisch zugeordnet.
 */
function imBereich(wertFahrzeug: number | null, min: number | null, max: number | null): boolean {
  if (min === null && max === null) return true
  if (wertFahrzeug === null) return false
  if (min !== null && wertFahrzeug <= min) return false
  if (max !== null && wertFahrzeug > max) return false
  return true
}

export function passtPruefart(regel: PruefartRegel, fahrzeug: FahrzeugMerkmale): boolean {
  const artPasst = regel.gilt_fuer_arten.length === 0 || regel.gilt_fuer_arten.includes(fahrzeug.art)
  return (
    artPasst &&
    imBereich(fahrzeug.zgm_kg, regel.zgm_min_kg, regel.zgm_max_kg) &&
    imBereich(fahrzeug.bbh_kmh, regel.bbh_min_kmh, regel.bbh_max_kmh)
  )
}
