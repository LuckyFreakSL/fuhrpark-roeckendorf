import { Link } from 'react-router'
import { Wrench } from 'lucide-react'
import type { Ampel } from '@shared/fristen/ampel.ts'
import { Hinweis, Karte, Laden, Leer, Seitenkopf } from '@/components/ui'
import { useFahrzeuge, useOffeneFristen } from '@/lib/api'
import { STATUS_LABEL, fahrzeugName } from '@/lib/labels'
import { FristListe } from '@/features/fristen/FristListe'
import { useAuth } from '@/features/auth/AuthProvider'

const KACHELN: { ampel: Ampel; titel: string; unter: string; stil: string }[] = [
  { ampel: 'rot', titel: 'Fällig', unter: 'heute oder überfällig', stil: 'bg-rot text-white' },
  { ampel: 'gelb', titel: 'Bald fällig', unter: 'in den nächsten 30 Tagen', stil: 'bg-gelb-hell text-gelb border-2 border-gelb/40' },
  { ampel: 'gruen', titel: 'In Ordnung', unter: 'mehr als 30 Tage', stil: 'bg-flaeche text-gruen border-2 border-linie' },
]

const WOCHE_TAGE = 7

export function Dashboard() {
  const { profil } = useAuth()
  const fristen = useOffeneFristen()
  const fahrzeuge = useFahrzeuge()

  if (fristen.isPending || fahrzeuge.isPending) return <Laden />
  if (fristen.error || fahrzeuge.error) {
    return <Hinweis art="fehler">{(fristen.error ?? fahrzeuge.error)?.message}</Hinweis>
  }

  const anzahl = (a: Ampel) => fristen.data.filter((f) => f.ampel === a).length
  const dieseWoche = fristen.data.filter((f) => f.ampel === 'rot' || (f.tageRest !== null && f.tageRest <= WOCHE_TAGE))
  const nichtEinsatzbereit = fahrzeuge.data.filter((f) => f.status === 'gesperrt' || f.status === 'werkstatt')

  return (
    <>
      <Seitenkopf
        titel="Übersicht"
        unter={`Moin ${profil?.vorname ?? ''} – Stand ${new Intl.DateTimeFormat('de-DE', { dateStyle: 'full', timeZone: 'Europe/Berlin' }).format(new Date())}`}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {KACHELN.map((k) => (
          <Link
            key={k.ampel}
            to={`/fahrzeuge?ampel=${k.ampel}`}
            className={`group relative overflow-hidden rounded-2xl p-5 shadow-karte transition-transform duration-200 ease-raus hover:-translate-y-0.5 ${k.stil}`}
          >
            <p className="font-cond text-7xl leading-none font-bold tabular-nums">{anzahl(k.ampel)}</p>
            <p className="ueberschrift mt-2 text-2xl">{k.titel}</p>
            <p className="text-sm opacity-80">{k.unter}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="woche">
          <h2 id="woche" className="ueberschrift mb-3 text-2xl">
            Diese Woche fällig
          </h2>
          {dieseWoche.length ? (
            <FristListe fristen={dieseWoche} />
          ) : (
            <Leer titel="Nichts fällig">In den nächsten {WOCHE_TAGE} Tagen steht keine Prüfung an.</Leer>
          )}
        </section>

        <div className="flex flex-col gap-6">
          <Karte>
            <h2 className="ueberschrift mb-3 flex items-center gap-2 text-2xl">
              <Wrench className="size-5" aria-hidden /> Nicht einsatzbereit
            </h2>
            {nichtEinsatzbereit.length ? (
              <ul className="flex flex-col divide-y divide-linie">
                {nichtEinsatzbereit.map((f) => (
                  <li key={f.id}>
                    <Link to={`/fahrzeuge/${f.id}`} className="flex min-h-12 items-center justify-between gap-3 py-2 hover:underline">
                      <span className="font-medium">{fahrzeugName(f)}</span>
                      <span className={`font-cond font-bold uppercase ${f.status === 'gesperrt' ? 'text-rot' : 'text-gelb'}`}>
                        {STATUS_LABEL[f.status]}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-tinte-2">Alle Fahrzeuge sind einsatzbereit.</p>
            )}
          </Karte>

          <Karte className="bg-flaeche-2">
            <h2 className="ueberschrift mb-1 text-2xl">Offene Schäden</h2>
            <p className="text-tinte-2">Schadensmeldungen folgen in Phase 4.</p>
          </Karte>
        </div>
      </div>
    </>
  )
}
