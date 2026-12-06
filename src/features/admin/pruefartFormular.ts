/** Prüfart-Formular: Strings ⇄ DB-Werte inkl. Plausibilitätsprüfung. */
import { z } from 'zod'
import type { Enums, Tables, TablesInsert } from '@/lib/database.types'
import { alsText, ganzzahlOderNull, textOderNull } from '@/lib/formular'
import type { FahrzeugArt } from '@/lib/labels'

const ZAHL_FELDER = [
  'intervall_monate',
  'intervall_tage',
  'intervall_km',
  'intervall_bh',
  'erstintervall_monate',
  'vorlauf_tage',
  'vorlauf_km',
  'vorlauf_bh',
  'zgm_min_kg',
  'zgm_max_kg',
  'bbh_min_kmh',
  'bbh_max_kmh',
  'sortierung',
] as const
const TEXT_FELDER = ['kurzname', 'name', 'beschreibung', 'grundlage'] as const

type ZahlFeld = (typeof ZAHL_FELDER)[number]
type TextFeld = (typeof TEXT_FELDER)[number]
export type PruefartFeld = ZahlFeld | TextFeld | 'objekt_typ' | 'gilt_fuer_arten'

export type PruefartWerte = Record<ZahlFeld | TextFeld, string> & {
  objekt_typ: Enums<'pruef_objekt'>
  gilt_fuer_arten: FahrzeugArt[]
  monatsende: boolean
  auto_zuordnen: boolean
  aktiv: boolean
}

export type PruefartDaten = Omit<TablesInsert<'pruefarten'>, 'id' | 'erstellt_am' | 'aktualisiert_am'>
export type PruefartErgebnis =
  | { ok: true; daten: PruefartDaten }
  | { ok: false; fehler: Partial<Record<PruefartFeld, string>> }

export function leerePruefartWerte(): PruefartWerte {
  const zahlen = Object.fromEntries(ZAHL_FELDER.map((f) => [f, ''])) as Record<ZahlFeld, string>
  const texte = Object.fromEntries(TEXT_FELDER.map((f) => [f, ''])) as Record<TextFeld, string>
  return {
    ...zahlen,
    ...texte,
    vorlauf_tage: '30',
    sortierung: '100',
    objekt_typ: 'fahrzeug',
    gilt_fuer_arten: [],
    monatsende: false,
    auto_zuordnen: true,
    aktiv: true,
  }
}

export function pruefartZuWerten(p: Tables<'pruefarten'>): PruefartWerte {
  const zahlen = Object.fromEntries(ZAHL_FELDER.map((f) => [f, alsText(p[f])])) as Record<ZahlFeld, string>
  const texte = Object.fromEntries(TEXT_FELDER.map((f) => [f, p[f] ?? ''])) as Record<TextFeld, string>
  return {
    ...zahlen,
    ...texte,
    objekt_typ: p.objekt_typ,
    gilt_fuer_arten: [...p.gilt_fuer_arten],
    monatsende: p.monatsende,
    auto_zuordnen: p.auto_zuordnen,
    aktiv: p.aktiv,
  }
}

const positiv = z.number({ error: 'Ganze Zahl eingeben' }).int('Ganze Zahl eingeben').positive('Größer als 0').nullable()
const nichtNegativ = z.number({ error: 'Ganze Zahl eingeben' }).int('Ganze Zahl eingeben').min(0, 'Nicht negativ').nullable()

const schema = z
  .object({
    kurzname: z.string().regex(/^[A-Z0-9-]{2,20}$/, '2–20 Zeichen: A–Z, 0–9, Bindestrich'),
    name: z.string({ error: 'Name angeben' }).min(1, 'Name angeben').max(120),
    objekt_typ: z.enum(['fahrzeug', 'geraet', 'mitarbeiter']),
    intervall_monate: positiv,
    intervall_tage: positiv,
    intervall_km: positiv,
    intervall_bh: positiv,
    erstintervall_monate: positiv,
    monatsende: z.boolean(),
    vorlauf_tage: z.number({ error: 'Vorlauf in Tagen angeben' }).int('Ganze Zahl eingeben').min(0).max(365, 'Höchstens 365'),
    vorlauf_km: positiv,
    vorlauf_bh: positiv,
    gilt_fuer_arten: z.array(z.string()),
    zgm_min_kg: nichtNegativ,
    zgm_max_kg: nichtNegativ,
    bbh_min_kmh: nichtNegativ,
    bbh_max_kmh: nichtNegativ,
    auto_zuordnen: z.boolean(),
    beschreibung: z.string().max(1000).nullable(),
    grundlage: z.string().max(1000).nullable(),
    aktiv: z.boolean(),
    sortierung: z.number({ error: 'Ganze Zahl eingeben' }).int('Ganze Zahl eingeben'),
  })
  .superRefine((d, ctx) => {
    if (d.intervall_monate && d.intervall_tage) {
      ctx.addIssue({ code: 'custom', path: ['intervall_tage'], message: 'Entweder Monate oder Tage' })
    }
    if (d.zgm_min_kg !== null && d.zgm_max_kg !== null && d.zgm_min_kg >= d.zgm_max_kg) {
      ctx.addIssue({ code: 'custom', path: ['zgm_max_kg'], message: 'Muss größer als „über“ sein' })
    }
    if (d.bbh_min_kmh !== null && d.bbh_max_kmh !== null && d.bbh_min_kmh >= d.bbh_max_kmh) {
      ctx.addIssue({ code: 'custom', path: ['bbh_max_kmh'], message: 'Muss größer als „über“ sein' })
    }
  })

export function pruefartAusWerten(w: PruefartWerte): PruefartErgebnis {
  const zahlen = Object.fromEntries(ZAHL_FELDER.map((f) => [f, ganzzahlOderNull(w[f])]))
  const roh = {
    ...zahlen,
    kurzname: w.kurzname.trim().toUpperCase(),
    name: textOderNull(w.name) ?? undefined,
    objekt_typ: w.objekt_typ,
    gilt_fuer_arten: w.gilt_fuer_arten,
    monatsende: w.monatsende,
    auto_zuordnen: w.auto_zuordnen,
    aktiv: w.aktiv,
    beschreibung: textOderNull(w.beschreibung),
    grundlage: textOderNull(w.grundlage),
    vorlauf_tage: zahlen.vorlauf_tage ?? undefined,
    sortierung: zahlen.sortierung ?? 100,
  }
  const r = schema.safeParse(roh)
  if (r.success) return { ok: true, daten: { ...r.data, gilt_fuer_arten: r.data.gilt_fuer_arten as FahrzeugArt[] } }
  const fehler: Partial<Record<PruefartFeld, string>> = {}
  for (const issue of r.error.issues) {
    const feld = issue.path[0] as PruefartFeld | undefined
    if (feld && !fehler[feld]) fehler[feld] = issue.message
  }
  return { ok: false, fehler }
}
