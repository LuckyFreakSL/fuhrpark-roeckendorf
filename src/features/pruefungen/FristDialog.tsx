import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ersttermin, type IntervallOverride } from '@shared/fristen/berechnung.ts'
import { formatMonat, istIsoDatum } from '@shared/fristen/datum.ts'
import { Dialog, Eingabe, Hinweis, Knopf } from '@/components/ui'
import { FRISTEN_ABHAENGIG } from '@/lib/api'
import type { Tables } from '@/lib/database.types'
import { alsText, ganzzahlOderNull, zahlOderNull } from '@/lib/formular'
import { fehlertext, supabase } from '@/lib/supabase'

interface Props {
  fahrzeug: Tables<'fahrzeuge'>
  pruefart: Tables<'pruefarten'>
  pruefung: Tables<'pruefungen'> | null
  override: IntervallOverride
  onSchliessen: () => void
}

const gueltig = (n: number | null) => (n === null || Number.isNaN(n) ? null : n)

/** Fälligkeit manuell setzen – z. B. laut Plakette/Prüfbericht oder als Ersttermin. */
export function FristDialog({ fahrzeug, pruefart, pruefung, override, onSchliessen }: Props) {
  const queryClient = useQueryClient()
  const vorschlag =
    !pruefung && fahrzeug.erstzulassung ? (ersttermin(pruefart, fahrzeug.erstzulassung, override) ?? '') : ''
  const [am, setAm] = useState(pruefung?.faellig_am ?? vorschlag)
  const [km, setKm] = useState(alsText(pruefung?.faellig_km))
  const [bh, setBh] = useState(alsText(pruefung?.faellig_bh))
  const [versucht, setVersucht] = useState(false)

  const zeigeKm = !!(override.intervall_km ?? pruefart.intervall_km) || !!pruefung?.faellig_km
  const zeigeBh = !!(override.intervall_bh ?? pruefart.intervall_bh) || !!pruefung?.faellig_bh
  const kmZahl = ganzzahlOderNull(km)
  const bhZahl = zahlOderNull(bh)
  const fehler = {
    am: am && !istIsoDatum(am) ? 'Ungültiges Datum' : null,
    km: Number.isNaN(kmZahl) ? 'Ganze Zahl eingeben' : null,
    bh: Number.isNaN(bhZahl) ? 'Zahl eingeben' : null,
    leer: !am && kmZahl === null && bhZahl === null ? 'Mindestens Datum, km oder Bh angeben.' : null,
  }

  const invalidieren = () => Promise.all(FRISTEN_ABHAENGIG.map((queryKey) => queryClient.invalidateQueries({ queryKey })))

  const speichern = useMutation({
    mutationFn: async () => {
      const werte = {
        faellig_am: am || null,
        faellig_km: gueltig(kmZahl),
        faellig_bh: gueltig(bhZahl),
        faellig_quelle: (!pruefung && am === vorschlag && vorschlag ? 'berechnet' : 'manuell') as 'berechnet' | 'manuell',
      }
      const { error } = pruefung
        ? await supabase.from('pruefungen').update(werte).eq('id', pruefung.id)
        : await supabase.from('pruefungen').insert({ ...werte, fahrzeug_id: fahrzeug.id, pruefart_id: pruefart.id })
      if (error) throw new Error(fehlertext(error))
    },
    onSuccess: async () => {
      await invalidieren()
      onSchliessen()
    },
  })

  const loeschen = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('pruefungen').delete().eq('id', pruefung!.id)
      if (error) throw new Error(fehlertext(error))
    },
    onSuccess: async () => {
      await invalidieren()
      onSchliessen()
    },
  })

  const absenden = (e: FormEvent) => {
    e.preventDefault()
    setVersucht(true)
    if (!Object.values(fehler).some(Boolean)) speichern.mutate()
  }

  return (
    <Dialog offen titel={`${pruefart.kurzname}: Fälligkeit`} onSchliessen={onSchliessen}>
      <form onSubmit={absenden} className="flex flex-col gap-4" noValidate>
        <Hinweis>Maßgeblich ist die Frist laut Prüfbericht bzw. Plakette.</Hinweis>
        <Eingabe
          label="Fällig am"
          type="date"
          value={am}
          onChange={(e) => setAm(e.target.value)}
          fehler={versucht ? fehler.am : null}
          hinweis={
            am && istIsoDatum(am) && pruefart.monatsende
              ? `Plakette: ${formatMonat(am)}`
              : vorschlag && am === vorschlag
                ? 'Vorschlag aus Erstzulassung'
                : undefined
          }
        />
        {(zeigeKm || zeigeBh) && (
          <div className="grid gap-4 sm:grid-cols-2">
            {zeigeKm && <Eingabe label="Fällig bei km" inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} fehler={versucht ? fehler.km : null} />}
            {zeigeBh && <Eingabe label="Fällig bei Bh" inputMode="decimal" value={bh} onChange={(e) => setBh(e.target.value)} fehler={versucht ? fehler.bh : null} />}
          </div>
        )}
        {versucht && fehler.leer && <Hinweis art="fehler">{fehler.leer}</Hinweis>}
        {(speichern.error ?? loeschen.error) && <Hinweis art="fehler">{(speichern.error ?? loeschen.error)!.message}</Hinweis>}
        <Knopf type="submit" laedt={speichern.isPending}>
          Speichern
        </Knopf>
        {pruefung && (
          <Knopf
            variante="leise"
            laedt={loeschen.isPending}
            onClick={() => {
              if (window.confirm('Offene Frist wirklich entfernen? Erledigte Prüfungen bleiben erhalten.')) loeschen.mutate()
            }}
          >
            Frist entfernen
          </Knopf>
        )}
      </form>
    </Dialog>
  )
}
