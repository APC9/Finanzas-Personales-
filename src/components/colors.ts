/** Colores de las bandas de las tarjetas (texto blanco con contraste AA). */
export const BAND_COLORS = {
  azul: 'bg-blue-700',
  rosa: 'bg-rose-700',
  oro: 'bg-amber-700',
  verde: 'bg-emerald-700',
  violeta: 'bg-violet-700',
  turquesa: 'bg-teal-700',
  cielo: 'bg-sky-700',
  indigo: 'bg-indigo-700',
} as const
export type BandColor = keyof typeof BAND_COLORS

/** Paleta para las tarjetas de suscripción: cada una con un color distinto. */
export const CARD_TINTS = [
  { band: 'bg-blue-700', soft: 'bg-blue-50', text: 'text-blue-900', border: 'border-blue-200' },
  { band: 'bg-rose-700', soft: 'bg-rose-50', text: 'text-rose-900', border: 'border-rose-200' },
  { band: 'bg-amber-700', soft: 'bg-amber-50', text: 'text-amber-900', border: 'border-amber-200' },
  { band: 'bg-emerald-700', soft: 'bg-emerald-50', text: 'text-emerald-900', border: 'border-emerald-200' },
  { band: 'bg-violet-700', soft: 'bg-violet-50', text: 'text-violet-900', border: 'border-violet-200' },
  { band: 'bg-teal-700', soft: 'bg-teal-50', text: 'text-teal-900', border: 'border-teal-200' },
  { band: 'bg-sky-700', soft: 'bg-sky-50', text: 'text-sky-900', border: 'border-sky-200' },
  { band: 'bg-indigo-700', soft: 'bg-indigo-50', text: 'text-indigo-900', border: 'border-indigo-200' },
] as const
