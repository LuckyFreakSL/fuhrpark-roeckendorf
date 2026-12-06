import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Auswahl, Eingabe, Hinweis, Knopf, Laden, Seitenkopf, Textbereich } from '@/components/ui'
import { FRISTEN_ABHAENGIG, SCHLUESSEL, useFahrzeug, useKolonnen, useMitarbeiterListe } from '@/lib/api'
import type { Tables } from '@/lib/database.types'
import { ART_LABEL, ARTEN, STATUS_LABEL, STATUS_LISTE, fahrzeugName, personName } from '@/lib/labels'
import { fehlertext, supabase } from '@/lib/supabase'
import {
  fahrzeugAusWerten,
  fahrzeugZuWerten,
  leereFahrzeugWerte,
  type FahrzeugDaten,
  type FahrzeugFeld,
  type FahrzeugWerte,
} from './fahrzeugFormular'

export default function FahrzeugFormularSeite() {
  const { id } = useParams()
  const fahrzeug = useFahrzeug(id)
  if (id && fahrzeug.error) return <Hinweis art="fehler">{fahrzeug.error.message}</Hinweis>
  if (id && !fahrzeug.data) return <Laden />
  return <Formular key={id ?? 'neu'} fahrzeug={id ? (fahrzeug.data ?? null) : null} />
}

function Abschnitt({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-4 rounded-2xl border border-linie bg-flaeche p-5 sm:grid-cols-2">
      <legend className="kleinlabel px-1">{titel}</legend>
      {children}
    </fieldset>
  )
}

function Formular({ fahrzeug }: { fahrzeug: Tables<'fahrzeuge'> | null }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const kolonnen = useKolonnen()
  const mitarbeiter = useMitarbeiterListe()
  const [werte, setWerte] = useState<FahrzeugWerte>(() => (fahrzeug ? fahrzeugZuWerten(fahrzeug) : leereFahrzeugWerte()))
  const [fehler, setFehler] = useState<Partial<Record<FahrzeugFeld, string>>>({})

  const feld = (name: FahrzeugFeld) => ({
    value: werte[name],
    onChange: (e: { target: { value: string } }) => setWerte({ ...werte, [name]: e.target.value }),
    fehler: fehler[name] ?? null,
  })

  const speichern = useMutation({
    mutationFn: async (daten: FahrzeugDaten) => {
      const abfrage = fahrzeug
        ? supabase.from('fahrzeuge').update(daten).eq('id', fahrzeug.id)
        : supabase.from('fahrzeuge').insert(daten)
      const { data, error } = await abfrage.select('id').single()
      if (error) throw new Error(fehlertext(error))
      return data.id
    },
    onSuccess: async (id) => {
      await Promise.all([
        ...FRISTEN_ABHAENGIG.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        queryClient.invalidateQueries({ queryKey: SCHLUESSEL.fahrzeug(id) }),
      ])
      navigate(`/fahrzeuge/${id}`, { replace: true })
    },
  })

  const absenden = (e: FormEvent) => {
    e.preventDefault()
    const r = fahrzeugAusWerten(werte)
    if (!r.ok) {
      setFehler(r.fehler)
      return
    }
    setFehler({})
    speichern.mutate(r.daten)
  }

  const zurueck = fahrzeug ? `/fahrzeuge/${fahrzeug.id}?tab=stammdaten` : '/fahrzeuge'
  const anzahlFehler = Object.keys(fehler).length

  return (
    <>
      <Link to={zurueck} className="mb-4 inline-flex min-h-11 items-center gap-1 text-tinte-2 hover:text-tinte">
        <ArrowLeft className="size-5" /> Zurück
      </Link>
      <Seitenkopf titel={fahrzeug ? fahrzeugName(fahrzeug) : 'Neues Fahrzeug'} unter={fahrzeug ? 'Stammdaten bearbeiten' : undefined} />

      <form onSubmit={absenden} className="flex max-w-4xl flex-col gap-6" noValidate>
        <Abschnitt titel="Kennung">
          <Eingabe label="Interne Nr." placeholder="z. B. L12" {...feld('interne_nr')} />
          <Eingabe label="Kennzeichen" placeholder="SL-AB 123" autoCapitalize="characters" {...feld('kennzeichen')} />
          <Auswahl label="Fahrzeugart" {...feld('art')}>
            <option value="">Bitte wählen …</option>
            {ARTEN.map((a) => (
              <option key={a} value={a}>
                {ART_LABEL[a]}
              </option>
            ))}
          </Auswahl>
          <Eingabe label="FIN / Seriennummer" autoCapitalize="characters" {...feld('fin')} />
          <Eingabe label="Hersteller" {...feld('hersteller')} />
          <Eingabe label="Modell" {...feld('modell')} />
        </Abschnitt>

        <Abschnitt titel="Technik (bestimmt die Prüfarten)">
          <Eingabe label="Erstzulassung" type="date" {...feld('erstzulassung')} />
          <Eingabe label="Zul. Gesamtmasse (kg)" inputMode="numeric" {...feld('zgm_kg')} />
          <Eingabe label="Bauart. Höchstgeschw. (km/h)" inputMode="numeric" hinweis="Wichtig für LoF-Zugmaschinen" {...feld('bbh_kmh')} />
          <Eingabe label="Führerscheinklasse" placeholder="z. B. CE, L, T" {...feld('fs_klasse')} />
          <Eingabe label="km-Stand" inputMode="numeric" {...feld('km_stand')} />
          <Eingabe label="Betriebsstunden" inputMode="decimal" {...feld('bh_stand')} />
        </Abschnitt>

        <Abschnitt titel="Einsatz">
          <Auswahl label="Status" {...feld('status')}>
            {STATUS_LISTE.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </Auswahl>
          <Eingabe label="Standort" {...feld('standort')} />
          {werte.status === 'gesperrt' && (
            <div className="sm:col-span-2">
              <Eingabe label="Grund der Sperre" {...feld('gesperrt_grund')} />
            </div>
          )}
          <Auswahl label="Stammfahrer" {...feld('stammfahrer_id')}>
            <option value="">– keiner –</option>
            {(mitarbeiter.data ?? [])
              .filter((m) => m.aktiv || m.id === werte.stammfahrer_id)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {personName(m)}
                </option>
              ))}
          </Auswahl>
          <Auswahl label="Kolonne" {...feld('kolonne_id')}>
            <option value="">– keine –</option>
            {(kolonnen.data ?? [])
              .filter((k) => k.aktiv || k.id === werte.kolonne_id)
              .map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
          </Auswahl>
        </Abschnitt>

        <Abschnitt titel="Verwaltung">
          <Eingabe label="Versicherung" {...feld('versicherung')} />
          <Eingabe label="Tankkarte" {...feld('tankkarte')} />
          <Eingabe label="Schlüssel" placeholder="z. B. Schlüsselkasten Fach 4" {...feld('schluessel_info')} />
          <div className="sm:col-span-2">
            <Textbereich label="Notizen" rows={4} {...feld('notizen')} />
          </div>
        </Abschnitt>

        {!fahrzeug && (
          <Hinweis>Nach dem Speichern trägst Du im Tab „Prüfungen“ die aktuellen Fälligkeiten laut Plakette/Prüfbericht ein.</Hinweis>
        )}
        {anzahlFehler > 0 && <Hinweis art="fehler">Bitte {anzahlFehler === 1 ? 'ein Feld' : `${anzahlFehler} Felder`} prüfen.</Hinweis>}
        {speichern.error && <Hinweis art="fehler">{speichern.error.message}</Hinweis>}
        <div className="flex flex-wrap gap-3">
          <Knopf type="submit" laedt={speichern.isPending}>
            Speichern
          </Knopf>
          <Knopf type="button" variante="leise" onClick={() => navigate(zurueck)}>
            Abbrechen
          </Knopf>
        </div>
      </form>
    </>
  )
}
