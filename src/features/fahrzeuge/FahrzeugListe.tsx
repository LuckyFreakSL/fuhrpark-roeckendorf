import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ChevronRight, Plus, Search } from 'lucide-react'
import type { Ampel } from '@shared/fristen/ampel.ts'
import { AMPEL_RAND, AmpelMarke, Chip, Hinweis, KnopfLink, Laden, Leer, Seitenkopf } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthProvider'
import { ampelJeFahrzeug, restText } from '@/features/fristen/fristen'
import { useFahrzeuge, useKolonnen, useOffeneFristen } from '@/lib/api'
import { ART_LABEL, ARTEN, STATUS_LABEL, STATUS_LISTE, type FahrzeugArt, type FahrzeugStatus } from '@/lib/labels'

const AMPELN: Ampel[] = ['rot', 'gelb', 'gruen']

export function FahrzeugListe() {
  const { istAdmin } = useAuth()
  const fahrzeuge = useFahrzeuge()
  const fristen = useOffeneFristen()
  const kolonnen = useKolonnen()
  // Filter in der URL – teilbar und mit Zurück-Taste erhalten
  const [params, setParams] = useSearchParams()
  const suche = params.get('q') ?? ''
  const art = params.get('art') as FahrzeugArt | null
  const status = params.get('status') as FahrzeugStatus | null
  const ampel = params.get('ampel') as Ampel | null

  const setze = (schluessel: string, wert: string | null) => {
    const neu = new URLSearchParams(params)
    if (wert) neu.set(schluessel, wert)
    else neu.delete(schluessel)
    setParams(neu, { replace: true })
  }

  const ampeln = useMemo(() => ampelJeFahrzeug(fristen.data ?? []), [fristen.data])
  const naechste = useMemo(() => {
    const m = new Map<string, NonNullable<typeof fristen.data>[number]>()
    for (const f of fristen.data ?? []) if (!m.has(f.fahrzeug_id)) m.set(f.fahrzeug_id, f)
    return m
  }, [fristen.data])
  const kolonnenName = useMemo(() => new Map((kolonnen.data ?? []).map((k) => [k.id, k.name])), [kolonnen.data])

  if (fahrzeuge.isPending) return <Laden />
  if (fahrzeuge.error) return <Hinweis art="fehler">{fahrzeuge.error.message}</Hinweis>

  const begriff = suche.trim().toLowerCase()
  const gefiltert = fahrzeuge.data.filter((f) => {
    if (art && f.art !== art) return false
    if (status ? f.status !== status : f.status === 'abgemeldet') return false
    if (ampel && (ampeln.get(f.id) ?? 'gruen') !== ampel) return false
    if (!begriff) return true
    return [f.interne_nr, f.kennzeichen, f.hersteller, f.modell, f.standort]
      .filter(Boolean)
      .some((t) => t!.toLowerCase().includes(begriff))
  })

  return (
    <>
      <Seitenkopf
        titel="Fahrzeuge"
        unter={`${gefiltert.length} von ${fahrzeuge.data.length}`}
        aktionen={
          istAdmin && (
            <KnopfLink to="/fahrzeuge/neu">
              <Plus className="size-5" /> Fahrzeug
            </KnopfLink>
          )
        }
      />

      <div className="mb-5 flex flex-col gap-3">
        <label className="relative block">
          <span className="sr-only">Suchen</span>
          <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-tinte-2" aria-hidden />
          <input
            type="search"
            placeholder="Kennzeichen, Nummer, Hersteller …"
            value={suche}
            onChange={(e) => setze('q', e.target.value || null)}
            className="min-h-14 w-full rounded-xl border-2 border-linie bg-flaeche pr-4 pl-12 focus:border-signal focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Ampel">
          {AMPELN.map((a) => (
            <Chip key={a} aktiv={ampel === a} onClick={() => setze('ampel', ampel === a ? null : a)}>
              {a === 'rot' ? 'Fällig' : a === 'gelb' ? 'Bald fällig' : 'In Ordnung'}
            </Chip>
          ))}
          <span className="mx-1 w-px bg-linie" aria-hidden />
          {STATUS_LISTE.map((s) => (
            <Chip key={s} aktiv={status === s} onClick={() => setze('status', status === s ? null : s)}>
              {STATUS_LABEL[s]}
            </Chip>
          ))}
        </div>
        <select
          aria-label="Fahrzeugart"
          value={art ?? ''}
          onChange={(e) => setze('art', e.target.value || null)}
          className="min-h-12 w-full rounded-xl border-2 border-linie bg-flaeche px-4 sm:w-64"
        >
          <option value="">Alle Fahrzeugarten</option>
          {ARTEN.map((a) => (
            <option key={a} value={a}>
              {ART_LABEL[a]}
            </option>
          ))}
        </select>
      </div>

      {gefiltert.length === 0 ? (
        <Leer titel="Keine Fahrzeuge">
          {fahrzeuge.data.length === 0 ? 'Lege das erste Fahrzeug an oder importiere eine CSV-Liste.' : 'Filter anpassen.'}
        </Leer>
      ) : (
        <ul className="grid gap-2 lg:grid-cols-2">
          {gefiltert.map((f) => {
            const a = ampeln.get(f.id) ?? 'gruen'
            const n = naechste.get(f.id)
            return (
              <li key={f.id}>
                <Link
                  to={`/fahrzeuge/${f.id}`}
                  className={`group flex min-h-20 items-center gap-3 rounded-xl border border-l-[6px] border-linie bg-flaeche px-4 py-3 transition-colors hover:bg-flaeche-2 ${AMPEL_RAND[a]}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {f.interne_nr && <span className="font-cond text-2xl leading-none font-bold">{f.interne_nr}</span>}
                      {f.kennzeichen && <span className="kennzeichen">{f.kennzeichen}</span>}
                    </div>
                    <p className="mt-1 truncate text-tinte-2">
                      {ART_LABEL[f.art]}
                      {f.hersteller || f.modell ? ` · ${[f.hersteller, f.modell].filter(Boolean).join(' ')}` : ''}
                      {f.kolonne_id && kolonnenName.get(f.kolonne_id) ? ` · ${kolonnenName.get(f.kolonne_id)}` : ''}
                    </p>
                    {n && (
                      <p className="mt-0.5 truncate text-sm">
                        Nächste: <span className="font-medium">{n.pruefart_kurzname}</span> {restText(n.tageRest)}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <AmpelMarke ampel={a} />
                    {f.status !== 'aktiv' && (
                      <span className="font-cond text-sm font-bold text-rot uppercase">{STATUS_LABEL[f.status]}</span>
                    )}
                  </div>
                  <ChevronRight className="size-5 shrink-0 text-tinte-2" aria-hidden />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
