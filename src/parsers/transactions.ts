import type { ColumnMapping, RawTable, Transaction } from './types'
import { parseDate } from './dates'
import { parseAmount } from './numbers'

export interface ApplyResult {
  transactions: Transaction[]
  /** Filas que no eran movimientos (resúmenes, totales, líneas en blanco). */
  skipped: number
}

/** Convierte la tabla en movimientos usando las columnas elegidas. */
export function applyMapping(table: RawTable, mapping: ColumnMapping): ApplyResult {
  const transactions: Transaction[] = []
  let skipped = 0
  for (let r = mapping.headerRow + 1; r < table.length; r++) {
    const row = table[r]
    if (!row || row.every((c) => c === '')) continue
    const date = parseDate(row[mapping.date] ?? '')
    let amount: number | null = null
    if (mapping.amount != null) {
      amount = parseAmount(row[mapping.amount] ?? '')
    } else if (mapping.debit != null || mapping.credit != null) {
      const debit = mapping.debit != null ? parseAmount(row[mapping.debit] ?? '') : null
      const credit = mapping.credit != null ? parseAmount(row[mapping.credit] ?? '') : null
      if (debit != null && debit !== 0) amount = -Math.abs(debit)
      else if (credit != null) amount = Math.abs(credit)
      else if (debit === 0) amount = 0
    }
    const description = mapping.description
      .map((i) => (row[i] ?? '').trim())
      .filter((t, i, all) => t !== '' && all.indexOf(t) === i)
      .join(' · ')
    if (!date || amount == null || description === '') {
      skipped++
      continue
    }
    if (mapping.signMode === 'invertir') amount = -amount
    else if (mapping.signMode === 'todo-cargos') amount = -Math.abs(amount)
    transactions.push({ date, description, amount })
  }
  transactions.sort((a, b) => a.date.localeCompare(b.date))
  return { transactions, skipped }
}

/** Solo los cargos (importe negativo). Los ingresos se descartan. */
export function onlyCharges(transactions: Transaction[]): Transaction[] {
  return transactions.filter((t) => t.amount < 0)
}
