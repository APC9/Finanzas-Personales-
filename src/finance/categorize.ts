import type { CategoryId } from '../data/merchants'
import { normalizeConcept } from '../detection/normalize'
import { matchMerchant } from '../detection/merchants'

/** Categorías de gasto del panel. Los textos están en `i18n/es.ts`. */
export type SpendCategory =
  | 'suscripciones'
  | 'casa'
  | 'seguros'
  | 'deporte'
  | 'supermercado'
  | 'transporte'
  | 'comer-fuera'
  | 'compras'
  | 'salud'
  | 'efectivo'
  | 'transferencias'
  | 'comisiones'
  | 'otros'

const FROM_MERCHANT: Record<CategoryId, SpendCategory> = {
  streaming: 'suscripciones',
  musica: 'suscripciones',
  software: 'suscripciones',
  nube: 'suscripciones',
  ia: 'suscripciones',
  juegos: 'suscripciones',
  lectura: 'suscripciones',
  otros: 'suscripciones',
  telefonia: 'casa',
  suministros: 'casa',
  seguros: 'seguros',
  gimnasio: 'deporte',
  comisiones: 'comisiones',
}

const KEYWORDS: [SpendCategory, string[]][] = [
  ['supermercado', ['mercadona', 'carrefour', 'lidl', 'aldi', 'dia', 'eroski', 'alcampo', 'consum', 'hipercor', 'caprabo', 'bonarea', 'ahorramas', 'gadis', 'froiz', 'condis', 'supermercado', 'supermercados', 'hipermercado', 'fruteria', 'carniceria', 'panaderia', 'pescaderia']],
  ['transporte', ['gasolinera', 'repsol', 'cepsa', 'moeve', 'galp', 'bp', 'shell', 'petronor', 'ballenoil', 'plenoil', 'estacion de servicio', 'carburantes', 'renfe', 'metro', 'emt', 'taxi', 'cabify', 'uber', 'bolt', 'peaje', 'parking', 'aparcamiento', 'autobus', 'alsa', 'iryo', 'ouigo']],
  ['comer-fuera', ['restaurante', 'bar', 'cafeteria', 'cafe', 'mcdonalds', 'burger king', 'telepizza', 'dominos', 'kfc', 'glovo', 'just eat', 'uber eats', 'starbucks', 'tapas', 'pizzeria']],
  ['compras', ['amazon', 'aliexpress', 'zara', 'primark', 'decathlon', 'ikea', 'leroy merlin', 'mediamarkt', 'el corte ingles', 'shein', 'pull bear', 'bershka', 'zapateria', 'tienda']],
  ['salud', ['farmacia', 'clinica', 'dentista', 'optica', 'hospital', 'fisioterapia']],
  ['efectivo', ['cajero', 'reintegro', 'retirada efectivo', 'retirada']],
  ['transferencias', ['bizum', 'transferencia', 'traspaso']],
  ['casa', ['alquiler', 'comunidad', 'hipoteca', 'ibi']],
]

/** Pone una categoría de gasto a un movimiento a partir de su concepto. */
export function categorizeSpend(description: string): SpendCategory {
  const n = normalizeConcept(description)
  const merchant = matchMerchant(n)
  if (merchant) return FROM_MERCHANT[merchant.category]
  for (const [cat, words] of KEYWORDS) {
    if (words.some((w) => ` ${n} `.includes(` ${w} `))) return cat
  }
  return 'otros'
}
