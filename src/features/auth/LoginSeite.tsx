import { useState, type FormEvent } from 'react'
import { KeyRound, Mail } from 'lucide-react'
import { Eingabe, Hinweis, Knopf } from '@/components/ui'
import { fehlertext, istKonfiguriert, supabase } from '@/lib/supabase'
import { bereinigeEingabe, leseAnmeldeEingabe } from './magicLink'
import { istGueltigePin, istGueltigePersonalnummer, pinLoginAdresse, PIN_LAENGE } from '@shared/zugang.ts'

type Modus = 'buero' | 'fahrer'
const MODUS_SPEICHER = 'login-modus'

export function LoginSeite() {
  const [modus, setModus] = useState<Modus>(() =>
    localStorage.getItem(MODUS_SPEICHER) === 'fahrer' ? 'fahrer' : 'buero',
  )

  const wechsle = (m: Modus) => {
    setModus(m)
    localStorage.setItem(MODUS_SPEICHER, m)
  }

  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <p className="kleinlabel">Röckendorf Dienstleistungen</p>
          <h1 className="ueberschrift text-6xl leading-[0.9]">
            Fuhr
            <br />
            park<span className="text-signal">.</span>
          </h1>
        </div>

        {!istKonfiguriert && (
          <div className="mb-6">
            <Hinweis art="fehler">
              Supabase ist nicht konfiguriert. Bitte <code>.env.local</code> anlegen (siehe README).
            </Hinweis>
          </div>
        )}

        <div role="tablist" aria-label="Anmeldeart" className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-flaeche-2 p-1">
          {(
            [
              ['buero', 'Büro', Mail],
              ['fahrer', 'Fahrer', KeyRound],
            ] as const
          ).map(([wert, text, Icon]) => (
            <button
              key={wert}
              role="tab"
              type="button"
              aria-selected={modus === wert}
              onClick={() => wechsle(wert)}
              className={`flex min-h-14 items-center justify-center gap-2 rounded-xl font-cond text-lg font-bold uppercase tracking-wide transition-colors ${
                modus === wert ? 'bg-flaeche text-tinte shadow-karte' : 'text-tinte-2'
              }`}
            >
              <Icon className="size-5" aria-hidden />
              {text}
            </button>
          ))}
        </div>

        {modus === 'buero' ? <EmailCodeLogin /> : <PinLogin />}
      </div>
    </main>
  )
}

function EmailCodeLogin() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [codeGesendet, setCodeGesendet] = useState(false)
  const [laedt, setLaedt] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const [hinweisVerzoegert, setHinweisVerzoegert] = useState(false)

  const codeAnfordern = async (e: FormEvent) => {
    e.preventDefault()
    setFehler(null)
    setLaedt(true)
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false },
    })
    setLaedt(false)
    // 504: Der Mailversand hat das Zeitlimit überschritten – die Mail kommt meist trotzdem an
    if (error && error.status !== 504) return setFehler(fehlertext(error))
    setHinweisVerzoegert(Boolean(error))
    setCodeGesendet(true)
  }

  const codePruefen = async (e: FormEvent) => {
    e.preventDefault()
    setFehler(null)
    const eingabe = leseAnmeldeEingabe(code)
    if (!eingabe) return setFehler('Bitte den 6-stelligen Code oder den kompletten Link aus der E-Mail einfügen.')
    setLaedt(true)
    const { error } =
      eingabe.art === 'code'
        ? await supabase.auth.verifyOtp({ email: email.trim(), token: eingabe.code, type: 'email' })
        : await supabase.auth.verifyOtp({ token_hash: eingabe.tokenHash, type: 'email' })
    setLaedt(false)
    if (error) setFehler(fehlertext(error))
  }

  if (!codeGesendet) {
    return (
      <form onSubmit={codeAnfordern} className="flex flex-col gap-4">
        <Eingabe
          label="E-Mail-Adresse"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {fehler && <Hinweis art="fehler">{fehler}</Hinweis>}
        <Knopf type="submit" laedt={laedt}>
          Code per E-Mail senden
        </Knopf>
        {email.includes('@') && (
          <Knopf variante="leise" onClick={() => setCodeGesendet(true)}>
            Ich habe schon einen Code
          </Knopf>
        )}
      </form>
    )
  }

  return (
    <form onSubmit={codePruefen} className="flex flex-col gap-4">
      <Hinweis>
        {hinweisVerzoegert ? (
          <>
            Der Versand an <strong>{email}</strong> dauert gerade länger. Der Code kommt meist trotzdem in den nächsten Minuten – sonst
            neu anfordern.
          </>
        ) : (
          <>
            Wir haben einen Code an <strong>{email}</strong> geschickt. Bitte hier eintippen – nicht auf einen Link klicken.
          </>
        )}
      </Hinweis>
      <Eingabe
        label="Code aus der E-Mail"
        inputMode={code.startsWith('http') ? 'url' : 'numeric'}
        autoComplete="one-time-code"
        required
        autoFocus
        className={code.startsWith('http') ? 'text-sm' : 'text-center font-cond text-3xl tracking-[0.4em]'}
        value={code}
        onChange={(e) => setCode(bereinigeEingabe(e.target.value))}
      />
      <p className="text-sm text-tinte-2">Kam ein Link statt eines Codes? Link kopieren (nicht anklicken) und hier einfügen.</p>
      {fehler && <Hinweis art="fehler">{fehler}</Hinweis>}
      <Knopf type="submit" laedt={laedt}>
        Anmelden
      </Knopf>
      <Knopf variante="leise" onClick={() => setCodeGesendet(false)}>
        Andere E-Mail / Code neu anfordern
      </Knopf>
    </form>
  )
}

function PinLogin() {
  const [nummer, setNummer] = useState('')
  const [pin, setPin] = useState('')
  const [laedt, setLaedt] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)

  const anmelden = async (e: FormEvent) => {
    e.preventDefault()
    setFehler(null)
    if (!istGueltigePersonalnummer(nummer)) return setFehler('Bitte eine gültige Personalnummer eingeben.')
    if (!istGueltigePin(pin)) return setFehler(`Die PIN hat ${PIN_LAENGE} Ziffern.`)
    setLaedt(true)
    const { error } = await supabase.auth.signInWithPassword({ email: pinLoginAdresse(nummer), password: pin })
    setLaedt(false)
    if (error) setFehler(fehlertext(error))
  }

  return (
    <form onSubmit={anmelden} className="flex flex-col gap-4">
      <Eingabe
        label="Personalnummer"
        autoComplete="username"
        autoCapitalize="none"
        required
        value={nummer}
        onChange={(e) => setNummer(e.target.value)}
      />
      <Eingabe
        label="PIN"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        maxLength={PIN_LAENGE}
        required
        className="font-cond text-2xl tracking-[0.4em]"
        hinweis="Die PIN bekommst du vom Büro."
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
      />
      {fehler && <Hinweis art="fehler">{fehler}</Hinweis>}
      <Knopf type="submit" laedt={laedt}>
        Anmelden
      </Knopf>
    </form>
  )
}
