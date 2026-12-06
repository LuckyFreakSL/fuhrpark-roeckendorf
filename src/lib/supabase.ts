import { createClient } from '@supabase/supabase-js'
import type { Database } from './datenbank'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const istKonfiguriert = Boolean(url && key)

export const supabase = createClient<Database>(url ?? 'http://localhost:54321', key ?? 'nicht-konfiguriert', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // HashRouter + Code-Login: keine Tokens aus der URL lesen
    detectSessionInUrl: false,
    storageKey: 'fuhrpark-auth',
  },
})

/** Übersetzt Supabase-/Postgres-Fehler in verständliche deutsche Meldungen. */
export function fehlertext(fehler: unknown): string {
  if (!fehler) return 'Unbekannter Fehler'
  const f = fehler as { message?: string; code?: string; status?: number }
  const msg = f.message ?? String(fehler)
  if (f.code === '23505') return 'Dieser Eintrag existiert bereits (Kennzeichen, Nummer oder Name doppelt).'
  if (f.code === '23503') return 'Der Eintrag wird noch verwendet und kann nicht gelöscht werden.'
  if (f.code === '23514') return 'Eine Eingabe ist ungültig. Bitte die Felder prüfen.'
  if (f.code === '42501' || /row-level security/i.test(msg)) return 'Dafür fehlt dir die Berechtigung.'
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return 'Keine Verbindung. Bitte Netz prüfen und erneut versuchen.'
  if (/Invalid login credentials/i.test(msg)) return 'Personalnummer oder PIN falsch.'
  if (/Token has expired|otp.*(expired|invalid)/i.test(msg)) return 'Der Code ist abgelaufen oder falsch. Bitte neu anfordern.'
  if (/rate limit|too many/i.test(msg)) return 'Zu viele Versuche. Bitte einige Minuten warten.'
  if (/Signups not allowed/i.test(msg)) return 'Für diese E-Mail-Adresse ist kein Zugang eingerichtet. Bitte im Büro melden.'
  if (f.status === 504 || /deadline exceeded|HTTP 504/i.test(msg)) return 'Der Server hat zu lange gebraucht. Bitte erneut versuchen.'
  return msg
}

interface Antwort {
  data: unknown
  error: unknown
}

/** Wirft bei Fehler oder fehlenden Daten. */
export function pruefe<A extends Antwort>(antwort: A): NonNullable<A['data']> {
  if (antwort.error) throw new Error(fehlertext(antwort.error))
  if (antwort.data === null || antwort.data === undefined) throw new Error('Datensatz nicht gefunden.')
  return antwort.data as NonNullable<A['data']>
}

/** Wie pruefe, aber „nichts gefunden“ ist erlaubt (maybeSingle). */
export function pruefeOptional<A extends Antwort>(antwort: A): A['data'] {
  if (antwort.error) throw new Error(fehlertext(antwort.error))
  return antwort.data
}
