import type { Transaction } from '../parsers/types'
import { categorizeSpend, type SpendCategory } from './categorize'

export interface MonthSummary {
  /** `aaaa-mm` */
  month: string
  income: number
  expense: number
}

export interface CategorySummary {
  category: SpendCategory
  total: number
  /** Media al mes en el periodo. */
  monthly: number
  share: number
}

export interface FinanceSummary {
  months: MonthSummary[]
  avgIncome: number
  avgExpense: number
  avgSaving: number
  /** Porcentaje de los ingresos que se ahorra (0–100). `null` si no hay ingresos. */
  savingRate: number | null
  byCategory: CategorySummary[]
  totalIncome: number
  totalExpense: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

/**
 * Resumen de finanzas a partir de los movimientos. Todas las cifras las calcula
 * el código, nunca la IA. Los gastos se devuelven en positivo.
 */
export function summarizeFinances(transactions: Transaction[]): FinanceSummary {
  const byMonth = new Map<string, MonthSummary>()
  const byCat = new Map<SpendCategory, number>()
  let totalIncome = 0
  let totalExpense = 0
  for (const t of transactions) {
    const month = t.date.slice(0, 7)
    const m = byMonth.get(month) ?? { month, income: 0, expense: 0 }
    if (t.amount >= 0) {
      m.income += t.amount
      totalIncome += t.amount
    } else {
      m.expense += -t.amount
      totalExpense += -t.amount
      const cat = categorizeSpend(t.description)
      byCat.set(cat, (byCat.get(cat) ?? 0) + -t.amount)
    }
    byMonth.set(month, m)
  }
  const months = [...byMonth.values()]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({ month: m.month, income: round2(m.income), expense: round2(m.expense) }))
  const n = Math.max(months.length, 1)
  const avgIncome = round2(totalIncome / n)
  const avgExpense = round2(totalExpense / n)
  const byCategory = [...byCat.entries()]
    .map(([category, total]) => ({ category, total: round2(total), monthly: round2(total / n), share: totalExpense ? total / totalExpense : 0 }))
    .sort((a, b) => b.total - a.total)
  return {
    months,
    avgIncome,
    avgExpense,
    avgSaving: round2(avgIncome - avgExpense),
    savingRate: totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : null,
    byCategory,
    totalIncome: round2(totalIncome),
    totalExpense: round2(totalExpense),
  }
}
