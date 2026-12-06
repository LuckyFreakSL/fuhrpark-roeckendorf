import { Link } from 'react-router'
import { ArrowLeft, ChevronRight, Plus } from 'lucide-react'
import { Hinweis, KnopfLink, Laden, Seitenkopf } from '@/components/ui'
import { intervallText } from '@/features/pruefungen/PruefungenTab'
import { usePruefarten } from '@/lib/api'
import type { Enums } from '@/lib/database.types'
import { ART_LABEL, formatZahl } from '@/lib/labels'

const GRUPPEN: { typ: Enums<'pruef_objekt'>; titel: string; hinweis?: string }[] = [
  { typ: 'fahrzeug', titel: 'Fahrzeuge & Maschinen' },
  { typ: 'geraet', titel: 'Geräte', hinweis: 'Geräteverwaltung folgt in Phase 5.' },
  { typ: 'mitarbeiter', titel: 'Mitarbeiter', hinweis: 'Führerscheinkontrolle & Unterweisungen folgen in Phase 3.' },
]

function bereich(min: number | null, max: number | null, einheit: string): string | null {
  if (min === null && max === null) return null
  if (min !== null && max !== null) return `über ${formatZahl(min)} bis ${formatZahl(max)} ${einheit}`
  return min !== null ? `über ${formatZahl(min)} ${einheit}` : `bis ${formatZahl(max)} ${einheit}`
}

export default function PruefartenSeite() {
  const pruefarten = usePruefarten()
  if (pruefarten.error) return <Hinweis art="fehler">{pruefarten.error.message}</Hinweis>
  if (!pruefarten.data) return <Laden />

  return (
    <>
      <Link to="/admin" className="mb-4 inline-flex min-h-11 items-center gap-1 text-tinte-2 hover:text-tinte">
        <ArrowLeft className="size-5" /> Verwaltung
      </Link>
      <Seitenkopf
        titel="Prüfarten"
        unter="Regeln, für welche Fahrzeuge welche Prüfung gilt. Einzelne Fahrzeuge lassen sich in der Akte anpassen."
        aktionen={
          <KnopfLink to="/admin/pruefarten/neu">
            <Plus className="size-5" /> Prüfart
          </KnopfLink>
        }
      />
      <div className="flex flex-col gap-8">
        {GRUPPEN.map((g) => {
          const liste = pruefarten.data.filter((p) => p.objekt_typ === g.typ)
          if (liste.length === 0) return null
          return (
            <section key={g.typ} aria-labelledby={`gruppe-${g.typ}`}>
              <h2 id={`gruppe-${g.typ}`} className="ueberschrift mb-1 text-2xl">
                {g.titel}
              </h2>
              {g.hinweis && <p className="mb-3 text-sm text-tinte-2">{g.hinweis}</p>}
              <ul className="grid gap-2 lg:grid-cols-2">
                {liste.map((p) => {
                  const regeln = [
                    p.gilt_fuer_arten.length ? p.gilt_fuer_arten.map((a) => ART_LABEL[a]).join(', ') : g.typ === 'fahrzeug' ? 'alle Arten' : null,
                    bereich(p.zgm_min_kg, p.zgm_max_kg, 'kg'),
                    bereich(p.bbh_min_kmh, p.bbh_max_kmh, 'km/h'),
                    g.typ === 'fahrzeug' && !p.auto_zuordnen ? 'nur manuell' : null,
                  ].filter(Boolean)
                  return (
                    <li key={p.id}>
                      <Link
                        to={`/admin/pruefarten/${p.id}`}
                        className={`flex min-h-20 items-center gap-3 rounded-xl border border-linie bg-flaeche px-4 py-3 hover:bg-flaeche-2 ${p.aktiv ? '' : 'opacity-55'}`}
                      >
                        <span className="w-24 shrink-0 font-cond text-lg leading-tight font-bold break-all">{p.kurzname}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">
                            {p.name}
                            {!p.aktiv && <span className="ml-2 text-sm text-tinte-2">(inaktiv)</span>}
                          </span>
                          <span className="block text-sm text-tinte-2">{intervallText(p, {})}</span>
                          {regeln.length > 0 && <span className="block truncate text-sm text-tinte-2">{regeln.join(' · ')}</span>}
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-tinte-2" aria-hidden />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </>
  )
}
