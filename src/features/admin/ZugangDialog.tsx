import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { KeyRound, Mail, ShieldOff } from 'lucide-react'
import { Dialog, Hinweis, Knopf } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthProvider'
import { SCHLUESSEL } from '@/lib/api'
import type { Tables } from '@/lib/database.types'
import { personName } from '@/lib/labels'
import { supabase } from '@/lib/supabase'

type Aktion = 'email' | 'pin' | 'entziehen'

export const ZUGANG_LABEL: Record<Tables<'mitarbeiter'>['zugang'], string> = {
  keiner: 'Kein Zugang',
  email: 'Code per E-Mail',
  pin: 'Personalnummer + PIN',
}

/** Ruft die Edge Function auf – nur dort liegt der Service-Schlüssel. Bei „pin“ kommt die neue PIN zurück. */
async function zugangSetzen(body: { mitarbeiter_id: string; aktion: Aktion }): Promise<string | null> {
  const { data, error } = await supabase.functions.invoke<{ ok: boolean; fehler?: string; pin?: string }>('mitarbeiter-zugang', { body })
  if (error) {
    const kontext: unknown = 'context' in error ? error.context : null
    if (kontext instanceof Response) {
      const antwort = (await kontext.json().catch(() => null)) as { fehler?: string } | null
      if (antwort?.fehler) throw new Error(antwort.fehler)
    }
    throw new Error(`Zugang konnte nicht geändert werden: ${error.message}`)
  }
  if (!data?.ok) throw new Error(data?.fehler ?? 'Zugang konnte nicht geändert werden.')
  return data.pin ?? null
}

export function ZugangDialog({ mitarbeiter, onSchliessen }: { mitarbeiter: Tables<'mitarbeiter'>; onSchliessen: () => void }) {
  const queryClient = useQueryClient()
  const { profil } = useAuth()
  const [vergebenePin, setVergebenePin] = useState<string | null>(null)
  const istSelbst = profil?.id === mitarbeiter.id

  const aendern = useMutation({
    mutationFn: (aktion: Aktion) => zugangSetzen({ mitarbeiter_id: mitarbeiter.id, aktion }),
    onSuccess: async (pin) => {
      await queryClient.invalidateQueries({ queryKey: SCHLUESSEL.mitarbeiter })
      if (pin) setVergebenePin(pin)
      else onSchliessen()
    },
  })

  return (
    <Dialog offen titel={`Zugang: ${personName(mitarbeiter)}`} onSchliessen={onSchliessen}>
      <div className="flex flex-col gap-5">
        <p>
          Aktuell: <strong>{ZUGANG_LABEL[mitarbeiter.zugang]}</strong>
        </p>

        {vergebenePin ? (
          <div className="rounded-2xl border-2 border-signal bg-flaeche-2 p-5">
            <p className="kleinlabel">Jetzt mitteilen – wird nicht wieder angezeigt</p>
            <p className="mt-2 text-lg">
              Personalnummer <strong className="font-cond text-3xl">{mitarbeiter.personalnummer}</strong>
            </p>
            <p className="text-lg">
              PIN <strong className="font-cond text-3xl tracking-[0.2em]">{vergebenePin}</strong>
            </p>
            <Knopf className="mt-4" onClick={onSchliessen}>
              Fertig
            </Knopf>
          </div>
        ) : (
          <>
            <section className="flex flex-col gap-3 rounded-2xl border border-linie p-4" aria-labelledby="zugang-email">
              <h3 id="zugang-email" className="font-semibold">
                Anmeldung per E-Mail-Code
              </h3>
              {mitarbeiter.email ? (
                <>
                  <p className="text-sm text-tinte-2">Code geht an {mitarbeiter.email}. Für Büro und Kolonnenführer empfohlen.</p>
                  <Knopf variante="flach" icon={<Mail className="size-5" />} laedt={aendern.isPending && aendern.variables === 'email'} onClick={() => aendern.mutate('email')}>
                    E-Mail-Zugang vergeben
                  </Knopf>
                </>
              ) : (
                <p className="text-sm text-tinte-2">Keine E-Mail hinterlegt.</p>
              )}
            </section>

            <section className="flex flex-col gap-3 rounded-2xl border border-linie p-4" aria-labelledby="zugang-pin">
              <h3 id="zugang-pin" className="font-semibold">
                Anmeldung mit Personalnummer + PIN
              </h3>
              {mitarbeiter.rolle !== 'fahrer' ? (
                <p className="text-sm text-tinte-2">Nur für Fahrer – Admins und Kolonnenführer melden sich per E-Mail-Code an.</p>
              ) : mitarbeiter.personalnummer ? (
                <>
                  <p className="text-sm text-tinte-2">Die App erzeugt eine zufällige 6-stellige PIN und zeigt sie einmal an.</p>
                  <Knopf
                    variante="flach"
                    icon={<KeyRound className="size-5" />}
                    laedt={aendern.isPending && aendern.variables === 'pin'}
                    onClick={() => aendern.mutate('pin')}
                  >
                    {mitarbeiter.zugang === 'pin' ? 'Neue PIN erzeugen' : 'PIN-Zugang vergeben'}
                  </Knopf>
                </>
              ) : (
                <p className="text-sm text-tinte-2">Zuerst eine Personalnummer hinterlegen.</p>
              )}
            </section>

            {mitarbeiter.zugang !== 'keiner' && !istSelbst && (
              <Knopf
                variante="gefahr"
                icon={<ShieldOff className="size-5" />}
                laedt={aendern.isPending && aendern.variables === 'entziehen'}
                onClick={() => {
                  if (window.confirm(`Zugang für ${personName(mitarbeiter)} wirklich entziehen?`)) aendern.mutate('entziehen')
                }}
              >
                Zugang entziehen
              </Knopf>
            )}
            {mitarbeiter.zugang !== 'keiner' && <p className="text-sm text-tinte-2">Ein neuer Zugang ersetzt den bisherigen.</p>}
          </>
        )}
        {aendern.error && <Hinweis art="fehler">{aendern.error.message}</Hinweis>}
      </div>
    </Dialog>
  )
}
