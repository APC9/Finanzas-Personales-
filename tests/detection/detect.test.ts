import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readStatement, extractCharges, type Transaction } from '../../src/parsers'
import { detectSubscriptions, detectPeriodicity, computeTotals, splitByAmount } from '../../src/detection'

const tx = (date: string, description: string, amount: number): Transaction => ({ date, description, amount })

function monthly(desc: string, amount: number, months: number, day = 5, year = 2025): Transaction[] {
  return Array.from({ length: months }, (_, i) => tx(`${year}-${String(i + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`, desc, amount))
}

describe('detectPeriodicity', () => {
  it.each([
    [[7, 7, 6, 8], 'semanal'],
    [[31, 28, 31, 30], 'mensual'],
    [[90, 92, 89], 'trimestral'],
    [[365], 'anual'],
    [[366, 364], 'anual'],
  ])('%j → %s', (intervals, expected) => expect(detectPeriodicity(intervals)?.periodicity).toBe(expected))

  it('tolera un mes sin cobro', () => {
    expect(detectPeriodicity([31, 61, 30, 31])).toMatchObject({ periodicity: 'mensual', coverage: 1 })
  })
  it('no ve periodicidad en intervalos aleatorios', () => {
    expect(detectPeriodicity([3, 17, 45, 12])).toBeNull()
  })
})

describe('splitByAmount', () => {
  it('tolera subidas de precio de hasta el 15 %', () => {
    const groups = splitByAmount([tx('2025-01-01', 'a', -12.99), tx('2025-02-01', 'a', -13.99), tx('2025-03-01', 'a', -13.99)])
    expect(groups).toHaveLength(1)
  })
  it('separa importes muy distintos', () => {
    const groups = splitByAmount([tx('2025-01-01', 'a', -4.99), tx('2025-01-10', 'a', -89), tx('2025-02-01', 'a', -4.99)])
    expect(groups.map((g) => g.length)).toEqual([2, 1])
  })
})

describe('detectSubscriptions: reglas de confianza', () => {
  it('mensual con 3 o más cobros → alta', () => {
    const [s] = detectSubscriptions(monthly('COMPRA TARJ. 4417 NETFLIX.COM', -12.99, 4))
    expect(s).toMatchObject({ name: 'Netflix', periodicity: 'mensual', confidence: 'alta', lastAmount: 12.99, count: 4 })
  })
  it('mensual con 2 cobros de un servicio conocido → media', () => {
    expect(detectSubscriptions(monthly('SPOTIFY AB', -10.99, 2))[0].confidence).toBe('media')
  })
  it('mensual con 2 cobros de un comercio desconocido → baja', () => {
    expect(detectSubscriptions(monthly('ACADEMIA DE INGLES LUNA', -60, 2))[0].confidence).toBe('baja')
  })
  it('un único cobro de un servicio conocido → anual, baja', () => {
    const [s] = detectSubscriptions([tx('2025-02-14', 'AMAZON PRIME ES ANUAL', -49.9)])
    expect(s).toMatchObject({ name: 'Amazon Prime', periodicity: 'anual', confidence: 'baja', monthlyCost: 4.16 })
  })
  it('un único cobro de un comercio desconocido → nada', () => {
    expect(detectSubscriptions([tx('2025-02-14', 'TIENDA DE ROPA', -49.9)])).toEqual([])
  })
  it('anual con 2 cobros de un servicio conocido → alta', () => {
    const s = detectSubscriptions([tx('2024-03-01', 'CANVA', -110), tx('2025-03-02', 'CANVA', -120)])
    expect(s[0]).toMatchObject({ periodicity: 'anual', confidence: 'alta', lastAmount: 120 })
  })
  it('trimestral', () => {
    const s = detectSubscriptions([tx('2025-01-10', 'MAPFRE SEGUROS', -90), tx('2025-04-10', 'MAPFRE SEGUROS', -90), tx('2025-07-10', 'MAPFRE SEGUROS', -92)])
    expect(s[0]).toMatchObject({ name: 'Mapfre', periodicity: 'trimestral', confidence: 'alta', monthlyCost: 30.67 })
  })
  it('muestra el último importe tras una subida', () => {
    const charges = [...monthly('NETFLIX.COM', -12.99, 6), ...monthly('NETFLIX.COM', -13.99, 12).slice(6)]
    const [s] = detectSubscriptions(charges)
    expect(s.count).toBe(12)
    expect(s.lastAmount).toBe(13.99)
  })
  it('marca como inactiva una suscripción que ya no se cobra', () => {
    const charges = [...monthly('DAZN', -29.99, 3), tx('2025-12-20', 'OTRO GASTO', -5)]
    const [s] = detectSubscriptions(charges)
    expect(s.active).toBe(false)
  })
})

describe('detectSubscriptions: falsos positivos', () => {
  it('ignora supermercado, gasolina y Bizum aunque se repitan', () => {
    const charges = [
      ...monthly('COMPRA TARJ. 4417 MERCADONA VALENCIA', -55, 6, 10),
      ...monthly('GASOLINERA REPSOL KM 12', -50, 6, 22),
      ...monthly('BIZUM ENVIADO A AMIGO', -10, 6, 18),
    ]
    expect(detectSubscriptions(charges)).toEqual([])
  })
  it('no confunde compras sueltas con la cuota', () => {
    const charges = [...monthly('AMAZON PRIME', -4.99, 4), tx('2025-02-12', 'AMAZON PRIME', -89.5)]
    const s = detectSubscriptions(charges)
    expect(s).toHaveLength(1)
    expect(s[0].lastAmount).toBe(4.99)
  })
  it('importes que cambian mucho no son suscripción', () => {
    const charges = [tx('2025-01-05', 'TIENDA LUNA', -10), tx('2025-02-05', 'TIENDA LUNA', -35), tx('2025-03-05', 'TIENDA LUNA', -80)]
    expect(detectSubscriptions(charges)).toEqual([])
  })
})

describe('computeTotals', () => {
  it('suma las activas y calcula el ahorro de las marcadas', () => {
    const subs = detectSubscriptions([...monthly('NETFLIX', -12, 3), ...monthly('SPOTIFY', -10, 3)])
    const netflix = subs.find((s) => s.name === 'Netflix')!
    expect(computeTotals(subs, new Set([netflix.id]))).toEqual({ monthly: 22, yearly: 264, yearlySavings: 144, count: 2 })
  })
})

describe('extracto inventado completo', () => {
  it.each(['bbva.xlsx', 'n26.csv', 'desconocido-cargo-abono.csv'])('%s: encuentra las suscripciones y nada más', async (name) => {
    const bytes = new Uint8Array(readFileSync(join(__dirname, '..', 'fixtures', name)))
    const read = await readStatement(name, bytes)
    const { charges, to } = extractCharges(read.table, read.suggestion!.mapping)
    const subs = detectSubscriptions(charges, to)
    const summary = subs.map((s) => [s.name, s.periodicity, s.confidence, s.lastAmount])
    expect(summary).toEqual([
      ['Gimnasio Barrio Fit', 'mensual', 'alta', 29.9],
      ['Telefonia Ejemplo', 'mensual', 'alta', 25],
      ['Netflix', 'mensual', 'alta', 13.99],
      ['Spotify', 'mensual', 'alta', 10.99],
      ['Canva', 'anual', 'baja', 110],
      ['Amazon Prime', 'anual', 'baja', 49.9],
    ])
    expect(computeTotals(subs).monthly).toBeCloseTo(29.9 + 25 + 13.99 + 10.99 + 9.17 + 4.16, 2)
  })
})
