import { useId, useState } from 'react'
import { es } from '../i18n/es'
import type { SpendCategory } from '../finance/categorize'
import type { ManualTx } from '../budget/settings'

const t = es.manual
const CATS = Object.keys(es.spend) as SpendCategory[]

/** Botón que abre un formulario corto para añadir un ingreso o un gasto a mano. */
export function ManualTxForm({ kind, defaultDate, onAdd }: { kind: 'ingreso' | 'gasto'; defaultDate: string; onAdd: (tx: Omit<ManualTx, 'id'>) => void }) {
  const [open, setOpen] = useState(false)
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [category, setCategory] = useState<SpendCategory>(kind === 'gasto' ? 'efectivo' : 'otros')
  const [error, setError] = useState(false)
  const ids = { c: useId(), a: useId(), d: useId(), k: useId() }
  const income = kind === 'ingreso'
  const input = 'min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2'

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setDate(defaultDate)
          setOpen(true)
        }}
        className="min-h-11 w-full rounded-xl border border-dashed border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
      >
        + {income ? t.addIncome : t.addExpense}
      </button>
    )
  }
  return (
    <form
      className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm"
      onSubmit={(e) => {
        e.preventDefault()
        const value = Number(amount.trim().replace(/\./g, '').replace(',', '.'))
        if (!description.trim() || !Number.isFinite(value) || value <= 0 || !date) {
          setError(true)
          return
        }
        onAdd({ date, description, amount: income ? value : -value, category })
        setDescription('')
        setAmount('')
        setError(false)
        setOpen(false)
      }}
    >
      <p className="font-bold">{income ? t.headingIncome : t.headingExpense}</p>
      <div>
        <label htmlFor={ids.c} className="block font-medium">{t.concept}</label>
        <input id={ids.c} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={income ? t.conceptIncomePh : t.conceptExpensePh} className={input} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor={ids.a} className="block font-medium">{t.amount}</label>
          <input id={ids.a} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${input} text-right tabular-nums`} />
        </div>
        <div>
          <label htmlFor={ids.d} className="block font-medium">{t.date}</label>
          <input id={ids.d} type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} />
        </div>
      </div>
      {!income && (
        <div>
          <label htmlFor={ids.k} className="block font-medium">{t.category}</label>
          <select id={ids.k} value={category} onChange={(e) => setCategory(e.target.value as SpendCategory)} className={input}>
            {CATS.map((c) => <option key={c} value={c}>{es.spend[c]}</option>)}
          </select>
        </div>
      )}
      {error && <p role="alert" className="text-red-800">{t.invalid}</p>}
      <div className="flex gap-2">
        <button type="submit" className="min-h-11 flex-1 rounded-xl bg-indigo-700 px-4 font-semibold text-white hover:bg-indigo-800">{t.submit}</button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 rounded-xl border border-slate-300 px-4 font-semibold hover:bg-slate-100">{t.close}</button>
      </div>
    </form>
  )
}
