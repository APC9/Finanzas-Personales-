import type { ImportInfo } from './merge'
import type { CategoryId } from '../data/merchants'
import type { Confidence, Transaction } from '../parsers/types'
import type { Periodicity, Subscription } from '../detection/types'
import { monthlyFactor } from '../detection/periodicity'

export type ReviewStatus = 'pendiente' | 'confirmada' | 'descartada'

/** Una suscripción tal y como la revisa la persona (puede editarla, confirmarla o descartarla). */
export interface ReviewItem {
  id: string
  name: string
  category: CategoryId | null
  /** Categoría escrita por la persona (tiene prioridad sobre `category`). */
  customCategory?: string
  merchantId?: string
  periodicity: Periodicity
  /** Importe de cada cobro, en positivo. */
  amount: number
  status: ReviewStatus
  /** Marcada como "quiero cancelarla". */
  cancel: boolean
  /** Añadida a mano por la persona. */
  manual: boolean
  /** Si ya no se cobra, no suma. */
  active: boolean
  confidence?: Confidence
  count?: number
  lastDate?: string
  nextDate?: string
}

export interface ReviewSession {
  version: 1
  createdAt: string
  from?: string
  to?: string
  items: ReviewItem[]
  /** Movimientos para el panel de finanzas. Solo se guardan en este dispositivo. */
  transactions?: Transaction[]
  /** Qué pasó en la última subida (añadidos, repetidos…). */
  lastImport?: ImportInfo
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function fromSubscription(s: Subscription): ReviewItem {
  return {
    id: s.id,
    name: s.name,
    category: s.category,
    merchantId: s.merchantId,
    periodicity: s.periodicity,
    amount: s.lastAmount,
    status: 'pendiente',
    cancel: false,
    manual: false,
    active: s.active,
    confidence: s.confidence,
    count: s.count,
    lastDate: s.lastDate,
    nextDate: s.nextDate,
  }
}

/** Días que cubre el extracto (0 si no se sabe). */
export function coveredDays(session: Pick<ReviewSession, 'from' | 'to'>): number {
  if (!session.from || !session.to) return 0
  return Math.round((Date.parse(session.to) - Date.parse(session.from)) / 86400000) + 1
}

/** Menos de ~3 meses: se recomienda subir más movimientos. */
export const MIN_RECOMMENDED_DAYS = 85

/** Nombre de la categoría para mostrar. */
export function categoryLabel(item: Pick<ReviewItem, 'category' | 'customCategory'>, names: Record<CategoryId | 'none', string>): string {
  return item.customCategory?.trim() || (item.category ? names[item.category] : names.none)
}

export interface ManualOptions {
  category?: CategoryId | null
  customCategory?: string
  lastDate?: string
  nextDate?: string
  active?: boolean
}

/** Suma un periodo a una fecha ISO (meses de calendario: el 31 pasa al último día del mes). */
export function addPeriod(iso: string, periodicity: Periodicity): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (periodicity === 'semanal') return new Date(Date.UTC(y, m - 1, d + 7)).toISOString().slice(0, 10)
  const months = periodicity === 'mensual' ? 1 : periodicity === 'trimestral' ? 3 : 12
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10)
}

/** Próximo cobro a partir del último: el primero que cae hoy o después. */
export function nextChargeDate(lastDate: string, periodicity: Periodicity, today: string): string {
  let next = addPeriod(lastDate, periodicity)
  for (let i = 0; next < today && i < 600; i++) next = addPeriod(next, periodicity)
  return next
}

/** Suscripción añadida a mano: se revisa igual que las detectadas (confirmar, descartar, fechas…). */
export function newManualItem(name: string, amount: number, periodicity: Periodicity, opts: ManualOptions = {}): ReviewItem {
  return {
    id: `manual|${Date.now().toString(36)}|${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim(),
    category: opts.category ?? null,
    ...(opts.customCategory?.trim() ? { customCategory: opts.customCategory.trim() } : {}),
    periodicity,
    amount: round2(Math.abs(amount)),
    status: 'pendiente',
    cancel: false,
    manual: true,
    active: opts.active ?? true,
    ...(opts.lastDate ? { lastDate: opts.lastDate } : {}),
    ...(opts.nextDate ? { nextDate: opts.nextDate } : {}),
  }
}

export function monthlyCost(item: Pick<ReviewItem, 'amount' | 'periodicity'>): number {
  return round2(item.amount * monthlyFactor(item.periodicity))
}

/** ¿Cuenta en los totales? Las descartadas y las que ya no se cobran, no. */
export function counts(item: ReviewItem): boolean {
  return item.active && item.status !== 'descartada'
}

export interface ReviewTotals {
  monthly: number
  yearly: number
  yearlySavings: number
  count: number
  cancelCount: number
}

/** Totales calculados por el código. La IA nunca calcula cifras. */
export function reviewTotals(items: ReviewItem[]): ReviewTotals {
  const live = items.filter(counts)
  const monthly = live.reduce((s, i) => s + monthlyCost(i), 0)
  const cancel = live.filter((i) => i.cancel)
  const savingsMonthly = cancel.reduce((s, i) => s + monthlyCost(i), 0)
  return {
    monthly: round2(monthly),
    yearly: round2(monthly * 12),
    yearlySavings: round2(savingsMonthly * 12),
    count: live.length,
    cancelCount: cancel.length,
  }
}
