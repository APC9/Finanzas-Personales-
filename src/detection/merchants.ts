import { MERCHANTS, NOT_SUBSCRIPTIONS, type Merchant } from '../data/merchants'

function containsWord(haystack: string, needle: string): boolean {
  if (` ${haystack} `.includes(` ${needle} `)) return true
  // "disneyplus" frente a "disney plus": solo para palabras largas, para no confundir siglas cortas.
  const compactNeedle = needle.replace(/ /g, '')
  return compactNeedle.length >= 6 && haystack.replace(/ /g, '').includes(compactNeedle)
}

/** Busca el concepto normalizado en el diccionario de servicios conocidos. */
export function matchMerchant(normalized: string): Merchant | undefined {
  // Gana el servicio concreto (Mapfre) sobre el genérico (seguros) y, entre iguales, la palabra más larga.
  let best: { merchant: Merchant; score: number } | undefined
  for (const merchant of MERCHANTS) {
    for (const kw of merchant.match) {
      const score = (merchant.name ? 1000 : 0) + kw.length
      if (containsWord(normalized, kw) && (!best || score > best.score)) best = { merchant, score }
    }
  }
  return best?.merchant
}

/** ¿Es un comercio que casi nunca es una suscripción (supermercado, gasolina, Bizum…)? */
export function isNotSubscription(normalized: string): boolean {
  return NOT_SUBSCRIPTIONS.some((kw) => ` ${normalized} `.includes(` ${kw} `))
}
