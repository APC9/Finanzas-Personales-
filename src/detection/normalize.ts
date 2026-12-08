/** Prefijos que ponen los bancos delante del comercio. Se quitan para agrupar mejor. */
const BANK_PREFIXES = [
  'compra tarj', 'compra tarjeta', 'compra con tarjeta', 'compra en', 'compra', 'pago con tarjeta', 'pago tarjeta',
  'pago movil', 'pago en', 'pago', 'tarj', 'tarjeta', 'recibo', 'recibos', 'adeudo sepa', 'adeudo recibo', 'adeudo',
  'domiciliacion', 'cargo recibo', 'cargo', 'card payment', 'payment to', 'transaccion', 'operacion tarjeta',
  'apple pay', 'google pay', 'contactless', 'internet', 'cuota', 'sepa dd', 'sepa', 'dd', 'core', 'pos',
  'paypal', 'pp', 'sumup', 'zettle', 'stripe', 'en',
]

const NOISE_WORDS = new Set([
  'es', 'esp', 'espana', 'eu', 'eur', 'ie', 'nl', 'lu', 'gb', 'us', 'usa', 'sl', 'sa', 'slu', 'ltd', 'inc', 'bv', 'sarl',
  'gmbh', 'com', 'www', 'http', 'https', 'net', 'org', 'bill', 'help', 'ref', 'num', 'n', 'no', 'de', 'del', 'la', 'el',
])

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '')
}

/**
 * Deja el concepto del banco en su forma más simple para poder agrupar cobros del mismo comercio.
 * Ejemplo: `COMPRA TARJ. 4417 NETFLIX.COM 12/11` → `netflix`.
 */
export function normalizeConcept(raw: string): string {
  let s = stripAccents(raw.toLowerCase())
  s = s.replace(/https?:\/\/\S+/g, ' ')
  // Dominios: "netflix.com" → "netflix", "apple.com/bill" → "apple"
  s = s.replace(/\b([a-z0-9-]+)\.(com|es|net|org|io|ai|co|tv|eu|ie|nl|lu|uk|de|fr)\b(\/\S*)?/g, ' $1 ')
  // Fechas y horas
  s = s.replace(/\b\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?\b/g, ' ').replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ')
  // Tarjetas enmascaradas y números largos (tarjeta, referencia, teléfono)
  s = s.replace(/[x*]{2,}\d*/g, ' ').replace(/\b\d{3,}\b/g, ' ')
  // Referencias alfanuméricas con dígitos y letras mezcladas (p1a2b3c4, 2b7x9q)
  s = s.replace(/\b(?=[a-z]*\d)(?=\d*[a-z])[a-z0-9]{5,}\b/g, ' ')
  // Signos
  s = s.replace(/[*#_·|,;:()[\]{}"'+/\\.-]+/g, ' ').replace(/\s+/g, ' ').trim()

  // Prefijos del banco (puede haber varios seguidos)
  let changed = true
  while (changed) {
    changed = false
    for (const p of BANK_PREFIXES) {
      if (s === p) break
      if (s.startsWith(p + ' ')) {
        s = s.slice(p.length + 1).trim()
        changed = true
      }
    }
  }
  const words = s.split(' ').filter((w) => w.length > 1 && !NOISE_WORDS.has(w) && !/^\d+$/.test(w))
  return words.join(' ').trim() || stripAccents(raw.toLowerCase()).replace(/\s+/g, ' ').trim()
}

/** "gimnasio barrio fit" → "Gimnasio Barrio Fit" */
export function prettyName(normalized: string): string {
  return normalized
    .split(' ')
    .slice(0, 4)
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ')
}
