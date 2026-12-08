import type { MonthReport } from './report'

const round2 = (n: number) => Math.round(n * 100) / 100 || 0

export interface ExpectedLine {
  key: 'ingresosRecibidos' | 'salidasRegistradas' | 'ingresos' | 'gastosApuntados' | 'recibos' | 'deudas' | 'presupuestos' | 'ahorro'
  /** Con signo: + entra, − sale. */
  amount: number
}

export interface ExpectedBalance {
  current: number
  lines: ExpectedLine[]
  expected: number
}

/** Suma al saldo de referencia el flujo del mes, registrado y pendiente. */
export function expectedBalance(current: number, report: MonthReport): ExpectedBalance {
  const lines: ExpectedLine[] = [
    { key: 'ingresosRecibidos', amount: report.income },
    { key: 'ingresos', amount: report.pendingIncome },
    { key: 'salidasRegistradas', amount: round2(-report.outReal) },
    { key: 'gastosApuntados', amount: round2(-report.pendingExpenses) },
    { key: 'recibos', amount: round2(-report.pendingBills) },
    { key: 'deudas', amount: round2(-report.pendingDebts) },
    { key: 'presupuestos', amount: round2(-report.pendingBudgets) },
    { key: 'ahorro', amount: round2(-report.pendingSaving) },
  ]
  const base = round2(current)
  return { current: base, lines, expected: round2(base + lines.reduce((s, l) => s + l.amount, 0)) }
}
