import type { Confidence, Transaction } from '../parsers/types'
import { daysBetween } from '../parsers/dates'
import { normalizeConcept, prettyName } from './normalize'
import { matchMerchant, isNotSubscription } from './merchants'
import { detectPeriodicity, monthlyFactor, PERIOD_RANGES } from './periodicity'
import type { Periodicity, Subscription } from './types'

/** Cambio de precio tolerado entre cobros (los precios suben). */
export const AMOUNT_TOLERANCE = 0.15

interface Group {
  key: string
  name: string
  merchantId?: string
  category: Subscription['category']
  known: boolean
  charges: Transaction[]
}

const round2 = (n: number) => Math.round(n * 100) / 100

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + Math.round(days))
  return d.toISOString().slice(0, 10)
}

/**
 * Separa los cobros de un mismo comercio en grupos de importe parecido (±15 %),
 * comparando cada cobro con el anterior del grupo. Así una compra suelta en Amazon
 * no se mezcla con la cuota de Prime, pero una subida de precio sí se tolera.
 */
export function splitByAmount(charges: Transaction[]): Transaction[][] {
  const clusters: Transaction[][] = []
  for (const c of charges) {
    const amount = Math.abs(c.amount)
    let target: Transaction[] | undefined
    let bestDiff = Infinity
    for (const cl of clusters) {
      const last = Math.abs(cl[cl.length - 1].amount)
      const diff = Math.abs(amount - last) / Math.max(last, 0.01)
      if (diff <= AMOUNT_TOLERANCE && diff < bestDiff) {
        target = cl
        bestDiff = diff
      }
    }
    if (target) target.push(c)
    else clusters.push([c])
  }
  return clusters
}

function scoreConfidence(p: Periodicity, count: number, regularity: number, known: boolean): Confidence | null {
  switch (p) {
    case 'mensual':
      if (count >= 3 && regularity >= 0.6) return 'alta'
      if (count >= 3) return 'media'
      if (count === 2) return known ? 'media' : 'baja'
      return null
    case 'semanal':
      if (count >= 8 && regularity >= 0.75) return known ? 'alta' : 'media'
      if (count >= 4) return 'baja'
      return null
    case 'trimestral':
      if (count >= 3) return 'alta'
      if (count === 2) return known ? 'media' : 'baja'
      return null
    case 'anual':
      if (count >= 2) return known ? 'alta' : 'media'
      if (count === 1 && known) return 'baja'
      return null
  }
}

/**
 * Busca suscripciones entre los cargos: agrupa por comercio, calcula la periodicidad
 * y puntúa la confianza. Los falsos positivos son peores que los
 * falsos negativos, así que en caso de duda no se marca.
 *
 * @param statementEnd Última fecha del extracto, para saber si una suscripción sigue activa.
 */
export function detectSubscriptions(charges: Transaction[], statementEnd?: string): Subscription[] {
  const sorted = charges.filter((c) => c.amount < 0).sort((a, b) => a.date.localeCompare(b.date))
  if (!sorted.length) return []
  const end = statementEnd ?? sorted[sorted.length - 1].date

  // 1. Agrupar por comercio
  const groups = new Map<string, Group>()
  for (const c of sorted) {
    const normalized = normalizeConcept(c.description)
    const merchant = matchMerchant(normalized)
    if (!merchant && isNotSubscription(normalized)) continue
    const key = merchant?.id ?? normalized
    let g = groups.get(key)
    if (!g) {
      g = {
        key,
        name: merchant?.name ?? prettyName(normalized),
        merchantId: merchant?.id,
        category: merchant?.category ?? null,
        known: Boolean(merchant),
        charges: [],
      }
      groups.set(key, g)
    }
    g.charges.push(c)
  }

  // 2. Para cada grupo y cada importe parecido, calcular periodicidad y confianza
  const result: Subscription[] = []
  for (const g of groups.values()) {
    // Primero los grupos con varios cobros; un cobro suelto solo cuenta si el comercio no tiene otra suscripción.
    const clusters = splitByAmount(g.charges).sort((a, b) => b.length - a.length)
    let found = false
    for (const cluster of clusters) {
      if (cluster.length === 1 && found) continue
      const intervals = cluster.slice(1).map((c, i) => daysBetween(cluster[i].date, c.date))
      let periodicity: Periodicity
      let regularity = 1
      if (cluster.length === 1) {
        if (!g.known) continue
        // Un único cobro de un servicio conocido: puede ser anual. Si es reciente, podría ser mensual nuevo.
        periodicity = 'anual'
      } else {
        const p = detectPeriodicity(intervals)
        if (!p) continue
        periodicity = p.periodicity
        regularity = p.regularity
      }
      const confidence = scoreConfidence(periodicity, cluster.length, regularity, g.known)
      if (!confidence) continue
      found = true

      const last = cluster[cluster.length - 1]
      const lastAmount = round2(Math.abs(last.amount))
      const period = PERIOD_RANGES[periodicity]
      const sinceLast = daysBetween(last.date, end)
      const active = periodicity === 'anual' ? sinceLast <= period.max : sinceLast <= period.max * 2
      const monthlyCost = round2(lastAmount * monthlyFactor(periodicity))
      result.push({
        id: `${g.key}|${periodicity}|${clusters.length > 1 ? Math.round(lastAmount) : ''}`,
        name: g.name,
        category: g.category,
        merchantId: g.merchantId,
        periodicity,
        lastAmount,
        monthlyCost,
        yearlyCost: round2(monthlyCost * 12),
        confidence,
        count: cluster.length,
        firstDate: cluster[0].date,
        lastDate: last.date,
        nextDate: addDays(last.date, period.days),
        active,
        charges: cluster,
      })
    }
  }
  const rank: Record<Confidence, number> = { alta: 0, media: 1, baja: 2 }
  return result.sort((a, b) => Number(b.active) - Number(a.active) || rank[a.confidence] - rank[b.confidence] || b.monthlyCost - a.monthlyCost)
}
