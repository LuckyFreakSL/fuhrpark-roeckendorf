import { describe, expect, it } from 'vitest'
import type { Tables } from '@/lib/database.types'
import { fahrzeugAusWerten, fahrzeugZuWerten, leereFahrzeugWerte, type FahrzeugWerte } from './fahrzeugFormular'

const werte = (teil: Partial<FahrzeugWerte>): FahrzeugWerte => ({ ...leereFahrzeugWerte(), ...teil })

describe('fahrzeugAusWerten', () => {
  it('normalisiert Kennzeichen und setzt Standardstatus', () => {
    const r = fahrzeugAusWerten(werte({ art: 'lkw', kennzeichen: '  sl-ab   123 ' }))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.daten.kennzeichen).toBe('SL-AB 123')
    expect(r.daten.status).toBe('aktiv')
    expect(r.daten.interne_nr).toBeNull()
  })

  it('verlangt interne Nr. oder Kennzeichen', () => {
    const r = fahrzeugAusWerten(werte({ art: 'bagger' }))
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.fehler.interne_nr).toBeTruthy()
  })

  it('verlangt eine Fahrzeugart', () => {
    const r = fahrzeugAusWerten(werte({ interne_nr: 'B-07', art: '' }))
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.fehler.art).toBeTruthy()
  })

  it('verlangt beim Sperren einen Grund und verwirft ihn sonst', () => {
    const gesperrt = fahrzeugAusWerten(werte({ interne_nr: 'L1', art: 'lkw', status: 'gesperrt' }))
    expect(gesperrt.ok).toBe(false)
    if (!gesperrt.ok) expect(gesperrt.fehler.gesperrt_grund).toBeTruthy()

    const aktiv = fahrzeugAusWerten(werte({ interne_nr: 'L1', art: 'lkw', status: 'aktiv', gesperrt_grund: 'alt' }))
    expect(aktiv.ok && aktiv.daten.gesperrt_grund).toBeNull()
  })

  it('liest deutsche Zahlen und prüft Ganzzahlen', () => {
    const ok = fahrzeugAusWerten(werte({ interne_nr: 'L1', art: 'lkw', km_stand: '184.200', bh_stand: '1.234,5', zgm_kg: '18000' }))
    expect(ok.ok).toBe(true)
    if (ok.ok) {
      expect(ok.daten.km_stand).toBe(184200)
      expect(ok.daten.bh_stand).toBe(1234.5)
      expect(ok.daten.zgm_kg).toBe(18000)
    }
    const falsch = fahrzeugAusWerten(werte({ interne_nr: 'L1', art: 'lkw', zgm_kg: '7,5', km_stand: 'viel' }))
    expect(falsch.ok).toBe(false)
    if (!falsch.ok) {
      expect(falsch.fehler.zgm_kg).toBeTruthy()
      expect(falsch.fehler.km_stand).toBeTruthy()
    }
  })

  it('lehnt ungültige Daten und FIN ab', () => {
    const r = fahrzeugAusWerten(werte({ interne_nr: 'L1', art: 'lkw', erstzulassung: '2024-02-30', fin: 'WDB*123' }))
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.fehler.erstzulassung).toBeTruthy()
    expect(r.fehler.fin).toBeTruthy()
  })

  it('übernimmt bestehende Fahrzeuge verlustfrei ins Formular', () => {
    const f = {
      interne_nr: 'L12',
      kennzeichen: 'SL-RD 12',
      art: 'lkw',
      hersteller: 'MAN',
      modell: 'TGS',
      fin: 'WMA12345678901234',
      erstzulassung: '2019-05-14',
      zgm_kg: 26000,
      bbh_kmh: null,
      fs_klasse: 'CE',
      status: 'aktiv',
      gesperrt_grund: null,
      standort: 'Kropp',
      stammfahrer_id: null,
      kolonne_id: null,
      km_stand: 184200,
      bh_stand: null,
      versicherung: null,
      tankkarte: null,
      schluessel_info: null,
      notizen: null,
    } as unknown as Tables<'fahrzeuge'>
    const r = fahrzeugAusWerten(fahrzeugZuWerten(f))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.daten).toMatchObject({ interne_nr: 'L12', zgm_kg: 26000, km_stand: 184200, erstzulassung: '2019-05-14' })
  })
})
