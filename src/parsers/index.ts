import type { ColumnSuggestion, ParseIssue, RawTable, SourceKind, Transaction, ColumnMapping } from './types'
import { decodeText } from './encoding'
import { parseCsvText } from './csv'
import { detectColumns } from './detectColumns'
import { applyMapping, onlyCharges } from './transactions'
import { daysBetween } from './dates'

export * from './types'
export { detectColumns, findTableRegion } from './detectColumns'
export { applyMapping, onlyCharges } from './transactions'
export { bankName, BANK_PRESETS } from './banks'
export { parseAmount } from './numbers'
export { parseDate } from './dates'

export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const MAX_MONTHS = 24

export function sourceKindFromName(name: string, bytes?: Uint8Array): SourceKind | null {
  const ext = name.toLowerCase().split('.').pop() ?? ''
  if (bytes && bytes.length >= 4) {
    if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'pdf' // %PDF
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) return 'excel' // zip (xlsx)
    if (bytes[0] === 0xd0 && bytes[1] === 0xcf) return 'excel' // xls antiguo
  }
  if (ext === 'csv' || ext === 'txt') return 'csv'
  if (ext === 'xlsx' || ext === 'xls') return 'excel'
  if (ext === 'pdf') return 'pdf'
  return null
}

export interface ReadResult {
  kind: SourceKind
  table: RawTable
  suggestion: ColumnSuggestion | null
}

export class StatementError extends Error {
  code: ParseIssue
  constructor(code: ParseIssue) {
    super(code)
    this.code = code
  }
}

/**
 * Paso 1: lee el archivo y propone qué columna es cada cosa.
 * Todo ocurre en el navegador; el archivo no se envía a ningún sitio.
 */
export async function readStatement(name: string, bytes: Uint8Array): Promise<ReadResult> {
  if (bytes.length > MAX_FILE_BYTES) throw new StatementError('file-too-large')
  if (bytes.length === 0) throw new StatementError('empty-file')
  const kind = sourceKindFromName(name, bytes)
  if (!kind) throw new StatementError('unsupported-format')

  let table: RawTable
  if (kind === 'csv') {
    table = parseCsvText(decodeText(bytes).text)
  } else if (kind === 'excel') {
    const { parseExcel } = await import('./excel')
    table = await parseExcel(bytes)
  } else {
    const { parsePdf, PdfError } = await import('./pdf')
    try {
      table = await parsePdf(bytes)
    } catch (err) {
      if (err instanceof PdfError) throw new StatementError(err.code)
      throw err
    }
  }
  if (!table.length) throw new StatementError('empty-file')
  const suggestion = detectColumns(table)
  return { kind, table, suggestion }
}

export interface StatementResult {
  /** Todos los movimientos (gastos e ingresos), para el resumen de finanzas. */
  transactions: Transaction[]
  charges: Transaction[]
  allCount: number
  skipped: number
  issues: ParseIssue[]
  from?: string
  to?: string
}

/** Paso 2: con las columnas confirmadas, saca los cargos. */
export function extractCharges(table: RawTable, mapping: ColumnMapping): StatementResult {
  const { transactions, skipped } = applyMapping(table, mapping)
  const charges = onlyCharges(transactions)
  const issues: ParseIssue[] = []
  if (!transactions.length) issues.push('no-table-found')
  else if (!charges.length) issues.push('no-charges')
  const from = transactions[0]?.date
  const to = transactions[transactions.length - 1]?.date
  if (from && to && daysBetween(from, to) > (MAX_MONTHS + 1) * 31) issues.push('long-period')
  if (skipped > 0 && transactions.length && skipped > transactions.length * 0.2) issues.push('rows-skipped')
  return { transactions, charges, allCount: transactions.length, skipped, issues, from, to }
}
