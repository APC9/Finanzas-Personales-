import type { Transaction } from '../parsers/types'
import { categorizeSpend, type SpendCategory } from '../finance/categorize'
import { planFor, type BudgetSettings } from './settings'

/** Un movimiento tal y como lo usa el panel: con los cambios de la persona ya aplicados. */
export interface LedgerTx {
  /** Clave estable: la misma para el mismo movimiento aunque se recargue la página. */
  key: string
  date: string
  description: string
  /** Negativo = gasto, positivo = ingreso. Ya incluye la edición de la persona. */
  amount: number
  /** Importe original del banco (igual a `amount` en los añadidos a mano). */
  originalAmount: number
  category: SpendCategory
  manual: boolean
  edited: boolean
  /** No se cuenta (marcado a mano o por categoría excluida). */
  excluded: boolean
}

const PAYROLL = /\b(n[oó]mina|salario|sueldo|pensi[oó]n|prestaci[oó]n|sepe|paro)\b/i

/** Claves únicas para los movimientos del extracto (fecha|importe|concepto|n.º de repetición). */
export function txKeys(transactions: Transaction[]): string[] {
  const seen = new Map<string, number>()
  return transactions.map((t) => {
    const base = `${t.date}|${t.amount}|${t.description}`
    const n = seen.get(base) ?? 0
    seen.set(base, n + 1)
    return n ? `${base}|${n}` : base
  })
}

/** Categoría de un movimiento. Una nómina nunca cae en "Bizum y transferencias" aunque llegue por transferencia. */
export function categoryOf(description: string, amount: number): SpendCategory {
  const c = categorizeSpend(description)
  if (amount > 0 && c === 'transferencias' && PAYROLL.test(description)) return 'otros'
  return c
}

/** Movimientos del extracto + los añadidos a mano, con las ediciones y exclusiones aplicadas. */
export function buildLedger(transactions: Transaction[], settings: BudgetSettings): LedgerTx[] {
  const keys = txKeys(transactions)
  const excludedIn = (date: string, c: SpendCategory) => planFor(settings, date.slice(0, 7)).excludedCategories.includes(c)
  const fromBank = transactions.map((t, i): LedgerTx => {
    const key = keys[i]
    const edit = settings.txEdits[key] ?? {}
    const amount = edit.amount ?? t.amount
    const category = edit.category ?? categoryOf(t.description, t.amount)
    return {
      key,
      date: t.date,
      description: t.description,
      amount,
      originalAmount: t.amount,
      category,
      manual: false,
      edited: edit.amount != null || edit.category != null,
      excluded: Boolean(edit.excluded) || excludedIn(t.date, category),
    }
  })
  const manual = settings.manualTx.map(
    (m): LedgerTx => ({
      key: `manual|${m.id}`,
      date: m.date,
      description: m.description,
      amount: m.amount,
      originalAmount: m.amount,
      category: m.category,
      manual: true,
      edited: false,
      excluded: excludedIn(m.date, m.category),
    }),
  )
  return [...fromBank, ...manual]
}
