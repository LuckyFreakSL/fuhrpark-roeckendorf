/**
 * Ampel- und Eskalationslogik.
 * Grün > 30 Tage, Gelb ≤ 30 Tage, Rot = fällig oder überfällig.
 * Bei km/Bh-Fristen gilt der Vorlauf der Prüfart als Gelb-Schwelle.
 */
import { tageBis, type IsoDatum } from './datum.ts'

export type Ampel = 'gruen' | 'gelb' | 'rot'

export const GELB_AB_TAGEN = 30
export const STUFE2_AB_TAGEN = 14

export interface FristStand {
  faelligAm: IsoDatum | null
  faelligKm: number | null
  faelligBh: number | null
  kmStand: number | null
  bhStand: number | null
  vorlaufKm: number | null
  vorlaufBh: number | null
}

const RANG: Record<Ampel, number> = { gruen: 0, gelb: 1, rot: 2 }

export function schlechtesteAmpel(ampeln: readonly Ampel[]): Ampel {
  return ampeln.reduce<Ampel>((schlechteste, a) => (RANG[a] > RANG[schlechteste] ? a : schlechteste), 'gruen')
}

function ampelDatum(faelligAm: IsoDatum, heute: IsoDatum): Ampel {
  const tage = tageBis(heute, faelligAm)
  if (tage <= 0) return 'rot'
  return tage <= GELB_AB_TAGEN ? 'gelb' : 'gruen'
}

function ampelZaehler(faellig: number | null, stand: number | null, vorlauf: number | null): Ampel {
  if (faellig === null || stand === null) return 'gruen'
  const rest = faellig - stand
  if (rest <= 0) return 'rot'
  return rest <= (vorlauf ?? 0) ? 'gelb' : 'gruen'
}

export function ampelFuerFrist(frist: FristStand, heute: IsoDatum): Ampel {
  return schlechtesteAmpel([
    frist.faelligAm ? ampelDatum(frist.faelligAm, heute) : 'gruen',
    ampelZaehler(frist.faelligKm, frist.kmStand, frist.vorlaufKm),
    ampelZaehler(frist.faelligBh, frist.bhStand, frist.vorlaufBh),
  ])
}

/**
 * 0 = nichts zu tun
 * 1 = Vorlauf erreicht → Aufgabe "Termin vereinbaren" an Admin
 * 2 = ≤ 14 Tage → Erinnerung an Admin + Kolonnenführer
 * 3 = Fälligkeitstag ohne Nachweis → zusätzlich Geschäftsführung
 * 4 = überfällig → tägliche Erinnerung bis Nachweis vorliegt
 */
export type Eskalationsstufe = 0 | 1 | 2 | 3 | 4

export function eskalationsstufe(faelligAm: IsoDatum, heute: IsoDatum, vorlaufTage: number): Eskalationsstufe {
  const tage = tageBis(heute, faelligAm)
  if (tage < 0) return 4
  if (tage === 0) return 3
  if (tage <= STUFE2_AB_TAGEN) return 2
  if (tage <= vorlaufTage) return 1
  return 0
}
