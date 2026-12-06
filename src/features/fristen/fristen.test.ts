import { describe, expect, it } from 'vitest'
import { ampelJeFahrzeug, geltendePruefarten, mitAmpel, type FristZeile, type PruefartLite } from './fristen'

const basis: Omit<PruefartLite, 'id' | 'kurzname' | 'gilt_fuer_arten'> = {
  name: 'x',
  objekt_typ: 'fahrzeug',
  intervall_monate: 12,
  intervall_tage: null,
  intervall_km: null,
  intervall_bh: null,
  erstintervall_monate: null,
  monatsende: false,
  zgm_min_kg: null,
  zgm_max_kg: null,
  bbh_min_kmh: null,
  bbh_max_kmh: null,
  auto_zuordnen: true,
  aktiv: true,
  sortierung: 1,
}
const UVV: PruefartLite = { ...basis, id: 'uvv', kurzname: 'UVV', gilt_fuer_arten: ['pkw', 'lkw'] }
const ERD: PruefartLite = { ...basis, id: 'erd', kurzname: 'UVV-ERD', gilt_fuer_arten: ['bagger'] }
const MANUELL: PruefartLite = { ...basis, id: 'man', kurzname: 'SONDER', gilt_fuer_arten: [], auto_zuordnen: false }
const GERAET: PruefartLite = { ...basis, id: 'ger', kurzname: 'LEITER', gilt_fuer_arten: [], objekt_typ: 'geraet' }
const PKW = { id: 'f1', art: 'pkw' as const, zgm_kg: 2000, bbh_kmh: null }

describe('geltendePruefarten', () => {
  it('ordnet automatisch passende Fahrzeug-Prüfarten zu', () => {
    const r = geltendePruefarten(PKW, [UVV, ERD, MANUELL, GERAET], [])
    expect(r.map((g) => g.pruefart.id)).toEqual(['uvv'])
    expect(r[0]!.quelle).toBe('automatisch')
  })

  it('schließt automatisch passende Prüfarten bei aktiv=false aus', () => {
    const r = geltendePruefarten(PKW, [UVV], [{ fahrzeug_id: 'f1', pruefart_id: 'uvv', aktiv: false, intervall_monate: null, intervall_tage: null, intervall_km: null, intervall_bh: null }])
    expect(r).toEqual([])
  })

  it('nimmt manuell zugeordnete Prüfarten mit Intervall-Override auf', () => {
    const r = geltendePruefarten(PKW, [UVV, MANUELL], [
      { fahrzeug_id: 'f1', pruefart_id: 'man', aktiv: true, intervall_monate: 6, intervall_tage: null, intervall_km: null, intervall_bh: null },
    ])
    expect(r.map((g) => [g.pruefart.id, g.quelle])).toEqual([
      ['uvv', 'automatisch'],
      ['man', 'manuell'],
    ])
    expect(r[1]!.override.intervall_monate).toBe(6)
  })

  it('ignoriert inaktive Prüfarten', () => {
    expect(geltendePruefarten(PKW, [{ ...UVV, aktiv: false }], [])).toEqual([])
  })
})

const zeile = (id: string, fahrzeug: string, faellig: string): FristZeile => ({
  pruefung_id: id,
  fahrzeug_id: fahrzeug,
  faellig_am: faellig,
  faellig_km: null,
  faellig_bh: null,
  km_stand: null,
  bh_stand: null,
  vorlauf_km: null,
  vorlauf_bh: null,
})

describe('mitAmpel / ampelJeFahrzeug', () => {
  it('ergänzt Ampel und Resttage', () => {
    const r = mitAmpel(zeile('p1', 'f1', '2026-12-16'), '2026-12-06')
    expect(r.ampel).toBe('gelb')
    expect(r.tageRest).toBe(10)
  })

  it('liefert pro Fahrzeug die schlechteste Ampel', () => {
    const fristen = [zeile('a', 'f1', '2027-06-01'), zeile('b', 'f1', '2026-12-01'), zeile('c', 'f2', '2027-06-01')].map(
      (z) => mitAmpel(z, '2026-12-06'),
    )
    const karte = ampelJeFahrzeug(fristen)
    expect(karte.get('f1')).toBe('rot')
    expect(karte.get('f2')).toBe('gruen')
  })
})
