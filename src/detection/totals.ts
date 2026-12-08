import type { Subscription } from './types'

export interface Totals {
  monthly: number
  yearly: number
  /** Ahorro al año si se cancela lo marcado. */
  yearlySavings: number
  count: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

/**
 * Totales de las suscripciones activas que la persona no ha descartado.
 * Todas las cifras las calcula el código (nunca la IA).
 */
export function computeTotals(subs: Subscription[], toCancel: ReadonlySet<string> = new Set()): Totals {
  const active = subs.filter((s) => s.active)
  const monthly = active.reduce((sum, s) => sum + s.monthlyCost, 0)
  const savings = active.filter((s) => toCancel.has(s.id)).reduce((sum, s) => sum + s.yearlyCost, 0)
  return { monthly: round2(monthly), yearly: round2(monthly * 12), yearlySavings: round2(savings), count: active.length }
}
