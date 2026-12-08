import type { RawTable } from './types'
import { excelSerialToISO } from './dates'

type XLSXModule = typeof import('@e965/xlsx')

/**
 * Lee un .xlsx o .xls. Convierte las celdas de fecha a ISO y deja los números
 * con punto decimal, para no depender del formato visual de la hoja.
 * Si hay varias hojas, se queda con la que tiene más filas con datos.
 */
export async function parseExcel(bytes: Uint8Array): Promise<RawTable> {
  const XLSX: XLSXModule = await import('@e965/xlsx')
  const wb = XLSX.read(bytes, { type: 'array', cellDates: false, cellNF: true, dense: false })
  let best: RawTable = []
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name]
    if (!ws || !ws['!ref']) continue
    const range = XLSX.utils.decode_range(ws['!ref'])
    const rows: RawTable = []
    for (let r = range.s.r; r <= range.e.r; r++) {
      const row: string[] = []
      for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = ws[XLSX.utils.encode_cell({ r, c })] as import('@e965/xlsx').CellObject | undefined
        row.push(cellToText(XLSX, cell))
      }
      while (row.length && row[row.length - 1] === '') row.pop()
      if (row.length) rows.push(row)
    }
    if (rows.length > best.length) best = rows
  }
  return best
}

function cellToText(XLSX: XLSXModule, cell: import('@e965/xlsx').CellObject | undefined): string {
  if (!cell || cell.v == null) return ''
  if (cell.t === 'd' && cell.v instanceof Date) return cell.v.toISOString().slice(0, 10)
  if (cell.t === 'n' && typeof cell.v === 'number') {
    const fmt = typeof cell.z === 'string' ? cell.z : undefined
    if (fmt && XLSX.SSF.is_date(fmt)) return excelSerialToISO(cell.v) ?? String(cell.v)
    return String(cell.v)
  }
  if (cell.t === 'b') return cell.v ? 'VERDADERO' : 'FALSO'
  return String(cell.w ?? cell.v).trim()
}
