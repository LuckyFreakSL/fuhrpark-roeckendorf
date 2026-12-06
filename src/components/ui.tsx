import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { Link, type LinkProps } from 'react-router'
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from 'lucide-react'
import type { Ampel } from '@shared/fristen/ampel.ts'
import { AMPEL_LABEL } from '@/lib/labels'

// ---------------------------------------------------------------------------
// Knöpfe – mind. 56 px hoch, auch mit Handschuhen treffsicher
// ---------------------------------------------------------------------------
type Variante = 'signal' | 'flach' | 'gefahr' | 'leise'

const KNOPF_BASIS =
  'inline-flex min-h-14 select-none items-center justify-center gap-2 rounded-xl px-5 font-cond text-lg font-bold uppercase tracking-wide transition-[transform,background-color,box-shadow] duration-150 ease-raus active:translate-y-px disabled:pointer-events-none disabled:opacity-50'

const KNOPF_VARIANTE: Record<Variante, string> = {
  signal: 'bg-signal text-signal-tinte shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)] hover:brightness-105',
  flach: 'border-2 border-linie bg-flaeche text-tinte hover:border-tinte-2',
  gefahr: 'bg-rot text-white shadow-[inset_0_-3px_0_rgb(0_0_0/0.2)] hover:brightness-110',
  leise: 'text-tinte-2 hover:bg-flaeche-2 hover:text-tinte',
}

export function knopfKlassen(variante: Variante = 'signal', extra = ''): string {
  return `${KNOPF_BASIS} ${KNOPF_VARIANTE[variante]} ${extra}`
}

interface KnopfProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  laedt?: boolean
  icon?: ReactNode
}

export function Knopf({ variante = 'signal', laedt, icon, className = '', children, disabled, ...rest }: KnopfProps) {
  return (
    <button
      type="button"
      className={knopfKlassen(variante, className)}
      disabled={disabled || laedt}
      aria-busy={laedt}
      {...rest}
    >
      {laedt ? <Loader2 className="size-5 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  )
}

export function KnopfLink({ variante = 'signal', className = '', ...rest }: LinkProps & { variante?: Variante }) {
  return <Link className={knopfKlassen(variante, className)} {...rest} />
}

// ---------------------------------------------------------------------------
// Formularfelder
// ---------------------------------------------------------------------------
const EINGABE =
  'block w-full min-h-[52px] rounded-xl border-2 border-linie bg-flaeche px-4 py-2.5 text-tinte placeholder:text-tinte-2/60 transition-colors focus:border-signal focus:outline-none aria-[invalid=true]:border-rot'

interface FeldRahmenProps {
  label: string
  hinweis?: string
  fehler?: string | null
  children: (id: string, beschreibung: string | undefined) => ReactNode
}

function FeldRahmen({ label, hinweis, fehler, children }: FeldRahmenProps) {
  const id = useId()
  const beschreibung = fehler || hinweis ? `${id}-info` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="kleinlabel">
        {label}
      </label>
      {children(id, beschreibung)}
      {(fehler || hinweis) && (
        <p id={beschreibung} className={`text-sm ${fehler ? 'font-medium text-rot' : 'text-tinte-2'}`}>
          {fehler || hinweis}
        </p>
      )}
    </div>
  )
}

type MitLabel = { label: string; hinweis?: string; fehler?: string | null }

export function Eingabe({ label, hinweis, fehler, className = '', ...rest }: MitLabel & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <FeldRahmen label={label} hinweis={hinweis} fehler={fehler}>
      {(id, info) => (
        <input id={id} aria-describedby={info} aria-invalid={!!fehler} className={`${EINGABE} ${className}`} {...rest} />
      )}
    </FeldRahmen>
  )
}

export function Auswahl({
  label,
  hinweis,
  fehler,
  children,
  className = '',
  ...rest
}: MitLabel & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <FeldRahmen label={label} hinweis={hinweis} fehler={fehler}>
      {(id, info) => (
        <select id={id} aria-describedby={info} aria-invalid={!!fehler} className={`${EINGABE} ${className}`} {...rest}>
          {children}
        </select>
      )}
    </FeldRahmen>
  )
}

export function Textbereich({ label, hinweis, fehler, ...rest }: MitLabel & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <FeldRahmen label={label} hinweis={hinweis} fehler={fehler}>
      {(id, info) => (
        <textarea id={id} aria-describedby={info} aria-invalid={!!fehler} rows={3} className={EINGABE} {...rest} />
      )}
    </FeldRahmen>
  )
}

export function Schalter({
  label,
  hinweis,
  checked,
  onChange,
}: {
  label: string
  hinweis?: string
  checked: boolean
  onChange: (wert: boolean) => void
}) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-4 rounded-xl border-2 border-linie bg-flaeche px-4 py-2">
      <input
        type="checkbox"
        className="size-7 shrink-0 accent-[var(--signal)]"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="flex flex-col">
        <span className="font-medium">{label}</span>
        {hinweis && <span className="text-sm text-tinte-2">{hinweis}</span>}
      </span>
    </label>
  )
}

// ---------------------------------------------------------------------------
// Ampel – Farbe nie allein: immer mit Text bzw. Form
// ---------------------------------------------------------------------------
const AMPEL_PUNKT: Record<Ampel, string> = { gruen: 'bg-gruen', gelb: 'bg-gelb', rot: 'bg-rot' }
const AMPEL_FLAECHE: Record<Ampel, string> = {
  gruen: 'bg-gruen-hell text-gruen',
  gelb: 'bg-gelb-hell text-gelb',
  rot: 'bg-rot-hell text-rot',
}
export const AMPEL_RAND: Record<Ampel, string> = {
  gruen: 'border-l-gruen',
  gelb: 'border-l-gelb',
  rot: 'border-l-rot',
}

export function AmpelMarke({ ampel, text }: { ampel: Ampel; text?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-cond text-sm font-bold uppercase tracking-wide ${AMPEL_FLAECHE[ampel]}`}
    >
      <span className={`size-2.5 rounded-full ${AMPEL_PUNKT[ampel]}`} aria-hidden />
      {text ?? AMPEL_LABEL[ampel]}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Layout-Bausteine
// ---------------------------------------------------------------------------
export function Seitenkopf({ titel, unter, aktionen }: { titel: string; unter?: ReactNode; aktionen?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="ueberschrift text-4xl leading-none md:text-5xl">{titel}</h1>
        {unter && <div className="mt-2 text-tinte-2">{unter}</div>}
      </div>
      {aktionen && <div className="flex flex-wrap gap-2">{aktionen}</div>}
    </header>
  )
}

export function Karte({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-linie bg-flaeche p-5 shadow-karte ${className}`}>{children}</section>
}

const HINWEIS_STIL = {
  info: { klasse: 'border-linie bg-flaeche-2 text-tinte', Icon: Info },
  fehler: { klasse: 'border-rot/40 bg-rot-hell text-rot', Icon: AlertTriangle },
  erfolg: { klasse: 'border-gruen/40 bg-gruen-hell text-gruen', Icon: CheckCircle2 },
} as const

export function Hinweis({ art = 'info', children }: { art?: keyof typeof HINWEIS_STIL; children: ReactNode }) {
  const { klasse, Icon } = HINWEIS_STIL[art]
  return (
    <div role={art === 'fehler' ? 'alert' : 'status'} className={`flex gap-3 rounded-xl border-2 p-4 ${klasse}`}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 font-medium">{children}</div>
    </div>
  )
}

export function Laden({ text = 'Lädt …' }: { text?: string }) {
  return (
    <div className="flex items-center gap-3 py-10 text-tinte-2" role="status">
      <Loader2 className="size-6 animate-spin" aria-hidden />
      {text}
    </div>
  )
}

export function Leer({ titel, children }: { titel: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-linie px-6 py-12 text-center">
      <p className="ueberschrift text-2xl text-tinte-2">{titel}</p>
      {children && <div className="mt-3 text-tinte-2">{children}</div>}
    </div>
  )
}

export function Chip({ aktiv, onClick, children }: { aktiv: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={aktiv}
      onClick={onClick}
      className={`min-h-11 rounded-full border-2 px-4 font-cond text-base font-semibold uppercase tracking-wide transition-colors ${
        aktiv ? 'border-tinte bg-tinte text-grund' : 'border-linie bg-flaeche text-tinte-2 hover:border-tinte-2'
      }`}
    >
      {children}
    </button>
  )
}

// ---------------------------------------------------------------------------
// Dialog – natives <dialog>, auf dem Handy als Bottom-Sheet
// ---------------------------------------------------------------------------
export function Dialog({
  offen,
  titel,
  onSchliessen,
  children,
}: {
  offen: boolean
  titel: string
  onSchliessen: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (offen && !d.open) d.showModal()
    if (!offen && d.open) d.close()
  }, [offen])

  return (
    <dialog
      ref={ref}
      onClose={onSchliessen}
      onCancel={onSchliessen}
      aria-label={titel}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-3xl border border-linie bg-flaeche p-0 text-tinte shadow-karte backdrop:bg-black/50 md:m-auto md:max-w-xl md:rounded-3xl"
    >
      {offen && (
        <div className="flex max-h-[92dvh] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-linie px-5 py-3">
            <h2 className="ueberschrift text-2xl">{titel}</h2>
            <button
              type="button"
              onClick={onSchliessen}
              className="grid size-12 place-items-center rounded-full hover:bg-flaeche-2"
              aria-label="Schließen"
            >
              <X className="size-6" />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
        </div>
      )}
    </dialog>
  )
}
