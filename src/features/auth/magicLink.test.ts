import { describe, expect, it } from 'vitest'
import { bereinigeEingabe, leseAnmeldeEingabe } from './magicLink'

const LINK = 'https://beispiel.supabase.co/auth/v1/verify?token=pkce_abcdef0123456789abcdef&type=magiclink&redirect_to=https://x.example/'

describe('leseAnmeldeEingabe', () => {
  it('erkennt einen 6-stelligen Code, auch mit Leerzeichen', () => {
    expect(leseAnmeldeEingabe(' 123 456 ')).toEqual({ art: 'code', code: '123456' })
  })

  it('liest den Token aus einem eingefügten Anmelde-Link', () => {
    expect(leseAnmeldeEingabe(LINK)).toEqual({ art: 'link', tokenHash: 'pkce_abcdef0123456789abcdef' })
  })

  it('akzeptiert auch token_hash als Parameter', () => {
    expect(leseAnmeldeEingabe('https://a.example/?token_hash=abcdefabcdefabcdefabcdef')).toEqual({
      art: 'link',
      tokenHash: 'abcdefabcdefabcdefabcdef',
    })
  })

  it('lehnt zu kurze Codes, Links ohne Token und Unsinn ab', () => {
    expect(leseAnmeldeEingabe('12345')).toBeNull()
    expect(leseAnmeldeEingabe('https://a.example/?type=magiclink')).toBeNull()
    expect(leseAnmeldeEingabe('https://a.example/?token=<script>')).toBeNull()
    expect(leseAnmeldeEingabe('hallo')).toBeNull()
  })
})

describe('bereinigeEingabe', () => {
  it('lässt nur Ziffern stehen, höchstens 8', () => {
    expect(bereinigeEingabe('12a3-45 6789')).toBe('12345678')
  })

  it('lässt Links unverändert', () => {
    expect(bereinigeEingabe(` ${LINK} `)).toBe(LINK)
  })
})
