import { useId, useState } from 'react'
import { es } from '../i18n/es'
import { formatDate, formatEuro } from '../format'
import { categoryLabel, monthlyCost, type ReviewItem } from '../review/review'
import { cancelGuideFor } from '../data/cancelGuides'
import { imageToLogo } from '../storage/logos'
import { Button } from './Button'
import { Logo } from './Logo'
import { SubscriptionFields } from './SubscriptionFields'
import { draftFromItem, parseDraft } from '../review/draft'
import { CARD_TINTS } from './colors'

interface Props {
  item: ReviewItem
  logo?: string
  onChange: (item: ReviewItem) => void
  onRemove: (id: string) => void
  onLogo: (item: ReviewItem, logo: string | null) => void
  /** Posición en la cuadrícula: cada tarjeta lleva un color distinto. */
  index?: number
}

const t = es.item

const STATUS_STYLE: Record<ReviewItem['status'], string> = {
  pendiente: 'bg-amber-50 text-amber-900 border-amber-200',
  confirmada: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  descartada: 'bg-slate-100 text-slate-700 border-slate-200',
}

/** Tarjeta de una suscripción, pensada para ir en cuadrícula. */
export function SubscriptionCard({ item, logo, onChange, onRemove, onLogo, index = 0 }: Props) {
  const tint = CARD_TINTS[index % CARD_TINTS.length]
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(() => draftFromItem(item))
  const [invalid, setInvalid] = useState(false)
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const [logoError, setLogoError] = useState(false)
  const ids = { cancel: useId(), logo: useId() }
  const guide = cancelGuideFor(item.merchantId)
  const category = categoryLabel(item, es.categories)
  const discarded = item.status === 'descartada'
  const monthly = monthlyCost(item)

  const save = () => {
    const p = parseDraft(draft, today)
    if (!p) return setInvalid(true)
    setInvalid(false)
    onChange({ ...item, ...p, cancel: p.active ? item.cancel : false, status: 'confirmada' })
    setEditing(false)
  }
  const startEdit = () => {
    setDraft(draftFromItem(item))
    setEditing(true)
  }

  const pickLogo = async (file: File | undefined) => {
    if (!file) return
    try {
      onLogo(item, await imageToLogo(file))
      setLogoError(false)
    } catch {
      setLogoError(true)
    }
  }

  return (
    <li
      className={`flex h-full flex-col overflow-hidden rounded-2xl border bg-white ${discarded ? 'border-slate-200 opacity-70' : tint.border}`}
      aria-label={item.name}
    >
      <div className={`h-2 ${tint.band}`} aria-hidden="true" />
      <div className="flex flex-1 flex-col gap-4 p-4">
      {/* Cabecera: logo, nombre y estado */}
      <div className={`-mx-4 -mt-4 flex items-start gap-3 px-4 pb-3 pt-4 ${tint.soft}`}>
        <Logo name={item.name} src={logo} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-bold" title={item.name}>{item.name}</h3>
          <p className="truncate text-sm text-slate-600">{category}</p>
          <span className={`mt-1 inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[item.status]}`}>
            {es.status[item.status]}
          </span>
          {item.manual && <span className="ml-1 mt-1 inline-block rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700">{t.manual}</span>}
        </div>
      </div>

      {/* Importe */}
      <div className="rounded-xl border border-slate-100 p-3">
        <p className={`text-2xl font-bold tabular-nums ${tint.text}`}>{formatEuro(item.amount)}</p>
        <p className="text-sm text-slate-600">
          {es.periodicity[item.periodicity]} · {item.periodicity === 'mensual' ? t.perYear(formatEuro(monthly * 12)) : t.perMonth(formatEuro(monthly))}
        </p>
      </div>

      <dl className="space-y-1 text-sm text-slate-700">
        {item.active && item.nextDate && (
          <div className="flex justify-between gap-2"><dt>{t.nextChargeLabel}</dt><dd className="font-medium">{formatDate(item.nextDate)}</dd></div>
        )}
        {item.lastDate && (
          <div className="flex justify-between gap-2"><dt>{t.lastChargeLabel}</dt><dd className="font-medium">{formatDate(item.lastDate)}</dd></div>
        )}
        {!item.manual && item.confidence && (
          <div className="flex justify-between gap-2"><dt>{item.count != null ? t.times(item.count) : ''}</dt><dd>{es.confidence[item.confidence]}</dd></div>
        )}
      </dl>

      <div className="mt-auto space-y-3 print:hidden">
        {editing ? (
          <div className="space-y-3 rounded-xl bg-slate-50 p-3">
            <SubscriptionFields value={draft} onChange={setDraft} />
            {invalid && <p role="alert" className="text-red-800">{es.add.invalid}</p>}
            <div className="flex flex-wrap gap-2">
              <Button onClick={save}>{t.save}</Button>
              <Button variant="secondary" onClick={() => setEditing(false)}>{t.close}</Button>
              {item.manual && <Button variant="secondary" onClick={() => onRemove(item.id)}>{t.remove}</Button>}
            </div>
          </div>
        ) : discarded ? (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" className="px-2 text-sm" onClick={() => onChange({ ...item, status: 'pendiente' })}>{t.restore}</Button>
            <Button variant="secondary" className="px-2 text-sm text-red-800" onClick={() => onRemove(item.id)} aria-label={`${t.delete}: ${item.name}`}>{t.delete}</Button>
          </div>
        ) : (
          <>
            {item.active && (
              <label htmlFor={ids.cancel} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 font-medium ${item.cancel ? 'border-rose-300 bg-rose-50 text-rose-900' : 'border-slate-200'}`}>
                <input id={ids.cancel} type="checkbox" checked={item.cancel} onChange={(e) => onChange({ ...item, cancel: e.target.checked })} className="h-5 w-5" />
                {t.cancel}
              </label>
            )}
            <div className="grid grid-cols-2 gap-2">
              {item.status !== 'confirmada' ? (
                <Button variant="secondary" className="px-2 text-sm text-emerald-800" onClick={() => onChange({ ...item, status: 'confirmada' })} aria-label={`${t.confirm}: ${item.name}`}>✓ {t.confirm}</Button>
              ) : (
                <Button variant="secondary" className="px-2 text-sm" onClick={startEdit}>{t.edit}</Button>
              )}
              <Button variant="secondary" className="px-2 text-sm" onClick={() => onChange({ ...item, status: 'descartada', cancel: false })} aria-label={`${t.discard}: ${item.name}`}>{t.discard}</Button>
            </div>
          </>
        )}

        <details className="rounded-xl border border-slate-200">
          <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm font-semibold text-slate-700">{t.more}</summary>
          <div className="space-y-3 border-t border-slate-200 p-3">
            <div className="flex flex-wrap gap-2">
              {!editing && item.status !== 'confirmada' && (
                <Button variant="secondary" className="text-sm" onClick={startEdit}>{t.edit}</Button>
              )}
              <label htmlFor={ids.logo} className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold hover:bg-slate-100 focus-within:ring-4 focus-within:ring-indigo-300">
                {logo ? t.logoChange : t.logoAdd}
                <input id={ids.logo} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(e) => { void pickLogo(e.target.files?.[0]); e.target.value = '' }} />
              </label>
              {logo && <Button variant="secondary" className="text-sm" onClick={() => onLogo(item, null)}>{t.logoRemove}</Button>}
            </div>
            <p className="text-xs text-slate-600">{t.logoHint}</p>
            {logoError && <p role="alert" className="text-sm text-rose-800">{t.logoError}</p>}
            {guide && (
              <div className="rounded-xl bg-indigo-50 p-3">
                <p className="font-semibold text-indigo-900">{t.howToCancel}</p>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                  {guide.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
                <a href={guide.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-indigo-800 underline">{t.officialPage}</a>
              </div>
            )}
          </div>
        </details>
      </div>
      </div>
    </li>
  )
}
