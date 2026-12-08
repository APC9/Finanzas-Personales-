import Papa from 'papaparse'
import type { RawTable } from './types'

const CANDIDATES = [';', ',', '\t', '|'] as const

/**
 * Elige el separador mirando qué carácter aparece el mismo número de veces
 * (y más de una) en más líneas. Así no nos confunden las líneas de cabecera
 * que algunos bancos ponen antes de la tabla.
 */
export function guessDelimiter(text: string): string {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '').slice(0, 80)
  let best: string = ';'
  let bestScore = -1
  for (const d of CANDIDATES) {
    const counts = new Map<number, number>()
    for (const line of lines) {
      const n = countOutsideQuotes(line, d)
      if (n > 0) counts.set(n, (counts.get(n) ?? 0) + 1)
    }
    let score = 0
    for (const [n, times] of counts) score = Math.max(score, times * Math.min(n, 12))
    if (score > bestScore) {
      bestScore = score
      best = d
    }
  }
  return best
}

function countOutsideQuotes(line: string, d: string): number {
  let inQuotes = false
  let n = 0
  for (const ch of line) {
    if (ch === '"') inQuotes = !inQuotes
    else if (ch === d && !inQuotes) n++
  }
  return n
}

export function parseCsvText(text: string): RawTable {
  const delimiter = guessDelimiter(text)
  const result = Papa.parse<string[]>(text, { delimiter, skipEmptyLines: 'greedy' })
  return result.data.map((row) => row.map((cell) => (cell ?? '').trim()))
}
