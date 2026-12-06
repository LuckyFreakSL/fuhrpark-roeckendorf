import type { Enums } from './database.types'

export type FahrzeugArt = Enums<'fahrzeug_art'>
export type FahrzeugStatus = Enums<'fahrzeug_status'>
export type Rolle = Enums<'rolle'>
export type PruefErgebnis = Enums<'pruef_ergebnis'>

export const ART_LABEL: Record<FahrzeugArt, string> = {
  pkw: 'PKW',
  transporter: 'Transporter',
  lkw: 'LKW',
  lof_zugmaschine: 'LoF-Zugmaschine',
  kommunaltrecker: 'Kommunaltrecker',
  radlader: 'Radlader',
  bagger: 'Bagger',
  anhaenger: 'Anhänger',
  brechanlage: 'Brechanlage',
  sonstiges: 'Sonstiges',
}
export const ARTEN = Object.keys(ART_LABEL) as FahrzeugArt[]

export const STATUS_LABEL: Record<FahrzeugStatus, string> = {
  aktiv: 'Aktiv',
  werkstatt: 'Werkstatt',
  gesperrt: 'Gesperrt',
  abgemeldet: 'Abgemeldet',
}
export const STATUS_LISTE = Object.keys(STATUS_LABEL) as FahrzeugStatus[]

export const ROLLE_LABEL: Record<Rolle, string> = {
  admin: 'Admin',
  kolonnenfuehrer: 'Kolonnenführer',
  fahrer: 'Fahrer',
}

export const ERGEBNIS_LABEL: Record<PruefErgebnis, string> = {
  ohne_maengel: 'Ohne Mängel',
  geringe_maengel: 'Geringe Mängel',
  erhebliche_maengel: 'Erhebliche Mängel',
  nicht_bestanden: 'Nicht bestanden',
}

export const AMPEL_LABEL = { gruen: 'In Ordnung', gelb: 'Bald fällig', rot: 'Fällig' } as const

const zahl = new Intl.NumberFormat('de-DE')
export const formatZahl = (n: number | null | undefined): string => (n === null || n === undefined ? '–' : zahl.format(n))

export function fahrzeugName(f: { interne_nr: string | null; kennzeichen: string | null }): string {
  return [f.interne_nr, f.kennzeichen].filter(Boolean).join(' · ') || 'Fahrzeug'
}

export function personName(m: { vorname: string; nachname: string } | null | undefined): string {
  return m ? `${m.vorname} ${m.nachname}` : '–'
}
