import { es } from '../i18n/es'
import { coveredDays, MIN_RECOMMENDED_DAYS, type ReviewSession } from '../review/review'
import { href } from '../router'

/** Aviso cuando el extracto cubre menos de 3 meses. */
export function ShortPeriodNotice({ session }: { session: Pick<ReviewSession, 'from' | 'to'> }) {
  const days = coveredDays(session)
  if (!days || days >= MIN_RECOMMENDED_DAYS) return null
  return (
    <div role="status" className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between">
      <p>{es.shortPeriod.text(days)}</p>
      <a href={href('/subir')} className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-white px-4 font-semibold hover:bg-amber-100">{es.shortPeriod.action}</a>
    </div>
  )
}
