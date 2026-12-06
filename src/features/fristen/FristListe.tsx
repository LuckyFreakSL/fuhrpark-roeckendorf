import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { formatDatum } from '@shared/fristen/datum.ts'
import type { Views } from '@/lib/database.types'
import { formatZahl } from '@/lib/labels'
import { AMPEL_RAND, AmpelMarke } from '@/components/ui'
import { restText, type MitAmpel } from './fristen'

export type OffeneFrist = MitAmpel<Views<'v_offene_fristen'>>

export function faelligText(f: Pick<OffeneFrist, 'faellig_am' | 'faellig_km' | 'faellig_bh'>): string {
  const teile = [
    f.faellig_am ? formatDatum(f.faellig_am) : null,
    f.faellig_km !== null ? `${formatZahl(f.faellig_km)} km` : null,
    f.faellig_bh !== null ? `${formatZahl(f.faellig_bh)} Bh` : null,
  ].filter(Boolean)
  return teile.join(' / ')
}

/** Kompakte Liste offener Fristen, jede Zeile führt zur Fahrzeugakte. */
export function FristListe({ fristen }: { fristen: readonly OffeneFrist[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {fristen.map((f) => (
        <li key={f.pruefung_id}>
          <Link
            to={`/fahrzeuge/${f.fahrzeug_id}`}
            className={`group flex min-h-16 items-center gap-3 rounded-xl border border-l-[6px] border-linie bg-flaeche px-4 py-3 transition-colors hover:bg-flaeche-2 ${AMPEL_RAND[f.ampel]}`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {f.kennzeichen ? <span className="kennzeichen">{f.kennzeichen}</span> : null}
                {f.interne_nr && <span className="font-cond text-lg font-bold">{f.interne_nr}</span>}
              </div>
              <p className="mt-1 truncate font-medium">{f.pruefart_name}</p>
              <p className="text-sm text-tinte-2">
                {faelligText(f)} · {restText(f.tageRest)}
              </p>
            </div>
            <AmpelMarke ampel={f.ampel} />
            <ChevronRight className="size-5 shrink-0 text-tinte-2 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  )
}
