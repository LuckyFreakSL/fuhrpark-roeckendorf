import { useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Download, FileUp } from 'lucide-react'
import { Auswahl, Hinweis, Knopf, Laden, Seitenkopf } from '@/components/ui'
import { geltendePruefarten } from '@/features/fristen/fristen'
import { FRISTEN_ABHAENGIG, SCHLUESSEL, useFahrzeuge, useKolonnen, useMitarbeiterListe, usePruefarten } from '@/lib/api'
import type { Tables } from '@/lib/database.types'
import { ART_LABEL, fahrzeugName, personName } from '@/lib/labels'
import { fehlertext, supabase } from '@/lib/supabase'
import {
  FAHRZEUG_ZIELE,
  MITARBEITER_ZIELE,
  belegteSpalten,
  dekodiere,
  fahrzeugeVorbereiten,
  findeFristSpalten,
  leseCsv,
  mitarbeiterVorbereiten,
  ordneZu,
  waehleKurzname,
  type CsvTabelle,
  type FahrzeugImportZeile,
  type MitarbeiterImportZeile,
  type Spaltenzuordnung,
  type ZielFeld,
} from './csv'

const MAX_BYTES = 2 * 1024 * 1024
const VORSCHAU = 200
type Typ = 'fahrzeuge' | 'mitarbeiter'

interface Ergebnis {
  erfolgreich: number
  meldungen: string[]
}

export default function ImportSeite() {
  const [params, setParams] = useSearchParams()
  const typ: Typ = params.get('typ') === 'mitarbeiter' ? 'mitarbeiter' : 'fahrzeuge'
  const [tabelle, setTabelle] = useState<CsvTabelle | null>(null)
  const [dateiFehler, setDateiFehler] = useState<string | null>(null)

  const waehleTyp = (neu: Typ) => {
    setTabelle(null)
    setParams({ typ: neu }, { replace: true })
  }

  const leseDatei = async (datei: File | undefined) => {
    setDateiFehler(null)
    setTabelle(null)
    if (!datei) return
    if (datei.size > MAX_BYTES) {
      setDateiFehler('Die Datei ist größer als 2 MB.')
      return
    }
    try {
      setTabelle(leseCsv(dekodiere(await datei.arrayBuffer())))
    } catch (e) {
      setDateiFehler(e instanceof Error ? e.message : 'Die Datei konnte nicht gelesen werden.')
    }
  }

  return (
    <>
      <Link to="/admin" className="mb-4 inline-flex min-h-11 items-center gap-1 text-tinte-2 hover:text-tinte">
        <ArrowLeft className="size-5" /> Verwaltung
      </Link>
      <Seitenkopf titel="Import" unter="Excel-Liste als CSV speichern (Datei → Speichern unter → CSV UTF-8) und hier hochladen." />

      <div role="tablist" aria-label="Was importieren?" className="mb-6 flex gap-2">
        {(['fahrzeuge', 'mitarbeiter'] as const).map((t) => (
          <Knopf key={t} role="tab" aria-selected={typ === t} variante={typ === t ? 'signal' : 'flach'} onClick={() => waehleTyp(t)}>
            {t === 'fahrzeuge' ? 'Fahrzeuge' : 'Mitarbeiter'}
          </Knopf>
        ))}
      </div>

      <section className="mb-8 flex flex-col gap-3 rounded-2xl border-2 border-dashed border-linie bg-flaeche p-5">
        <label className="flex cursor-pointer flex-col gap-2">
          <span className="flex items-center gap-2 font-semibold">
            <FileUp className="size-5" /> CSV-Datei wählen
          </span>
          <input
            key={typ}
            type="file"
            accept=".csv,text/csv,text/plain"
            onChange={(e) => leseDatei(e.target.files?.[0])}
            className="min-h-14 rounded-xl border-2 border-linie bg-flaeche-2 px-4 py-3"
          />
        </label>
        <a
          href={`${import.meta.env.BASE_URL}vorlagen/${typ}.csv`}
          download
          className="inline-flex min-h-11 items-center gap-2 self-start text-tinte-2 underline hover:text-tinte"
        >
          <Download className="size-4" /> Vorlage {typ === 'fahrzeuge' ? 'Fahrzeuge' : 'Mitarbeiter'} herunterladen
        </a>
        {typ === 'fahrzeuge' && (
          <p className="text-sm text-tinte-2">
            Fälligkeiten: je Prüfart eine Spalte mit dem Kurznamen als Überschrift (z. B. HU, SP, UVV, TACHO). Datum als 31.05.2027 oder
            Plakette 05/2027.
          </p>
        )}
        {dateiFehler && <Hinweis art="fehler">{dateiFehler}</Hinweis>}
      </section>

      {tabelle &&
        (typ === 'fahrzeuge' ? (
          <FahrzeugImport key={`f-${tabelle.kopf.join()}`} tabelle={tabelle} />
        ) : (
          <MitarbeiterImport key={`m-${tabelle.kopf.join()}`} tabelle={tabelle} />
        ))}
    </>
  )
}

// ---------------------------------------------------------------------------
// Gemeinsame Bausteine
// ---------------------------------------------------------------------------
function Zuordnungstabelle<F extends string>({
  kopf,
  ziele,
  zuordnung,
  onAendern,
}: {
  kopf: string[]
  ziele: readonly ZielFeld<F>[]
  zuordnung: Spaltenzuordnung<F>
  onAendern: (z: Spaltenzuordnung<F>) => void
}) {
  return (
    <details className="rounded-2xl border border-linie bg-flaeche p-5" open={Object.keys(zuordnung).length < 3}>
      <summary className="min-h-11 cursor-pointer font-semibold">
        Spalten zuordnen ({Object.keys(zuordnung).length} von {ziele.length} erkannt)
      </summary>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ziele.map((ziel) => (
          <Auswahl
            key={ziel.feld}
            label={ziel.titel}
            value={zuordnung[ziel.feld] ?? ''}
            onChange={(e) => {
              const ohne = Object.fromEntries(Object.entries(zuordnung).filter(([feld]) => feld !== ziel.feld)) as Spaltenzuordnung<F>
              onAendern(e.target.value === '' ? ohne : ({ ...ohne, [ziel.feld]: Number(e.target.value) } as Spaltenzuordnung<F>))
            }}
          >
            <option value="">– nicht importieren –</option>
            {kopf.map((titel, i) => (
              <option key={i} value={i}>
                {titel || `Spalte ${i + 1}`}
              </option>
            ))}
          </Auswahl>
        ))}
      </div>
    </details>
  )
}

function Vorschau<Z extends { zeile: number; daten: unknown; fehler: string[]; hinweise: string[] }>({
  zeilen,
  beschreibe,
}: {
  zeilen: Z[]
  beschreibe: (z: Z) => ReactNode
}) {
  const gueltig = zeilen.filter((z) => z.daten).length
  return (
    <section aria-labelledby="vorschau" className="flex flex-col gap-3">
      <h2 id="vorschau" className="ueberschrift text-2xl">
        Vorschau: {gueltig} von {zeilen.length} übernehmbar
      </h2>
      <ul className="divide-y divide-linie overflow-hidden rounded-2xl border border-linie bg-flaeche">
        {zeilen.slice(0, VORSCHAU).map((z) => (
          <li key={z.zeile} className={`flex gap-3 px-4 py-3 ${z.daten ? '' : 'bg-rot-hell'}`}>
            <span className="w-12 shrink-0 font-cond text-tinte-2">Z. {z.zeile}</span>
            <div className="min-w-0 flex-1">
              {beschreibe(z)}
              {z.fehler.map((f) => (
                <p key={f} className="text-sm font-medium text-rot">
                  {f}
                </p>
              ))}
              {z.hinweise.map((h) => (
                <p key={h} className="text-sm text-tinte-2">
                  {h}
                </p>
              ))}
            </div>
          </li>
        ))}
      </ul>
      {zeilen.length > VORSCHAU && <p className="text-sm text-tinte-2">… und {zeilen.length - VORSCHAU} weitere Zeilen.</p>}
    </section>
  )
}

function ErgebnisAnzeige({ ergebnis, was }: { ergebnis: Ergebnis; was: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Hinweis art={ergebnis.meldungen.length ? 'info' : 'erfolg'}>
        {ergebnis.erfolgreich} {was} importiert.
      </Hinweis>
      {ergebnis.meldungen.map((m) => (
        <p key={m} className="text-sm">
          {m}
        </p>
      ))}
    </div>
  )
}

function useImportLauf() {
  const [laeuft, setLaeuft] = useState(false)
  const [fortschritt, setFortschritt] = useState(0)
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null)
  const starte = async (schritte: (() => Promise<string[]>)[], vorher?: () => Promise<string[]>) => {
    setLaeuft(true)
    setErgebnis(null)
    const meldungen: string[] = vorher ? await vorher() : []
    let erfolgreich = 0
    for (const [i, schritt] of schritte.entries()) {
      try {
        meldungen.push(...(await schritt()))
        erfolgreich += 1
      } catch (e) {
        meldungen.push(e instanceof Error ? e.message : String(e))
      }
      setFortschritt(i + 1)
    }
    setErgebnis({ erfolgreich, meldungen })
    setLaeuft(false)
  }
  return { laeuft, fortschritt, ergebnis, starte }
}

// ---------------------------------------------------------------------------
// Fahrzeuge
// ---------------------------------------------------------------------------
function FahrzeugImport({ tabelle }: { tabelle: CsvTabelle }) {
  const queryClient = useQueryClient()
  const pruefarten = usePruefarten()
  const vorhandene = useFahrzeuge()
  const [zuordnung, setZuordnung] = useState(() => ordneZu(tabelle.kopf, FAHRZEUG_ZIELE))
  const lauf = useImportLauf()

  const fahrzeugArten = useMemo(() => (pruefarten.data ?? []).filter((p) => p.aktiv && p.objekt_typ === 'fahrzeug'), [pruefarten.data])
  const kurznamen = useMemo(() => fahrzeugArten.map((p) => p.kurzname), [fahrzeugArten])
  const fristSpalten = useMemo(() => findeFristSpalten(tabelle.kopf, belegteSpalten(zuordnung), kurznamen), [tabelle, zuordnung, kurznamen])

  const zeilen = useMemo((): FahrzeugImportZeile[] => {
    const bekannt = new Set((vorhandene.data ?? []).flatMap((f) => [f.interne_nr?.toUpperCase(), f.kennzeichen]).filter(Boolean))
    return fahrzeugeVorbereiten(tabelle, zuordnung, fristSpalten).map((z) => {
      const vorhanden = z.daten && [z.daten.interne_nr?.toUpperCase(), z.daten.kennzeichen].find((k) => k && bekannt.has(k))
      return vorhanden ? { ...z, daten: null, fehler: [...z.fehler, `„${vorhanden}“ ist bereits angelegt`] } : z
    })
  }, [tabelle, zuordnung, fristSpalten, vorhandene.data])

  if (pruefarten.error) return <Hinweis art="fehler">{pruefarten.error.message}</Hinweis>
  if (!pruefarten.data || !vorhandene.data) return <Laden />

  const gueltig = zeilen.filter((z): z is FahrzeugImportZeile & { daten: NonNullable<FahrzeugImportZeile['daten']> } => !!z.daten)

  const importiere = (z: (typeof gueltig)[number]) => async (): Promise<string[]> => {
    const name = fahrzeugName({ interne_nr: z.daten.interne_nr ?? null, kennzeichen: z.daten.kennzeichen ?? null })
    const { data, error } = await supabase.from('fahrzeuge').insert(z.daten).select('id').single()
    if (error) throw new Error(`Z. ${z.zeile} (${name}): ${fehlertext(error)}`)
    const fahrzeug = { id: data.id, art: z.daten.art, zgm_kg: z.daten.zgm_kg ?? null, bbh_kmh: z.daten.bbh_kmh ?? null }
    const geltend = geltendePruefarten(fahrzeug, fahrzeugArten, []).map((g) => g.pruefart.kurzname)
    const meldungen: string[] = []
    const neueFristen: { fahrzeug_id: string; pruefart_id: string; faellig_am: string; faellig_quelle: 'import' }[] = []
    const manuell: { fahrzeug_id: string; pruefart_id: string; aktiv: boolean }[] = []
    for (const frist of z.fristen) {
      const kurz = waehleKurzname(frist.schluessel, geltend, kurznamen)
      const art = fahrzeugArten.find((p) => p.kurzname === kurz)
      if (!art) {
        meldungen.push(`Z. ${z.zeile} (${name}): ${frist.schluessel} passt zu keiner Prüfart für ${ART_LABEL[z.daten.art]} – übersprungen`)
        continue
      }
      if (!geltend.includes(art.kurzname)) manuell.push({ fahrzeug_id: data.id, pruefart_id: art.id, aktiv: true })
      neueFristen.push({ fahrzeug_id: data.id, pruefart_id: art.id, faellig_am: frist.iso, faellig_quelle: 'import' })
    }
    if (manuell.length) {
      const r = await supabase.from('fahrzeug_pruefarten').insert(manuell)
      if (r.error) meldungen.push(`Z. ${z.zeile} (${name}): Zuordnung fehlgeschlagen – ${fehlertext(r.error)}`)
    }
    if (neueFristen.length) {
      const r = await supabase.from('pruefungen').insert(neueFristen)
      if (r.error) meldungen.push(`Z. ${z.zeile} (${name}): Fristen nicht gespeichert – ${fehlertext(r.error)}`)
    }
    return meldungen
  }

  const starten = async () => {
    await lauf.starte(gueltig.map(importiere))
    await Promise.all(
      [...FRISTEN_ABHAENGIG, SCHLUESSEL.zuordnungen].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <Zuordnungstabelle kopf={tabelle.kopf} ziele={FAHRZEUG_ZIELE} zuordnung={zuordnung} onAendern={setZuordnung} />
      <p className="text-tinte-2">
        Fälligkeits-Spalten: {fristSpalten.length ? fristSpalten.map((s) => s.schluessel).join(', ') : 'keine erkannt'}
      </p>
      {lauf.ergebnis ? (
        <ErgebnisAnzeige ergebnis={lauf.ergebnis} was="Fahrzeuge" />
      ) : (
        <Knopf disabled={gueltig.length === 0} laedt={lauf.laeuft} onClick={starten} className="self-start">
          {lauf.laeuft ? `${lauf.fortschritt} von ${gueltig.length} …` : `${gueltig.length} Fahrzeuge importieren`}
        </Knopf>
      )}
      <Vorschau
        zeilen={zeilen}
        beschreibe={(z) => (
          <p className="font-medium">
            {z.daten ? fahrzeugName({ interne_nr: z.daten.interne_nr ?? null, kennzeichen: z.daten.kennzeichen ?? null }) : 'Nicht übernehmbar'}
            {z.daten && <span className="font-normal text-tinte-2"> · {ART_LABEL[z.daten.art]}</span>}
            {z.fristen.length > 0 && <span className="font-normal text-tinte-2"> · Fristen: {z.fristen.map((f) => f.schluessel).join(', ')}</span>}
          </p>
        )}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Mitarbeiter
// ---------------------------------------------------------------------------
function MitarbeiterImport({ tabelle }: { tabelle: CsvTabelle }) {
  const queryClient = useQueryClient()
  const vorhandene = useMitarbeiterListe()
  const kolonnen = useKolonnen()
  const [zuordnung, setZuordnung] = useState(() => ordneZu(tabelle.kopf, MITARBEITER_ZIELE))
  const lauf = useImportLauf()

  const zeilen = useMemo((): MitarbeiterImportZeile[] => {
    const bekannt = new Set((vorhandene.data ?? []).flatMap((m) => [m.personalnummer, m.email?.toLowerCase()]).filter(Boolean))
    return mitarbeiterVorbereiten(tabelle, zuordnung).map((z) => {
      const vorhanden = z.daten && [z.daten.personalnummer, z.daten.email].find((k) => k && bekannt.has(k))
      return vorhanden ? { ...z, daten: null, fehler: [...z.fehler, `„${vorhanden}“ ist bereits angelegt`] } : z
    })
  }, [tabelle, zuordnung, vorhandene.data])

  if (vorhandene.error ?? kolonnen.error) return <Hinweis art="fehler">{(vorhandene.error ?? kolonnen.error)!.message}</Hinweis>
  if (!vorhandene.data || !kolonnen.data) return <Laden />

  const gueltig = zeilen.filter((z): z is MitarbeiterImportZeile & { daten: NonNullable<MitarbeiterImportZeile['daten']> } => !!z.daten)
  const kolonnenNachName = new Map(kolonnen.data.map((k) => [k.name.toLowerCase(), k]))
  const neueKolonnen = [...new Set(gueltig.map((z) => z.kolonne).filter((k): k is string => !!k && !kolonnenNachName.has(k.toLowerCase())))]

  const starten = async () => {
    const ids = new Map<string, string>(kolonnen.data.map((k: Tables<'kolonnen'>) => [k.name.toLowerCase(), k.id]))
    const kolonnenAnlegen = async (): Promise<string[]> => {
      if (!neueKolonnen.length) return []
      const { data, error } = await supabase.from('kolonnen').insert(neueKolonnen.map((name) => ({ name }))).select('id, name')
      if (error) return [`Kolonnen konnten nicht angelegt werden: ${fehlertext(error)}`]
      data.forEach((k) => ids.set(k.name.toLowerCase(), k.id))
      return []
    }
    const schritte = gueltig.map((z) => async (): Promise<string[]> => {
      const kolonne_id = z.kolonne ? (ids.get(z.kolonne.toLowerCase()) ?? null) : null
      const { error } = await supabase.from('mitarbeiter').insert({ ...z.daten, kolonne_id })
      if (error) throw new Error(`Z. ${z.zeile} (${personName(z.daten)}): ${fehlertext(error)}`)
      return []
    })
    await lauf.starte(schritte, kolonnenAnlegen)
    await Promise.all([SCHLUESSEL.mitarbeiter, SCHLUESSEL.kolonnen].map((queryKey) => queryClient.invalidateQueries({ queryKey })))
  }

  return (
    <div className="flex flex-col gap-6">
      <Zuordnungstabelle kopf={tabelle.kopf} ziele={MITARBEITER_ZIELE} zuordnung={zuordnung} onAendern={setZuordnung} />
      {neueKolonnen.length > 0 && <Hinweis>Neue Kolonnen werden angelegt: {neueKolonnen.join(', ')}</Hinweis>}
      <Hinweis>Zugänge (E-Mail-Code oder PIN) vergibst Du danach je Mitarbeiter unter Verwaltung → Mitarbeiter.</Hinweis>
      {lauf.ergebnis ? (
        <ErgebnisAnzeige ergebnis={lauf.ergebnis} was="Mitarbeiter" />
      ) : (
        <Knopf disabled={gueltig.length === 0} laedt={lauf.laeuft} onClick={starten} className="self-start">
          {lauf.laeuft ? `${lauf.fortschritt} von ${gueltig.length} …` : `${gueltig.length} Mitarbeiter importieren`}
        </Knopf>
      )}
      <Vorschau
        zeilen={zeilen}
        beschreibe={(z) => (
          <p className="font-medium">
            {z.daten ? `${z.daten.nachname}, ${z.daten.vorname}` : 'Nicht übernehmbar'}
            {z.daten?.personalnummer && <span className="font-normal text-tinte-2"> · #{z.daten.personalnummer}</span>}
            {z.kolonne && <span className="font-normal text-tinte-2"> · {z.kolonne}</span>}
          </p>
        )}
      />
    </div>
  )
}
