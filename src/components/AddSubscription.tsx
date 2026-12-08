import { useState } from 'react'
import { es } from '../i18n/es'
import { newManualItem, type ReviewItem } from '../review/review'
import { Button } from './Button'
import { SubscriptionFields } from './SubscriptionFields'
import { emptyDraft, parseDraft } from '../review/draft'

export function AddSubscription({ onAdd }: { onAdd: (item: ReviewItem) => void }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(emptyDraft)
  const [error, setError] = useState(false)
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const t = es.add

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)} className="w-full print:hidden">
        + {t.open}
      </Button>
    )
  }
  return (
    <form
      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 print:hidden"
      onSubmit={(e) => {
        e.preventDefault()
        const p = parseDraft(draft, today)
        if (!p) {
          setError(true)
          return
        }
        onAdd(newManualItem(p.name, p.amount, p.periodicity, p))
        setDraft(emptyDraft())
        setError(false)
        setOpen(false)
      }}
    >
      <h3 className="text-lg font-bold">{t.heading}</h3>
      <SubscriptionFields value={draft} onChange={setDraft} />
      {error && <p role="alert" className="text-red-800">{t.invalid}</p>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit">{t.submit}</Button>
        <Button variant="secondary" onClick={() => setOpen(false)}>{es.item.close}</Button>
      </div>
    </form>
  )
}
