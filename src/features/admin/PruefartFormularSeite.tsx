import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Auswahl, Chip, Eingabe, Hinweis, Knopf, Laden, Seitenkopf, Schalter, Textbereich } from '@/components/ui'
import { FRISTEN_ABHAENGIG, SCHLUESSEL, usePruefarten } from '@/lib/api'
import type { Enums, Tables } from '@/lib/database.types'
import { ART_LABEL, ARTEN } from '@/lib/labels'
import { fehlertext, supabase } from '@/lib/supabase'
import { leerePruefartWerte, pruefartAusWerten, pruefartZuWerten, type PruefartDaten, type PruefartFeld, type PruefartWerte } from './pruefartFormular'

export default function PruefartFormularSeite() {
  const { id } = useParams()
  const pruefarten = usePruefarten()
  if (pruefarten.error) return <Hinweis art="fehler">{pruefarten.error.message}</Hinweis>
  if (!pruefarten.data) return <Laden />
  const pruefart = id ? pruefarten.data.find((p) => p.id === id) : null
  if (id && !pruefart) return <Hinweis art="fehler">Prüfart nicht gefunden.</Hinweis>
  return <Formular key={id ?? 'neu'} pruefart={pruefart ?? null} />
}

function Abschnitt({ titel, children, hinweis }: { titel: string; children: ReactNode; hinweis?: string }) {
  return (
    <fieldset className="grid gap-4 rounded-2xl border border-linie bg-flaeche p-5 sm:grid-cols-2">
      <legend className="kleinlabel px-1">{titel}</legend>
      {hinweis && <p className="text-sm text-tinte-2 sm:col-span-2">{hinweis}</p>}
      {children}
    </fieldset>
  )
}

function Formular({ pruefart }: { pruefart: Tables<'pruefarten'> | null }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [werte, setWerte] = useState<PruefartWerte>(() => (pruefart ? pruefartZuWerten(pruefart) : leerePruefartWerte()))
  const [fehler, setFehler] = useState<Partial<Record<PruefartFeld, string>>>({})

  const feld = (name: Exclude<PruefartFeld, 'objekt_typ' | 'gilt_fuer_arten'>) => ({
    value: werte[name],
    onChange: (e: { target: { value: string } }) => setWerte({ ...werte, [name]: e.target.value }),
    fehler: fehler[name] ?? null,
  })
  const istFahrzeug = werte.objekt_typ === 'fahrzeug'

  const speichern = useMutation({
    mutationFn: async (daten: PruefartDaten) => {
      const { error } = pruefart
        ? await supabase.from('pruefarten').update(daten).eq('id', pruefart.id)
        : await supabase.from('pruefarten').insert(daten)
      if (error) throw new Error(fehlertext(error))
    },
    onSuccess: async () => {
      await Promise.all(
        [SCHLUESSEL.pruefarten, ...FRISTEN_ABHAENGIG].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      )
      navigate('/admin/pruefarten', { replace: true })
    },
  })

  const absenden = (e: FormEvent) => {
    e.preventDefault()
    const r = pruefartAusWerten(werte)
    if (!r.ok) {
      setFehler(r.fehler)
      return
    }
    setFehler({})
    speichern.mutate(r.daten)
  }

  const artUmschalten = (art: (typeof ARTEN)[number]) =>
    setWerte({
      ...werte,
      gilt_fuer_arten: werte.gilt_fuer_arten.includes(art)
        ? werte.gilt_fuer_arten.filter((a) => a !== art)
        : [...werte.gilt_fuer_arten, art],
    })

  return (
    <>
      <Link to="/admin/pruefarten" className="mb-4 inline-flex min-h-11 items-center gap-1 text-tinte-2 hover:text-tinte">
        <ArrowLeft className="size-5" /> Prüfarten
      </Link>
      <Seitenkopf titel={pruefart ? pruefart.kurzname : 'Neue Prüfart'} unter={pruefart?.name} />

      <form onSubmit={absenden} className="flex max-w-4xl flex-col gap-6" noValidate>
        <Abschnitt titel="Bezeichnung">
          <Eingabe label="Kurzname" placeholder="z. B. UVV-KRAN" autoCapitalize="characters" {...feld('kurzname')} />
          <Eingabe label="Name" {...feld('name')} />
          <Auswahl
            label="Gilt für"
            value={werte.objekt_typ}
            onChange={(e) => setWerte({ ...werte, objekt_typ: e.target.value as Enums<'pruef_objekt'> })}
          >
            <option value="fahrzeug">Fahrzeuge & Maschinen</option>
            <option value="geraet">Geräte</option>
            <option value="mitarbeiter">Mitarbeiter</option>
          </Auswahl>
          <Eingabe label="Sortierung" inputMode="numeric" hinweis="Kleiner = weiter oben" {...feld('sortierung')} />
        </Abschnitt>

        <Abschnitt titel="Intervall" hinweis="Was zuerst erreicht wird, zählt. Leer lassen, wenn nur nach Ablaufdatum (z. B. Verbandkasten).">
          <Eingabe label="Monate" inputMode="numeric" {...feld('intervall_monate')} />
          <Eingabe label="oder Tage" inputMode="numeric" {...feld('intervall_tage')} />
          {istFahrzeug && <Eingabe label="km" inputMode="numeric" {...feld('intervall_km')} />}
          {istFahrzeug && <Eingabe label="Betriebsstunden" inputMode="numeric" {...feld('intervall_bh')} />}
          {istFahrzeug && (
            <Eingabe label="Erstes Intervall (Monate)" inputMode="numeric" hinweis="z. B. 36 bei HU für Neu-PKW" {...feld('erstintervall_monate')} />
          )}
          <div className="self-end">
            <Schalter
              label="Fällig zum Monatsende"
              hinweis="Wie bei HU-Plaketten"
              checked={werte.monatsende}
              onChange={(monatsende) => setWerte({ ...werte, monatsende })}
            />
          </div>
        </Abschnitt>

        <Abschnitt titel="Erinnerung (Vorlauf)">
          <Eingabe label="Tage vorher" inputMode="numeric" {...feld('vorlauf_tage')} />
          {istFahrzeug && <Eingabe label="km vorher" inputMode="numeric" {...feld('vorlauf_km')} />}
          {istFahrzeug && <Eingabe label="Bh vorher" inputMode="numeric" {...feld('vorlauf_bh')} />}
        </Abschnitt>

        {istFahrzeug && (
          <Abschnitt titel="Automatische Zuordnung" hinweis="Untergrenze „über“ ist ausschließlich, Obergrenze „bis“ einschließlich.">
            <div className="flex flex-col gap-2 sm:col-span-2">
              <span className="kleinlabel">Fahrzeugarten (keine Auswahl = alle)</span>
              <div className="flex flex-wrap gap-2">
                {ARTEN.map((a) => (
                  <Chip key={a} aktiv={werte.gilt_fuer_arten.includes(a)} onClick={() => artUmschalten(a)}>
                    {ART_LABEL[a]}
                  </Chip>
                ))}
              </div>
            </div>
            <Eingabe label="zGM über (kg)" inputMode="numeric" {...feld('zgm_min_kg')} />
            <Eingabe label="zGM bis (kg)" inputMode="numeric" {...feld('zgm_max_kg')} />
            <Eingabe label="bbH über (km/h)" inputMode="numeric" {...feld('bbh_min_kmh')} />
            <Eingabe label="bbH bis (km/h)" inputMode="numeric" {...feld('bbh_max_kmh')} />
            <div className="sm:col-span-2">
              <Schalter
                label="Automatisch zuordnen"
                hinweis={werte.auto_zuordnen ? 'Gilt für alle passenden Fahrzeuge' : 'Nur wo in der Fahrzeugakte manuell zugeordnet'}
                checked={werte.auto_zuordnen}
                onChange={(auto_zuordnen) => setWerte({ ...werte, auto_zuordnen })}
              />
            </div>
          </Abschnitt>
        )}

        <Abschnitt titel="Hinweise">
          <div className="sm:col-span-2">
            <Textbereich label="Beschreibung" rows={3} {...feld('beschreibung')} />
          </div>
          <div className="sm:col-span-2">
            <Textbereich label="Rechtsgrundlage" rows={2} placeholder="z. B. § 29 StVZO" {...feld('grundlage')} />
          </div>
          <div className="sm:col-span-2">
            <Schalter label="Aktiv" checked={werte.aktiv} onChange={(aktiv) => setWerte({ ...werte, aktiv })} />
          </div>
        </Abschnitt>

        {pruefart && <Hinweis>Änderungen am Intervall gelten ab der nächsten Erledigung. Offene Fälligkeiten bleiben unverändert.</Hinweis>}
        {Object.keys(fehler).length > 0 && <Hinweis art="fehler">Bitte markierte Felder prüfen.</Hinweis>}
        {speichern.error && <Hinweis art="fehler">{speichern.error.message}</Hinweis>}
        <div className="flex flex-wrap gap-3">
          <Knopf type="submit" laedt={speichern.isPending}>
            Speichern
          </Knopf>
          <Knopf type="button" variante="leise" onClick={() => navigate('/admin/pruefarten')}>
            Abbrechen
          </Knopf>
        </div>
      </form>
    </>
  )
}
