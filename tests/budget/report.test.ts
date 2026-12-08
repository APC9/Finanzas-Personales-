import { describe, expect, it } from 'vitest'
import { monthReport, availableMonths } from '../../src/budget/report'
import { EMPTY_BUDGET, setPlan, copyPlan, adoptLegacy, migrateBudget, planFor } from '../../src/budget/settings'
import { reviewTotals, type ReviewItem } from '../../src/review/review'
import type { Transaction } from '../../src/parsers'

const tx: Transaction[] = [
  { date: '2025-11-01', description: 'NOMINA EMPRESA', amount: 1500 },
  { date: '2025-11-03', description: 'COMPRA TARJ. NETFLIX.COM', amount: -13.99 },
  { date: '2025-11-05', description: 'MERCADONA', amount: -300 },
  { date: '2025-11-08', description: 'RESTAURANTE LUNA', amount: -60 },
  { date: '2025-10-03', description: 'COMPRA TARJ. NETFLIX.COM', amount: -13.99 },
]
const item = (over: Partial<ReviewItem>): ReviewItem => ({ id: 'x', name: 'X', category: null, periodicity: 'mensual', amount: 10, status: 'confirmada', cancel: false, manual: false, active: true, ...over })
const items = [
  item({ id: 'n', name: 'Netflix', merchantId: 'netflix', amount: 13.99, lastDate: '2025-11-03' }),
  item({ id: 'g', name: 'Gimnasio Luna', amount: 30, lastDate: '2025-10-07' }),
]

describe('monthReport', () => {
  it('previsto frente a real, recibos pagados y restante', () => {
    const r = monthReport(tx, '2025-11', items, setPlan(EMPTY_BUDGET, '2025-11', { incomePlan: 1500, categoryBudgets: { supermercado: 250, 'comer-fuera': 80 } }))
    expect(r.income).toBe(1500)
    expect(r.bills).toEqual([
      { id: 'n', name: 'Netflix', day: 3, amount: 13.99, periodicity: 'mensual', monthly: 13.99, due: true, paid: true },
      { id: 'g', name: 'Gimnasio Luna', day: 7, amount: 30, periodicity: 'mensual', monthly: 30, due: true, paid: false },
    ])
    expect(r.categories.find((c) => c.category === 'supermercado')).toEqual({ category: 'supermercado', planned: 250, real: 300, computed: 300, overridden: false, closed: false, left: -50 })
    expect(r.flow.find((f) => f.key === 'previstos')).toEqual({ key: 'previstos', planned: 330, real: 360 })
    expect(r.flow.find((f) => f.key === 'noPrevistos')).toEqual({ key: 'noPrevistos', planned: null, real: 0 })
    expect(r.remainingReal).toBe(1126.01)
    expect(r.remainingPlanned).toBe(1126.01)
    expect(r.tips.map((t) => t.kind)).toEqual(['over-category', 'bills-pending'])
  })
  it('"Gastado" escrito a mano sustituye al de los movimientos y recalcula lo que queda', () => {
    const b = setPlan(EMPTY_BUDGET, '2025-11', { incomePlan: 1500, categoryBudgets: { supermercado: 250 }, categorySpent: { supermercado: 200 } })
    const r = monthReport(tx, '2025-11', [], b)
    expect(r.categories[0]).toEqual({ category: 'supermercado', planned: 250, real: 200, computed: 300, overridden: true, closed: false, left: 50 })
    expect(r.flow.find((f) => f.key === 'previstos')?.real).toBe(200)
    expect(r.flow.find((f) => f.key === 'noPrevistos')?.real).toBe(73.99)
    expect(r.remainingReal).toBe(1226.01)
  })
  it('sin presupuesto sugiere crearlo', () => {
    const r = monthReport(tx, '2025-11', [], EMPTY_BUDGET)
    expect(r.tips.map((t) => t.kind)).toContain('no-budget')
    expect(r.budgetUsedPct).toBeNull()
  })
  it('ahorro y deudas escritos a mano: las metas a largo plazo no cuentan en el mes', () => {
    const r = monthReport(tx, '2025-11', [], setPlan(EMPTY_BUDGET, '2025-11', { monthlySaving: 120, savings: [{ id: 'a', name: 'Colchón', goal: 10000, saved: 50 }], debts: [{ id: 'd', name: 'Coche', day: 5, planned: 200, paid: 200 }] }))
    expect(r.flow.find((f) => f.key === 'ahorro')).toEqual({ key: 'ahorro', planned: 120, real: 0 })
    expect(r.flow.find((f) => f.key === 'deudas')).toEqual({ key: 'deudas', planned: 200, real: 200 })
  })
})

describe('cada mes es independiente', () => {
  it('el presupuesto de un mes no cambia otro', () => {
    const b = setPlan(EMPTY_BUDGET, '2025-11', { incomePlan: 1500, monthlySaving: 100, categoryBudgets: { supermercado: 250 } })
    expect(monthReport(tx, '2025-10', [], b).flow.find((f) => f.key === 'ahorro')?.real).toBe(0)
    expect(monthReport(tx, '2025-10', [], b).categories).toEqual([])
    expect(monthReport(tx, '2025-11', [], b).flow.find((f) => f.key === 'ahorro')?.planned).toBe(100)
  })
  it('copiar el presupuesto del mes anterior (sin lo ya pagado)', () => {
    const b = setPlan(EMPTY_BUDGET, '2025-10', { incomePlan: 1500, debts: [{ id: 'd', name: 'Coche', day: 5, planned: 200, paid: 200 }], notes: 'hola' })
    const c = planFor(copyPlan(b, '2025-10', '2025-11'), '2025-11')
    expect(c.incomePlan).toBe(1500)
    expect(c.debts[0]).toMatchObject({ name: 'Coche', planned: 200, paid: 0 })
    expect(c.notes).toBe('')
  })
  it('el presupuesto de la versión anterior pasa al último mes', () => {
    const old = { version: 1, incomePlan: 900, categoryBudgets: { supermercado: 200 }, savings: [], debts: [], notes: '', txEdits: {}, manualTx: [] }
    const b = adoptLegacy(migrateBudget(old), '2025-11')
    expect(b.legacy).toBeUndefined()
    expect(planFor(b, '2025-11').incomePlan).toBe(900)
  })
})

describe('recibos, categorías y no previstos', () => {
  const tx2 = [...tx, { date: '2025-11-12', description: 'COMPRA TARJ. SPOTIFY', amount: -10.99 }, { date: '2025-11-20', description: 'FERRETERIA PACO', amount: -15 }]
  it('las suscripciones nunca van a categorías; lo que no tiene presupuesto va a no previstos', () => {
    const b = setPlan(EMPTY_BUDGET, '2025-11', { categoryBudgets: { supermercado: 250, suscripciones: 50 } })
    const r = monthReport(tx2, '2025-11', items, b)
    expect(r.categories.map((c) => c.category)).toEqual(['supermercado'])
    // Spotify no está en la lista: es un gasto no previsto
    expect(r.unplanned.map((u) => u.description)).toEqual(['RESTAURANTE LUNA', 'COMPRA TARJ. SPOTIFY', 'FERRETERIA PACO'])
    expect(r.unplannedTotal).toBe(85.99)
    const fl = Object.fromEntries(r.flow.map((x) => [x.key, x.real]))
    expect(fl.previstos + fl.noPrevistos).toBeCloseTo(385.99, 2)
  })
  it('el total de suscripciones es el mismo que en la página de Suscripciones', () => {
    const anual = item({ id: 'a', name: 'Antivirus', periodicity: 'anual', amount: 60, lastDate: '2025-03-01' })
    const all = [...items, anual, item({ id: 'x', name: 'Vieja', status: 'descartada' })]
    const r = monthReport(tx2, '2025-11', all, EMPTY_BUDGET)
    expect(r.billsTotal).toBe(reviewTotals(all).monthly)
    expect(r.billsTotal).toBe(48.99) // 13,99 + 30 + 60/12
    expect(r.bills.find((x) => x.id === 'a')).toMatchObject({ due: false, paid: false })
    expect(r.billsDue).toBe(43.99)
    expect(r.billsPaid).toBe(13.99)
  })
  it('todos los totales cuadran', () => {
    const b = setPlan(EMPTY_BUDGET, '2025-11', { incomePlan: 1500, monthlySaving: 50, categoryBudgets: { supermercado: 250 }, debts: [{ id: 'd', name: 'Coche', day: 5, planned: 100, paid: 100 }] })
    const r = monthReport(tx2, '2025-11', items, b)
    const out = tx2.filter((t) => t.date.startsWith('2025-11') && t.amount < 0).reduce((s, t) => s - t.amount, 0)
    expect(r.spentTotal).toBeCloseTo(out, 2)
    expect(r.spentPlanned + r.spentUnplanned).toBeCloseTo(r.spentTotal, 2)
    expect(r.spentPlanned).toBeCloseTo(r.billsPaid + r.categories.reduce((s, c) => s + c.real, 0), 2)
    const f = Object.fromEntries(r.flow.map((x) => [x.key, x.real]))
    expect(f.facturas + f.previstos + f.noPrevistos).toBeCloseTo(r.spentTotal, 2)
    expect(r.remainingReal).toBeCloseTo(r.income - r.spentTotal - 100, 2)
    expect(r.remainingReal).toBeCloseTo(f.ingresos - f.facturas - f.previstos - f.noPrevistos - f.ahorro - f.deudas, 2)
  })
  it('casa 750 previstos y 437 pagados: "a favor" no deja 313 pendientes; "por pagar" sí', () => {
    const t3: Transaction[] = [{ date: '2026-12-01', description: 'ALQUILER PISO', amount: -437 }]
    const b = setPlan(EMPTY_BUDGET, '2026-12', { categoryBudgets: { casa: 750 }, categorySpent: { casa: 437 }, closedCategories: ['casa'] })
    const r = monthReport(t3, '2026-12', [], b)
    expect(r.categories[0]).toMatchObject({ category: 'casa', planned: 750, real: 437, closed: true, left: 0 })
    const open = monthReport(t3, '2026-12', [], setPlan(EMPTY_BUDGET, '2026-12', { categoryBudgets: { casa: 750 }, categorySpent: { casa: 437 } }))
    expect(open.categories[0].left).toBe(313)
  })
})

describe('utilidades', () => {
  it('meses disponibles', () => expect(availableMonths(tx)).toEqual(['2025-11', '2025-10']))
})
