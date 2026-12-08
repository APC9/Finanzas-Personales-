import type { Periodicity } from '../detection/types'
import type { CategoryId } from '../data/merchants'
import { nextChargeDate, type ReviewItem } from './review'

export interface CategoryValue {
  category: CategoryId | null
  custom: string
  /** El desplegable está en "Otra". */
  isOther: boolean
}

/** Todo lo que se puede escribir de una suscripción (igual para las detectadas y las añadidas a mano). */
export interface SubscriptionDraft {
  name: string
  amount: string
  periodicity: Periodicity
  cat: CategoryValue
  lastDate: string
  nextDate: string
  active: boolean
}

export const emptyDraft = (): SubscriptionDraft => ({
  name: '',
  amount: '',
  periodicity: 'mensual',
  cat: { category: null, custom: '', isOther: false },
  lastDate: '',
  nextDate: '',
  active: true,
})

export const draftFromItem = (item: ReviewItem): SubscriptionDraft => ({
  name: item.name,
  amount: item.amount.toFixed(2).replace('.', ','),
  periodicity: item.periodicity,
  cat: { category: item.category, custom: item.customCategory ?? '', isOther: Boolean(item.customCategory) },
  lastDate: item.lastDate ?? '',
  nextDate: item.nextDate ?? '',
  active: item.active,
})

/** Valida y convierte el borrador. `null` si falta el nombre o el importe no vale. */
export function parseDraft(d: SubscriptionDraft, today: string) {
  const amount = Number(d.amount.trim().replace(/\./g, '').replace(',', '.'))
  if (!d.name.trim() || !Number.isFinite(amount) || amount <= 0) return null
  const nextDate = d.nextDate || (d.lastDate && d.active ? nextChargeDate(d.lastDate, d.periodicity, today) : '')
  return {
    name: d.name.trim(),
    amount: Math.round(amount * 100) / 100,
    periodicity: d.periodicity,
    category: d.cat.isOther ? null : d.cat.category,
    customCategory: d.cat.isOther && d.cat.custom.trim() ? d.cat.custom.trim() : undefined,
    lastDate: d.lastDate || undefined,
    nextDate: nextDate || undefined,
    active: d.active,
  }
}

