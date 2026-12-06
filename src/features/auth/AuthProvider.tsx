import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { pruefeOptional, supabase } from '@/lib/supabase'
import type { Tables } from '@/lib/database.types'

export type Profil = Tables<'mitarbeiter'>

interface AuthZustand {
  session: Session | null
  laedt: boolean
  profil: Profil | null
  profilFehler: string | null
  istAdmin: boolean
  istLeitung: boolean
  abmelden: () => Promise<void>
}

const AuthKontext = createContext<AuthZustand | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLaedt, setSessionLaedt] = useState(true)
  const queryClient = useQueryClient()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLaedt(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, neu) => setSession(neu))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  const profilAbfrage = useQuery({
    queryKey: ['profil', userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async () =>
      pruefeOptional(await supabase.from('mitarbeiter').select('*').eq('user_id', userId!).eq('aktiv', true).maybeSingle()),
  })

  const wert = useMemo<AuthZustand>(() => {
    const profil = profilAbfrage.data ?? null
    return {
      session,
      laedt: sessionLaedt || (!!userId && profilAbfrage.isPending),
      profil,
      profilFehler: profilAbfrage.error ? profilAbfrage.error.message : null,
      istAdmin: profil?.rolle === 'admin',
      istLeitung: profil?.rolle === 'admin' || profil?.rolle === 'kolonnenfuehrer',
      abmelden: async () => {
        await supabase.auth.signOut()
        queryClient.clear()
      },
    }
  }, [session, sessionLaedt, userId, profilAbfrage.data, profilAbfrage.isPending, profilAbfrage.error, queryClient])

  return <AuthKontext.Provider value={wert}>{children}</AuthKontext.Provider>
}

export function useAuth(): AuthZustand {
  const kontext = useContext(AuthKontext)
  if (!kontext) throw new Error('useAuth muss innerhalb von <AuthProvider> verwendet werden')
  return kontext
}
