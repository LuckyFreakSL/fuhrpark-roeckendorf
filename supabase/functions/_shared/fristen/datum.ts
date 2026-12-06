/**
 * Reine Datumsfunktionen auf ISO-Kalenderdaten ("YYYY-MM-DD").
 * Keine Abhängigkeiten – läuft im Browser (Vite) und in Deno (Edge Functions).
 * Kalenderdaten werden zeitzonenneutral gerechnet; nur "heute" hängt von Europe/Berlin ab.
 */

export type IsoDatum = string

export const ZEITZONE = 'Europe/Berlin'
const MS_PRO_TAG = 86_400_000
const ISO_MUSTER = /^(\d{4})-(\d{2})-(\d{2})$/

interface Teile {
  jahr: number
  monat: number // 1–12
  tag: number
}

function zerlege(iso: IsoDatum): Teile {
  const treffer = ISO_MUSTER.exec(iso)
  if (!treffer) throw new Error(`Ungültiges Datum: "${iso}" (erwartet JJJJ-MM-TT)`)
  return { jahr: Number(treffer[1]), monat: Number(treffer[2]), tag: Number(treffer[3]) }
}

function zusammensetzen({ jahr, monat, tag }: Teile): IsoDatum {
  return `${String(jahr).padStart(4, '0')}-${String(monat).padStart(2, '0')}-${String(tag).padStart(2, '0')}`
}

function tageImMonat(jahr: number, monat: number): number {
  return new Date(Date.UTC(jahr, monat, 0)).getUTCDate()
}

function alsUtcMs(iso: IsoDatum): number {
  const { jahr, monat, tag } = zerlege(iso)
  return Date.UTC(jahr, monat - 1, tag)
}

export function istIsoDatum(wert: string): boolean {
  const treffer = ISO_MUSTER.exec(wert)
  if (!treffer) return false
  const monat = Number(treffer[2])
  const tag = Number(treffer[3])
  return monat >= 1 && monat <= 12 && tag >= 1 && tag <= tageImMonat(Number(treffer[1]), monat)
}

/** Heutiges Datum in Europe/Berlin. */
export function heuteBerlin(jetzt: Date = new Date()): IsoDatum {
  // en-CA formatiert als YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZEITZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(jetzt)
}

export function monatsende(iso: IsoDatum): IsoDatum {
  const { jahr, monat } = zerlege(iso)
  return zusammensetzen({ jahr, monat, tag: tageImMonat(jahr, monat) })
}

/**
 * Addiert Monate. Existiert der Tag im Zielmonat nicht, wird auf das Monatsende gekappt.
 * Mit `aufMonatsende` wird immer der letzte Tag des Zielmonats geliefert (z. B. HU-Plakette).
 */
export function addMonate(iso: IsoDatum, monate: number, aufMonatsende = false): IsoDatum {
  const { jahr, monat, tag } = zerlege(iso)
  const index = jahr * 12 + (monat - 1) + monate
  const zielJahr = Math.floor(index / 12)
  const zielMonat = (index % 12) + 1
  const letzter = tageImMonat(zielJahr, zielMonat)
  return zusammensetzen({ jahr: zielJahr, monat: zielMonat, tag: aufMonatsende ? letzter : Math.min(tag, letzter) })
}

export function addTage(iso: IsoDatum, tage: number): IsoDatum {
  const d = new Date(alsUtcMs(iso) + tage * MS_PRO_TAG)
  return zusammensetzen({ jahr: d.getUTCFullYear(), monat: d.getUTCMonth() + 1, tag: d.getUTCDate() })
}

/** Kalendertage von `von` bis `bis` (negativ, wenn `bis` in der Vergangenheit liegt). */
export function tageBis(von: IsoDatum, bis: IsoDatum): number {
  return Math.round((alsUtcMs(bis) - alsUtcMs(von)) / MS_PRO_TAG)
}

export function formatDatum(iso: IsoDatum): string {
  const { jahr, monat, tag } = zerlege(iso)
  return `${String(tag).padStart(2, '0')}.${String(monat).padStart(2, '0')}.${jahr}`
}

export function formatMonat(iso: IsoDatum): string {
  const { jahr, monat } = zerlege(iso)
  return `${String(monat).padStart(2, '0')}/${jahr}`
}
