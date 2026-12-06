import { describe, expect, it } from 'vitest'
import { ampelFuerFrist, eskalationsstufe, schlechtesteAmpel, type FristStand } from './ampel.ts'

const HEUTE = '2026-12-06'
const nurDatum = (faelligAm: string): FristStand => ({
  faelligAm,
  faelligKm: null,
  faelligBh: null,
  kmStand: null,
  bhStand: null,
  vorlaufKm: null,
  vorlaufBh: null,
})

describe('ampelFuerFrist – Datum', () => {
  it('ist grün bei mehr als 30 Tagen', () => {
    expect(ampelFuerFrist(nurDatum('2027-01-06'), HEUTE)).toBe('gruen')
  })

  it('ist gelb bei genau 30 Tagen und weniger', () => {
    expect(ampelFuerFrist(nurDatum('2027-01-05'), HEUTE)).toBe('gelb')
    expect(ampelFuerFrist(nurDatum('2026-12-07'), HEUTE)).toBe('gelb')
  })

  it('ist rot am Fälligkeitstag und danach', () => {
    expect(ampelFuerFrist(nurDatum(HEUTE), HEUTE)).toBe('rot')
    expect(ampelFuerFrist(nurDatum('2026-11-30'), HEUTE)).toBe('rot')
  })
})

describe('ampelFuerFrist – km/Bh', () => {
  const kmFrist: FristStand = {
    faelligAm: null,
    faelligKm: 120000,
    faelligBh: null,
    kmStand: 110000,
    bhStand: null,
    vorlaufKm: 2000,
    vorlaufBh: null,
  }

  it('ist grün, solange der Vorlauf nicht erreicht ist', () => {
    expect(ampelFuerFrist(kmFrist, HEUTE)).toBe('gruen')
  })

  it('ist gelb innerhalb des km-Vorlaufs', () => {
    expect(ampelFuerFrist({ ...kmFrist, kmStand: 118000 }, HEUTE)).toBe('gelb')
  })

  it('ist rot bei erreichtem km-Stand', () => {
    expect(ampelFuerFrist({ ...kmFrist, kmStand: 120000 }, HEUTE)).toBe('rot')
  })

  it('nimmt das schlechtere von Datum und Betriebsstunden', () => {
    const f: FristStand = {
      faelligAm: '2027-06-01',
      faelligKm: null,
      faelligBh: 1500,
      kmStand: null,
      bhStand: 1490,
      vorlaufKm: null,
      vorlaufBh: 25,
    }
    expect(ampelFuerFrist(f, HEUTE)).toBe('gelb')
  })

  it('ist grün ohne bekannten Zählerstand und ohne Datum', () => {
    expect(ampelFuerFrist({ ...kmFrist, kmStand: null }, HEUTE)).toBe('gruen')
  })
})

describe('schlechtesteAmpel', () => {
  it('liefert die schlechteste Farbe, grün bei leerer Liste', () => {
    expect(schlechtesteAmpel(['gruen', 'gelb', 'gruen'])).toBe('gelb')
    expect(schlechtesteAmpel(['gelb', 'rot'])).toBe('rot')
    expect(schlechtesteAmpel([])).toBe('gruen')
  })
})

describe('eskalationsstufe', () => {
  it('ist 0 vor dem Vorlauf', () => {
    expect(eskalationsstufe('2027-03-01', HEUTE, 60)).toBe(0)
  })

  it('ist 1 innerhalb des Vorlaufs (Termin vereinbaren)', () => {
    expect(eskalationsstufe('2027-02-01', HEUTE, 60)).toBe(1)
  })

  it('ist 2 ab 14 Tagen vorher', () => {
    expect(eskalationsstufe('2026-12-20', HEUTE, 60)).toBe(2)
    expect(eskalationsstufe('2026-12-07', HEUTE, 60)).toBe(2)
  })

  it('ist 3 am Fälligkeitstag', () => {
    expect(eskalationsstufe(HEUTE, HEUTE, 60)).toBe(3)
  })

  it('ist 4, wenn überfällig', () => {
    expect(eskalationsstufe('2026-12-05', HEUTE, 60)).toBe(4)
  })

  it('springt bei kurzem Vorlauf direkt in Stufe 2', () => {
    expect(eskalationsstufe('2026-12-16', HEUTE, 7)).toBe(2)
  })
})
