import { describe, expect, it } from 'vitest'
import { monthReport } from '../../src/budget/report'
import { buildLedger, txKeys, categoryOf } from '../../src/budget/ledger'
import { addManual, editTx, resetTx, toggleCategory, toggleTx } from '../../src/budget/edit'
import { EMPTY_BUDGET, setPlan, type BudgetSettings } from '../../src/budget/settings'
import { addPeriod, categoryLabel, coveredDays, newManualItem, nextChargeDate } from '../../src/review/review'
import { es } from '../../src/i18n/es'
import type { Transaction } from '../../src/parsers'

const tx: Transaction[] = [
  { date: '2025-11-01', description: 'TRANSFERENCIA NOMINA EMPRESA', amount: 1500 },
  { date: '2025-11-02', description: 'BIZUM RECIBIDO DE PRIMA', amount: 200 },
  { date: '2025-11-02', description: 'BIZUM ENVIADO A TIO', amount: -200 },
  { date: '2025-11-05', description: 'MERCADONA', amount: -300 },
  { date: '2025-11-06', description: 'MERCADONA', amount: -300 },
  { date: '2025-11-06', description: 'MERCADONA', amount: -300 },
]

describe('ledger y edición del panel', () => {
  it('claves únicas aunque haya movimientos repetidos', () => {
    const keys = txKeys(tx)
    expect(new Set(keys).size).toBe(tx.length)
    expect(keys[5]).toBe('2025-11-06|-300|MERCADONA|1')
  })

  it('la nómina por transferencia no cae en Bizum y transferencias', () => {
    expect(categoryOf('TRANSFERENCIA NOMINA EMPRESA', 1500)).not.toBe('transferencias')
    expect(categoryOf('BIZUM RECIBIDO DE PRIMA', 200)).toBe('transferencias')
  })

  it('no contar los Bizum quita lo que entra y lo que sale', () => {
    const base = monthReport(tx, '2025-11', [], EMPTY_BUDGET)
    expect(base.income).toBe(1700)
    const b = toggleCategory(EMPTY_BUDGET, '2025-11', 'transferencias')
    const r = monthReport(tx, '2025-11', [], b)
    expect(r.income).toBe(1500)
    expect(r.unplanned.some((c) => c.category === 'transferencias')).toBe(false)
    expect(r.excludedByCategory).toEqual([{ category: 'transferencias', amount: 400 }])
    expect(r.remainingReal).toBe(1500 - 900)
    expect(monthReport(tx, '2025-11', [], toggleCategory(b, '2025-11', 'transferencias')).income).toBe(1700)
  })

  it('el gasto en efectivo se registra y el ahorro previsto queda pendiente', () => {
    let b: BudgetSettings = setPlan(EMPTY_BUDGET, '2025-11', { monthlySaving: 100, categoryBudgets: { supermercado: 1000 } })
    b = addManual(b, { date: '2025-11-10', description: 'Fruteria (efectivo)', amount: -25.5, category: 'supermercado' })
    const r = monthReport(tx, '2025-11', [], b)
    expect(r.flow.find((f) => f.key === 'ahorro')).toEqual({ key: 'ahorro', planned: 100, real: 0 })
    expect(r.categories.find((c) => c.category === 'supermercado')?.real).toBe(925.5)
    expect(r.pendingSaving).toBe(100)
    expect(r.remainingReal).toBe(1700 - 200 - 925.5)
  })

  it('añadir una nómina que falta, editar importes y dejarlo como venía', () => {
    let b = addManual(EMPTY_BUDGET, { date: '2025-11-28', description: 'Nómina', amount: 1200, category: 'otros' })
    expect(monthReport(tx, '2025-11', [], b).income).toBe(2900)
    const ledger = buildLedger(tx, b)
    const nomina = ledger[0]
    b = editTx(b, nomina, { amount: 1550 })
    expect(monthReport(tx, '2025-11', [], b).income).toBe(2950)
    expect(buildLedger(tx, b)[0].edited).toBe(true)
    b = resetTx(b, nomina)
    expect(b.txEdits).toEqual({})
    // Un movimiento suelto que no se cuenta, y el añadido a mano se elimina
    const merc = buildLedger(tx, b)[3]
    b = toggleTx(b, merc)
    expect(monthReport(tx, '2025-11', [], b).spendByCategory.find((c) => c.category === 'supermercado')?.amount).toBe(600)
    const manual = buildLedger(tx, b).find((x) => x.manual)!
    b = toggleTx(b, manual)
    expect(b.manualTx).toEqual([])
  })

  it('cambiar la categoría de un movimiento', () => {
    const merc = buildLedger(tx, EMPTY_BUDGET)[3]
    const b = editTx(EMPTY_BUDGET, merc, { category: 'casa' })
    const r = monthReport(tx, '2025-11', [], b)
    expect(r.spendByCategory.find((c) => c.category === 'casa')?.amount).toBe(300)
  })
})

describe('suscripciones y periodo', () => {
  it('categoría escrita a mano al añadir una suscripción', () => {
    const it1 = newManualItem('Colegio', 120, 'mensual', { customCategory: 'Educación' })
    expect(categoryLabel(it1, es.categories)).toBe('Educación')
    const it2 = newManualItem('Disney', 9, 'mensual', { category: 'streaming' })
    expect(categoryLabel(it2, es.categories)).toBe(es.categories.streaming)
  })
  it('añadida a mano: pendiente de confirmar, con fechas', () => {
    const it3 = newManualItem('Gym', 30, 'mensual', { lastDate: '2025-11-30', nextDate: '2025-12-30' })
    expect(it3).toMatchObject({ status: 'pendiente', manual: true, active: true, lastDate: '2025-11-30', nextDate: '2025-12-30' })
  })
  it('próximo cobro a partir del último', () => {
    expect(addPeriod('2025-01-31', 'mensual')).toBe('2025-02-28')
    expect(addPeriod('2025-11-30', 'trimestral')).toBe('2026-02-28')
    expect(addPeriod('2025-12-28', 'semanal')).toBe('2026-01-04')
    expect(addPeriod('2024-02-29', 'anual')).toBe('2025-02-28')
    expect(nextChargeDate('2025-10-05', 'mensual', '2025-12-07')).toBe('2026-01-05')
  })
  it('días cubiertos por el extracto', () => {
    expect(coveredDays({ from: '2025-11-01', to: '2025-11-30' })).toBe(30)
    expect(coveredDays({})).toBe(0)
  })
})
