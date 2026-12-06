/** CSV-Import (Excel-Export): Einlesen, Spalten zuordnen, Werte deuten, Zeilen prüfen. Ohne Seiteneffekte. */
import Papa from 'papaparse'
import { istIsoDatum } from '@shared/fristen/datum.ts'
import {
  leereMitarbeiterWerte,
  mitarbeiterAusWerten,
  rolleAusText,
  type MitarbeiterDaten,
  type MitarbeiterFeld,
} from '@/features/admin/mitarbeiterFormular'
import {
  fahrzeugAusWerten,
  leereFahrzeugWerte,
  normalisiereKennzeichen,
  type FahrzeugDaten,
  type FahrzeugFeld,
} from '@/features/fahrzeuge/fahrzeugFormular'
import { ART_LABEL, ARTEN, type FahrzeugArt } from '@/lib/labels'

export interface CsvTabelle {
  kopf: string[]
  zeilen: string[][]
}

/** Excel speichert CSV je nach Version als UTF-8 oder Windows-1252. */
export function dekodiere(daten: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(daten)
  } catch {
    return new TextDecoder('windows-1252').decode(daten)
  }
}

export function leseCsv(text: string): CsvTabelle {
  const r = Papa.parse<string[]>(text.replace(/^﻿/, ''), { skipEmptyLines: false })
  const [kopf, ...zeilen] = r.data
  if (!kopf || kopf.every((k) => !k.trim())) throw new Error('Die Datei enthält keine Kopfzeile.')
  const bereinigt = zeilen.map((z) => z.map((c) => c.trim()))
  // Leerzeilen am Ende entfernen, in der Mitte behalten (Zeilennummern wie in Excel)
  const letzte = bereinigt.findLastIndex((z) => z.some((c) => c !== ''))
  return { kopf: kopf.map((k) => k.trim()), zeilen: bereinigt.slice(0, letzte + 1) }
}

/** Vergleichsschlüssel: klein, ohne Umlaute/Satzzeichen. */
export const schluessel = (t: string): string =>
  t
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]/g, '')

export interface ZielFeld<F extends string> {
  feld: F
  titel: string
  aliase: readonly string[]
}
export type Spaltenzuordnung<F extends string> = Partial<Record<F, number>>

type FahrzeugImportFeld = Exclude<FahrzeugFeld, 'status' | 'gesperrt_grund' | 'stammfahrer_id' | 'kolonne_id'>
export const FAHRZEUG_ZIELE: readonly ZielFeld<FahrzeugImportFeld>[] = [
  { feld: 'interne_nr', titel: 'Interne Nr.', aliase: ['nr', 'nummer', 'fahrzeugnr', 'fznr', 'fzgnr', 'inventarnr'] },
  { feld: 'kennzeichen', titel: 'Kennzeichen', aliase: ['kennz', 'amtlkennzeichen', 'kfzkennzeichen'] },
  { feld: 'art', titel: 'Fahrzeugart', aliase: ['art', 'typ', 'fahrzeugtyp', 'kategorie'] },
  { feld: 'hersteller', titel: 'Hersteller', aliase: ['marke', 'fabrikat'] },
  { feld: 'modell', titel: 'Modell', aliase: ['typbezeichnung', 'baureihe'] },
  { feld: 'fin', titel: 'FIN', aliase: ['fahrgestellnummer', 'fahrgestellnr', 'seriennummer', 'seriennr', 'vin'] },
  { feld: 'erstzulassung', titel: 'Erstzulassung', aliase: ['ez', 'erstzul', 'baujahr'] },
  { feld: 'zgm_kg', titel: 'zGM (kg)', aliase: ['zgm', 'zulgesamtgewicht', 'zulgesamtmasse', 'gesamtgewicht', 'zgg'] },
  { feld: 'bbh_kmh', titel: 'bbH (km/h)', aliase: ['bbh', 'vmax', 'hoechstgeschwindigkeit'] },
  { feld: 'fs_klasse', titel: 'Führerscheinklasse', aliase: ['fsklasse', 'fuehrerschein', 'klasse'] },
  { feld: 'km_stand', titel: 'km-Stand', aliase: ['km', 'kilometerstand', 'kilometer'] },
  { feld: 'bh_stand', titel: 'Betriebsstunden', aliase: ['bh', 'betriebsstd', 'stunden'] },
  { feld: 'standort', titel: 'Standort', aliase: ['ort'] },
  { feld: 'versicherung', titel: 'Versicherung', aliase: [] },
  { feld: 'tankkarte', titel: 'Tankkarte', aliase: [] },
  { feld: 'schluessel_info', titel: 'Schlüssel', aliase: ['schluessel'] },
  { feld: 'notizen', titel: 'Notizen', aliase: ['bemerkung', 'bemerkungen', 'notiz', 'hinweis'] },
]

type MitarbeiterImportFeld = Exclude<MitarbeiterFeld, 'kolonne_id'> | 'kolonne'
export const MITARBEITER_ZIELE: readonly ZielFeld<MitarbeiterImportFeld>[] = [
  { feld: 'personalnummer', titel: 'Personalnummer', aliase: ['personalnr', 'persnr', 'nr', 'pnr'] },
  { feld: 'vorname', titel: 'Vorname', aliase: [] },
  { feld: 'nachname', titel: 'Nachname', aliase: ['name', 'familienname'] },
  { feld: 'email', titel: 'E-Mail', aliase: ['mail', 'emailadresse'] },
  { feld: 'telefon', titel: 'Telefon', aliase: ['tel', 'handy', 'mobil', 'mobilnummer'] },
  { feld: 'rolle', titel: 'Rolle', aliase: ['funktion', 'position'] },
  { feld: 'kolonne', titel: 'Kolonne', aliase: ['team', 'gruppe'] },
]

export function ordneZu<F extends string>(kopf: readonly string[], ziele: readonly ZielFeld<F>[]): Spaltenzuordnung<F> {
  const schluesselKopf = kopf.map(schluessel)
  return ziele.reduce<{ zuordnung: Spaltenzuordnung<F>; belegt: number[] }>(
    (stand, ziel) => {
      const namen = new Set([ziel.feld, ziel.titel, ...ziel.aliase].map(schluessel))
      const index = schluesselKopf.findIndex((k, i) => !stand.belegt.includes(i) && namen.has(k))
      return index < 0 ? stand : { zuordnung: { ...stand.zuordnung, [ziel.feld]: index }, belegt: [...stand.belegt, index] }
    },
    { zuordnung: {}, belegt: [] },
  ).zuordnung
}

export const belegteSpalten = (z: Spaltenzuordnung<string>): Set<number> =>
  new Set(Object.values(z).filter((i): i is number => typeof i === 'number'))

export interface FristSpalte {
  index: number
  schluessel: string
}

const kurzForm = (t: string) => t.trim().toUpperCase().replace(/\s+/g, '-')

/** Spalten, deren Überschrift ein Prüfart-Kurzname ist – oder dessen Familie (HU → HU-PKW, HU-LKW …). */
export function findeFristSpalten(kopf: readonly string[], belegt: Set<number>, kurznamen: readonly string[]): FristSpalte[] {
  return kopf.flatMap((titel, index) => {
    const k = kurzForm(titel)
    if (belegt.has(index) || !k) return []
    const passt = kurznamen.some((n) => n === k || n.startsWith(`${k}-`))
    return passt ? [{ index, schluessel: k }] : []
  })
}

/** Exakter Kurzname vor Familie; nicht automatisch geltende Prüfart nur bei exaktem Treffer. */
export function waehleKurzname(spalte: string, geltend: readonly string[], alle: readonly string[]): string | null {
  if (geltend.includes(spalte)) return spalte
  const familie = geltend.find((k) => k.startsWith(`${spalte}-`))
  if (familie) return familie
  return alle.includes(spalte) ? spalte : null
}

const iso = (j: number, m: number, t: number) =>
  `${String(j).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(t).padStart(2, '0')}`
const vierstellig = (j: string) => (j.length === 2 ? 2000 + Number(j) : Number(j))

/** 14.05.2019 · 1.2.27 · 2027-03-31 · Plakette 05/2027 bzw. 05.27 (→ Monatsende). */
export function parseDatumDe(text: string): { iso: string; plakette: boolean } | null {
  const t = text.trim()
  const tag = /^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/.exec(t)
  if (tag) {
    const d = iso(vierstellig(tag[3]!), Number(tag[2]), Number(tag[1]))
    return istIsoDatum(d) ? { iso: d, plakette: false } : null
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return istIsoDatum(t) ? { iso: t, plakette: false } : null
  const monat = /^(\d{1,2})[/.](\d{2}|\d{4})$/.exec(t)
  if (monat) {
    const jahr = vierstellig(monat[2]!)
    const m = Number(monat[1])
    if (m < 1 || m > 12) return null
    const letzter = new Date(Date.UTC(jahr, m, 0)).getUTCDate()
    return { iso: iso(jahr, m, letzter), plakette: true }
  }
  return null
}

const ART_BEGRIFFE: readonly [string, FahrzeugArt][] = [
  ['kommunal', 'kommunaltrecker'],
  ['lof', 'lof_zugmaschine'],
  ['zugmaschine', 'lof_zugmaschine'],
  ['traktor', 'lof_zugmaschine'],
  ['trecker', 'lof_zugmaschine'],
  ['schlepper', 'lof_zugmaschine'],
  ['radlader', 'radlader'],
  ['bagger', 'bagger'],
  ['anhaenger', 'anhaenger'],
  ['haenger', 'anhaenger'],
  ['auflieger', 'anhaenger'],
  ['tieflader', 'anhaenger'],
  ['brech', 'brechanlage'],
  ['sieb', 'brechanlage'],
  ['transporter', 'transporter'],
  ['sprinter', 'transporter'],
  ['kastenwagen', 'transporter'],
  ['lkw', 'lkw'],
  ['kipper', 'lkw'],
  ['pkw', 'pkw'],
  ['lader', 'radlader'],
]

export function artAusText(text: string): FahrzeugArt | null {
  const s = schluessel(text)
  if (!s) return null
  const direkt = ARTEN.find((a) => schluessel(a) === s || schluessel(ART_LABEL[a]) === s)
  return direkt ?? ART_BEGRIFFE.find(([begriff]) => s.includes(begriff))?.[1] ?? null
}

interface Vorbereitet<D> {
  /** Zeilennummer wie in Excel (Kopfzeile = 1) */
  zeile: number
  daten: D | null
  fehler: string[]
  hinweise: string[]
}
export interface FahrzeugImportZeile extends Vorbereitet<FahrzeugDaten> {
  fristen: { schluessel: string; iso: string }[]
}
export interface MitarbeiterImportZeile extends Vorbereitet<MitarbeiterDaten> {
  kolonne: string | null
}

const titelVon = <F extends string>(ziele: readonly ZielFeld<F>[], feld: string) =>
  ziele.find((z) => z.feld === feld)?.titel ?? feld

const nichtLeer = (zeile: readonly string[]) => zeile.some((c) => c !== '')

export function fahrzeugeVorbereiten(
  tabelle: CsvTabelle,
  zuordnung: Spaltenzuordnung<FahrzeugImportFeld>,
  fristSpalten: readonly FristSpalte[],
): FahrzeugImportZeile[] {
  const zelle = (zeile: readonly string[], feld: FahrzeugImportFeld) => {
    const i = zuordnung[feld]
    return i === undefined ? '' : (zeile[i] ?? '')
  }
  const gesehen = new Set<string>()

  return tabelle.zeilen.flatMap((zeile, index): FahrzeugImportZeile[] => {
    if (!nichtLeer(zeile)) return []
    const hinweise: string[] = []
    const fehler: string[] = []

    const artText = zelle(zeile, 'art')
    const art = artAusText(artText)
    if (artText && !art) fehler.push(`Fahrzeugart „${artText}“ unbekannt`)
    const ezText = zelle(zeile, 'erstzulassung')
    const ez = ezText ? parseDatumDe(ezText) : null

    const roh = Object.fromEntries(FAHRZEUG_ZIELE.map((z) => [z.feld, zelle(zeile, z.feld)]))
    const werte = { ...leereFahrzeugWerte(), ...roh, art: art ?? '', erstzulassung: ez?.iso ?? ezText }
    const ergebnis = fahrzeugAusWerten(werte)
    if (!ergebnis.ok) {
      for (const [feld, text] of Object.entries(ergebnis.fehler)) {
        if (feld === 'art' && artText) continue
        fehler.push(`${titelVon(FAHRZEUG_ZIELE, feld)}: ${text}`)
      }
    }

    const kennungen = [zelle(zeile, 'interne_nr').toUpperCase(), normalisiereKennzeichen(zelle(zeile, 'kennzeichen'))].filter(Boolean)
    const doppelt = kennungen.find((k) => gesehen.has(k))
    if (doppelt) fehler.push(`„${doppelt}“ steht doppelt in der Datei`)
    kennungen.forEach((k) => gesehen.add(k))

    const fristen = fristSpalten.flatMap(({ index: i, schluessel: s }) => {
      const text = zeile[i] ?? ''
      if (!text) return []
      const d = parseDatumDe(text)
      if (!d) {
        hinweise.push(`${s}: „${text}“ ist kein Datum – wird übersprungen`)
        return []
      }
      return [{ schluessel: s, iso: d.iso }]
    })

    return [{ zeile: index + 2, daten: ergebnis.ok && fehler.length === 0 ? ergebnis.daten : null, fehler, hinweise, fristen }]
  })
}

export function mitarbeiterVorbereiten(
  tabelle: CsvTabelle,
  zuordnung: Spaltenzuordnung<MitarbeiterImportFeld>,
): MitarbeiterImportZeile[] {
  const zelle = (zeile: readonly string[], feld: MitarbeiterImportFeld) => {
    const i = zuordnung[feld]
    return i === undefined ? '' : (zeile[i] ?? '')
  }
  const gesehen = new Set<string>()

  return tabelle.zeilen.flatMap((zeile, index): MitarbeiterImportZeile[] => {
    if (!nichtLeer(zeile)) return []
    const fehler: string[] = []
    const rolleText = zelle(zeile, 'rolle')
    const rolle = rolleAusText(rolleText)
    if (!rolle) fehler.push(`Rolle „${rolleText}“ unbekannt (Admin, Kolonnenführer, Fahrer)`)

    const roh = Object.fromEntries(MITARBEITER_ZIELE.filter((z) => z.feld !== 'kolonne').map((z) => [z.feld, zelle(zeile, z.feld)]))
    const ergebnis = mitarbeiterAusWerten({ ...leereMitarbeiterWerte(), ...roh, rolle: rolle ?? '' })
    if (!ergebnis.ok) {
      for (const [feld, text] of Object.entries(ergebnis.fehler)) {
        if (feld === 'rolle' && !rolle) continue
        fehler.push(`${titelVon(MITARBEITER_ZIELE, feld)}: ${text}`)
      }
    }

    const kennungen = ergebnis.ok
      ? [ergebnis.daten.personalnummer, ergebnis.daten.email].filter((k): k is string => !!k)
      : []
    const doppelt = kennungen.find((k) => gesehen.has(k))
    if (doppelt) fehler.push(`„${doppelt}“ steht doppelt in der Datei`)
    kennungen.forEach((k) => gesehen.add(k))

    return [
      {
        zeile: index + 2,
        daten: ergebnis.ok && fehler.length === 0 ? ergebnis.daten : null,
        fehler,
        hinweise: [],
        kolonne: zelle(zeile, 'kolonne') || null,
      },
    ]
  })
}
