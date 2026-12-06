import { describe, expect, it } from 'vitest'
import { ganzzahlOderNull, textOderNull, zahlOderNull } from './formular'

describe('Formular-Helfer', () => {
  it('liefert null für leere Eingaben', () => {
    expect(textOderNull('   ')).toBeNull()
    expect(zahlOderNull('')).toBeNull()
  })

  it('versteht deutsche Zahlen', () => {
    expect(zahlOderNull('12.500')).toBe(12500)
    expect(zahlOderNull('1.234,5')).toBe(1234.5)
    expect(zahlOderNull('1234,5')).toBe(1234.5)
    expect(zahlOderNull('84200')).toBe(84200)
  })

  it('markiert Unsinn als NaN', () => {
    expect(zahlOderNull('abc')).toBeNaN()
    expect(ganzzahlOderNull('12,5')).toBeNaN()
  })
})
