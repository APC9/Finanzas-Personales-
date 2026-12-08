import type { ColumnMapping, ColumnSuggestion, Confidence, RawTable } from './types'
import { parseDate } from './dates'
import { parseAmount } from './numbers'
import { simplify } from './text'
import { matchBankPreset } from './banks'

const HEADER = {
  date: /\b(fecha|f oper|f operativa|f contable|date|booking date|started date|fecha de inicio|dia)\b/,
  dateValue: /\b(valor|value)\b/,
  amount: /\b(importe|amount|cantidad|monto|importe eur|importe €)\b/,
  debit: /\b(cargo|cargos|debe|debit|debito|gastos?|salida|retirada)\b/,
  credit: /\b(abono|abonos|haber|credit|credito|ingresos?|entrada)\b/,
  balance: /\b(saldo|balance|disponible)\b/,
  description: /\b(concepto|descripcion|description|detalle|movimiento|payee|partner name|beneficiario|comercio|observaciones|referencia|payment reference|texto)\b/,
}

interface ColumnStats {
  index: number
  header: string
  nonEmpty: number
  dateRatio: number
  amountRatio: number
  textRatio: number
  negativeRatio: number
  avgLength: number
  distinctRatio: number
  amounts: (number | null)[]
}

/** ¿La fila tiene pinta de movimiento? (una fecha y un importe en celdas distintas). */
export function isDataRow(row: string[]): boolean {
  let dateAt = -1
  for (let i = 0; i < row.length; i++) {
    if (parseDate(row[i])) {
      dateAt = i
      break
    }
  }
  if (dateAt < 0) return false
  return row.some((cell, i) => i !== dateAt && cell !== '' && !parseDate(cell) && parseAmount(cell) != null)
}

/** Localiza el bloque principal de movimientos e intenta encontrar su fila de cabecera. */
export function findTableRegion(table: RawTable): { headerRow: number; first: number; last: number } | null {
  let bestStart = -1
  let bestEnd = -1
  let bestCount = 0
  let start = -1
  let count = 0
  let gap = 0
  let end = -1
  for (let i = 0; i <= table.length; i++) {
    const data = i < table.length && isDataRow(table[i])
    if (data) {
      if (start < 0) {
        start = i
        count = 0
      }
      count++
      gap = 0
      end = i
    } else if (start >= 0) {
      gap++
      if (gap > 3 || i === table.length) {
        if (count > bestCount) {
          bestCount = count
          bestStart = start
          bestEnd = end
        }
        start = -1
        gap = 0
      }
    }
  }
  if (bestCount === 0) return null
  let headerRow = -1
  for (let i = bestStart - 1; i >= Math.max(0, bestStart - 4); i--) {
    const row = table[i]
    const filled = row.filter((c) => c !== '')
    if (filled.length >= 2 && filled.filter((c) => parseAmount(c) == null && !parseDate(c)).length >= filled.length * 0.7) {
      headerRow = i
      break
    }
  }
  return { headerRow, first: bestStart, last: bestEnd }
}

function columnStats(table: RawTable, headerRow: number, first: number, last: number): ColumnStats[] {
  const rows = table.slice(first, last + 1).filter(isDataRow)
  const width = Math.max(...rows.map((r) => r.length), headerRow >= 0 ? table[headerRow].length : 0)
  const stats: ColumnStats[] = []
  for (let c = 0; c < width; c++) {
    const cells = rows.map((r) => r[c] ?? '')
    const filled = cells.filter((x) => x !== '')
    const n = Math.max(filled.length, 1)
    const amounts = cells.map((x) => (x === '' || parseDate(x) ? null : parseAmount(x)))
    const dates = filled.filter((x) => parseDate(x)).length
    const nums = amounts.filter((x) => x != null).length
    const texts = filled.filter((x) => !parseDate(x) && parseAmount(x) == null)
    stats.push({
      index: c,
      header: headerRow >= 0 ? simplify(table[headerRow][c] ?? '') : '',
      nonEmpty: filled.length / Math.max(cells.length, 1),
      dateRatio: dates / n,
      amountRatio: nums / n,
      textRatio: texts.length / n,
      negativeRatio: amounts.filter((x) => x != null && x < 0).length / Math.max(nums, 1),
      avgLength: texts.reduce((s, x) => s + x.length, 0) / Math.max(texts.length, 1),
      distinctRatio: new Set(texts).size / Math.max(texts.length, 1),
      amounts,
    })
  }
  return stats
}

/** ¿La columna `b` es un saldo que se mueve según los importes de `a`? */
function looksLikeBalanceOf(b: ColumnStats, a: ColumnStats): boolean {
  let hits = 0
  let tries = 0
  for (let i = 1; i < b.amounts.length; i++) {
    const b0 = b.amounts[i - 1]
    const b1 = b.amounts[i]
    if (b0 == null || b1 == null) continue
    tries++
    const d = Math.abs(b1 - b0)
    const a0 = a.amounts[i - 1]
    const a1 = a.amounts[i]
    if ((a1 != null && Math.abs(d - Math.abs(a1)) < 0.011) || (a0 != null && Math.abs(d - Math.abs(a0)) < 0.011)) hits++
  }
  return tries >= 3 && hits / tries > 0.6
}

/**
 * Adivina qué columna es la fecha, el concepto y el importe mirando la
 * cabecera y, sobre todo, el contenido. Sirve para cualquier banco.
 * Devuelve `null` si no encuentra una tabla de movimientos.
 */
export function detectColumns(table: RawTable): ColumnSuggestion | null {
  const preset = matchBankPreset(table)
  if (preset) return preset

  const region = findTableRegion(table)
  if (!region) return null
  const { headerRow, first, last } = region
  const stats = columnStats(table, headerRow, first, last)

  // Fecha
  const dateCols = stats.filter((s) => s.dateRatio >= 0.6)
  if (!dateCols.length) return null
  const dateScore = (s: ColumnStats) =>
    s.dateRatio * 2 + (HEADER.date.test(s.header) ? 1 : 0) - (HEADER.dateValue.test(s.header) ? 0.6 : 0) - s.index * 0.01
  const date = [...dateCols].sort((a, b) => dateScore(b) - dateScore(a))[0]

  // Importe
  const numeric = stats.filter((s) => s.index !== date.index && s.dateRatio < 0.5 && s.amountRatio >= 0.8)
  const balanceCols = new Set<number>()
  for (const s of numeric) {
    if (HEADER.balance.test(s.header)) balanceCols.add(s.index)
    else if (!HEADER.amount.test(s.header) && numeric.some((o) => o !== s && looksLikeBalanceOf(s, o))) balanceCols.add(s.index)
  }
  const amountCandidates = numeric.filter((s) => !balanceCols.has(s.index))

  let mapping: Omit<ColumnMapping, 'description'> | null = null
  let headerHits = HEADER.date.test(date.header) ? 1 : 0

  const debit = amountCandidates.find((s) => HEADER.debit.test(s.header) && !HEADER.amount.test(s.header))
  const credit = amountCandidates.find((s) => HEADER.credit.test(s.header) && !HEADER.amount.test(s.header))
  const singleByHeader = amountCandidates.find((s) => HEADER.amount.test(s.header) && s.nonEmpty > 0.9)

  if (singleByHeader) {
    mapping = { headerRow, date: date.index, amount: singleByHeader.index }
    headerHits++
  } else if (debit && credit && debit.nonEmpty < 0.95) {
    mapping = { headerRow, date: date.index, debit: debit.index, credit: credit.index }
    headerHits++
  } else {
    const full = amountCandidates.filter((s) => s.nonEmpty > 0.9)
    const pick = [...full].sort((a, b) => b.negativeRatio - a.negativeRatio || a.index - b.index)[0]
    if (pick) mapping = { headerRow, date: date.index, amount: pick.index }
    else {
      // Dos columnas que se reparten las filas: cargo y abono sin cabecera clara.
      const sparse = amountCandidates.filter((s) => s.nonEmpty > 0.05).sort((a, b) => a.index - b.index)
      if (sparse.length >= 2) mapping = { headerRow, date: date.index, debit: sparse[0].index, credit: sparse[1].index }
    }
  }
  if (!mapping) return null

  // Concepto
  const used = new Set([date.index, mapping.amount, mapping.debit, mapping.credit, ...balanceCols])
  const textCols = stats.filter((s) => !used.has(s.index) && s.textRatio >= 0.5 && s.nonEmpty > 0.5)
  const textScore = (s: ColumnStats) =>
    Math.min(s.avgLength, 40) * (0.3 + s.distinctRatio) * s.nonEmpty + (HEADER.description.test(s.header) ? 25 : 0)
  const sortedText = [...textCols].sort((a, b) => textScore(b) - textScore(a))
  if (!sortedText.length) return null
  if (HEADER.description.test(sortedText[0].header)) headerHits++

  const full: ColumnMapping = { ...mapping, description: [sortedText[0].index] }
  const contentStrong = date.dateRatio > 0.95 && sortedText[0].avgLength >= 6
  const confidence: Confidence = headerHits >= 3 ? 'alta' : headerHits >= 1 || contentStrong ? 'media' : 'baja'
  return { mapping: full, confidence }
}
