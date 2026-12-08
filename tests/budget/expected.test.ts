import { describe, expect, it } from 'vitest'
import { expectedBalance } from '../../src/budget/expected'
import { monthReport } from '../../src/budget/report'
import { EMPTY_BUDGET, setPlan } from '../../src/budget/settings'
import type { ReviewItem } from '../../src/review/review'

const item = (over: Partial<ReviewItem>): ReviewItem => ({ id: 'x', name: 'X', category: null, periodicity: 'mensual', amount: 10, status: 'confirmada', cancel: false, manual: false, active: true, ...over })

describe('saldo esperado', () => {
  it('3,39 € hoy, la nómina llega el 10: el saldo actual no cuenta lo que no ha llegado', () => {
    const tx = [
      { date: '2026-12-02', description: 'MERCADONA', amount: -40 },
      { date: '2026-12-03', description: 'COMPRA NETFLIX.COM', amount: -13.99 },
    ]
    const items = [item({ id: 'n', name: 'Netflix', merchantId: 'netflix', amount: 13.99 }), item({ id: 'g', name: 'Gimnasio', amount: 30 })]
    const b = setPlan(EMPTY_BUDGET, '2026-12', { incomePlan: 1200, categoryBudgets: { supermercado: 150 }, debts: [{ id: 'd', name: 'Préstamo', day: 15, planned: 100, paid: 0 }] })
    const r = monthReport(tx, '2026-12', items, b)
    const e = expectedBalance(3.39, r)
    expect(e.current).toBe(3.39)
    expect(e.lines).toEqual([
      { key: 'ingresosRecibidos', amount: 0 },
      { key: 'ingresos', amount: 1200 },
      { key: 'salidasRegistradas', amount: -53.99 },
      { key: 'gastosApuntados', amount: 0 },
      { key: 'recibos', amount: -30 },
      { key: 'deudas', amount: -100 },
      { key: 'presupuestos', amount: -110 },
      { key: 'ahorro', amount: 0 },
    ])
    expect(e.expected).toBe(909.4)
  })
  it('si ya cobraste más de lo previsto solo se suma el ingreso recibido', () => {
    const r = monthReport([{ date: '2026-12-10', description: 'NOMINA', amount: 1300 }], '2026-12', [], setPlan(EMPTY_BUDGET, '2026-12', { incomePlan: 1200 }))
    expect(expectedBalance(1303.39, r).expected).toBe(2603.39)
  })
  it('caso real: nómina apuntada a mano para el día 10 y saldo del día 7 (antes salía −817,43 €)', () => {
    const tx = [
      { date: '2026-12-02', description: 'COMPRA TARJ. SPOTIFY', amount: -8.98 },
      { date: '2026-12-04', description: 'CARREFOUR', amount: -91.68 },
    ]
    const items = [
      item({ id: 's', name: 'Spotify', merchantId: 'spotify', amount: 8.98 }),
      item({ id: 'o', name: 'Otros recibos', amount: 70.82 }),
    ]
    const b = {
      ...setPlan(EMPTY_BUDGET, '2026-12', { incomePlan: 1100, monthlySaving: 120, categoryBudgets: { casa: 750 }, savings: [{ id: 'a', name: 'Colchón', goal: 10000, saved: 0 }] }),
      manualTx: [{ id: 'm', date: '2026-12-10', description: 'Nómina', amount: 1100, category: 'otros' as const }],
    }
    const r = monthReport(tx, '2026-12', items, b, '2026-12-07')
    expect(r.income).toBe(0)
    const e = expectedBalance(3.39, r)
    expect(e.lines).toEqual([
      { key: 'ingresosRecibidos', amount: 0 },
      { key: 'ingresos', amount: 1100 },
      { key: 'salidasRegistradas', amount: -100.66 },
      { key: 'gastosApuntados', amount: 0 },
      { key: 'recibos', amount: -70.82 },
      { key: 'deudas', amount: 0 },
      { key: 'presupuestos', amount: -750 },
      { key: 'ahorro', amount: -120 },
    ])
    // 3,39 + 1100 − 70,82 − 750 − 120
    expect(e.expected).toBe(61.91)
  })
  it('un gasto en efectivo apuntado para más adelante se resta; si ya lo pasaste a ahorros no se resta dos veces', () => {
    const b = {
      ...setPlan(EMPTY_BUDGET, '2026-12', { monthlySaving: 100 }),
      savingsLog: [{ id: 's', date: '2026-12-06', amount: 60 }],
      manualTx: [{ id: 'c', date: '2026-12-20', description: 'Peluquería', amount: -25, category: 'otros' as const }],
    }
    const r = monthReport([], '2026-12', [], b, '2026-12-07')
    const e = expectedBalance(500, r)
    expect(e.lines.find((l) => l.key === 'gastosApuntados')?.amount).toBe(-25)
    expect(e.lines.find((l) => l.key === 'ahorro')?.amount).toBe(-40)
    expect(e.expected).toBe(375)
  })
  it('alquiler 750 previsto, 437 pagado: a favor no resta los 313; por pagar sí', () => {
    const tx = [{ date: '2026-12-01', description: 'ALQUILER', amount: -437 }]
    const plan = { categoryBudgets: { casa: 750 }, categorySpent: { casa: 437 } }
    const favor = setPlan(EMPTY_BUDGET, '2026-12', { ...plan, closedCategories: ['casa'] })
    const debe = setPlan(EMPTY_BUDGET, '2026-12', plan)
    expect(expectedBalance(563, monthReport(tx, '2026-12', [], favor)).expected).toBe(126)
    expect(expectedBalance(563, monthReport(tx, '2026-12', [], debe)).expected).toBe(-187)
  })
})

it('reconcilia el caso de diciembre sin tratar la nómina ni el ahorro previsto como reales', () => {
  const b = {
    ...setPlan(EMPTY_BUDGET, '2026-12', {
      incomePlan: 1100, monthlySaving: 120, categoryBudgets: { casa: 750 },
      categorySpent: { casa: 437 }, closedCategories: ['casa'],
      debts: [{ id: 'd', name: 'Tarjeta', day: null, planned: 91.68, paid: 91.68 }],
    }),
    manualTx: [{ id: 'm', date: '2026-12-10', description: 'Nómina', amount: 1100, category: 'otros' as const }],
  }
  const bills = [item({ id: 'g', name: 'Google One', amount: 4.99 }), item({ id: 'p', name: 'Otros recibos', amount: 70.82 })]
  const tx = [
    { date: '2026-12-03', description: 'Google One', amount: -4.99 },
    { date: '2026-12-05', description: 'Youtube', amount: -3.99 },
  ]
  const r = monthReport(tx, '2026-12', bills, b, '2026-12-07')
  expect(r).toMatchObject({ income: 0, spentTotal: 445.98, savingsSaved: 0, remainingReal: -537.66, spentWithDebts: 537.66, outReal: 537.66, outPlanned: 1037.49 })
  expect(expectedBalance(3.39, r)).toMatchObject({ current: 3.39, expected: 374.91 })
})

it('cuenta los gastos programados una sola vez cuando ya están cubiertos por un recibo o presupuesto', () => {
  const b = {
    ...setPlan(EMPTY_BUDGET, '2026-12', { categoryBudgets: { supermercado: 100 } }),
    manualTx: [
      { id: 'x', date: '2026-12-20', description: 'Mercado', amount: -40, category: 'supermercado' as const },
      { id: 'y', date: '2026-12-21', description: 'Gimnasio', amount: -30, category: 'deporte' as const },
    ],
  }
  const r = monthReport([], '2026-12', [item({ name: 'Gimnasio', amount: 30 })], b, '2026-12-07')
  expect(r).toMatchObject({ spentTotal: 0, pendingExpenses: 40, pendingBudgets: 60, pendingBills: 30 })
  expect(expectedBalance(200, r).expected).toBe(70)
})
