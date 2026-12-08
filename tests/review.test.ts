import { describe, expect, it } from 'vitest'
import { newManualItem, reviewTotals, monthlyCost, type ReviewItem } from '../src/review/review'
import { toCsv } from '../src/storage/export'

const item = (over: Partial<ReviewItem>): ReviewItem => ({
  id: Math.random().toString(),
  name: 'X',
  category: null,
  periodicity: 'mensual',
  amount: 10,
  status: 'pendiente',
  cancel: false,
  manual: false,
  active: true,
  ...over,
})

describe('reviewTotals', () => {
  it('no cuenta descartadas ni inactivas y calcula el ahorro', () => {
    const t = reviewTotals([
      item({ amount: 12.99, cancel: true }),
      item({ amount: 10 }),
      item({ amount: 50, status: 'descartada', cancel: true }),
      item({ amount: 30, active: false }),
      item({ amount: 120, periodicity: 'anual' }),
    ])
    expect(t).toEqual({ monthly: 32.99, yearly: 395.88, yearlySavings: 155.88, count: 3, cancelCount: 1 })
  })
})

describe('monthlyCost', () => {
  it('convierte cada periodicidad a coste mensual', () => {
    expect(monthlyCost({ amount: 120, periodicity: 'anual' })).toBe(10)
    expect(monthlyCost({ amount: 30, periodicity: 'trimestral' })).toBe(10)
    expect(monthlyCost({ amount: 10, periodicity: 'semanal' })).toBe(43.49)
  })
})

describe('newManualItem', () => {
  it('crea una suscripción confirmada', () => {
    expect(newManualItem('  Academia ', -45.5, 'mensual')).toMatchObject({ name: 'Academia', amount: 45.5, status: 'pendiente', manual: true })
  })
})

describe('toCsv', () => {
  it('usa punto y coma, coma decimal y escapa comillas', () => {
    const csv = toCsv([item({ name: 'Gym "Luna"; centro', amount: 29.9, lastDate: '2025-12-07' })], {
      headers: ['Nombre', 'Categoría', 'Cada cuánto', 'Importe', 'Al mes', 'Al año', 'Estado', 'Cancelar', 'Último cobro'],
      periodicity: { semanal: 'Cada semana', mensual: 'Cada mes', trimestral: 'Cada 3 meses', anual: 'Cada año' },
      status: { pendiente: 'Por revisar', confirmada: 'Confirmada', descartada: 'Descartada' },
      yes: 'Sí',
      no: 'No',
      category: () => 'Sin categoría',
    })
    expect(csv.startsWith('﻿Nombre;')).toBe(true)
    expect(csv.split('\r\n')[1]).toBe('"Gym ""Luna""; centro";Sin categoría;Cada mes;29,90;29,90;358,80;Por revisar;No;2025-12-07')
  })
})
