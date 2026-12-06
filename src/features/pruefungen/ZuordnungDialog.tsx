import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Dialog, Eingabe, Hinweis, Knopf, Schalter } from '@/components/ui'
import { SCHLUESSEL } from '@/lib/api'
import type { Tables } from '@/lib/database.types'
import { alsText, ganzzahlOderNull } from '@/lib/formular'
import { fehlertext, supabase } from '@/lib/supabase'

interface Props {
  fahrzeug: Tables<'fahrzeuge'>
  pruefart: Tables<'pruefarten'>
  zuordnung: Tables<'fahrzeug_pruefarten'> | null
  onSchliessen: () => void
}

const FELDER = [
  ['intervall_monate', 'Intervall Monate'],
  ['intervall_tage', 'Intervall Tage'],
  ['intervall_km', 'Intervall km'],
  ['intervall_bh', 'Intervall Bh'],
] as const
type Feld = (typeof FELDER)[number][0]

/** Prüfart für ein Fahrzeug ab-/zuschalten und Intervall überschreiben (z. B. Service laut Hersteller). */
export function ZuordnungDialog({ fahrzeug, pruefart, zuordnung, onSchliessen }: Props) {
  const queryClient = useQueryClient()
  const [aktiv, setAktiv] = useState(zuordnung?.aktiv ?? true)
  const [werte, setWerte] = useState<Record<Feld, string>>({
    intervall_monate: alsText(zuordnung?.intervall_monate),
    intervall_tage: alsText(zuordnung?.intervall_tage),
    intervall_km: alsText(zuordnung?.intervall_km),
    intervall_bh: alsText(zuordnung?.intervall_bh),
  })

  const zahlen = Object.fromEntries(FELDER.map(([f]) => [f, ganzzahlOderNull(werte[f])])) as Record<Feld, number | null>
  const fehlerhaft = FELDER.filter(([f]) => Number.isNaN(zahlen[f]) || (zahlen[f] ?? 1) <= 0).map(([f]) => f)

  const fertig = async () => {
    await queryClient.invalidateQueries({ queryKey: SCHLUESSEL.zuordnungen })
    onSchliessen()
  }

  const speichern = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('fahrzeug_pruefarten')
        .upsert({ fahrzeug_id: fahrzeug.id, pruefart_id: pruefart.id, aktiv, ...zahlen })
      if (error) throw new Error(fehlertext(error))
    },
    onSuccess: fertig,
  })

  const zuruecksetzen = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('fahrzeug_pruefarten')
        .delete()
        .eq('fahrzeug_id', fahrzeug.id)
        .eq('pruefart_id', pruefart.id)
      if (error) throw new Error(fehlertext(error))
    },
    onSuccess: fertig,
  })

  const absenden = (e: FormEvent) => {
    e.preventDefault()
    if (fehlerhaft.length === 0) speichern.mutate()
  }

  const standard: Record<Feld, number | null> = {
    intervall_monate: pruefart.intervall_monate,
    intervall_tage: pruefart.intervall_tage,
    intervall_km: pruefart.intervall_km,
    intervall_bh: pruefart.intervall_bh,
  }

  return (
    <Dialog offen titel={pruefart.name} onSchliessen={onSchliessen}>
      <form onSubmit={absenden} className="flex flex-col gap-4" noValidate>
        {pruefart.beschreibung && <Hinweis>{pruefart.beschreibung}</Hinweis>}
        <Schalter
          label="Gilt für dieses Fahrzeug"
          hinweis={aktiv ? undefined : 'Prüfart wird für dieses Fahrzeug ausgeblendet.'}
          checked={aktiv}
          onChange={setAktiv}
        />
        {aktiv && (
          <>
            <p className="text-sm text-tinte-2">Leer lassen = Standard der Prüfart.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {FELDER.map(([feld, label]) => (
                <Eingabe
                  key={feld}
                  label={label}
                  inputMode="numeric"
                  placeholder={standard[feld] ? `Standard: ${standard[feld]}` : '–'}
                  value={werte[feld]}
                  onChange={(e) => setWerte({ ...werte, [feld]: e.target.value })}
                  fehler={fehlerhaft.includes(feld) ? 'Positive ganze Zahl' : null}
                />
              ))}
            </div>
          </>
        )}
        {(speichern.error ?? zuruecksetzen.error) && (
          <Hinweis art="fehler">{(speichern.error ?? zuruecksetzen.error)!.message}</Hinweis>
        )}
        <Knopf type="submit" laedt={speichern.isPending}>
          Speichern
        </Knopf>
        {zuordnung && (
          <Knopf variante="leise" laedt={zuruecksetzen.isPending} onClick={() => zuruecksetzen.mutate()}>
            Auf Standard zurücksetzen
          </Knopf>
        )}
      </form>
    </Dialog>
  )
}
