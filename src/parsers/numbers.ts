const AMOUNT_CHARS = /^(?:EUR|USD|GBP)?\s*[+\-−–(]?\s*[€$£]?\s*[+\-−–]?\s*\d[\d.,\s']*\s*[€$£]?\s*(?:EUR|USD|GBP)?\s*[-−–)]?$/i

/**
 * Convierte un importe escrito como texto en número.
 * Admite formato español (`1.234,56`), inglés (`1,234.56`), signo al final
 * (`12,99-`), paréntesis (`(12,99)`), símbolo de moneda y espacios.
 * Devuelve `null` si no parece un importe.
 */
export function parseAmount(input: string | number | null | undefined): number | null {
  if (typeof input === 'number') return Number.isFinite(input) ? input : null
  if (input == null) return null
  let s = String(input).trim().replace(/ /g, ' ')
  if (s === '' || !AMOUNT_CHARS.test(s)) return null

  let negative = false
  if (/^\(.*\)$/.test(s)) {
    negative = true
    s = s.slice(1, -1)
  }
  s = s.replace(/EUR|USD|GBP|[€$£]/gi, '').trim()
  if (/^[-−–]/.test(s)) {
    negative = true
    s = s.slice(1)
  } else if (/^\+/.test(s)) {
    s = s.slice(1)
  }
  if (/[-−–]$/.test(s)) {
    negative = true
    s = s.slice(0, -1)
  }
  s = s.replace(/[\s']/g, '')
  if (!/^\d[\d.,]*$/.test(s)) return null

  const lastDot = s.lastIndexOf('.')
  const lastComma = s.lastIndexOf(',')
  let normalized: string
  if (lastDot >= 0 && lastComma >= 0) {
    // El separador que aparece el último es el decimal.
    normalized = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  } else if (lastComma >= 0) {
    // Una sola coma: decimal (formato español). Varias: separador de miles.
    const parts = s.split(',')
    normalized = parts.length === 2 ? `${parts[0]}.${parts[1]}` : s.replace(/,/g, '')
  } else if (lastDot >= 0) {
    const parts = s.split('.')
    // "1.234" en un extracto español es mil doscientos treinta y cuatro.
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) normalized = s.replace(/\./g, '')
    else normalized = s
  } else {
    normalized = s
  }
  const value = Number(normalized)
  if (!Number.isFinite(value)) return null
  return negative ? -value : value
}

/** Indica si un texto tiene pinta de importe con dos decimales (más estricto, para PDF). */
export function looksLikeMoney(token: string): boolean {
  const t = token.replace(/€|EUR/gi, '').trim()
  return /^[+\-−–]?(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}[-−–]?$/.test(t) || /^[+\-−–]?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}$/.test(t)
}
