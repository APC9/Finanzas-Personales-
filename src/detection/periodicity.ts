import type { Periodicity } from './types'

export const PERIOD_RANGES: Record<Periodicity, { min: number; max: number; days: number }> = {
  semanal: { min: 6, max: 8, days: 7 },
  mensual: { min: 27, max: 33, days: 30.44 },
  trimestral: { min: 85, max: 95, days: 91.31 },
  anual: { min: 355, max: 375, days: 365.25 },
}

const ORDER: Periodicity[] = ['semanal', 'mensual', 'trimestral', 'anual']

/** ¿El intervalo encaja con k periodos (k = 1, 2 o 3), por si falta algún cobro? */
function fits(interval: number, p: Periodicity): number {
  const r = PERIOD_RANGES[p]
  for (let k = 1; k <= (p === 'anual' ? 1 : 3); k++) {
    if (interval >= r.min * k && interval <= r.max * k) return k
  }
  return 0
}

export interface PeriodicityResult {
  periodicity: Periodicity
  /** Fracción de intervalos que encajan exactamente con un periodo (sin huecos). */
  regularity: number
  /** Fracción que encaja contando huecos de 2 o 3 periodos. */
  coverage: number
}

/** Calcula la periodicidad a partir de los días entre cobros. */
export function detectPeriodicity(intervals: number[]): PeriodicityResult | null {
  if (!intervals.length) return null
  let best: PeriodicityResult | null = null
  for (const p of ORDER) {
    const ks = intervals.map((i) => fits(i, p))
    const exact = ks.filter((k) => k === 1).length / intervals.length
    const coverage = ks.filter((k) => k > 0).length / intervals.length
    if (exact === 0) continue
    const candidate = { periodicity: p, regularity: exact, coverage }
    if (!best || candidate.coverage > best.coverage || (candidate.coverage === best.coverage && candidate.regularity > best.regularity)) {
      best = candidate
    }
  }
  return best && best.coverage >= 0.6 ? best : null
}

export function monthlyFactor(p: Periodicity): number {
  return 30.44 / PERIOD_RANGES[p].days
}
