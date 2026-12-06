// Fallback, falls Supabase statt eines Codes einen Anmelde-Link schickt (Standard-Template).
// Der Link wird nicht geöffnet, sondern ins Code-Feld eingefügt; die App prüft den enthaltenen Token selbst.

export type Anmeldedaten = { art: 'code'; code: string } | { art: 'link'; tokenHash: string }

const CODE = /^\d{6,8}$/
const TOKEN_HASH = /^[A-Za-z0-9_-]{20,}$/

/** Wertet die Eingabe aus: 6–8-stelliger Code oder kompletter Anmelde-Link aus der E-Mail. */
export function leseAnmeldeEingabe(eingabe: string): Anmeldedaten | null {
  const text = eingabe.trim()
  const ziffern = text.replace(/\s/g, '')
  if (CODE.test(ziffern)) return { art: 'code', code: ziffern }
  if (!/^https?:\/\//i.test(text)) return null
  try {
    const url = new URL(text)
    const token = url.searchParams.get('token') ?? url.searchParams.get('token_hash')
    return token && TOKEN_HASH.test(token) ? { art: 'link', tokenHash: token } : null
  } catch {
    return null
  }
}

/** Für das Eingabefeld: Links unverändert lassen, sonst nur Ziffern. */
export function bereinigeEingabe(wert: string): string {
  return /^\s*https?:/i.test(wert) ? wert.trim() : wert.replace(/\D/g, '').slice(0, 8)
}
