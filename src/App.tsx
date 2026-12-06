import { lazy, Suspense, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@/components/AppShell'
import { Hinweis, Knopf, Laden } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthProvider'
import { LoginSeite } from '@/features/auth/LoginSeite'
import { Dashboard } from '@/features/dashboard/Dashboard'
import { FahrerStart } from '@/features/fahrer/FahrerStart'
import { FahrzeugListe } from '@/features/fahrzeuge/FahrzeugListe'
import { FahrzeugAkte } from '@/features/fahrzeuge/FahrzeugAkte'

// Admin-Bereich nur bei Bedarf laden
const FahrzeugFormularSeite = lazy(() => import('@/features/fahrzeuge/FahrzeugFormularSeite'))
const AdminStart = lazy(() => import('@/features/admin/AdminStart'))
const PruefartenSeite = lazy(() => import('@/features/admin/PruefartenSeite'))
const PruefartFormularSeite = lazy(() => import('@/features/admin/PruefartFormularSeite'))
const MitarbeiterSeite = lazy(() => import('@/features/admin/MitarbeiterSeite'))
const KolonnenSeite = lazy(() => import('@/features/admin/KolonnenSeite'))
const ImportSeite = lazy(() => import('@/features/import/ImportSeite'))

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<NurAbgemeldet />} />
        <Route element={<Angemeldet />}>
          <Route index element={<StartJeRolle />} />
          <Route path="fahrzeuge" element={<FahrzeugListe />} />
          <Route path="fahrzeuge/neu" element={<NurAdmin><FahrzeugFormularSeite /></NurAdmin>} />
          <Route path="fahrzeuge/:id" element={<FahrzeugAkte />} />
          <Route path="fahrzeuge/:id/bearbeiten" element={<NurAdmin><FahrzeugFormularSeite /></NurAdmin>} />
          <Route path="admin" element={<NurAdmin><AdminStart /></NurAdmin>} />
          <Route path="admin/pruefarten" element={<NurAdmin><PruefartenSeite /></NurAdmin>} />
          <Route path="admin/pruefarten/neu" element={<NurAdmin><PruefartFormularSeite /></NurAdmin>} />
          <Route path="admin/pruefarten/:id" element={<NurAdmin><PruefartFormularSeite /></NurAdmin>} />
          <Route path="admin/mitarbeiter" element={<NurAdmin><MitarbeiterSeite /></NurAdmin>} />
          <Route path="admin/kolonnen" element={<NurAdmin><KolonnenSeite /></NurAdmin>} />
          <Route path="admin/import" element={<NurAdmin><ImportSeite /></NurAdmin>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

function NurAbgemeldet() {
  const { session, laedt } = useAuth()
  if (laedt) return <Laden />
  return session ? <Navigate to="/" replace /> : <LoginSeite />
}

function Angemeldet() {
  const { session, laedt, profil, profilFehler, abmelden } = useAuth()
  if (laedt) return <Laden text="Anmeldung wird geprüft …" />
  if (!session) return <Navigate to="/login" replace />
  if (!profil) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-5">
        <Hinweis art="fehler">
          {profilFehler ??
            'Dein Zugang ist mit keinem aktiven Mitarbeiter verknüpft. Bitte wende dich an das Büro.'}
        </Hinweis>
        <Knopf variante="flach" onClick={abmelden}>
          Abmelden
        </Knopf>
      </main>
    )
  }
  return (
    <Suspense fallback={<Laden />}>
      <AppShell />
    </Suspense>
  )
}

function StartJeRolle() {
  const { istLeitung } = useAuth()
  return istLeitung ? <Dashboard /> : <FahrerStart />
}

function NurAdmin({ children }: { children: ReactNode }) {
  const { istAdmin } = useAuth()
  if (!istAdmin) return <Navigate to="/" replace />
  return <Suspense fallback={<Laden />}>{children}</Suspense>
}
