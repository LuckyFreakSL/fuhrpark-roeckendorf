import { describe, expect, it } from 'vitest'
import { erzeugePin, istGueltigePin, istGueltigePersonalnummer, istPinLoginAdresse, istTrivialePin, pinLoginAdresse } from './zugang.ts'

describe('PIN-Zugang', () => {
  it('bildet aus der Personalnummer eine stabile interne Adresse', () => {
    expect(pinLoginAdresse(' 0042 ')).toBe('nr-0042@pin.fuhrpark.roeckendorf-dienstleistungen.de')
    expect(pinLoginAdresse('AB-12')).toBe(pinLoginAdresse('ab-12'))
  })

  it('lehnt ungültige Personalnummern ab', () => {
    expect(istGueltigePersonalnummer('12/3')).toBe(false)
    expect(() => pinLoginAdresse('x@y')).toThrow()
  })

  it('akzeptiert nur genau 6 Ziffern als PIN', () => {
    expect(istGueltigePin('123456')).toBe(true)
    expect(istGueltigePin('12345')).toBe(false)
    expect(istGueltigePin('12345a')).toBe(false)
  })

  it('erkennt triviale PINs', () => {
    for (const pin of ['000000', '999999', '123456', '654321', '012345', '987654']) expect(istTrivialePin(pin)).toBe(true)
    for (const pin of ['482915', '120456', '112233']) expect(istTrivialePin(pin)).toBe(false)
  })

  it('erzeugt nur gültige, nicht triviale PINs', () => {
    const folge = [123456, 7, 4829150]
    const pin = erzeugePin(() => folge.shift() ?? 1)
    expect(pin).toBe('000007')
    for (let i = 0; i < 200; i++) {
      const p = erzeugePin()
      expect(istGueltigePin(p)).toBe(true)
      expect(istTrivialePin(p)).toBe(false)
    }
  })

  it('erkennt interne PIN-Adressen', () => {
    expect(istPinLoginAdresse(pinLoginAdresse('7'))).toBe(true)
    expect(istPinLoginAdresse('d.mustermann@example.de')).toBe(false)
  })
})
