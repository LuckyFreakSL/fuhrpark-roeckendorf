/** Mitarbeiter-Stammdaten: Formular-Strings ⇄ DB-Werte. Genutzt von Dialog und CSV-Import. */
import { z } from 'zod'
import { istGueltigePersonalnummer, normalisierePersonalnummer } from '@shared/zugang.ts'
import type { Tables, TablesInsert } from '@/lib/database.types'
import { textOderNull } from '@/lib/formular'
import type { Rolle } from '@/lib/labels'

export const MITARBEITER_FELDER = ['personalnummer', 'vorname', 'nachname', 'email', 'telefon', 'rolle', 'kolonne_id'] as const
export type MitarbeiterFeld = (typeof MITARBEITER_FELDER)[number]
export type MitarbeiterWerte = Record<MitarbeiterFeld, string> & { ist_geschaeftsfuehrung: boolean; aktiv: boolean }
export type MitarbeiterDaten = Pick<
  TablesInsert<'mitarbeiter'>,
  MitarbeiterFeld | 'ist_geschaeftsfuehrung' | 'aktiv'
> & { vorname: string; nachname: string; rolle: Rolle }
export type MitarbeiterErgebnis =
  | { ok: true; daten: MitarbeiterDaten }
  | { ok: false; fehler: Partial<Record<MitarbeiterFeld, string>> }

export function leereMitarbeiterWerte(): MitarbeiterWerte {
  const leer = Object.fromEntries(MITARBEITER_FELDER.map((f) => [f, ''])) as Record<MitarbeiterFeld, string>
  return { ...leer, rolle: 'fahrer', ist_geschaeftsfuehrung: false, aktiv: true }
}

export function mitarbeiterZuWerten(m: Tables<'mitarbeiter'>): MitarbeiterWerte {
  const werte = Object.fromEntries(MITARBEITER_FELDER.map((f) => [f, m[f] ?? ''])) as Record<MitarbeiterFeld, string>
  return { ...werte, ist_geschaeftsfuehrung: m.ist_geschaeftsfuehrung, aktiv: m.aktiv }
}

const ROLLEN_TEXT: Record<string, Rolle> = {
  admin: 'admin',
  administrator: 'admin',
  buero: 'admin',
  kolonnenfuehrer: 'kolonnenfuehrer',
  kf: 'kolonnenfuehrer',
  vorarbeiter: 'kolonnenfuehrer',
  fahrer: 'fahrer',
  mitarbeiter: 'fahrer',
}

/** "Kolonnenführer", "KF", "Fahrer" … → Rolle. Unbekannt → null. */
export function rolleAusText(text: string): Rolle | null {
  const t = text.trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/[^a-z]/g, '')
  if (!t) return 'fahrer'
  return ROLLEN_TEXT[t] ?? null
}

const schema = z.object({
  personalnummer: z
    .string()
    .refine(istGueltigePersonalnummer, 'Nur Buchstaben, Ziffern, Bindestrich (max. 20)')
    .nullable(),
  vorname: z.string({ error: 'Vorname angeben' }).min(1, 'Vorname angeben').max(60),
  nachname: z.string({ error: 'Nachname angeben' }).min(1, 'Nachname angeben').max(60),
  email: z.email('Keine gültige E-Mail-Adresse').max(200).nullable(),
  telefon: z.string().max(30, 'Max. 30 Zeichen').nullable(),
  rolle: z.enum(['admin', 'kolonnenfuehrer', 'fahrer'], { error: 'Rolle wählen' }),
  kolonne_id: z.string().nullable(),
  ist_geschaeftsfuehrung: z.boolean(),
  aktiv: z.boolean(),
})

export function mitarbeiterAusWerten(w: MitarbeiterWerte): MitarbeiterErgebnis {
  const personalnummer = textOderNull(w.personalnummer)
  const email = textOderNull(w.email)
  const roh = {
    personalnummer: personalnummer && normalisierePersonalnummer(personalnummer),
    vorname: textOderNull(w.vorname) ?? undefined,
    nachname: textOderNull(w.nachname) ?? undefined,
    email: email && email.toLowerCase(),
    telefon: textOderNull(w.telefon),
    rolle: w.rolle || undefined,
    kolonne_id: textOderNull(w.kolonne_id),
    // Geschäftsführung nur bei Admins (DB-Check)
    ist_geschaeftsfuehrung: w.rolle === 'admin' && w.ist_geschaeftsfuehrung,
    aktiv: w.aktiv,
  }
  const r = schema.safeParse(roh)
  if (r.success) return { ok: true, daten: r.data }
  const fehler: Partial<Record<MitarbeiterFeld, string>> = {}
  for (const issue of r.error.issues) {
    const feld = issue.path[0] as MitarbeiterFeld | undefined
    if (feld && !fehler[feld]) fehler[feld] = issue.message
  }
  return { ok: false, fehler }
}
