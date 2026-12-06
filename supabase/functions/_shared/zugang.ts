/**
 * PIN-Anmeldung für Mitarbeiter ohne E-Mail-Adresse.
 * Technisch: Supabase-Benutzer mit interner Adresse (wird nie angeschrieben) + 6-stellige PIN als Passwort.
 * Wird von der Login-Seite und der Edge Function `mitarbeiter-zugang` gemeinsam genutzt.
 */

export const PIN_LAENGE = 6
const PIN_DOMAIN = 'pin.fuhrpark.roeckendorf-dienstleistungen.de'
const PERSONALNUMMER_MUSTER = /^[a-z0-9-]{1,20}$/

export function normalisierePersonalnummer(eingabe: string): string {
  return eingabe.trim().toLowerCase().replace(/\s+/g, '')
}

export function istGueltigePersonalnummer(eingabe: string): boolean {
  return PERSONALNUMMER_MUSTER.test(normalisierePersonalnummer(eingabe))
}

export function istGueltigePin(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_LAENGE}}$`).test(pin)
}

/** Leicht zu ratende PINs: alle Ziffern gleich oder durchgehend auf-/absteigend. */
export function istTrivialePin(pin: string): boolean {
  const z = [...pin].map(Number)
  const schritte = z.slice(1).map((d, i) => d - z[i]!)
  return schritte.every((s) => s === 0) || schritte.every((s) => s === 1) || schritte.every((s) => s === -1)
}

const zufallsZahl = () => crypto.getRandomValues(new Uint32Array(1))[0]!

/** Erzeugt serverseitig eine zufällige, nicht triviale PIN. */
export function erzeugePin(zufall: () => number = zufallsZahl): string {
  for (;;) {
    const pin = String(zufall() % 10 ** PIN_LAENGE).padStart(PIN_LAENGE, '0')
    if (!istTrivialePin(pin)) return pin
  }
}

/** Interne Login-Adresse für eine Personalnummer. */
export function pinLoginAdresse(personalnummer: string): string {
  const nr = normalisierePersonalnummer(personalnummer)
  if (!PERSONALNUMMER_MUSTER.test(nr)) throw new Error('Ungültige Personalnummer')
  return `nr-${nr}@${PIN_DOMAIN}`
}

export function istPinLoginAdresse(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase().endsWith(`@${PIN_DOMAIN}`)
}
