/** Fahrzeug-Stammdaten: Formular-Strings ⇄ DB-Werte. Wird von Formular und CSV-Import genutzt. */
import { z } from 'zod'
import { istIsoDatum } from '@shared/fristen/datum.ts'
import type { Tables, TablesInsert } from '@/lib/database.types'
import { alsText, ganzzahlOderNull, textOderNull, zahlOderNull } from '@/lib/formular'
import { ARTEN, STATUS_LISTE, type FahrzeugArt, type FahrzeugStatus } from '@/lib/labels'

export const FAHRZEUG_FELDER = [
  'interne_nr',
  'kennzeichen',
  'art',
  'hersteller',
  'modell',
  'fin',
  'erstzulassung',
  'zgm_kg',
  'bbh_kmh',
  'fs_klasse',
  'status',
  'gesperrt_grund',
  'standort',
  'stammfahrer_id',
  'kolonne_id',
  'km_stand',
  'bh_stand',
  'versicherung',
  'tankkarte',
  'schluessel_info',
  'notizen',
] as const

export type FahrzeugFeld = (typeof FAHRZEUG_FELDER)[number]
export type FahrzeugWerte = Record<FahrzeugFeld, string>
export type FahrzeugDaten = Pick<TablesInsert<'fahrzeuge'>, FahrzeugFeld> & { art: FahrzeugArt; status: FahrzeugStatus }
export type FahrzeugErgebnis =
  | { ok: true; daten: FahrzeugDaten }
  | { ok: false; fehler: Partial<Record<FahrzeugFeld, string>> }

export function leereFahrzeugWerte(): FahrzeugWerte {
  const leer = Object.fromEntries(FAHRZEUG_FELDER.map((f) => [f, ''])) as FahrzeugWerte
  return { ...leer, status: 'aktiv' }
}

export function fahrzeugZuWerten(f: Tables<'fahrzeuge'>): FahrzeugWerte {
  return Object.fromEntries(
    FAHRZEUG_FELDER.map((feld) => {
      const wert = f[feld]
      return [feld, typeof wert === 'number' ? alsText(wert) : (wert ?? '')]
    }),
  ) as FahrzeugWerte
}

export const normalisiereKennzeichen = (t: string): string => t.trim().toUpperCase().replace(/\s+/g, ' ')

const text = (max: number) => z.string().max(max, `Max. ${max} Zeichen`).nullable()
const ganzzahl = (min: number, max: number) =>
  z.number({ error: 'Ganze Zahl eingeben' }).int('Ganze Zahl eingeben').min(min, `Mindestens ${min}`).max(max, `Höchstens ${max}`).nullable()

const schema = z
  .object({
    interne_nr: text(20),
    kennzeichen: z.string().regex(/^[A-ZÄÖÜ0-9][A-ZÄÖÜ0-9 -]{1,13}$/, 'Format z. B. SL-AB 123').nullable(),
    art: z.enum(ARTEN as [FahrzeugArt, ...FahrzeugArt[]], { error: 'Fahrzeugart wählen' }),
    hersteller: text(60),
    modell: text(60),
    fin: z.string().regex(/^[A-Z0-9]{5,20}$/, '5–20 Buchstaben/Ziffern').nullable(),
    erstzulassung: z.string().refine(istIsoDatum, 'Ungültiges Datum').nullable(),
    zgm_kg: ganzzahl(1, 60000),
    bbh_kmh: ganzzahl(1, 100),
    fs_klasse: text(20),
    status: z.enum(STATUS_LISTE as [FahrzeugStatus, ...FahrzeugStatus[]], { error: 'Status wählen' }),
    gesperrt_grund: text(200),
    standort: text(100),
    stammfahrer_id: z.string().nullable(),
    kolonne_id: z.string().nullable(),
    km_stand: ganzzahl(0, 5_000_000),
    bh_stand: z.number({ error: 'Zahl eingeben' }).min(0, 'Nicht negativ').max(500_000, 'Zu groß').nullable(),
    versicherung: text(200),
    tankkarte: text(100),
    schluessel_info: text(200),
    notizen: text(2000),
  })
  .superRefine((d, ctx) => {
    if (!d.interne_nr && !d.kennzeichen) {
      ctx.addIssue({ code: 'custom', path: ['interne_nr'], message: 'Interne Nr. oder Kennzeichen angeben' })
    }
    if (d.status === 'gesperrt' && !d.gesperrt_grund) {
      ctx.addIssue({ code: 'custom', path: ['gesperrt_grund'], message: 'Grund für die Sperre angeben' })
    }
  })

export function fahrzeugAusWerten(w: FahrzeugWerte): FahrzeugErgebnis {
  const kennzeichen = textOderNull(w.kennzeichen)
  const fin = textOderNull(w.fin)
  const roh = {
    interne_nr: textOderNull(w.interne_nr),
    kennzeichen: kennzeichen && normalisiereKennzeichen(kennzeichen),
    art: w.art || undefined,
    hersteller: textOderNull(w.hersteller),
    modell: textOderNull(w.modell),
    fin: fin && fin.toUpperCase().replace(/\s/g, ''),
    erstzulassung: textOderNull(w.erstzulassung),
    zgm_kg: ganzzahlOderNull(w.zgm_kg),
    bbh_kmh: ganzzahlOderNull(w.bbh_kmh),
    fs_klasse: textOderNull(w.fs_klasse),
    status: w.status || 'aktiv',
    gesperrt_grund: w.status === 'gesperrt' ? textOderNull(w.gesperrt_grund) : null,
    standort: textOderNull(w.standort),
    stammfahrer_id: textOderNull(w.stammfahrer_id),
    kolonne_id: textOderNull(w.kolonne_id),
    km_stand: ganzzahlOderNull(w.km_stand),
    bh_stand: zahlOderNull(w.bh_stand),
    versicherung: textOderNull(w.versicherung),
    tankkarte: textOderNull(w.tankkarte),
    schluessel_info: textOderNull(w.schluessel_info),
    notizen: textOderNull(w.notizen),
  }
  const r = schema.safeParse(roh)
  if (r.success) return { ok: true, daten: r.data }
  const fehler: Partial<Record<FahrzeugFeld, string>> = {}
  for (const issue of r.error.issues) {
    const feld = issue.path[0] as FahrzeugFeld | undefined
    if (feld && !fehler[feld]) fehler[feld] = issue.message
  }
  return { ok: false, fehler }
}
