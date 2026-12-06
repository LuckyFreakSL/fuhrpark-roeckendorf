import { describe, expect, it } from 'vitest'
import { leerePruefartWerte, pruefartAusWerten, type PruefartWerte } from './pruefartFormular'

const werte = (teil: Partial<PruefartWerte>): PruefartWerte => ({
  ...leerePruefartWerte(),
  kurzname: 'uvv-test',
  name: 'UVV-Prüfung Test',
  intervall_monate: '12',
  ...teil,
})

describe('pruefartAusWerten', () => {
  it('normalisiert den Kurznamen und übernimmt Standards', () => {
    const r = pruefartAusWerten(werte({}))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.daten.kurzname).toBe('UVV-TEST')
    expect(r.daten.intervall_monate).toBe(12)
    expect(r.daten.vorlauf_tage).toBe(30)
    expect(r.daten.gilt_fuer_arten).toEqual([])
  })

  it('erlaubt nicht Monate und Tage gleichzeitig', () => {
    const r = pruefartAusWerten(werte({ intervall_tage: '90' }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.fehler.intervall_tage).toBeTruthy()
  })

  it('prüft Bereichsgrenzen auf Reihenfolge', () => {
    const r = pruefartAusWerten(werte({ zgm_min_kg: '7500', zgm_max_kg: '3500' }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.fehler.zgm_max_kg).toBeTruthy()
  })

  it('verlangt Kurzname, Name und Vorlauf', () => {
    const r = pruefartAusWerten(werte({ kurzname: 'x', name: ' ', vorlauf_tage: '' }))
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.fehler.kurzname).toBeTruthy()
    expect(r.fehler.name).toBeTruthy()
    expect(r.fehler.vorlauf_tage).toBeTruthy()
  })

  it('erlaubt Prüfarten ohne festes Intervall (Ablaufdatum)', () => {
    const r = pruefartAusWerten(werte({ intervall_monate: '' }))
    expect(r.ok).toBe(true)
  })
})
