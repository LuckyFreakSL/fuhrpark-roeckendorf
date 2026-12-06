import { useMemo, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Pencil } from 'lucide-react'
import { formatDatum } from '@shared/fristen/datum.ts'
import { AmpelMarke, Hinweis, KnopfLink, Laden, Seitenkopf } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthProvider'
import { ampelJeFahrzeug } from '@/features/fristen/fristen'
import { PruefungenTab } from '@/features/pruefungen/PruefungenTab'
import { SCHLUESSEL, useFahrzeug, useKolonnen, useMitarbeiterListe, useOffeneFristen } from '@/lib/api'
import type { Tables } from '@/lib/database.types'
import { ART_LABEL, STATUS_LABEL, formatZahl, personName } from '@/lib/labels'
import { fehlertext, supabase } from '@/lib/supabase'

const TABS = [
  { id: 'pruefungen', text: 'Prüfungen' },
  { id: 'stammdaten', text: 'Stammdaten' },
  { id: 'ausstattung', text: 'Ausstattung', phase: 5 },
  { id: 'uebergaben', text: 'Übergaben', phase: 5 },
  { id: 'schaeden', text: 'Schäden', phase: 4 },
  { id: 'historie', text: 'Historie', phase: 4 },
] as const

export function FahrzeugAkte() {
  const { id = '' } = useParams()
  const { istAdmin } = useAuth()
  const fahrzeug = useFahrzeug(id)
  const fristen = useOffeneFristen()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') ?? 'pruefungen'

  const ampel = useMemo(() => ampelJeFahrzeug(fristen.data ?? []).get(id) ?? 'gruen', [fristen.data, id])

  if (fahrzeug.isPending) return <Laden />
  if (fahrzeug.error) return <Hinweis art="fehler">{fahrzeug.error.message}</Hinweis>
  const f = fahrzeug.data

  return (
    <>
      <Link to="/fahrzeuge" className="mb-4 inline-flex min-h-11 items-center gap-1 text-tinte-2 hover:text-tinte">
        <ArrowLeft className="size-5" /> Alle Fahrzeuge
      </Link>
      <Seitenkopf
        titel={f.interne_nr ?? f.kennzeichen ?? 'Fahrzeug'}
        unter={
          <span className="flex flex-wrap items-center gap-2">
            {f.kennzeichen && <span className="kennzeichen text-lg">{f.kennzeichen}</span>}
            <span>{ART_LABEL[f.art]}</span>
            {(f.hersteller || f.modell) && <span>· {[f.hersteller, f.modell].filter(Boolean).join(' ')}</span>}
            <AmpelMarke ampel={ampel} />
            {f.status !== 'aktiv' && (
              <span className="rounded-full bg-rot px-2.5 py-0.5 font-cond text-sm font-bold text-white uppercase">
                {STATUS_LABEL[f.status]}
              </span>
            )}
          </span>
        }
        aktionen={
          istAdmin && (
            <KnopfLink to={`/fahrzeuge/${f.id}/bearbeiten`} variante="flach">
              <Pencil className="size-5" /> Bearbeiten
            </KnopfLink>
          )
        }
      />
      {f.status === 'gesperrt' && f.gesperrt_grund && <Hinweis art="fehler">Gesperrt: {f.gesperrt_grund}</Hinweis>}

      <div role="tablist" aria-label="Fahrzeugakte" className="-mx-4 mt-4 mb-6 flex gap-1 overflow-x-auto border-b border-linie px-4">
        {TABS.map((t) => {
          const aktiv = tab === t.id
          const gesperrt = 'phase' in t
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={aktiv}
              disabled={gesperrt}
              title={gesperrt ? `Folgt in Phase ${t.phase}` : undefined}
              onClick={() => setParams({ tab: t.id }, { replace: true })}
              className={`relative min-h-14 shrink-0 px-4 font-cond text-lg font-bold tracking-wide uppercase transition-colors disabled:opacity-35 ${
                aktiv ? 'text-tinte' : 'text-tinte-2 hover:text-tinte'
              }`}
            >
              {t.text}
              {aktiv && <span className="absolute inset-x-2 -bottom-px h-1 rounded-t bg-signal" aria-hidden />}
            </button>
          )
        })}
      </div>

      {tab === 'stammdaten' ? <Stammdaten fahrzeug={f} /> : <PruefungenTab fahrzeug={f} />}
    </>
  )
}

function Stammdaten({ fahrzeug: f }: { fahrzeug: Tables<'fahrzeuge'> }) {
  const { istLeitung } = useAuth()
  const kolonnen = useKolonnen()
  const mitarbeiter = useMitarbeiterListe(istLeitung)
  const stammfahrer = mitarbeiter.data?.find((m) => m.id === f.stammfahrer_id)

  const felder: [string, ReactNode][] = [
    ['Interne Nr.', f.interne_nr],
    ['Kennzeichen', f.kennzeichen],
    ['Art', ART_LABEL[f.art]],
    ['Hersteller / Modell', [f.hersteller, f.modell].filter(Boolean).join(' ')],
    ['FIN', f.fin],
    ['Erstzulassung', f.erstzulassung && formatDatum(f.erstzulassung)],
    ['zGM', f.zgm_kg && `${formatZahl(f.zgm_kg)} kg`],
    ['bbH', f.bbh_kmh && `${f.bbh_kmh} km/h`],
    ['Führerscheinklasse', f.fs_klasse],
    ['Status', STATUS_LABEL[f.status]],
    ['Standort', f.standort],
    ['Stammfahrer', f.stammfahrer_id ? personName(stammfahrer) : null],
    ['km-Stand', f.km_stand !== null && `${formatZahl(f.km_stand)} km`],
    ['Betriebsstunden', f.bh_stand !== null && `${formatZahl(f.bh_stand)} Bh`],
    ['Versicherung', f.versicherung],
    ['Tankkarte', f.tankkarte],
    ['Schlüssel', f.schluessel_info],
  ]

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <dl className="grid gap-x-6 gap-y-4 rounded-2xl border border-linie bg-flaeche p-5 sm:grid-cols-2">
        {felder.map(([titel, wert]) => (
          <div key={titel}>
            <dt className="kleinlabel">{titel}</dt>
            <dd className="mt-0.5 text-lg">{wert || <span className="text-tinte-2">–</span>}</dd>
          </div>
        ))}
        {f.notizen && (
          <div className="sm:col-span-2">
            <dt className="kleinlabel">Notizen</dt>
            <dd className="mt-0.5 whitespace-pre-line">{f.notizen}</dd>
          </div>
        )}
      </dl>
      {istLeitung && <KolonneWahl fahrzeug={f} kolonnen={kolonnen.data ?? []} />}
    </div>
  )
}

/** Kolonnen wechseln häufig – Admin und Kolonnenführer dürfen umhängen. */
function KolonneWahl({ fahrzeug, kolonnen }: { fahrzeug: Tables<'fahrzeuge'>; kolonnen: Tables<'kolonnen'>[] }) {
  const queryClient = useQueryClient()
  const aendern = useMutation({
    mutationFn: async (kolonneId: string | null) => {
      const { error } = await supabase.rpc('fahrzeug_kolonne_setzen', { p_fahrzeug_id: fahrzeug.id, p_kolonne_id: kolonneId })
      if (error) throw new Error(fehlertext(error))
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SCHLUESSEL.fahrzeuge }),
  })

  return (
    <div className="flex flex-col gap-2 self-start rounded-2xl border border-linie bg-flaeche p-5">
      <label htmlFor="kolonne" className="kleinlabel">
        Aktuelle Kolonne
      </label>
      <select
        id="kolonne"
        value={fahrzeug.kolonne_id ?? ''}
        disabled={aendern.isPending}
        onChange={(e) => aendern.mutate(e.target.value || null)}
        className="min-h-14 rounded-xl border-2 border-linie bg-flaeche px-4"
      >
        <option value="">– keine –</option>
        {kolonnen
          .filter((k) => k.aktiv || k.id === fahrzeug.kolonne_id)
          .map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
      </select>
      {aendern.error && <Hinweis art="fehler">{aendern.error.message}</Hinweis>}
      <p className="text-sm text-tinte-2">Erinnerungen gehen an den Kolonnenführer dieser Kolonne.</p>
    </div>
  )
}
