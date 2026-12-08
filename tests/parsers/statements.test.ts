import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readStatement, extractCharges } from '../../src/parsers'
import { detectColumns } from '../../src/parsers/detectColumns'
import { extractPdfItems, pdfItemsToTable } from '../../src/parsers/pdf'
import expected from '../fixtures/expected.json'

const fixture = (name: string) => new Uint8Array(readFileSync(join(__dirname, '..', 'fixtures', name)))

async function load(name: string) {
  const read = await readStatement(name, fixture(name))
  expect(read.suggestion).not.toBeNull()
  const result = extractCharges(read.table, read.suggestion!.mapping)
  return { read, result }
}

describe('extractos de bancos con atajo', () => {
  it.each([
    ['bbva.xlsx', 'bbva'],
    ['caixabank.xls', 'caixabank'],
    ['santander.xlsx', 'santander'],
    ['ing.xlsx', 'ing'],
    ['sabadell.csv', 'sabadell'],
    ['revolut.csv', 'revolut'],
    ['n26.csv', 'n26'],
  ])('%s', async (name, bankId) => {
    const { read, result } = await load(name)
    expect(read.suggestion!.bankId).toBe(bankId)
    expect(read.suggestion!.confidence).toBe('alta')
    expect(result.allCount).toBe(expected.total)
    expect(result.charges).toHaveLength(expected.charges)
    expect(result.from).toBe(expected.firstDate)
    expect(result.to).toBe(expected.lastDate)
    const netflix = result.charges.filter((c) => /netflix/i.test(c.description))
    expect(netflix).toHaveLength(12)
    expect(netflix[0].amount).toBeCloseTo(-12.99, 2)
    expect(netflix[11].amount).toBeCloseTo(-13.99, 2)
    expect(result.charges.every((c) => c.amount < 0)).toBe(true)
  })

  it('Sabadell en Windows-1252 conserva las tildes', async () => {
    const { result, read } = await load('sabadell.csv')
    expect(read.table.flat().join(' ')).toContain('Pérez')
    expect(result.allCount).toBe(expected.total)
  })
})

describe('bancos desconocidos (detección automática)', () => {
  it('columnas Cargo y Abono con cabeceras raras', async () => {
    const { read, result } = await load('desconocido-cargo-abono.csv')
    expect(read.suggestion!.bankId).toBeUndefined()
    const m = read.suggestion!.mapping
    expect(m.debit).toBe(2)
    expect(m.credit).toBe(3)
    expect(m.description).toEqual([1])
    expect(result.charges).toHaveLength(expected.charges)
    expect(result.allCount).toBe(expected.total)
  })

  it('archivo sin cabecera: deduce las columnas por el contenido y descarta el saldo', async () => {
    const { read, result } = await load('sin-cabecera.tsv.csv')
    const m = read.suggestion!.mapping
    expect(m.headerRow).toBe(-1)
    expect(m.date).toBe(0)
    expect(m.description).toEqual([1])
    expect(m.amount).toBe(2)
    expect(result.charges).toHaveLength(expected.charges)
  })

  it('cabecera mínima inventada', () => {
    const table = [
      ['Resumen del mes'],
      ['Fecha mov.', 'Texto', 'Euros', 'Saldo'],
      ['01/03/2025', 'SPOTIFY AB', '-10,99', '989,01'],
      ['05/03/2025', 'CAFETERIA LUNA', '-2,40', '986,61'],
      ['10/03/2025', 'TRANSFERENCIA RECIBIDA', '100,00', '1.086,61'],
      ['12/03/2025', 'NETFLIX.COM', '-12,99', '1.073,62'],
      ['Total', '', '-26,38', ''],
    ]
    const s = detectColumns(table)!
    expect(s.mapping).toMatchObject({ headerRow: 1, date: 0, description: [1], amount: 2 })
    const r = extractCharges(table, s.mapping)
    expect(r.charges.map((c) => c.description)).toEqual(['SPOTIFY AB', 'CAFETERIA LUNA', 'NETFLIX.COM'])
  })

  it('cargos en positivo con modo "invertir"', () => {
    const table = [
      ['Fecha', 'Concepto', 'Importe'],
      ['01/03/2025', 'SPOTIFY', '10,99'],
      ['02/03/2025', 'NOMINA', '-1500,00'],
    ]
    const s = detectColumns(table)!
    const r = extractCharges(table, { ...s.mapping, signMode: 'invertir' })
    expect(r.charges).toEqual([{ date: '2025-03-01', description: 'SPOTIFY', amount: -10.99 }])
  })

  it('avisa si no hay cargos', () => {
    const table = [
      ['Fecha', 'Concepto', 'Importe'],
      ['01/03/2025', 'A', '10,99'],
      ['02/03/2025', 'B', '20,00'],
    ]
    expect(extractCharges(table, detectColumns(table)!.mapping).issues).toContain('no-charges')
  })

  it('devuelve null si no hay tabla de movimientos', () => {
    expect(detectColumns([['hola', 'adiós'], ['nada', 'que ver']])).toBeNull()
  })
})

describe('archivos no válidos', () => {
  it('rechaza archivos de más de 10 MB', async () => {
    await expect(readStatement('a.csv', new Uint8Array(10 * 1024 * 1024 + 1))).rejects.toMatchObject({ code: 'file-too-large' })
  })
  it('rechaza formatos desconocidos', async () => {
    await expect(readStatement('foto.jpg', new Uint8Array([1, 2, 3, 4]))).rejects.toMatchObject({ code: 'unsupported-format' })
  })
})

describe('PDF', () => {
  it('reconstruye la tabla y deduce el signo con el saldo', async () => {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const items = await extractPdfItems(pdfjs as unknown as typeof import('pdfjs-dist'), fixture('extracto.pdf'))
    const table = pdfItemsToTable(items)
    expect(table[0]).toEqual(['Fecha', 'Concepto', 'Importe', 'Saldo'])
    expect(table).toHaveLength(expected.pdfRows + 1)
    const s = detectColumns(table)!
    const r = extractCharges(table, s.mapping)
    const nomina = r.charges.find((c) => /NOMINA/.test(c.description))
    expect(nomina).toBeUndefined()
    const netflix = r.charges.find((c) => /NETFLIX/.test(c.description))
    expect(netflix?.amount).toBeCloseTo(-12.99, 2)
    expect(r.allCount).toBe(expected.pdfRows)
  })

  it('une conceptos partidos en dos líneas', async () => {
    const { linesToTable } = await import('../../src/parsers/pdfTable')
    const t = linesToTable([
      ['Fecha', 'Concepto', 'Importe'],
      ['03/11/2025', 'COMPRA TARJ. NETFLIX', '-13,99'],
      ['NETFLIX.COM AMSTERDAM'],
      ['05/11/2025 SPOTIFY AB 10,99-'],
    ])
    expect(t.slice(1)).toEqual([
      ['2025-11-03', 'COMPRA TARJ. NETFLIX NETFLIX.COM AMSTERDAM', '-13.99', ''],
      ['2025-11-05', 'SPOTIFY AB', '-10.99', ''],
    ])
  })
})
