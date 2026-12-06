import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { folgetermin, type IntervallOverride } from '@shared/fristen/berechnung.ts'
import { formatMonat, heuteBerlin, istIsoDatum } from '@shared/fristen/datum.ts'
import { Auswahl, Dialog, Eingabe, Hinweis, Knopf, Textbereich } from '@/components/ui'
import { FRISTEN_ABHAENGIG } from '@/lib/api'
import type { Tables } from '@/lib/database.types'
import { alsText, ganzzahlOderNull, textOderNull, zahlOderNull } from '@/lib/formular'
import { ERGEBNIS_LABEL, type PruefErgebnis } from '@/lib/labels'
import { fehlertext, supabase } from '@/lib/supabase'
import { entferneNachweis, ladeNachweisHoch, pruefeNachweisDatei } from './nachweis'

interface Props {
  fahrzeug: Tables<'fahrzeuge'>
  pruefart: Tables<'pruefarten'>
  pruefung: Tables<'pruefungen'>
  override: IntervallOverride
  onSchliessen: () => void
}

interface Naechste {
  am: string
  km: string
  bh: string
}

const gueltig = (n: number | null) => (n === null || Number.isNaN(n) ? null : n)

export function ErledigenDialog({ fahrzeug, pruefart, pruefung, override, onSchliessen }: Props) {
  const queryClient = useQueryClient()
  const heute = heuteBerlin()
  const [erledigtAm, setErledigtAm] = useState(heute)
  const [pruefer, setPruefer] = useState('')
  const [ergebnis, setErgebnis] = useState<PruefErgebnis>('ohne_maengel')
  const [maengel, setMaengel] = useState('')
  const [km, setKm] = useState(alsText(fahrzeug.km_stand))
  const [bh, setBh] = useState(alsText(fahrzeug.bh_stand))
  const [datei, setDatei] = useState<File | null>(null)
  const [eigene, setEigene] = useState<Naechste | null>(null)
  const [versucht, setVersucht] = useState(false)

  const kmZahl = ganzzahlOderNull(km)
  const bhZahl = zahlOderNull(bh)
  const vorschlag = istIsoDatum(erledigtAm)
    ? folgetermin(pruefart, { erledigtAm, kmStand: gueltig(kmZahl), bhStand: gueltig(bhZahl) }, override)
    : null
  const naechste: Naechste = eigene ?? {
    am: vorschlag?.faelligAm ?? '',
    km: alsText(vorschlag?.faelligKm),
    bh: alsText(vorschlag?.faelligBh),
  }
  const setzeNaechste = (feld: keyof Naechste, wert: string) => setEigene({ ...naechste, [feld]: wert })
  const zeigeKm = !!(override.intervall_km ?? pruefart.intervall_km) || pruefung.faellig_km !== null
  const zeigeBh = !!(override.intervall_bh ?? pruefart.intervall_bh) || pruefung.faellig_bh !== null

  const fehler = {
    erledigtAm: !istIsoDatum(erledigtAm) ? 'Datum fehlt' : erledigtAm > heute ? 'Liegt in der Zukunft' : null,
    km: Number.isNaN(kmZahl) || (kmZahl ?? 0) < 0 ? 'Ganze Zahl eingeben' : null,
    bh: Number.isNaN(bhZahl) || (bhZahl ?? 0) < 0 ? 'Zahl eingeben' : null,
    datei: datei ? pruefeNachweisDatei(datei) : null,
    naechsteAm: naechste.am && !istIsoDatum(naechste.am) ? 'Ungültiges Datum' : null,
    naechsteKm: Number.isNaN(ganzzahlOderNull(naechste.km)) ? 'Ganze Zahl eingeben' : null,
    naechsteBh: Number.isNaN(zahlOderNull(naechste.bh)) ? 'Zahl eingeben' : null,
  }
  const hatFehler = Object.values(fehler).some(Boolean)
  const zeige = (f: string | null) => (versucht ? f : null)

  const speichern = useMutation({
    mutationFn: async () => {
      const pfad = datei ? await ladeNachweisHoch(fahrzeug.id, datei) : null
      const { error } = await supabase.rpc('pruefung_erledigen', {
        p_pruefung_id: pruefung.id,
        p_erledigt_am: erledigtAm,
        p_pruefer: textOderNull(pruefer),
        p_ergebnis: ergebnis,
        p_maengel: textOderNull(maengel),
        p_dokument_pfad: pfad,
        p_km: gueltig(kmZahl),
        p_bh: gueltig(bhZahl),
        p_naechste_faellig_am: naechste.am || null,
        p_naechste_faellig_km: gueltig(ganzzahlOderNull(naechste.km)),
        p_naechste_faellig_bh: gueltig(zahlOderNull(naechste.bh)),
        p_naechste_quelle: eigene ? 'manuell' : 'berechnet',
      })
      if (error) {
        if (pfad) await entferneNachweis(pfad)
        throw new Error(fehlertext(error))
      }
    },
    onSuccess: async () => {
      await Promise.all(FRISTEN_ABHAENGIG.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
      onSchliessen()
    },
  })

  const absenden = (e: FormEvent) => {
    e.preventDefault()
    setVersucht(true)
    if (!hatFehler) speichern.mutate()
  }

  const ohneFolgetermin = !naechste.am && !naechste.km && !naechste.bh

  return (
    <Dialog offen titel={`${pruefart.kurzname} erledigt`} onSchliessen={onSchliessen}>
      <form onSubmit={absenden} className="flex flex-col gap-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Eingabe label="Geprüft am" type="date" max={heute} value={erledigtAm} onChange={(e) => setErledigtAm(e.target.value)} fehler={zeige(fehler.erledigtAm)} />
          <Eingabe label="Prüfer / Werkstatt" value={pruefer} onChange={(e) => setPruefer(e.target.value)} />
        </div>
        <Auswahl label="Ergebnis" value={ergebnis} onChange={(e) => setErgebnis(e.target.value as PruefErgebnis)}>
          {Object.entries(ERGEBNIS_LABEL).map(([wert, text]) => (
            <option key={wert} value={wert}>
              {text}
            </option>
          ))}
        </Auswahl>
        {ergebnis !== 'ohne_maengel' && (
          <Textbereich label="Mängel" value={maengel} onChange={(e) => setMaengel(e.target.value)} />
        )}
        {(ergebnis === 'erhebliche_maengel' || ergebnis === 'nicht_bestanden') && (
          <Hinweis art="fehler">Nachprüfung nötig – nächste Fälligkeit unten kurzfristig setzen (laut Prüfbericht).</Hinweis>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Eingabe label="km-Stand" inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} fehler={zeige(fehler.km)} />
          <Eingabe label="Betriebsstunden" inputMode="decimal" value={bh} onChange={(e) => setBh(e.target.value)} fehler={zeige(fehler.bh)} />
        </div>
        <Eingabe
          label="Nachweis (PDF oder Foto)"
          type="file"
          accept="application/pdf,image/*"
          onChange={(e) => setDatei(e.target.files?.[0] ?? null)}
          fehler={zeige(fehler.datei)}
          className="py-3"
        />

        <fieldset className="mt-2 flex flex-col gap-4 rounded-2xl border-2 border-signal/60 bg-flaeche-2 p-4">
          <legend className="kleinlabel px-1">Nächste Fälligkeit</legend>
          <Eingabe
            label={pruefart.monatsende ? 'Datum (Monatsende laut Plakette)' : 'Datum'}
            type="date"
            value={naechste.am}
            onChange={(e) => setzeNaechste('am', e.target.value)}
            fehler={zeige(fehler.naechsteAm)}
            hinweis={naechste.am && istIsoDatum(naechste.am) && pruefart.monatsende ? `Plakette: ${formatMonat(naechste.am)}` : undefined}
          />
          {(zeigeKm || zeigeBh) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {zeigeKm && <Eingabe label="bei km" inputMode="numeric" value={naechste.km} onChange={(e) => setzeNaechste('km', e.target.value)} fehler={zeige(fehler.naechsteKm)} />}
              {zeigeBh && <Eingabe label="bei Bh" inputMode="decimal" value={naechste.bh} onChange={(e) => setzeNaechste('bh', e.target.value)} fehler={zeige(fehler.naechsteBh)} />}
            </div>
          )}
          <p className="text-sm text-tinte-2">
            {eigene ? 'Eigene Angabe laut Prüfbericht. ' : 'Automatisch berechnet – maßgeblich ist der Prüfbericht. '}
            {eigene && (
              <button type="button" className="font-semibold underline" onClick={() => setEigene(null)}>
                Vorschlag übernehmen
              </button>
            )}
          </p>
          {ohneFolgetermin && <Hinweis>Ohne Angabe wird kein Folgetermin angelegt.</Hinweis>}
        </fieldset>

        {speichern.error && <Hinweis art="fehler">{speichern.error.message}</Hinweis>}
        <Knopf type="submit" laedt={speichern.isPending}>
          Speichern
        </Knopf>
      </form>
    </Dialog>
  )
}
