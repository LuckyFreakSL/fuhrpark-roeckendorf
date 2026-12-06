/** Kleine Helfer für Formularfelder (Strings aus Inputs → DB-Werte). */

export function textOderNull(wert: string): string | null {
  const t = wert.trim()
  return t === '' ? null : t
}

/** Akzeptiert deutsche Schreibweise ("12.500", "1.234,5"). Ungültig → NaN. */
export function zahlOderNull(wert: string): number | null {
  const t = wert.trim()
  if (t === '') return null
  const normal = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/\.(?=\d{3}(\D|$))/g, '')
  const n = Number(normal)
  return Number.isFinite(n) ? n : Number.NaN
}

export function ganzzahlOderNull(wert: string): number | null {
  const n = zahlOderNull(wert)
  if (n === null) return null
  return Number.isInteger(n) ? n : Number.NaN
}

export const alsText = (n: number | null | undefined): string => (n === null || n === undefined ? '' : String(n))
