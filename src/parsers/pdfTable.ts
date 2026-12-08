import type { RawTable } from './types'
import { parseDate } from './dates'
import { looksLikeMoney, parseAmount } from './numbers'

/** Trozo de texto de un PDF con su posición (x, y en puntos; y crece hacia arriba). */
export interface PdfTextItem {
  str: string
  x: number
  y: number
  width: number
  height: number
  page: number
}

/**
 * Agrupa los trozos de texto en líneas (misma página y altura parecida) y
 * cada línea en celdas, separando cuando hay un hueco grande entre trozos.
 */
export function itemsToLines(items: PdfTextItem[]): string[][] {
  const clean = items.filter((i) => i.str.trim() !== '')
  const byPage = new Map<number, PdfTextItem[]>()
  for (const it of clean) {
    const list = byPage.get(it.page) ?? []
    list.push(it)
    byPage.set(it.page, list)
  }
  const lines: string[][] = []
  for (const page of [...byPage.keys()].sort((a, b) => a - b)) {
    const pageItems = byPage.get(page)!.sort((a, b) => b.y - a.y || a.x - b.x)
    const rows: PdfTextItem[][] = []
    for (const it of pageItems) {
      const tolerance = Math.max(2, (it.height || 10) * 0.45)
      const row = rows.find((r) => Math.abs(r[0].y - it.y) <= tolerance)
      if (row) row.push(it)
      else rows.push([it])
    }
    rows.sort((a, b) => b[0].y - a[0].y)
    for (const row of rows) {
      row.sort((a, b) => a.x - b.x)
      const cells: string[] = []
      let current = ''
      let lastEnd = -Infinity
      for (const it of row) {
        const gap = it.x - lastEnd
        const charWidth = it.str.length ? it.width / it.str.length : 5
        if (current !== '' && gap > Math.max(6, charWidth * 1.8)) {
          cells.push(current.trim())
          current = ''
        } else if (current !== '' && gap > charWidth * 0.2 && !current.endsWith(' ')) {
          current += ' '
        }
        current += it.str
        lastEnd = it.x + it.width
      }
      if (current.trim() !== '') cells.push(current.trim())
      lines.push(cells)
    }
  }
  return lines
}

interface PdfRow {
  date: string
  description: string
  amount: number
  balance: number | null
  explicitSign: boolean
}

const DATE_PREFIX = /^(\d{1,2}[/\-.]\d{1,2}(?:[/\-.]\d{2,4})?|\d{4}-\d{2}-\d{2}|\d{1,2}[\s-][A-Za-zÁÉÍÓÚáéíóú]{3}[\s-]?(?:\d{2,4})?)\b/

/**
 * Busca movimientos en las líneas de un extracto en PDF: una fecha al
 * principio y uno o dos importes al final (importe y, a veces, saldo).
 * Devuelve una tabla normalizada con cabecera Fecha | Concepto | Importe | Saldo.
 */
export function linesToTable(lines: string[][], fallbackYear = new Date().getFullYear()): RawTable {
  const rows: PdfRow[] = []
  let last: PdfRow | null = null
  for (const cells of lines) {
    const tokens = splitTokens(cells)
    if (!tokens.length) continue

    const firstDate = matchDate(tokens[0], fallbackYear)
    if (!firstDate) {
      // Línea sin fecha ni importes justo después de un movimiento: continuación del concepto.
      if (last && !tokens.some(looksLikeMoney) && tokens.join(' ').length < 80) {
        last.description = `${last.description} ${tokens.join(' ')}`.trim()
      } else {
        last = null
      }
      continue
    }
    let rest = tokens.slice(1)
    // Segunda fecha (fecha valor): se descarta.
    if (rest.length && matchDate(rest[0], fallbackYear)) rest = rest.slice(1)

    const money: string[] = []
    while (rest.length && looksLikeMoney(rest[rest.length - 1])) money.unshift(rest.pop()!)
    if (!money.length || !rest.length) {
      last = null
      continue
    }
    const amountText = money[0]
    const amount = parseAmount(amountText)
    if (amount == null) continue
    const balance = money.length > 1 ? parseAmount(money[money.length - 1]) : null
    const row: PdfRow = {
      date: firstDate,
      description: rest.join(' ').replace(/\s+/g, ' ').trim(),
      amount,
      balance,
      explicitSign: /[-−–]/.test(amountText),
    }
    rows.push(row)
    last = row
  }
  inferSigns(rows)
  return [
    ['Fecha', 'Concepto', 'Importe', 'Saldo'],
    ...rows.map((r) => [r.date, r.description, r.amount.toFixed(2), r.balance == null ? '' : r.balance.toFixed(2)]),
  ]
}

function splitTokens(cells: string[]): string[] {
  const out: string[] = []
  for (const cell of cells) {
    // Si en una celda vienen pegados concepto e importe ("NETFLIX 12,99"), sepáralos.
    const m = /^(.*?\S)\s+([+\-−–]?[\d.,]+,\d{2}[-−–]?|[+\-−–]?[\d,]+\.\d{2})(?:\s*€)?$/.exec(cell)
    if (m && !looksLikeMoney(cell)) {
      out.push(...splitTokens([m[1]]), m[2])
      continue
    }
    const d = DATE_PREFIX.exec(cell)
    if (d && d[0].length < cell.length && !looksLikeMoney(cell)) {
      out.push(d[0], cell.slice(d[0].length).trim())
      continue
    }
    out.push(cell.replace(/\s*€$/, ''))
  }
  return out.filter((t) => t !== '')
}

function matchDate(token: string, fallbackYear: number): string | null {
  const full = parseDate(token)
  if (full) return full
  const m = /^(\d{1,2})[/\-.](\d{1,2})$/.exec(token.trim())
  if (m) return parseDate(`${m[1]}/${m[2]}/${fallbackYear}`)
  return null
}

/**
 * Muchos PDF no ponen signo y separan cargos y abonos solo por la columna.
 * Si hay saldo, el signo sale de cómo cambia el saldo entre una línea y otra.
 */
function inferSigns(rows: PdfRow[]): void {
  if (rows.some((r) => r.explicitSign)) return
  const close = (a: number, b: number) => Math.abs(a - b) < 0.011
  let asc = 0
  let desc = 0
  for (let i = 0; i < rows.length; i++) {
    const b = rows[i].balance
    if (b == null) continue
    const a = Math.abs(rows[i].amount)
    const prev = rows[i - 1]?.balance
    const next = rows[i + 1]?.balance
    if (prev != null && close(Math.abs(b - prev), a)) asc++
    if (next != null && close(Math.abs(b - next), a)) desc++
  }
  if (asc === 0 && desc === 0) return
  const ascending = asc >= desc
  for (let i = 0; i < rows.length; i++) {
    const b = rows[i].balance
    const other = ascending ? rows[i - 1]?.balance : rows[i + 1]?.balance
    const a = Math.abs(rows[i].amount)
    if (b != null && other != null && close(Math.abs(b - other), a)) {
      rows[i].amount = b - other < 0 ? -a : a
    }
    // Si no hay vecina con la que comparar (primera o última fila), se deja en positivo:
    // es preferible perder un cargo suelto que contar un ingreso como gasto.
  }
}
