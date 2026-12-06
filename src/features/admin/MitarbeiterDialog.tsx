import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Auswahl, Dialog, Eingabe, Hinweis, Knopf, Schalter } from '@/components/ui'
import { SCHLUESSEL } from '@/lib/api'
import type { Tables } from '@/lib/database.types'
import { ROLLE_LABEL, type Rolle } from '@/lib/labels'
import { fehlertext, supabase } from '@/lib/supabase'
import {
  leereMitarbeiterWerte,
  mitarbeiterAusWerten,
  mitarbeiterZuWerten,
  type MitarbeiterDaten,
  type MitarbeiterFeld,
  type MitarbeiterWerte,
} from './mitarbeiterFormular'

interface Props {
  mitarbeiter: Tables<'mitarbeiter'> | null
  kolonnen: Tables<'kolonnen'>[]
  onSchliessen: () => void
}

export function MitarbeiterDialog({ mitarbeiter, kolonnen, onSchliessen }: Props) {
  const queryClient = useQueryClient()
  const [werte, setWerte] = useState<MitarbeiterWerte>(() => (mitarbeiter ? mitarbeiterZuWerten(mitarbeiter) : leereMitarbeiterWerte()))
  const [fehler, setFehler] = useState<Partial<Record<MitarbeiterFeld, string>>>({})

  const feld = (name: MitarbeiterFeld) => ({
    value: werte[name],
    onChange: (e: { target: { value: string } }) => setWerte({ ...werte, [name]: e.target.value }),
    fehler: fehler[name] ?? null,
  })

  const speichern = useMutation({
    mutationFn: async (daten: MitarbeiterDaten) => {
      const { error } = mitarbeiter
        ? await supabase.from('mitarbeiter').update(daten).eq('id', mitarbeiter.id)
        : await supabase.from('mitarbeiter').insert(daten)
      if (error) throw new Error(fehlertext(error))
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SCHLUESSEL.mitarbeiter })
      onSchliessen()
    },
  })

  const absenden = (e: FormEvent) => {
    e.preventDefault()
    const r = mitarbeiterAusWerten(werte)
    if (!r.ok) {
      setFehler(r.fehler)
      return
    }
    setFehler({})
    speichern.mutate(r.daten)
  }

  const emailGeaendert = mitarbeiter?.zugang === 'email' && (mitarbeiter.email ?? '') !== werte.email.trim().toLowerCase()

  return (
    <Dialog offen titel={mitarbeiter ? 'Mitarbeiter bearbeiten' : 'Neuer Mitarbeiter'} onSchliessen={onSchliessen}>
      <form onSubmit={absenden} className="flex flex-col gap-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Eingabe label="Vorname" autoComplete="off" {...feld('vorname')} />
          <Eingabe label="Nachname" autoComplete="off" {...feld('nachname')} />
          <Eingabe label="Personalnummer" inputMode="numeric" hinweis="Für die PIN-Anmeldung nötig" {...feld('personalnummer')} />
          <Auswahl label="Rolle" {...feld('rolle')}>
            {(Object.keys(ROLLE_LABEL) as Rolle[]).map((r) => (
              <option key={r} value={r}>
                {ROLLE_LABEL[r]}
              </option>
            ))}
          </Auswahl>
          <Eingabe label="E-Mail" type="email" inputMode="email" autoComplete="off" hinweis="Für die Anmeldung per Code" {...feld('email')} />
          <Eingabe label="Telefon" type="tel" {...feld('telefon')} />
          <Auswahl label="Kolonne" {...feld('kolonne_id')}>
            <option value="">– keine –</option>
            {kolonnen
              .filter((k) => k.aktiv || k.id === werte.kolonne_id)
              .map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
          </Auswahl>
        </div>
        {werte.rolle === 'admin' && (
          <Schalter
            label="Geschäftsführung"
            hinweis="Erhält zusätzlich die Eskalations-Mails"
            checked={werte.ist_geschaeftsfuehrung}
            onChange={(ist_geschaeftsfuehrung) => setWerte({ ...werte, ist_geschaeftsfuehrung })}
          />
        )}
        <Schalter
          label="Aktiv"
          hinweis={werte.aktiv ? undefined : 'Inaktive Mitarbeiter können sich nicht anmelden.'}
          checked={werte.aktiv}
          onChange={(aktiv) => setWerte({ ...werte, aktiv })}
        />
        {emailGeaendert && <Hinweis>Danach unter „Zugang“ den E-Mail-Zugang erneut vergeben, damit die neue Adresse zum Anmelden gilt.</Hinweis>}
        {speichern.error && <Hinweis art="fehler">{speichern.error.message}</Hinweis>}
        <Knopf type="submit" laedt={speichern.isPending}>
          Speichern
        </Knopf>
      </form>
    </Dialog>
  )
}
