import type { Transaction } from '../parsers/types'
import type { ReviewItem, ReviewSession } from './review'

/** Resumen de lo que hizo la última subida, para enseñárselo a la persona. */
export interface ImportInfo {
  at: string
  from?: string
  to?: string
  /** Movimientos que no teníamos. */
  added: number
  /** Movimientos que ya estaban (no se duplican). */
  repeated: number
  /** Movimientos que teníamos en ese periodo y el banco ya no trae (se quitan). */
  removed: number
  /** `true` si se sustituyó todo en vez de añadir. */
  replaced: boolean
}

const key = (t: Transaction) => `${t.date}|${t.amount}|${t.description.trim().replace(/\s+/g, ' ').toUpperCase()}`

/**
 * Une los movimientos guardados con los de un archivo nuevo sin duplicar.
 * El archivo nuevo manda en su periodo (de `from` a `to`): lo de ese periodo se toma del archivo
 * y lo de fuera se conserva. Así, subir dos veces el mismo extracto, o uno que se solapa, no duplica nada.
 */
export function mergeTransactions(old: Transaction[], incoming: Transaction[], from?: string, to?: string) {
  if (!from || !to || !incoming.length) return { transactions: old, added: 0, repeated: 0, removed: 0 }
  const inRange = (t: Transaction) => t.date >= from && t.date <= to
  const oldIn = old.filter(inRange)
  const pool = new Map<string, number>()
  for (const t of oldIn) pool.set(key(t), (pool.get(key(t)) ?? 0) + 1)
  let repeated = 0
  for (const t of incoming) {
    const n = pool.get(key(t)) ?? 0
    if (n > 0) {
      repeated++
      pool.set(key(t), n - 1)
    }
  }
  const removed = [...pool.values()].reduce((s, n) => s + n, 0)
  const transactions = [...old.filter((t) => !inRange(t)), ...incoming].sort((a, b) => a.date.localeCompare(b.date))
  return { transactions, added: incoming.length - repeated, repeated, removed }
}

/**
 * Conserva lo que la persona ya revisó (confirmada, descartada, nombre, categoría, "quiero cancelarla")
 * y actualiza fechas e importes con lo detectado ahora. Las añadidas a mano se mantienen.
 */
export function mergeItems(prev: ReviewItem[], detected: ReviewItem[]): ReviewItem[] {
  const byId = new Map(prev.map((p) => [p.id, p]))
  const seen = new Set<string>()
  const merged = detected.map((d) => {
    const p = byId.get(d.id)
    if (!p) return d
    seen.add(d.id)
    return {
      ...d,
      name: p.name,
      category: p.category,
      customCategory: p.customCategory,
      status: p.status,
      cancel: p.cancel,
      ...(p.status === 'confirmada' ? { periodicity: p.periodicity } : {}),
    }
  })
  // Lo que ya no se detecta pero la persona tocó (añadidas a mano, confirmadas o descartadas) se conserva.
  const kept = prev.filter((p) => !seen.has(p.id) && (p.manual || p.status !== 'pendiente'))
  return [...merged, ...kept]
}

/** Nueva sesión tras subir un archivo: se añade a lo que había o lo sustituye. */
export function mergeSession(
  prev: ReviewSession | null,
  incoming: { transactions: Transaction[]; from?: string; to?: string },
  detect: (transactions: Transaction[], to?: string) => ReviewItem[],
  replace = false,
): ReviewSession {
  const now = new Date().toISOString()
  if (!prev?.transactions?.length || replace) {
    const items = detect(incoming.transactions, incoming.to)
    return {
      version: 1,
      createdAt: now,
      from: incoming.from,
      to: incoming.to,
      items: replace || !prev ? items : mergeItems(prev.items, items),
      transactions: incoming.transactions,
      lastImport: { at: now, from: incoming.from, to: incoming.to, added: incoming.transactions.length, repeated: 0, removed: 0, replaced: Boolean(prev) && replace },
    }
  }
  const m = mergeTransactions(prev.transactions, incoming.transactions, incoming.from, incoming.to)
  const from = m.transactions[0]?.date
  const to = m.transactions[m.transactions.length - 1]?.date
  return {
    version: 1,
    createdAt: prev.createdAt,
    from,
    to,
    items: mergeItems(prev.items, detect(m.transactions, to)),
    transactions: m.transactions,
    lastImport: { at: now, from: incoming.from, to: incoming.to, added: m.added, repeated: m.repeated, removed: m.removed, replaced: false },
  }
}
