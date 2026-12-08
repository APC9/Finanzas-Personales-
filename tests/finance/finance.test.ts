import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { categorizeSpend } from '../../src/finance/categorize'
import { summarizeFinances } from '../../src/finance/summary'
import { readStatement, extractCharges } from '../../src/parsers'

describe('categorizeSpend', () => {
  it.each([
    ['COMPRA TARJ. 4417 NETFLIX.COM', 'suscripciones'],
    ['COMPRA TARJ. 4417 MERCADONA VALENCIA', 'supermercado'],
    ['GASOLINERA REPSOL KM 12', 'transporte'],
    ['BIZUM ENVIADO A AMIGO 3', 'transferencias'],
    ['ADEUDO SEPA TELEFONIA EJEMPLO SA', 'casa'],
    ['RECIBO GIMNASIO BARRIO FIT', 'deporte'],
    ['CAFETERIA EL RINCON', 'comer-fuera'],
    ['FARMACIA CENTRAL', 'salud'],
    ['REINTEGRO CAJERO', 'efectivo'],
    ['ALGO RARO SL', 'otros'],
  ])('%s → %s', (desc, cat) => expect(categorizeSpend(desc)).toBe(cat))
})

describe('summarizeFinances', () => {
  it('calcula medias, ahorro y categorías', () => {
    const s = summarizeFinances([
      { date: '2025-01-01', description: 'NOMINA', amount: 1000 },
      { date: '2025-01-05', description: 'MERCADONA', amount: -200 },
      { date: '2025-01-06', description: 'NETFLIX', amount: -10 },
      { date: '2025-02-01', description: 'NOMINA', amount: 1000 },
      { date: '2025-02-05', description: 'MERCADONA', amount: -190 },
    ])
    expect(s.months).toEqual([
      { month: '2025-01', income: 1000, expense: 210 },
      { month: '2025-02', income: 1000, expense: 190 },
    ])
    expect(s).toMatchObject({ avgIncome: 1000, avgExpense: 200, avgSaving: 800, savingRate: 80, totalExpense: 400 })
    expect(s.byCategory[0]).toMatchObject({ category: 'supermercado', total: 390, monthly: 195 })
  })
  it('sin ingresos no hay porcentaje de ahorro', () => {
    expect(summarizeFinances([{ date: '2025-01-05', description: 'X', amount: -5 }]).savingRate).toBeNull()
  })
  it('extracto inventado completo', async () => {
    const bytes = new Uint8Array(readFileSync(join(__dirname, '..', 'fixtures', 'n26.csv')))
    const read = await readStatement('n26.csv', bytes)
    const r = extractCharges(read.table, read.suggestion!.mapping)
    const s = summarizeFinances(r.transactions)
    expect(s.months).toHaveLength(12)
    expect(s.avgIncome).toBe(1650)
    expect(s.byCategory.map((c) => c.category)).toContain('supermercado')
  })
})
