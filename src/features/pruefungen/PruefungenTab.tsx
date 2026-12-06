import { useState } from 'react'
import { CalendarClock, CheckCheck, FileText, SlidersHorizontal } from 'lucide-react'
import type { IntervallOverride } from '@shared/fristen/berechnung.ts'
import { formatDatum, heuteBerlin } from '@shared/fristen/datum.ts'
import { AMPEL_RAND, AmpelMarke, Hinweis, Knopf, Laden, Leer } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthProvider'
import { geltendePruefarten, mitAmpel, restText, type GeltendePruefart } from '@/features/fristen/fristen'
import { faelligText } from '@/features/fristen/FristListe'
import { usePruefarten, usePruefungenFahrzeug, useZuordnungen } from '@/lib/api'
import type { Tables } from '@/lib/database.types'
import { ERGEBNIS_LABEL } from '@/lib/labels'
import { ErledigenDialog } from './ErledigenDialog'
import { FristDialog } from './FristDialog'
import { ZuordnungDialog } from './ZuordnungDialog'
import { oeffneNachweis } from './nachweis'

type Fahrzeug = Tables<'fahrzeuge'>
type Pruefart = Tables<'pruefarten'>
type Pruefung = Tables<'pruefungen'>

type DialogZustand =
  | { typ: 'erledigen'; pruefart: Pruefart; pruefung: Pruefung; override: IntervallOverride }
  | { typ: 'frist'; pruefart: Pruefart; pruefung: Pruefung | null; override: IntervallOverride }
  | { typ: 'zuordnung'; pruefart: Pruefart }

export function intervallText(p: Pruefart, o: IntervallOverride): string {
  const monate = o.intervall_monate ?? p.intervall_monate
  const tage = o.intervall_tage ?? p.intervall_tage
  const km = o.intervall_km ?? p.intervall_km
  const bh = o.intervall_bh ?? p.intervall_bh
  const teile = [
    monate ? `${monate} Monate` : tage ? `${tage} Tage` : null,
    km ? `${km.toLocaleString('de-DE')} km` : null,
    bh ? `${bh.toLocaleString('de-DE')} Bh` : null,
  ].filter(Boolean)
  return teile.length ? `alle ${teile.join(' / ')}${p.monatsende ? ' · zum Monatsende' : ''}` : 'nach Ablaufdatum'
}

export function PruefungenTab({ fahrzeug }: { fahrzeug: Fahrzeug }) {
  const { istAdmin } = useAuth()
  const pruefarten = usePruefarten()
  const zuordnungen = useZuordnungen()
  const pruefungen = usePruefungenFahrzeug(fahrzeug.id)
  const [dialog, setDialog] = useState<DialogZustand | null>(null)
  const [nachweisFehler, setNachweisFehler] = useState<string | null>(null)

  const fehler = pruefarten.error ?? zuordnungen.error ?? pruefungen.error
  if (fehler) return <Hinweis art="fehler">{fehler.message}</Hinweis>
  if (!pruefarten.data || !zuordnungen.data || !pruefungen.data) return <Laden />

  const heute = heuteBerlin()
  const offen = pruefungen.data.filter((p) => !p.erledigt_am)
  const erledigt = pruefungen.data.filter((p) => p.erledigt_am)
  const geltend = geltendePruefarten(fahrzeug, pruefarten.data, zuordnungen.data)
  // Offene Fristen einer Prüfart, die nicht (mehr) automatisch gilt, trotzdem zeigen
  const verwaist: GeltendePruefart<Pruefart>[] = offen
    .filter((p) => !geltend.some((g) => g.pruefart.id === p.pruefart_id))
    .flatMap((p) => {
      const art = pruefarten.data.find((a) => a.id === p.pruefart_id)
      return art ? [{ pruefart: art, quelle: 'manuell' as const, override: {} }] : []
    })
  const zeilen = [...geltend, ...verwaist]
  const nichtZugeordnet = pruefarten.data.filter(
    (p) => p.aktiv && p.objekt_typ === 'fahrzeug' && !zeilen.some((z) => z.pruefart.id === p.id),
  )
  const artName = (id: string) => pruefarten.data.find((p) => p.id === id)?.name ?? 'Prüfung'

  return (
    <div className="flex flex-col gap-8">
      <section aria-label="Aktuelle Fristen" className="flex flex-col gap-3">
        {zeilen.length === 0 && (
          <Leer titel="Keine Prüfarten">Für diese Fahrzeugart ist keine Prüfart hinterlegt. Unten manuell zuordnen.</Leer>
        )}
        {zeilen.map(({ pruefart, quelle, override }) => {
          const frist = offen.find((p) => p.pruefart_id === pruefart.id) ?? null
          const bewertet = frist
            ? mitAmpel(
                {
                  ...frist,
                  pruefung_id: frist.id,
                  km_stand: fahrzeug.km_stand,
                  bh_stand: fahrzeug.bh_stand,
                  vorlauf_km: pruefart.vorlauf_km,
                  vorlauf_bh: pruefart.vorlauf_bh,
                },
                heute,
              )
            : null
          return (
            <article
              key={pruefart.id}
              className={`rounded-2xl border border-l-[6px] border-linie bg-flaeche p-4 ${bewertet ? AMPEL_RAND[bewertet.ampel] : 'border-l-linie'}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold">{pruefart.name}</h3>
                  <p className="text-sm text-tinte-2">
                    {intervallText(pruefart, override)}
                    {quelle === 'manuell' && ' · manuell zugeordnet'}
                    {Object.values(override).some((v) => v) && ' · Intervall angepasst'}
                  </p>
                </div>
                {bewertet && <AmpelMarke ampel={bewertet.ampel} />}
              </div>

              {frist && bewertet ? (
                <p className="mt-3 font-cond text-2xl font-bold">
                  {faelligText(frist)}
                  <span className="ml-2 font-sans text-base font-normal text-tinte-2">
                    {restText(bewertet.tageRest)}
                    {frist.faellig_quelle === 'manuell' && ' · laut Prüfbericht'}
                    {frist.faellig_quelle === 'import' && ' · importiert'}
                  </span>
                </p>
              ) : (
                <p className="mt-3 font-medium text-rot">Kein Termin hinterlegt</p>
              )}

              {istAdmin && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {frist ? (
                    <>
                      <Knopf icon={<CheckCheck className="size-5" />} onClick={() => setDialog({ typ: 'erledigen', pruefart, pruefung: frist, override })}>
                        Erledigt
                      </Knopf>
                      <Knopf variante="flach" icon={<CalendarClock className="size-5" />} onClick={() => setDialog({ typ: 'frist', pruefart, pruefung: frist, override })}>
                        Fälligkeit
                      </Knopf>
                    </>
                  ) : (
                    <Knopf icon={<CalendarClock className="size-5" />} onClick={() => setDialog({ typ: 'frist', pruefart, pruefung: null, override })}>
                      Termin eintragen
                    </Knopf>
                  )}
                  <Knopf variante="leise" icon={<SlidersHorizontal className="size-5" />} onClick={() => setDialog({ typ: 'zuordnung', pruefart })}>
                    Einstellungen
                  </Knopf>
                </div>
              )}
            </article>
          )
        })}

        {istAdmin && nichtZugeordnet.length > 0 && (
          <label className="flex flex-col gap-1.5">
            <span className="kleinlabel">Weitere Prüfart zuordnen</span>
            <select
              value=""
              onChange={(e) => {
                const art = nichtZugeordnet.find((p) => p.id === e.target.value)
                if (art) setDialog({ typ: 'zuordnung', pruefart: art })
              }}
              className="min-h-14 rounded-xl border-2 border-dashed border-linie bg-flaeche px-4"
            >
              <option value="">Prüfart wählen …</option>
              {nichtZugeordnet.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </section>

      <section aria-labelledby="historie">
        <h2 id="historie" className="ueberschrift mb-3 text-2xl">
          Erledigte Prüfungen
        </h2>
        {nachweisFehler && <Hinweis art="fehler">{nachweisFehler}</Hinweis>}
        {erledigt.length === 0 ? (
          <p className="text-tinte-2">Noch keine Prüfung erfasst.</p>
        ) : (
          <ul className="divide-y divide-linie rounded-2xl border border-linie bg-flaeche">
            {erledigt.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{artName(p.pruefart_id)}</p>
                  <p className="text-sm text-tinte-2">
                    {formatDatum(p.erledigt_am!)}
                    {p.pruefer && ` · ${p.pruefer}`}
                    {p.ergebnis && ` · ${ERGEBNIS_LABEL[p.ergebnis]}`}
                  </p>
                  {p.maengel && <p className="mt-1 text-sm">Mängel: {p.maengel}</p>}
                </div>
                {p.dokument_pfad && (
                  <Knopf
                    variante="flach"
                    icon={<FileText className="size-5" />}
                    onClick={() => oeffneNachweis(p.dokument_pfad!).catch((e: Error) => setNachweisFehler(e.message))}
                  >
                    Nachweis
                  </Knopf>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {dialog?.typ === 'erledigen' && (
        <ErledigenDialog fahrzeug={fahrzeug} {...dialog} onSchliessen={() => setDialog(null)} />
      )}
      {dialog?.typ === 'frist' && <FristDialog fahrzeug={fahrzeug} {...dialog} onSchliessen={() => setDialog(null)} />}
      {dialog?.typ === 'zuordnung' && (
        <ZuordnungDialog
          fahrzeug={fahrzeug}
          pruefart={dialog.pruefart}
          zuordnung={zuordnungen.data.find((z) => z.fahrzeug_id === fahrzeug.id && z.pruefart_id === dialog.pruefart.id) ?? null}
          onSchliessen={() => setDialog(null)}
        />
      )}
    </div>
  )
}
