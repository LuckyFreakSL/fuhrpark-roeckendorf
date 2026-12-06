import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, Pencil, Plus, X } from 'lucide-react'
import { Eingabe, Hinweis, Knopf, Laden, Leer, Seitenkopf } from '@/components/ui'
import { SCHLUESSEL, useFahrzeuge, useKolonnen, useMitarbeiterListe } from '@/lib/api'
import type { Tables } from '@/lib/database.types'
import { personName } from '@/lib/labels'
import { fehlertext, supabase } from '@/lib/supabase'

type Kolonne = Tables<'kolonnen'>

function useKolonneAendern() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (aenderung: { id?: string; name?: string; aktiv?: boolean }) => {
      const { id, ...werte } = aenderung
      const { error } = id
        ? await supabase.from('kolonnen').update(werte).eq('id', id)
        : await supabase.from('kolonnen').insert({ name: werte.name ?? '' })
      if (error) throw new Error(fehlertext(error))
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SCHLUESSEL.kolonnen }),
  })
}

export default function KolonnenSeite() {
  const kolonnen = useKolonnen()
  const mitarbeiter = useMitarbeiterListe()
  const fahrzeuge = useFahrzeuge()
  const aendern = useKolonneAendern()
  const [neu, setNeu] = useState('')

  const anlegen = (e: FormEvent) => {
    e.preventDefault()
    const name = neu.trim()
    if (!name) return
    aendern.mutate({ name }, { onSuccess: () => setNeu('') })
  }

  if (kolonnen.error) return <Hinweis art="fehler">{kolonnen.error.message}</Hinweis>
  if (!kolonnen.data) return <Laden />

  return (
    <>
      <Link to="/admin" className="mb-4 inline-flex min-h-11 items-center gap-1 text-tinte-2 hover:text-tinte">
        <ArrowLeft className="size-5" /> Verwaltung
      </Link>
      <Seitenkopf titel="Kolonnen" unter="Fahrzeuge werden Kolonnen zugeordnet – Kolonnenführer können sie umhängen." />

      <form onSubmit={anlegen} className="mb-6 flex max-w-xl items-end gap-2">
        <div className="flex-1">
          <Eingabe label="Neue Kolonne" placeholder="z. B. Kolonne Nord" value={neu} onChange={(e) => setNeu(e.target.value)} />
        </div>
        <Knopf type="submit" laedt={aendern.isPending} icon={<Plus className="size-5" />}>
          Anlegen
        </Knopf>
      </form>
      {aendern.error && <Hinweis art="fehler">{aendern.error.message}</Hinweis>}

      {kolonnen.data.length === 0 ? (
        <Leer titel="Noch keine Kolonnen" />
      ) : (
        <ul className="grid max-w-3xl gap-2">
          {kolonnen.data.map((k) => (
            <KolonneZeile
              key={k.id}
              kolonne={k}
              fuehrer={(mitarbeiter.data ?? []).filter((m) => m.kolonne_id === k.id && m.rolle === 'kolonnenfuehrer' && m.aktiv)}
              fahrzeuge={(fahrzeuge.data ?? []).filter((f) => f.kolonne_id === k.id).length}
            />
          ))}
        </ul>
      )}
    </>
  )
}

function KolonneZeile({ kolonne, fuehrer, fahrzeuge }: { kolonne: Kolonne; fuehrer: Tables<'mitarbeiter'>[]; fahrzeuge: number }) {
  const aendern = useKolonneAendern()
  const [bearbeiten, setBearbeiten] = useState(false)
  const [name, setName] = useState(kolonne.name)

  const speichern = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    aendern.mutate({ id: kolonne.id, name: name.trim() }, { onSuccess: () => setBearbeiten(false) })
  }

  return (
    <li className={`rounded-xl border border-linie bg-flaeche px-4 py-3 ${kolonne.aktiv ? '' : 'opacity-60'}`}>
      {bearbeiten ? (
        <form onSubmit={speichern} className="flex items-end gap-2">
          <div className="flex-1">
            <Eingabe label="Name" value={name} autoFocus onChange={(e) => setName(e.target.value)} />
          </div>
          <Knopf type="submit" laedt={aendern.isPending} aria-label="Speichern" icon={<Check className="size-5" />} />
          <Knopf type="button" variante="leise" aria-label="Abbrechen" icon={<X className="size-5" />} onClick={() => setBearbeiten(false)} />
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold">{kolonne.name}</p>
            <p className="text-sm text-tinte-2">
              {fahrzeuge} Fahrzeug{fahrzeuge === 1 ? '' : 'e'} · KF: {fuehrer.length ? fuehrer.map(personName).join(', ') : 'keiner'}
            </p>
          </div>
          <Knopf variante="leise" aria-label="Umbenennen" icon={<Pencil className="size-5" />} onClick={() => setBearbeiten(true)} />
          <Knopf variante="flach" laedt={aendern.isPending} onClick={() => aendern.mutate({ id: kolonne.id, aktiv: !kolonne.aktiv })}>
            {kolonne.aktiv ? 'Deaktivieren' : 'Aktivieren'}
          </Knopf>
        </div>
      )}
      {aendern.error && <p className="mt-2 text-sm text-rot">{aendern.error.message}</p>}
    </li>
  )
}
