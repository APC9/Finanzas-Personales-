import { describe, expect, it } from 'vitest'
import { parseAmount, looksLikeMoney } from '../../src/parsers/numbers'
import { parseDate } from '../../src/parsers/dates'
import { decodeText } from '../../src/parsers/encoding'
import { guessDelimiter } from '../../src/parsers/csv'

describe('parseAmount', () => {
  it.each([
    ['12,99', 12.99],
    ['-12,99', -12.99],
    ['1.234,56', 1234.56],
    ['-1.234,56 €', -1234.56],
    ['1,234.56', 1234.56],
    ['12.99', 12.99],
    ['1.234', 1234],
    ['12,99-', -12.99],
    ['(12,99)', -12.99],
    ['+50,00', 50],
    ['−9,99', -9.99],
    ['1 234,56', 1234.56],
    ['EUR -3,50', -3.5],
  ])('%s → %s', (input, expected) => {
    expect(parseAmount(input)).toBeCloseTo(expected, 2)
  })
  it.each(['', 'NETFLIX', '12/11/2025', 'ES00 1234', 'abc12'])('no es importe: %s', (input) => {
    expect(parseAmount(input)).toBeNull()
  })
  it('acepta números', () => expect(parseAmount(-4.5)).toBe(-4.5))
})

describe('looksLikeMoney', () => {
  it('reconoce importes con dos decimales', () => {
    expect(looksLikeMoney('1.234,56')).toBe(true)
    expect(looksLikeMoney('12,99')).toBe(true)
    expect(looksLikeMoney('12.99')).toBe(true)
    expect(looksLikeMoney('4417')).toBe(false)
    expect(looksLikeMoney('12/11')).toBe(false)
  })
})

describe('parseDate', () => {
  it.each([
    ['03/04/2025', '2025-04-03'],
    ['3/4/25', '2025-04-03'],
    ['03-04-2025', '2025-04-03'],
    ['03.04.2025', '2025-04-03'],
    ['2025-04-03', '2025-04-03'],
    ['2025-04-03 10:15:00', '2025-04-03'],
    ['12 nov 2025', '2025-11-12'],
    ['12-NOV-25', '2025-11-12'],
    ['1 ene. 2025', '2025-01-01'],
    ['45658', '2025-01-01'],
  ])('%s → %s', (input, expected) => expect(parseDate(input)).toBe(expected))
  it.each(['31/02/2025', '12,99', 'hola', '2025', '99/99/9999'])('no es fecha: %s', (input) => {
    expect(parseDate(input)).toBeNull()
  })
})

describe('decodeText', () => {
  it('detecta UTF-8', () => {
    const r = decodeText(new TextEncoder().encode('Concepto;Pérez'))
    expect(r).toEqual({ text: 'Concepto;Pérez', encoding: 'utf-8' })
  })
  it('detecta Windows-1252', () => {
    const bytes = new Uint8Array([0x50, 0xe9, 0x72, 0x65, 0x7a, 0x20, 0xd1]) // "Pérez Ñ"
    expect(decodeText(bytes)).toEqual({ text: 'Pérez Ñ', encoding: 'windows-1252' })
  })
  it('quita el BOM', () => {
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x41])).text).toBe('A')
  })
})

describe('guessDelimiter', () => {
  it('ignora las líneas de cabecera del banco', () => {
    const text = 'Titular: Persona, Inventada\n\nFecha;Concepto;Importe\n01/01/2025;A, B;-1,00\n02/01/2025;C;-2,00'
    expect(guessDelimiter(text)).toBe(';')
  })
  it('reconoce comas y tabuladores', () => {
    expect(guessDelimiter('a,b,c\n1,2,3\n4,5,6')).toBe(',')
    expect(guessDelimiter('a\tb\tc\n1\t2\t3')).toBe('\t')
  })
})
