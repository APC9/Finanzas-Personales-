import { es } from '../i18n/es'
import { formatDate, formatEuro } from '../format'
import { reviewTotals, type ReviewItem, type ReviewSession } from '../review/review'
import { SubscriptionCard } from '../components/SubscriptionCard'
import { AddSubscription } from '../components/AddSubscription'
import { href } from '../router'
import { logoKey, type LogoMap } from '../storage/logos'
import { StatTile } from '../components/Card'
import { Button } from '../components/Button'
import { ShortPeriodNotice } from '../components/ShortPeriodNotice'

export const IMPULSO_CLUB_URL = 'https://impulsoclub.es'

interface Props {
  session: ReviewSession | null
  onChange: (items: ReviewItem[]) => void
  saveFailed: boolean
  logos: LogoMap
  onLogo: (item: ReviewItem, logo: string | null) => void
}

export function ResultsPage({ session, onChange, saveFailed, logos, onLogo }: Props) {
  const t = es.results
  if (!session) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-bold">{t.heading}</h1>
        <p>{t.noData}</p>
        <a href={href('/subir')} className="inline-flex min-h-11 items-center rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white">{es.nav.upload}</a>
      </section>
    )
  }
  const items = session.items
  const totals = reviewTotals(items)
  const update = (item: ReviewItem) => onChange(items.map((i) => (i.id === item.id ? item : i)))
  const remove = (id: string) => onChange(items.filter((i) => i.id !== id))
  const live = items.filter((i) => i.active && i.status !== 'descartada')
  const inactive = items.filter((i) => !i.active && i.status !== 'descartada')
  const discarded = items.filter((i) => i.status === 'descartada')

  const list = (list: ReviewItem[]) => (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((i, idx) => (
        <SubscriptionCard key={i.id} index={idx} item={i} logo={logos[logoKey(i)]} onChange={update} onRemove={remove} onLogo={onLogo} />
      ))}
    </ul>
  )

  return (
    <section aria-labelledby="results-heading" className="space-y-6">
      <div className="space-y-1">
        <h1 id="results-heading" className="text-2xl font-bold sm:text-3xl">{t.heading}</h1>
        {session.from && session.to && <p className="text-slate-600">{t.period(formatDate(session.from), formatDate(session.to))}</p>}
      </div>
      <ShortPeriodNotice session={session} />

      {saveFailed && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-amber-900">{t.saveError}</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3" aria-live="polite">
        <StatTile label={t.perMonth} value={formatEuro(totals.monthly)} tone="accent" testId="subs-mes" />
        <StatTile label={t.perYear} value={formatEuro(totals.yearly)} testId="total-anio" />
        <p className={`col-span-2 flex items-center rounded-2xl border p-4 lg:col-span-1 ${totals.yearlySavings > 0 ? 'border-emerald-200 bg-emerald-50 font-semibold text-emerald-900' : 'border-slate-200 bg-white text-slate-700'}`} data-testid="ahorro">
          {totals.yearlySavings > 0 ? t.savings(formatEuro(totals.yearlySavings)) : t.savingsNone}
        </p>
      </div>

      <p className="text-slate-700">{live.length ? t.reviewHint : t.empty}</p>
      {list(live)}
      <AddSubscription onAdd={(item) => onChange([...items, item])} />

      {inactive.length > 0 && (
        <details className="space-y-3">
          <summary className="min-h-11 cursor-pointer content-center text-lg font-bold">{t.inactiveHeading} ({inactive.length})</summary>
          <p className="mb-3 text-slate-600">{t.inactiveHint}</p>
          {list(inactive)}
        </details>
      )}
      {discarded.length > 0 && (
        <details className="print:hidden">
          <summary className="min-h-11 cursor-pointer content-center text-lg font-bold">{t.discardedHeading} ({discarded.length})</summary>
          <div className="mt-3 space-y-3">
            {list(discarded)}
            <Button variant="secondary" className="w-full text-red-800" onClick={() => onChange(items.filter((i) => i.status !== 'descartada'))}>{t.deleteDiscarded(discarded.length)}</Button>
          </div>
        </details>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 print:hidden">
        <p>{t.joinClub}</p>
        <a href={IMPULSO_CLUB_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-800 underline">{t.joinClubLink}</a>
      </div>
      <a href={href('/subir')} className="inline-flex min-h-11 items-center font-semibold text-indigo-800 underline print:hidden">{t.uploadAnother}</a>
    </section>
  )
}
