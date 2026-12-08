import { useId } from 'react'
import { es } from '../i18n/es'
import type { Periodicity } from '../detection/types'
import type { SubscriptionDraft } from '../review/draft'
import { CategoryPicker } from './CategoryPicker'

const PERIODS: Periodicity[] = ['semanal', 'mensual', 'trimestral', 'anual']
const t = es.item
const input = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3'

export function SubscriptionFields({ value, onChange }: { value: SubscriptionDraft; onChange: (d: SubscriptionDraft) => void }) {
  const ids = { name: useId(), amount: useId(), period: useId(), last: useId(), next: useId(), active: useId() }
  const set = (patch: Partial<SubscriptionDraft>) => onChange({ ...value, ...patch })
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <label htmlFor={ids.name} className="block font-semibold">{t.nameLabel}</label>
        <input id={ids.name} value={value.name} onChange={(e) => set({ name: e.target.value })} className={input} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor={ids.amount} className="block font-semibold">{t.amountLabel}</label>
          <input id={ids.amount} inputMode="decimal" value={value.amount} onChange={(e) => set({ amount: e.target.value })} className={input} />
        </div>
        <div className="space-y-1">
          <label htmlFor={ids.period} className="block font-semibold">{t.periodicityLabel}</label>
          <select id={ids.period} value={value.periodicity} onChange={(e) => set({ periodicity: e.target.value as Periodicity })} className={input}>
            {PERIODS.map((p) => <option key={p} value={p}>{es.periodicity[p]}</option>)}
          </select>
        </div>
      </div>
      <CategoryPicker value={value.cat} onChange={(cat) => set({ cat })} inputClass={input} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor={ids.last} className="block font-semibold">{t.lastDateLabel}</label>
          <input id={ids.last} type="date" value={value.lastDate} onChange={(e) => set({ lastDate: e.target.value })} className={input} />
        </div>
        <div className="space-y-1">
          <label htmlFor={ids.next} className="block font-semibold">{t.nextDateLabel}</label>
          <input id={ids.next} type="date" value={value.nextDate} onChange={(e) => set({ nextDate: e.target.value })} className={input} />
        </div>
      </div>
      <p className="text-sm text-slate-600">{t.nextDateHint}</p>
      <label htmlFor={ids.active} className="flex min-h-11 items-center gap-3 font-medium">
        <input id={ids.active} type="checkbox" checked={value.active} onChange={(e) => set({ active: e.target.checked })} className="h-5 w-5" />
        {t.activeLabel}
      </label>
    </div>
  )
}
