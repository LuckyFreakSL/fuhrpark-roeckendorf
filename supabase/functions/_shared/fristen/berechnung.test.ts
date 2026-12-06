import { describe, expect, it } from 'vitest'
import { ersttermin, folgetermin, passtPruefart, type PruefartRegel } from './berechnung.ts'

const HU_PKW: PruefartRegel = {
  intervall_monate: 24,
  intervall_tage: null,
  intervall_km: null,
  intervall_bh: null,
  erstintervall_monate: 36,
  monatsende: true,
  gilt_fuer_arten: ['pkw', 'transporter'],
  zgm_min_kg: null,
  zgm_max_kg: 3500,
  bbh_min_kmh: null,
  bbh_max_kmh: null,
}

describe('folgetermin', () => {
  it('rechnet Monatsintervall ab Erledigung, bei HU aufs Monatsende', () => {
    const t = folgetermin(HU_PKW, { erledigtAm: '2026-12-03', kmStand: null, bhStand: null })
    expect(t).toEqual({ faelligAm: '2028-12-31', faelligKm: null, faelligBh: null })
  })

  it('rechnet Tagesintervalle (Fahrerkarte 28 Tage)', () => {
    const regel = { ...HU_PKW, intervall_monate: null, intervall_tage: 28, monatsende: false }
    expect(folgetermin(regel, { erledigtAm: '2026-12-20', kmStand: null, bhStand: null }).faelligAm).toBe(
      '2027-01-17',
    )
  })

  it('kombiniert Datum, km und Betriebsstunden (was zuerst eintritt)', () => {
    const service = {
      ...HU_PKW,
      intervall_monate: 12,
      intervall_km: 30000,
      intervall_bh: 500,
      monatsende: false,
    }
    expect(folgetermin(service, { erledigtAm: '2026-06-01', kmStand: 84200, bhStand: 1210.5 })).toEqual({
      faelligAm: '2027-06-01',
      faelligKm: 114200,
      faelligBh: 1710.5,
    })
  })

  it('lässt km-Frist leer, wenn kein km-Stand bekannt ist', () => {
    const regel = { ...HU_PKW, intervall_monate: null, intervall_km: 30000 }
    expect(folgetermin(regel, { erledigtAm: '2026-06-01', kmStand: null, bhStand: null })).toEqual({
      faelligAm: null,
      faelligKm: null,
      faelligBh: null,
    })
  })

  it('nutzt fahrzeugbezogene Intervall-Overrides', () => {
    const t = folgetermin(
      HU_PKW,
      { erledigtAm: '2026-01-15', kmStand: null, bhStand: null },
      { intervall_monate: 12 },
    )
    expect(t.faelligAm).toBe('2027-01-31')
  })
})

describe('ersttermin', () => {
  it('nutzt das Erstintervall ab Erstzulassung (neue PKW: 36 Monate)', () => {
    expect(ersttermin(HU_PKW, '2026-05-12')).toBe('2029-05-31')
  })

  it('fällt ohne Erstintervall auf das normale Intervall zurück', () => {
    expect(ersttermin({ ...HU_PKW, erstintervall_monate: null }, '2026-05-12')).toBe('2028-05-31')
  })

  it('liefert null ohne Monatsintervall', () => {
    expect(ersttermin({ ...HU_PKW, intervall_monate: null, erstintervall_monate: null }, '2026-05-12')).toBeNull()
  })
})

describe('passtPruefart', () => {
  it('prüft Fahrzeugart und Gewichtsgrenzen', () => {
    expect(passtPruefart(HU_PKW, { art: 'transporter', zgm_kg: 3500, bbh_kmh: null })).toBe(true)
    expect(passtPruefart(HU_PKW, { art: 'transporter', zgm_kg: 3880, bbh_kmh: null })).toBe(false)
    expect(passtPruefart(HU_PKW, { art: 'lkw', zgm_kg: 3000, bbh_kmh: null })).toBe(false)
  })

  it('behandelt untere Grenzen exklusiv (> 3,5 t)', () => {
    const huLkw = { ...HU_PKW, gilt_fuer_arten: ['lkw'], zgm_min_kg: 3500, zgm_max_kg: null }
    expect(passtPruefart(huLkw, { art: 'lkw', zgm_kg: 3500, bbh_kmh: null })).toBe(false)
    expect(passtPruefart(huLkw, { art: 'lkw', zgm_kg: 7490, bbh_kmh: null })).toBe(true)
  })

  it('ordnet bei unbekanntem Gewicht nicht automatisch zu, wenn eine Grenze existiert', () => {
    expect(passtPruefart(HU_PKW, { art: 'pkw', zgm_kg: null, bbh_kmh: null })).toBe(false)
  })

  it('prüft bauartbedingte Höchstgeschwindigkeit (LoF ≤ 40 km/h)', () => {
    const huLof = { ...HU_PKW, gilt_fuer_arten: ['lof_zugmaschine'], zgm_max_kg: null, bbh_max_kmh: 40 }
    expect(passtPruefart(huLof, { art: 'lof_zugmaschine', zgm_kg: 9000, bbh_kmh: 40 })).toBe(true)
    expect(passtPruefart(huLof, { art: 'lof_zugmaschine', zgm_kg: 9000, bbh_kmh: 50 })).toBe(false)
  })

  it('gilt für alle Arten, wenn keine Arten hinterlegt sind', () => {
    const uvv = { ...HU_PKW, gilt_fuer_arten: [], zgm_max_kg: null }
    expect(passtPruefart(uvv, { art: 'bagger', zgm_kg: null, bbh_kmh: null })).toBe(true)
  })
})
