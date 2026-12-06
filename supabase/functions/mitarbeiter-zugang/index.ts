// Edge Function: Zugang für Mitarbeiter einrichten, PIN setzen oder Zugang entziehen.
// Nur für Admins. Läuft mit Service-Rechten, weil Auth-Benutzer nur serverseitig angelegt werden dürfen.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { erzeugePin, istPinLoginAdresse, pinLoginAdresse } from '../_shared/zugang.ts'

type Aktion = 'email' | 'pin' | 'entziehen'

interface Anfrage {
  mitarbeiter_id: string
  aktion: Aktion
}

interface Mitarbeiter {
  id: string
  user_id: string | null
  zugang: 'keiner' | 'email' | 'pin'
  email: string | null
  personalnummer: string | null
  rolle: string
  aktiv: boolean
}

const ERLAUBTE_URSPRUENGE = (Deno.env.get('APP_ORIGINS') ??
  'https://luckyfreaksl.github.io,http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((s) => s.trim())

function corsHeader(origin: string | null): HeadersInit {
  const erlaubt = origin && ERLAUBTE_URSPRUENGE.includes(origin) ? origin : ERLAUBTE_URSPRUENGE[0]!
  return {
    'Access-Control-Allow-Origin': erlaubt,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

class Fehler extends Error {
  constructor(message: string, readonly status = 400) {
    super(message)
  }
}

function pruefeAnfrage(body: unknown): Anfrage {
  if (typeof body !== 'object' || body === null) throw new Fehler('Ungültige Anfrage')
  const { mitarbeiter_id, aktion } = body as Record<string, unknown>
  if (typeof mitarbeiter_id !== 'string' || !/^[0-9a-f-]{36}$/i.test(mitarbeiter_id)) {
    throw new Fehler('mitarbeiter_id fehlt oder ist ungültig')
  }
  if (aktion !== 'email' && aktion !== 'pin' && aktion !== 'entziehen') throw new Fehler('Unbekannte Aktion')
  return { mitarbeiter_id, aktion }
}

async function pruefeAdmin(admin: SupabaseClient, authHeader: string | null): Promise<string> {
  const token = authHeader?.replace(/^Bearer\s+/i, '')
  if (!token) throw new Fehler('Nicht angemeldet', 401)
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) throw new Fehler('Nicht angemeldet', 401)
  const { data: ich } = await admin
    .from('mitarbeiter')
    .select('rolle, aktiv')
    .eq('user_id', data.user.id)
    .maybeSingle()
  if (!ich || ich.rolle !== 'admin' || !ich.aktiv) throw new Fehler('Nur Admins dürfen Zugänge verwalten', 403)
  return data.user.id
}

async function findeBenutzerPerEmail(admin: SupabaseClient, email: string): Promise<string | null> {
  // Kleiner Betrieb: eine Seite mit 1000 Benutzern reicht dauerhaft
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  if (error) throw new Fehler(`Benutzerliste nicht lesbar: ${error.message}`, 500)
  return data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id ?? null
}

/** Unbrauchbares Zufallspasswort – Anmeldung per E-Mail läuft nur über Codes. */
const zufallsPasswort = () => `${crypto.randomUUID()}${crypto.randomUUID()}`

async function entferneBenutzer(admin: SupabaseClient, userId: string): Promise<void> {
  const { error } = await admin.auth.admin.deleteUser(userId)
  if (error) throw new Fehler(`Bisheriger Zugang nicht entfernbar: ${error.message}`, 500)
}

async function zugangPerEmail(admin: SupabaseClient, m: Mitarbeiter): Promise<string> {
  if (!m.email) throw new Fehler('Für den E-Mail-Zugang muss eine E-Mail-Adresse hinterlegt sein')
  if (m.user_id && m.zugang === 'email') {
    // Adresse aktualisieren; Passwort neu würfeln, damit kein altes Passwort gültig bleibt
    const { error } = await admin.auth.admin.updateUserById(m.user_id, {
      email: m.email,
      email_confirm: true,
      password: zufallsPasswort(),
    })
    if (error) throw new Fehler(`Zugang nicht aktualisierbar: ${error.message}`, 500)
    return m.user_id
  }
  // Wechsel von PIN: alten Benutzer löschen – beendet auch alle Sitzungen mit der alten PIN
  if (m.user_id) await entferneBenutzer(admin, m.user_id)
  // Fremden, bereits existierenden Auth-Benutzer niemals übernehmen (Übernahme-Schutz)
  if (await findeBenutzerPerEmail(admin, m.email)) {
    throw new Fehler('Für diese E-Mail gibt es bereits einen Auth-Benutzer. Bitte im Supabase-Dashboard prüfen und ggf. löschen.', 409)
  }
  const { data, error } = await admin.auth.admin.createUser({ email: m.email, email_confirm: true, password: zufallsPasswort() })
  if (error || !data.user) throw new Fehler(`Zugang nicht anlegbar: ${error?.message}`, 500)
  return data.user.id
}

async function zugangPerPin(admin: SupabaseClient, m: Mitarbeiter, pin: string): Promise<string> {
  // Eine 6-stellige PIN ist für Leitungsrollen zu schwach
  if (m.rolle !== 'fahrer') throw new Fehler('PIN-Zugang ist nur für Fahrer erlaubt. Bitte E-Mail-Zugang nutzen.')
  if (!m.personalnummer) throw new Fehler('Für den PIN-Zugang muss eine Personalnummer hinterlegt sein')
  const email = pinLoginAdresse(m.personalnummer)
  if (m.user_id && m.zugang === 'pin') {
    const { error } = await admin.auth.admin.updateUserById(m.user_id, { email, password: pin, email_confirm: true })
    if (error) throw new Fehler(`PIN nicht setzbar: ${error.message}`, 500)
    return m.user_id
  }
  if (m.user_id) await entferneBenutzer(admin, m.user_id)
  const vorhanden = await findeBenutzerPerEmail(admin, email)
  if (vorhanden) {
    // Verwaiste PIN-Adresse (z. B. nach geänderter Personalnummer) – gehört niemandem sonst
    if (!istPinLoginAdresse(email)) throw new Fehler('Interner Fehler bei der PIN-Adresse', 500)
    await entferneBenutzer(admin, vorhanden)
  }
  const { data, error } = await admin.auth.admin.createUser({ email, password: pin, email_confirm: true })
  if (error || !data.user) throw new Fehler(`Zugang nicht anlegbar: ${error?.message}`, 500)
  return data.user.id
}

async function verarbeite(admin: SupabaseClient, anfrage: Anfrage, eigeneUserId: string): Promise<{ pin?: string }> {
  const { data: m, error } = await admin
    .from('mitarbeiter')
    .select('id, user_id, zugang, email, personalnummer, rolle, aktiv')
    .eq('id', anfrage.mitarbeiter_id)
    .maybeSingle<Mitarbeiter>()
  if (error) throw new Fehler(`Mitarbeiter nicht lesbar: ${error.message}`, 500)
  if (!m) throw new Fehler('Mitarbeiter nicht gefunden', 404)

  if (anfrage.aktion === 'entziehen') {
    if (m.user_id === eigeneUserId) throw new Fehler('Den eigenen Zugang kannst du nicht entziehen')
    if (m.user_id) {
      const { error: e } = await admin.auth.admin.deleteUser(m.user_id)
      if (e) throw new Fehler(`Zugang nicht entziehbar: ${e.message}`, 500)
    }
    await speichere(admin, m.id, null, 'keiner')
    return {}
  }

  if (!m.aktiv) throw new Fehler('Inaktive Mitarbeiter erhalten keinen Zugang')
  if (m.user_id === eigeneUserId) throw new Fehler('Den eigenen Zugang kannst du hier nicht ändern')
  if (anfrage.aktion === 'email') {
    await speichere(admin, m.id, await zugangPerEmail(admin, m), 'email')
    return {}
  }
  const pin = erzeugePin()
  await speichere(admin, m.id, await zugangPerPin(admin, m, pin), 'pin')
  return { pin }
}

async function speichere(admin: SupabaseClient, id: string, userId: string | null, zugang: string): Promise<void> {
  const { error } = await admin.from('mitarbeiter').update({ user_id: userId, zugang }).eq('id', id)
  if (error) throw new Fehler(`Mitarbeiter nicht aktualisierbar: ${error.message}`, 500)
}

Deno.serve(async (req) => {
  const cors = corsHeader(req.headers.get('Origin'))
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const antwort = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

  try {
    if (req.method !== 'POST') throw new Fehler('Nur POST erlaubt', 405)
    const url = Deno.env.get('SUPABASE_URL')
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!url || !key) throw new Fehler('Server nicht konfiguriert', 500)
    const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

    const eigeneUserId = await pruefeAdmin(admin, req.headers.get('Authorization'))
    const anfrage = pruefeAnfrage(await req.json().catch(() => null))
    const ergebnis = await verarbeite(admin, anfrage, eigeneUserId)
    return antwort(200, { ok: true, ...ergebnis })
  } catch (e) {
    const status = e instanceof Fehler ? e.status : 500
    const meldung = e instanceof Error ? e.message : 'Unbekannter Fehler'
    console.error('mitarbeiter-zugang:', meldung)
    return antwort(status, { ok: false, fehler: meldung })
  }
})
