const MONTHS: Record<string, number> = {
  ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7,
  ago: 8, aug: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12, dec: 12,
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function build(year: number, month: number, day: number): string | null {
  if (year < 100) year += 2000
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const d = new Date(Date.UTC(year, month - 1, day))
  if (d.getUTCMonth() !== month - 1) return null
  return `${year}-${pad(month)}-${pad(day)}`
}

/** Número de serie de Excel (días desde 1899-12-30) a fecha ISO. */
export function excelSerialToISO(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 30000 || serial > 80000) return null
  const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86400000)
  return build(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
}

/**
 * Convierte una fecha escrita como texto a ISO `aaaa-mm-dd`.
 * Formatos: `dd/mm/aaaa`, `dd-mm-aa`, `dd.mm.aaaa`, `aaaa-mm-dd` (con o sin hora),
 * `12 nov 2025`, `12-NOV-25` y números de serie de Excel.
 * Los extractos españoles ponen el día primero, así que `03/04/2025` es 3 de abril.
 */
export function parseDate(input: string | number | null | undefined): string | null {
  if (input == null) return null
  if (typeof input === 'number') return excelSerialToISO(input)
  const s = String(input).trim()
  if (s === '') return null

  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/.exec(s)
  if (m) return build(+m[1], +m[2], +m[3])

  m = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2}|\d{4})(?:\s.*)?$/.exec(s)
  if (m) return build(+m[3], +m[2], +m[1])

  m = /^(\d{1,2})[\s\-./]+([a-záéíóú]{3})[a-záéíóú]*\.?[\s\-./,]+(\d{2}|\d{4})$/i.exec(s)
  if (m) {
    const month = MONTHS[m[2].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')]
    if (month) return build(+m[3], month, +m[1])
  }

  if (/^\d{5}(?:\.\d+)?$/.test(s)) return excelSerialToISO(Number(s))
  return null
}

/** Días entre dos fechas ISO. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000)
}
