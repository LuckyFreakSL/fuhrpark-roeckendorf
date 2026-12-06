import { fehlertext, supabase } from '@/lib/supabase'

const BUCKET = 'nachweise'
const MAX_BYTES = 20 * 1024 * 1024
const ERLAUBT = ['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/webp']

export function pruefeNachweisDatei(datei: File): string | null {
  if (!ERLAUBT.includes(datei.type)) return 'Bitte PDF oder Foto (JPG, PNG, HEIC) hochladen.'
  if (datei.size > MAX_BYTES) return 'Die Datei ist größer als 20 MB.'
  return null
}

/** Lädt einen Prüfnachweis hoch und liefert den Storage-Pfad. */
export async function ladeNachweisHoch(fahrzeugId: string, datei: File): Promise<string> {
  const fehler = pruefeNachweisDatei(datei)
  if (fehler) throw new Error(fehler)
  const endung = (datei.name.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')
  const pfad = `${fahrzeugId}/${crypto.randomUUID()}.${endung}`
  const { error } = await supabase.storage.from(BUCKET).upload(pfad, datei, { contentType: datei.type, upsert: false })
  if (error) throw new Error(`Upload fehlgeschlagen: ${fehlertext(error)}`)
  return pfad
}

export async function entferneNachweis(pfad: string): Promise<void> {
  await supabase.storage.from(BUCKET).remove([pfad])
}

/** Öffnet einen Nachweis über eine kurzlebige signierte URL. */
export async function oeffneNachweis(pfad: string): Promise<void> {
  // Fenster sofort öffnen (iOS blockiert window.open nach await)
  const fenster = window.open('', '_blank')
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(pfad, 300)
  if (error || !data) {
    fenster?.close()
    throw new Error(fehlertext(error))
  }
  if (fenster) fenster.location.href = data.signedUrl
  else window.location.href = data.signedUrl
}
