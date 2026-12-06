import { describe, expect, it } from 'vitest'
import { rolleAusText } from '@/features/admin/mitarbeiterFormular'
import {
  FAHRZEUG_ZIELE,
  MITARBEITER_ZIELE,
  artAusText,
  belegteSpalten,
  dekodiere,
  fahrzeugeVorbereiten,
  findeFristSpalten,
  leseCsv,
  mitarbeiterVorbereiten,
  ordneZu,
  parseDatumDe,
  waehleKurzname,
} from './csv'

const KURZNAMEN = ['HU-PKW', 'HU-LKW', 'HU-AH', 'SP-LKW', 'SP-AH', 'UVV', 'UVV-ERD', 'SERVICE', 'TACHO', 'TACHO-MS']

const FAHRZEUG_CSV = [
  '﻿Nr.;Kennzeichen;Fahrzeugart;Hersteller;Fahrgestellnummer;EZ;Zul. Gesamtgewicht;km;HU;SP;UVV;Service;Bemerkung',
  'L12;sl-xy 123;LKW;MAN;WMA00000000000000;14.05.2019;26000;184.200;05/2027;11/2026;03/2027;;"Kran; 3-Achser"',
  'B3;;Minibagger;Kubota;;;;;;;31.08.2027;;',
  ';;;;;;;;;;;;',
  'L13;SL-XY 123;Kipper;MAN;;;26000;;13/2027;;;;',
  'X1;SL-Q 1;Raumschiff;;;;;;;;;;',
].join('\r\n')

describe('CSV einlesen', () => {
  it('erkennt Semikolon, BOM und Anführungszeichen', () => {
    const t = leseCsv(FAHRZEUG_CSV)
    expect(t.kopf[0]).toBe('Nr.')
    expect(t.zeilen[0]?.[12]).toBe('Kran; 3-Achser')
  })

  it('liest auch Komma-getrennte Dateien', () => {
    const t = leseCsv('vorname,nachname\nMax,Muster\n')
    expect(t.kopf).toEqual(['vorname', 'nachname'])
    expect(t.zeilen).toEqual([['Max', 'Muster']])
  })

  it('wirft bei leerer Datei', () => {
    expect(() => leseCsv('  \n')).toThrow()
  })

  it('dekodiert UTF-8 und fällt auf Windows-1252 zurück', () => {
    expect(dekodiere(new TextEncoder().encode('Anhänger').buffer)).toBe('Anhänger')
    expect(dekodiere(new Uint8Array([0x41, 0x6e, 0x68, 0xe4, 0x6e, 0x67, 0x65, 0x72]).buffer)).toBe('Anhänger')
  })
})

describe('Spaltenzuordnung', () => {
  it('ordnet typische Excel-Überschriften zu', () => {
    const { kopf } = leseCsv(FAHRZEUG_CSV)
    const z = ordneZu(kopf, FAHRZEUG_ZIELE)
    expect(z).toMatchObject({ interne_nr: 0, kennzeichen: 1, art: 2, hersteller: 3, fin: 4, erstzulassung: 5, zgm_kg: 6, km_stand: 7, notizen: 12 })
  })

  it('findet Fristspalten über Kurznamen und Familien', () => {
    const { kopf } = leseCsv(FAHRZEUG_CSV)
    const z = ordneZu(kopf, FAHRZEUG_ZIELE)
    const spalten = findeFristSpalten(kopf, belegteSpalten(z), KURZNAMEN)
    expect(spalten.map((s) => s.schluessel)).toEqual(['HU', 'SP', 'UVV', 'SERVICE'])
  })

  it('wählt die passende Prüfart je Fahrzeug', () => {
    expect(waehleKurzname('HU', ['HU-LKW', 'SP-LKW', 'UVV'], KURZNAMEN)).toBe('HU-LKW')
    expect(waehleKurzname('UVV', ['UVV', 'UVV-ERD'], KURZNAMEN)).toBe('UVV')
    expect(waehleKurzname('TACHO', ['UVV'], KURZNAMEN)).toBe('TACHO')
    expect(waehleKurzname('SP', ['UVV'], KURZNAMEN)).toBeNull()
  })
})

describe('Werte deuten', () => {
  it('liest deutsche Datumsangaben und Plaketten', () => {
    expect(parseDatumDe('14.05.2019')).toEqual({ iso: '2019-05-14', plakette: false })
    expect(parseDatumDe('1.2.27')).toEqual({ iso: '2027-02-01', plakette: false })
    expect(parseDatumDe('2027-03-31')).toEqual({ iso: '2027-03-31', plakette: false })
    expect(parseDatumDe('02/2028')).toEqual({ iso: '2028-02-29', plakette: true })
    expect(parseDatumDe('11.26')).toEqual({ iso: '2026-11-30', plakette: true })
    expect(parseDatumDe('31.02.2027')).toBeNull()
    expect(parseDatumDe('13/2027')).toBeNull()
    expect(parseDatumDe('bald')).toBeNull()
  })

  it('erkennt Fahrzeugarten großzügig', () => {
    expect(artAusText('LKW')).toBe('lkw')
    expect(artAusText('Minibagger')).toBe('bagger')
    expect(artAusText('Tieflader-Anhänger')).toBe('anhaenger')
    expect(artAusText('LoF-Zugmaschine')).toBe('lof_zugmaschine')
    expect(artAusText('Kommunaltrecker')).toBe('kommunaltrecker')
    expect(artAusText('Sprinter')).toBe('transporter')
    expect(artAusText('Raumschiff')).toBeNull()
  })

  it('erkennt Rollen', () => {
    expect(rolleAusText('Kolonnenführer')).toBe('kolonnenfuehrer')
    expect(rolleAusText('KF')).toBe('kolonnenfuehrer')
    expect(rolleAusText('')).toBe('fahrer')
    expect(rolleAusText('Chef')).toBeNull()
  })
})

describe('Fahrzeug-Import vorbereiten', () => {
  const tabelle = leseCsv(FAHRZEUG_CSV)
  const zuordnung = ordneZu(tabelle.kopf, FAHRZEUG_ZIELE)
  const spalten = findeFristSpalten(tabelle.kopf, belegteSpalten(zuordnung), KURZNAMEN)
  const zeilen = fahrzeugeVorbereiten(tabelle, zuordnung, spalten)

  it('überspringt leere Zeilen und zählt Excel-Zeilennummern', () => {
    expect(zeilen.map((z) => z.zeile)).toEqual([2, 3, 5, 6])
  })

  it('übernimmt gültige Fahrzeuge mit Fristen', () => {
    const [l12, b3] = zeilen
    expect(l12?.fehler).toEqual([])
    expect(l12?.daten).toMatchObject({ kennzeichen: 'SL-XY 123', art: 'lkw', erstzulassung: '2019-05-14', km_stand: 184200 })
    expect(l12?.fristen).toEqual([
      { schluessel: 'HU', iso: '2027-05-31' },
      { schluessel: 'SP', iso: '2026-11-30' },
      { schluessel: 'UVV', iso: '2027-03-31' },
    ])
    expect(b3?.daten?.art).toBe('bagger')
    expect(b3?.fristen).toEqual([{ schluessel: 'UVV', iso: '2027-08-31' }])
  })

  it('meldet Dubletten in der Datei, unbekannte Arten und kaputte Daten', () => {
    const l13 = zeilen[2]
    expect(l13?.fehler.join(' ')).toMatch(/doppelt/i)
    expect(l13?.hinweise.join(' ')).toMatch(/HU/)
    const x1 = zeilen[3]
    expect(x1?.daten).toBeNull()
    expect(x1?.fehler.join(' ')).toMatch(/Raumschiff/)
  })
})

describe('Mitarbeiter-Import vorbereiten', () => {
  it('liest Mitarbeiter samt Kolonne und prüft E-Mail', () => {
    const tabelle = leseCsv(
      'Personalnr;Vorname;Name;E-Mail;Telefon;Funktion;Kolonne\n101;Max;Muster;Max.Muster@Example.com;;KF;Kolonne 1\n102;Erika;Beispiel;kaputt;;Fahrer;\n101;Doppel;Nummer;;;;\n',
    )
    const zeilen = mitarbeiterVorbereiten(tabelle, ordneZu(tabelle.kopf, MITARBEITER_ZIELE))
    expect(zeilen[0]?.daten).toMatchObject({ personalnummer: '101', nachname: 'Muster', email: 'max.muster@example.com', rolle: 'kolonnenfuehrer' })
    expect(zeilen[0]?.kolonne).toBe('Kolonne 1')
    expect(zeilen[1]?.daten).toBeNull()
    expect(zeilen[1]?.fehler.join(' ')).toMatch(/E-Mail/)
    expect(zeilen[2]?.fehler.join(' ')).toMatch(/doppelt/i)
  })
})
