import type { ColumnMapping } from '../types'

/**
 * Atajos para bancos conocidos. No son imprescindibles: si la cabecera
 * coincide, aciertan a la primera; si no, la detección genérica se encarga.
 * Los nombres van "simplificados": minúsculas, sin tildes ni signos.
 */
export interface BankPreset {
  id: string
  name: string
  /** Cabeceras que tienen que aparecer todas en la misma fila. */
  signature: string[]
  date: string[]
  description: string[]
  amount?: string[]
  debit?: string[]
  credit?: string[]
  signMode?: ColumnMapping['signMode']
}

export const BANK_PRESETS: BankPreset[] = [
  {
    id: 'bbva',
    name: 'BBVA',
    signature: ['f valor', 'fecha', 'concepto', 'movimiento', 'importe'],
    date: ['fecha'],
    // "Movimiento" solo dice el tipo ("Pago con tarjeta"); el comercio va en "Concepto".
    description: ['concepto'],
    amount: ['importe'],
  },
  {
    id: 'caixabank',
    name: 'CaixaBank',
    signature: ['fecha', 'fecha valor', 'movimiento', 'mas datos', 'importe'],
    date: ['fecha'],
    description: ['movimiento', 'mas datos'],
    amount: ['importe'],
  },
  {
    id: 'santander',
    name: 'Santander',
    signature: ['fecha operacion', 'fecha valor', 'concepto', 'importe'],
    date: ['fecha operacion'],
    description: ['concepto'],
    amount: ['importe'],
  },
  {
    id: 'ing',
    name: 'ING',
    signature: ['f valor', 'categoria', 'descripcion', 'importe (€)'],
    date: ['f valor'],
    description: ['descripcion'],
    amount: ['importe (€)'],
  },
  {
    id: 'sabadell',
    name: 'Sabadell',
    signature: ['f operativa', 'concepto', 'f valor', 'importe'],
    date: ['f operativa'],
    description: ['concepto'],
    amount: ['importe'],
  },
  {
    id: 'revolut',
    name: 'Revolut',
    signature: ['type', 'started date', 'description', 'amount'],
    date: ['completed date', 'started date'],
    description: ['description'],
    amount: ['amount'],
  },
  {
    id: 'revolut-es',
    name: 'Revolut',
    signature: ['tipo', 'fecha de inicio', 'descripcion', 'importe'],
    date: ['fecha de finalizacion', 'fecha de inicio'],
    description: ['descripcion'],
    amount: ['importe'],
  },
  {
    id: 'n26',
    name: 'N26',
    signature: ['booking date', 'partner name', 'amount (eur)'],
    date: ['booking date'],
    description: ['partner name', 'payment reference'],
    amount: ['amount (eur)'],
  },
  {
    id: 'n26-old',
    name: 'N26',
    signature: ['date', 'payee', 'amount (eur)'],
    date: ['date'],
    description: ['payee', 'payment reference'],
    amount: ['amount (eur)'],
  },
]
