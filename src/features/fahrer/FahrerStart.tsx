import { Hinweis, Karte, Laden, Seitenkopf } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthProvider'
import { FristListe } from '@/features/fristen/FristListe'
import { useFahrzeuge, useOffeneFristen } from '@/lib/api'
import { fahrzeugName } from '@/lib/labels'

/** Startseite für Fahrer – wird in Phase 3/4 um Abfahrtskontrolle, Schaden, Übergabe erweitert. */
export function FahrerStart() {
  const { profil } = useAuth()
  const fahrzeuge = useFahrzeuge()
  const fristen = useOffeneFristen()

  if (fahrzeuge.isPending || fristen.isPending) return <Laden />
  if (fahrzeuge.error || fristen.error) return <Hinweis art="fehler">{(fahrzeuge.error ?? fristen.error)?.message}</Hinweis>

  const meine = fahrzeuge.data.filter((f) => f.stammfahrer_id === profil?.id)
  const meineFristen = fristen.data.filter((f) => meine.some((m) => m.id === f.fahrzeug_id) && f.ampel !== 'gruen')

  return (
    <>
      <Seitenkopf titel={`Moin ${profil?.vorname ?? ''}`} unter="Dein Fahrzeug und anstehende Termine" />
      <div className="flex flex-col gap-6">
        <Karte>
          <h2 className="ueberschrift mb-2 text-2xl">Mein Fahrzeug</h2>
          {meine.length ? (
            <ul className="flex flex-col gap-1 text-lg">
              {meine.map((f) => (
                <li key={f.id} className="font-medium">
                  {fahrzeugName(f)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-tinte-2">Dir ist noch kein Stammfahrzeug zugeordnet.</p>
          )}
        </Karte>
        {meineFristen.length > 0 && (
          <section>
            <h2 className="ueberschrift mb-3 text-2xl">Anstehende Termine</h2>
            <FristListe fristen={meineFristen} />
          </section>
        )}
        <Hinweis>Abfahrtskontrolle, Schadensmeldung und Übergabe kommen in den nächsten Ausbaustufen.</Hinweis>
      </div>
    </>
  )
}
