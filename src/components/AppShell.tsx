import { NavLink, Outlet } from 'react-router'
import { Gauge, LogOut, Moon, Settings, Sun, Truck } from 'lucide-react'
import { useState, type ComponentType } from 'react'
import { useAuth } from '@/features/auth/AuthProvider'
import { ROLLE_LABEL } from '@/lib/labels'
import { istDunkel, setzeTheme } from '@/lib/theme'

interface NavPunkt {
  ziel: string
  text: string
  Icon: ComponentType<{ className?: string }>
  ende?: boolean
}

export function AppShell() {
  const { profil, istAdmin, istLeitung, abmelden } = useAuth()
  const [dunkel, setDunkel] = useState(istDunkel)

  const punkte: NavPunkt[] = [
    { ziel: '/', text: istLeitung ? 'Übersicht' : 'Start', Icon: Gauge, ende: true },
    { ziel: '/fahrzeuge', text: 'Fahrzeuge', Icon: Truck },
    ...(istAdmin ? [{ ziel: '/admin', text: 'Admin', Icon: Settings }] : []),
  ]

  const themeWechseln = () => {
    setzeTheme(!dunkel)
    setDunkel(!dunkel)
  }

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      {/* Seitenleiste ab Tablet */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-linie bg-flaeche px-4 py-6 md:flex">
        <Marke />
        <nav aria-label="Hauptnavigation" className="mt-8 flex flex-col gap-1">
          {punkte.map((p) => (
            <NavLink
              key={p.ziel}
              to={p.ziel}
              end={p.ende}
              className={({ isActive }) =>
                `flex min-h-14 items-center gap-3 rounded-xl px-4 font-cond text-lg font-bold uppercase tracking-wide transition-colors ${
                  isActive ? 'bg-tinte text-grund' : 'text-tinte-2 hover:bg-flaeche-2 hover:text-tinte'
                }`
              }
            >
              <p.Icon className="size-5" />
              {p.text}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 border-t border-linie pt-4">
          {profil && (
            <p className="px-1 text-sm">
              <span className="font-semibold">
                {profil.vorname} {profil.nachname}
              </span>
              <br />
              <span className="text-tinte-2">{ROLLE_LABEL[profil.rolle]}</span>
            </p>
          )}
          <div className="flex gap-2">
            <ThemeKnopf dunkel={dunkel} onClick={themeWechseln} />
            <AbmeldenKnopf onClick={abmelden} />
          </div>
        </div>
      </aside>

      {/* Kopfzeile Handy */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-linie bg-grund/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
        <div className="py-3">
          <Marke klein />
        </div>
        <div className="flex gap-1">
          <ThemeKnopf dunkel={dunkel} onClick={themeWechseln} />
          <AbmeldenKnopf onClick={abmelden} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-32 md:px-8 md:pt-10 md:pb-12">
        <Outlet />
      </main>

      {/* Tab-Leiste Handy */}
      <nav
        aria-label="Hauptnavigation"
        className="fixed inset-x-0 bottom-0 z-20 grid border-t border-linie bg-flaeche pb-[env(safe-area-inset-bottom)] md:hidden"
        style={{ gridTemplateColumns: `repeat(${punkte.length}, minmax(0, 1fr))` }}
      >
        {punkte.map((p) => (
          <NavLink
            key={p.ziel}
            to={p.ziel}
            end={p.ende}
            className={({ isActive }) =>
              `relative flex min-h-16 flex-col items-center justify-center gap-0.5 font-cond text-sm font-bold uppercase tracking-wide ${
                isActive ? 'text-tinte' : 'text-tinte-2'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute top-0 h-1 w-10 rounded-b bg-signal" aria-hidden />}
                <p.Icon className="size-6" />
                {p.text}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

function Marke({ klein }: { klein?: boolean }) {
  return (
    <div>
      <p className={`ueberschrift leading-none ${klein ? 'text-2xl' : 'text-3xl'}`}>
        Fuhrpark<span className="text-signal">.</span>
      </p>
      {!klein && <p className="kleinlabel mt-1">Röckendorf</p>}
    </div>
  )
}

function ThemeKnopf({ dunkel, onClick }: { dunkel: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="grid size-12 place-items-center rounded-xl text-tinte-2 hover:bg-flaeche-2 hover:text-tinte"
      aria-label={dunkel ? 'Helles Design' : 'Dunkles Design'}
    >
      {dunkel ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  )
}

function AbmeldenKnopf({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="grid size-12 place-items-center rounded-xl text-tinte-2 hover:bg-flaeche-2 hover:text-tinte"
      aria-label="Abmelden"
    >
      <LogOut className="size-5" />
    </button>
  )
}
