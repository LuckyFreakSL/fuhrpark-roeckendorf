import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowLeft, KeyRound, Pencil, Plus, Search } from 'lucide-react'
import { Chip, Hinweis, Knopf, KnopfLink, Laden, Leer, Seitenkopf } from '@/components/ui'
import { useKolonnen, useMitarbeiterListe } from '@/lib/api'
import type { Tables } from '@/lib/database.types'
import { ROLLE_LABEL } from '@/lib/labels'
import { MitarbeiterDialog } from './MitarbeiterDialog'
import { ZUGANG_LABEL, ZugangDialog } from './ZugangDialog'

type Mitarbeiter = Tables<'mitarbeiter'>
type Dialogzustand = { typ: 'bearbeiten'; mitarbeiter: Mitarbeiter | null } | { typ: 'zugang'; mitarbeiter: Mitarbeiter }

export default function MitarbeiterSeite() {
  const mitarbeiter = useMitarbeiterListe()
  const kolonnen = useKolonnen()
  const [params, setParams] = useSearchParams()
  const [dialog, setDialog] = useState<Dialogzustand | null>(null)
  const suche = params.get('q') ?? ''
  const auchInaktive = params.get('inaktive') === '1'

  const setze = (schluessel: string, wert: string | null) => {
    const neu = new URLSearchParams(params)
    if (wert) neu.set(schluessel, wert)
    else neu.delete(schluessel)
    setParams(neu, { replace: true })
  }

  const kolonnenName = useMemo(() => new Map((kolonnen.data ?? []).map((k) => [k.id, k.name])), [kolonnen.data])

  if (mitarbeiter.error) return <Hinweis art="fehler">{mitarbeiter.error.message}</Hinweis>
  if (!mitarbeiter.data) return <Laden />

  const begriff = suche.trim().toLowerCase()
  const liste = mitarbeiter.data.filter(
    (m) =>
      (auchInaktive || m.aktiv) &&
      (!begriff || [m.vorname, m.nachname, m.personalnummer, m.email].some((t) => t?.toLowerCase().includes(begriff))),
  )
  // Dialog-Daten aktuell halten (nach Speichern neu geladen)
  const aktuell = (m: Mitarbeiter | null) => (m ? (mitarbeiter.data.find((x) => x.id === m.id) ?? m) : null)

  return (
    <>
      <Link to="/admin" className="mb-4 inline-flex min-h-11 items-center gap-1 text-tinte-2 hover:text-tinte">
        <ArrowLeft className="size-5" /> Verwaltung
      </Link>
      <Seitenkopf
        titel="Mitarbeiter"
        unter={`${liste.length} angezeigt`}
        aktionen={
          <>
            <KnopfLink to="/admin/import?typ=mitarbeiter" variante="flach">
              CSV-Import
            </KnopfLink>
            <Knopf icon={<Plus className="size-5" />} onClick={() => setDialog({ typ: 'bearbeiten', mitarbeiter: null })}>
              Mitarbeiter
            </Knopf>
          </>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Suchen</span>
          <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-tinte-2" aria-hidden />
          <input
            type="search"
            placeholder="Name, Personalnummer, E-Mail …"
            value={suche}
            onChange={(e) => setze('q', e.target.value || null)}
            className="min-h-14 w-full rounded-xl border-2 border-linie bg-flaeche pr-4 pl-12 focus:border-signal focus:outline-none"
          />
        </label>
        <Chip aktiv={auchInaktive} onClick={() => setze('inaktive', auchInaktive ? null : '1')}>
          Auch inaktive
        </Chip>
      </div>

      {liste.length === 0 ? (
        <Leer titel="Keine Mitarbeiter">Lege Mitarbeiter einzeln an oder importiere eine CSV-Liste.</Leer>
      ) : (
        <ul className="grid gap-2 lg:grid-cols-2">
          {liste.map((m) => (
            <li key={m.id} className={`flex flex-wrap items-center gap-3 rounded-xl border border-linie bg-flaeche px-4 py-3 ${m.aktiv ? '' : 'opacity-55'}`}>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-semibold">
                  {m.nachname}, {m.vorname}
                  {m.personalnummer && <span className="ml-2 font-cond text-base text-tinte-2">#{m.personalnummer}</span>}
                </p>
                <p className="truncate text-sm text-tinte-2">
                  {ROLLE_LABEL[m.rolle]}
                  {m.ist_geschaeftsfuehrung && ' · GF'}
                  {m.kolonne_id && kolonnenName.get(m.kolonne_id) && ` · ${kolonnenName.get(m.kolonne_id)}`}
                  {!m.aktiv && ' · inaktiv'}
                </p>
                <p className={`text-sm ${m.zugang === 'keiner' ? 'text-rot' : 'text-tinte-2'}`}>{ZUGANG_LABEL[m.zugang]}</p>
              </div>
              <div className="flex gap-2">
                <Knopf variante="leise" aria-label="Bearbeiten" icon={<Pencil className="size-5" />} onClick={() => setDialog({ typ: 'bearbeiten', mitarbeiter: m })} />
                <Knopf variante="flach" icon={<KeyRound className="size-5" />} onClick={() => setDialog({ typ: 'zugang', mitarbeiter: m })}>
                  Zugang
                </Knopf>
              </div>
            </li>
          ))}
        </ul>
      )}

      {dialog?.typ === 'bearbeiten' && (
        <MitarbeiterDialog mitarbeiter={aktuell(dialog.mitarbeiter)} kolonnen={kolonnen.data ?? []} onSchliessen={() => setDialog(null)} />
      )}
      {dialog?.typ === 'zugang' && <ZugangDialog mitarbeiter={aktuell(dialog.mitarbeiter)!} onSchliessen={() => setDialog(null)} />}
    </>
  )
}
