import type { CategoryId } from '../data/merchants'
import type { Confidence, Transaction } from '../parsers/types'

export type Periodicity = 'semanal' | 'mensual' | 'trimestral' | 'anual'

export interface Subscription {
  /** Identificador estable: comercio + periodicidad. */
  id: string
  name: string
  category: CategoryId | null
  merchantId?: string
  periodicity: Periodicity
  /** Último importe cobrado, en positivo. */
  lastAmount: number
  monthlyCost: number
  yearlyCost: number
  confidence: Confidence
  count: number
  firstDate: string
  lastDate: string
  /** Fecha estimada del próximo cobro. */
  nextDate: string
  /** Si hace tiempo que no se cobra, probablemente ya está cancelada. No suma en los totales. */
  active: boolean
  charges: Transaction[]
}
