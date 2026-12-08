import { describe, expect, it } from 'vitest'
import { mergeItems, mergeSession, mergeTransactions } from '../src/review/merge'
import type { ReviewItem } from '../src/review/review'
import type { Transaction } from '../src/parsers'

const oct: Transaction[] = [
  { date: '2025-10-01', description: 'NOMINA', amount: 1500 },
  { date: '2025-10-03', description: 'NETFLIX', amount: -13.99 },
  { date: '2025-10-20', description: 'MERCADONA', amount: -50 },
  { date: '2025-10-20', description: 'MERCADONA', amount: -50 },
]
const octNov: Transaction[] = [
  { date: '2025-10-20', description: 'MERCADONA', amount: -50 },
  { date: '2025-10-20', description: 'Mercadona', amount: -50 },
  { date: '2025-11-01', description: 'NOMINA', amount: 1500 },
  { date: '2025-11-03', description: 'NETFLIX', amount: -13.99 },
]
const item = (over: Partial<ReviewItem>): ReviewItem => ({ id: 'x', name: 'X', category: null, periodicity: 'mensual', amount: 10, status: 'pendiente', cancel: false, manual: false, active: true, ...over })

describe('subir otro archivo sin duplicar', () => {
  it('el mismo archivo dos veces no duplica nada', () => {
    const m = mergeTransactions(oct, oct, '2025-10-01', '2025-10-20')
    expect(m.transactions).toHaveLength(4)
    expect(m).toMatchObject({ added: 0, repeated: 4, removed: 0 })
  })
  it('un archivo que se solapa añade solo lo nuevo (y respeta los repetidos legítimos)', () => {
    const m = mergeTransactions(oct, octNov, '2025-10-20', '2025-11-03')
    expect(m.transactions).toHaveLength(6)
    expect(m).toMatchObject({ added: 2, repeated: 2, removed: 0 })
    expect(m.transactions.filter((t) => t.description.toUpperCase() === 'MERCADONA')).toHaveLength(2)
  })
  it('en su periodo manda el archivo nuevo: lo que ya no trae el banco se quita', () => {
    const m = mergeTransactions(oct, oct.slice(0, 3), '2025-10-01', '2025-10-20')
    expect(m).toMatchObject({ added: 0, repeated: 3, removed: 1 })
    expect(m.transactions).toHaveLength(3)
  })
  it('se conserva lo revisado de cada suscripción', () => {
    const prev = [item({ id: 'n', name: 'Mi Netflix', status: 'confirmada', cancel: true }), item({ id: 'd', status: 'descartada' }), item({ id: 'm', manual: true }), item({ id: 'p' })]
    const detected = [item({ id: 'n', name: 'Netflix', lastDate: '2025-11-03' }), item({ id: 'z', name: 'Nueva' })]
    const r = mergeItems(prev, detected)
    expect(r.find((i) => i.id === 'n')).toMatchObject({ name: 'Mi Netflix', status: 'confirmada', cancel: true, lastDate: '2025-11-03' })
    expect(r.map((i) => i.id).sort()).toEqual(['d', 'm', 'n', 'z'])
  })
  it('mergeSession: añadir o empezar de cero', () => {
    const detect = () => [item({ id: 'n' })]
    const first = mergeSession(null, { transactions: oct, from: '2025-10-01', to: '2025-10-20' }, detect)
    const second = mergeSession(first, { transactions: octNov, from: '2025-10-20', to: '2025-11-03' }, detect)
    expect(second.transactions).toHaveLength(6)
    expect(second.from).toBe('2025-10-01')
    expect(second.to).toBe('2025-11-03')
    expect(second.lastImport).toMatchObject({ added: 2, repeated: 2, replaced: false })
    const fresh = mergeSession(second, { transactions: octNov, from: '2025-10-20', to: '2025-11-03' }, detect, true)
    expect(fresh.transactions).toHaveLength(4)
    expect(fresh.lastImport?.replaced).toBe(true)
  })
})
