import { Link } from 'react-router'
import { ClipboardCheck, FileSpreadsheet, Plus, Users, UsersRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { KnopfLink, Seitenkopf } from '@/components/ui'
import { useKolonnen, useMitarbeiterListe, usePruefarten } from '@/lib/api'

function Kachel({ to, icon, titel, text }: { to: string; icon: ReactNode; titel: string; text: string }) {
  return (
    <Link
      to={to}
      className="group flex min-h-32 flex-col justify-between gap-4 rounded-2xl border border-linie bg-flaeche p-5 transition-[transform,background-color] duration-150 hover:-translate-y-0.5 hover:bg-flaeche-2 focus-visible:outline-3 focus-visible:outline-signal"
    >
      <span className="flex size-12 items-center justify-center rounded-xl bg-signal text-signal-tinte">{icon}</span>
      <span>
        <span className="ueberschrift block text-2xl">{titel}</span>
        <span className="text-tinte-2">{text}</span>
      </span>
    </Link>
  )
}

export default function AdminStart() {
  const pruefarten = usePruefarten()
  const mitarbeiter = useMitarbeiterListe()
  const kolonnen = useKolonnen()
  const anzahl = (n: number | undefined, wort: string) => (n === undefined ? '…' : `${n} ${wort}`)

  return (
    <>
      <Seitenkopf
        titel="Verwaltung"
        aktionen={
          <KnopfLink to="/fahrzeuge/neu">
            <Plus className="size-5" /> Fahrzeug
          </KnopfLink>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kachel
          to="/admin/mitarbeiter"
          icon={<Users className="size-6" />}
          titel="Mitarbeiter"
          text={`${anzahl(mitarbeiter.data?.filter((m) => m.aktiv).length, 'aktiv')} · Zugänge vergeben`}
        />
        <Kachel
          to="/admin/kolonnen"
          icon={<UsersRound className="size-6" />}
          titel="Kolonnen"
          text={anzahl(kolonnen.data?.filter((k) => k.aktiv).length, 'aktiv')}
        />
        <Kachel
          to="/admin/pruefarten"
          icon={<ClipboardCheck className="size-6" />}
          titel="Prüfarten"
          text={`${anzahl(pruefarten.data?.filter((p) => p.aktiv).length, 'aktiv')} · Intervalle & Regeln`}
        />
        <Kachel to="/admin/import" icon={<FileSpreadsheet className="size-6" />} titel="Import" text="Fahrzeuge & Mitarbeiter aus CSV" />
      </div>
    </>
  )
}
