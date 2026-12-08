import { describe, expect, it } from 'vitest'
import { normalizeConcept, prettyName, matchMerchant, isNotSubscription } from '../../src/detection'

describe('normalizeConcept', () => {
  it.each([
    ['COMPRA TARJ. 4417 NETFLIX.COM 12/11', 'netflix'],
    ['SPOTIFY P1A2B3C4 STOCKHOLM', 'spotify stockholm'],
    ['RECIBO GIMNASIO BARRIO FIT', 'gimnasio barrio fit'],
    ['ADEUDO SEPA TELEFONIA EJEMPLO SA', 'telefonia ejemplo'],
    ['PAYPAL *NFLX EU', 'nflx'],
    ['PAYPAL *CANVA PRO', 'canva pro'],
    ['Pago con tarjeta en DISNEY PLUS 03/02/2025', 'disney plus'],
    ['APPLE.COM/BILL ITUNES.COM', 'apple itunes'],
    ['COMPRA TARJ. ****1234 MERCADONA VALENCIA', 'mercadona valencia'],
    ['Adeudo recibo Iberdrola Clientes S.A.U. Ref. 99887766', 'iberdrola clientes'],
  ])('%s → %s', (input, expected) => expect(normalizeConcept(input)).toBe(expected))

  it('no deja el concepto vacío', () => {
    expect(normalizeConcept('RECIBO')).toBe('recibo')
  })
})

describe('prettyName', () => {
  it('pone mayúsculas', () => expect(prettyName('gimnasio barrio fit')).toBe('Gimnasio Barrio Fit'))
})

describe('matchMerchant', () => {
  it.each([
    ['netflix', 'netflix'],
    ['nflx', 'netflix'],
    ['amazon prime', 'amazon-prime'],
    ['disneyplus', 'disney-plus'],
    ['apple itunes', 'apple'],
    ['gimnasio barrio fit', 'gimnasio'],
    ['telefonia ejemplo', 'telefonia'],
    ['repsol luz', 'repsol-luz'],
    ['google youtube premium', 'youtube-premium'],
  ])('%s → %s', (input, id) => expect(matchMerchant(input)?.id).toBe(id))

  it('no inventa coincidencias', () => {
    expect(matchMerchant('mercadona valencia')).toBeUndefined()
    expect(matchMerchant('papeleria o2c')).toBeUndefined()
    expect(matchMerchant('axarquia bar')).toBeUndefined()
  })
})

describe('isNotSubscription', () => {
  it.each(['mercadona valencia', 'bizum enviado amigo', 'gasolinera repsol km', 'cajero automatico'])('%s', (s) =>
    expect(isNotSubscription(s)).toBe(true),
  )
  it('no descarta servicios', () => expect(isNotSubscription('netflix')).toBe(false))
})
