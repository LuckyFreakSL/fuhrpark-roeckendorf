import { describe, expect, it } from 'vitest'
import {
  addMonate,
  addTage,
  formatDatum,
  formatMonat,
  heuteBerlin,
  istIsoDatum,
  monatsende,
  tageBis,
} from './datum.ts'

describe('heuteBerlin', () => {
  it('liefert nach 23 Uhr UTC im Winter schon den nächsten Tag (UTC+1)', () => {
    expect(heuteBerlin(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01')
  })

  it('berücksichtigt die Sommerzeit (UTC+2)', () => {
    expect(heuteBerlin(new Date('2026-07-14T22:15:00Z'))).toBe('2026-07-15')
    expect(heuteBerlin(new Date('2026-07-14T21:59:00Z'))).toBe('2026-07-14')
  })
})

describe('addMonate', () => {
  it('addiert Monate über den Jahreswechsel', () => {
    expect(addMonate('2026-11-15', 3)).toBe('2027-02-15')
  })

  it('kappt auf das Monatsende, wenn der Tag nicht existiert', () => {
    expect(addMonate('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonate('2028-02-29', 12)).toBe('2029-02-28')
  })

  it('springt mit monatsende=true auf den letzten Tag des Zielmonats', () => {
    expect(addMonate('2026-03-10', 24, true)).toBe('2028-03-31')
    expect(addMonate('2027-02-01', 12, true)).toBe('2028-02-29')
  })
})

describe('addTage und tageBis', () => {
  it('addiert Tage über Monats- und Sommerzeitgrenzen', () => {
    expect(addTage('2026-03-28', 2)).toBe('2026-03-30')
    expect(addTage('2026-12-20', 28)).toBe('2027-01-17')
  })

  it('zählt Kalendertage zwischen zwei Daten (negativ = vergangen)', () => {
    expect(tageBis('2026-12-06', '2026-12-06')).toBe(0)
    expect(tageBis('2026-12-06', '2027-01-05')).toBe(30)
    expect(tageBis('2026-12-06', '2026-12-01')).toBe(-5)
    expect(tageBis('2026-03-28', '2026-03-30')).toBe(2)
  })
})

describe('monatsende', () => {
  it('liefert den letzten Tag des Monats inkl. Schaltjahr', () => {
    expect(monatsende('2028-02-03')).toBe('2028-02-29')
    expect(monatsende('2026-04-30')).toBe('2026-04-30')
  })
})

describe('Formatierung', () => {
  it('formatiert deutsch', () => {
    expect(formatDatum('2027-03-05')).toBe('05.03.2027')
    expect(formatMonat('2027-03-31')).toBe('03/2027')
  })
})

describe('istIsoDatum', () => {
  it('akzeptiert nur gültige Kalenderdaten', () => {
    expect(istIsoDatum('2026-02-28')).toBe(true)
    expect(istIsoDatum('2026-02-30')).toBe(false)
    expect(istIsoDatum('28.02.2026')).toBe(false)
  })
})
