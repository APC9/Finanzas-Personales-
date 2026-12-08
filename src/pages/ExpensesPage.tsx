import { useId, useMemo, useState } from 'react'
import { es } from '../i18n/es'
import { formatDate, formatEuro } from '../format'
import type { SpendCategory } from '../finance/categorize'
import type { ReviewSession } from '../review/review'
import { planFor, type BudgetSettings } from '../budget/settings'
import { buildLedger, type LedgerTx } from '../budget/ledger'
import { addManual, editTx, removeManual, resetTx } from '../budget/edit'
import { Card } from '../components/Card'
import { availableMonths } from '../budget/report'
import { ManualTxForm } from '../components/ManualTxForm'
import { href } from '../router'

const PAGE = 50
const monthFmt = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const monthLabel = (m: string) => {
  const s = monthFmt.format(new Date(`${m}-01T00:00:00Z`))
  return s.charAt(0).toUpperCase() + s.slice(1)
}
const t = es.expenses
const CATS = Object.keys(es.spend) as SpendCategory[]
type Filter = 'todas' | 'ingresos' | 'gastos' | 'excluidos' | SpendCategory

interface Props {
  session: ReviewSession | null
  budget: BudgetSettings
  onBudget: (b: BudgetSettings) => void
}

/** Todos los movimientos, con edición: categoría, importe, tipo, no contar, eliminar y añadir a mano. */
export function ExpensesPage({ session, budget, onBudget }: Props) {
  const searchId = useId()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('todas')
  const [limit, setLimit] = useState(PAGE)
  const [editing, setEditing] = useState<string | null>(null)
  const [monthSel, setMonthSel] = useState<string | null>(null)
  const monthId = useId()
  const [today] = useState(() => new Date().toISOString().slice(0, 10))

  const all = useMemo(
    () => buildLedger(session?.transactions ?? [], budget).sort((a, b) => b.date.localeCompare(a.date)),
    [session, budget],
  )
  const months = useMemo(() => availableMonths(all), [all])
  const month = monthSel ?? months[0] ?? 'todos'
  const inMonth = month === 'todos' ? all : all.filter((e) => e.date.startsWith(month))
  const present = CATS.filter((c) => inMonth.some((e) => e.category === c))
  const q = query.trim().toLowerCase()
  const match = (e: LedgerTx) => {
    if (filter === 'ingresos' && !(e.amount > 0)) return false
    if (filter === 'gastos' && !(e.amount < 0)) return false
    if (filter === 'excluidos' && !e.excluded) return false
    if (!['todas', 'ingresos', 'gastos', 'excluidos'].includes(filter) && e.category !== filter) return false
    return !q || e.description.toLowerCase().includes(q)
  }
  const filtered = inMonth.filter(match)
  const shown = filtered.slice(0, limit)
  const groups = shown.reduce<{ month: string; rows: LedgerTx[] }[]>((acc, e) => {
    const m = e.date.slice(0, 7)
    if (acc.length && acc[acc.length - 1].month === m) acc[acc.length - 1].rows.push(e)
    else acc.push({ month: m, rows: [e] })
    return acc
  }, [])
  const sums = (rows: LedgerTx[]) => {
    const c = rows.filter((e) => !e.excluded)
    return { inc: c.filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0), out: c.filter((e) => e.amount < 0).reduce((s, e) => s - e.amount, 0) }
  }
  const countedF = filtered.filter((e) => !e.excluded)
  const inc = countedF.filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0)
  const out = countedF.filter((e) => e.amount < 0).reduce((s, e) => s - e.amount, 0)

  if (!session?.transactions?.length && !budget.manualTx.length) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold sm:text-3xl">{t.title}</h1>
        <Card>
          <p className="mb-3">{session ? es.panel.noTransactions : es.results.noData}</p>
          <a href={href('/subir')} className="inline-flex min-h-11 items-center rounded-xl bg-indigo-700 px-5 font-semibold text-white">{es.nav.upload}</a>
        </Card>
      </div>
    )
  }

  const chip = (value: Filter, label: string) => (
    <button
      key={value}
      type="button"
      aria-pressed={filter === value}
      onClick={() => {
        setFilter(value)
        setLimit(PAGE)
      }}
      className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium ${filter === value ? 'border-indigo-700 bg-indigo-700 text-white' : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'}`}
    >
      {label}
    </button>
  )

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{t.title}</h1>
        <p className="mt-1 text-slate-700">{t.intro}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <ManualTxForm kind="ingreso" defaultDate={today} onAdd={(tx) => onBudget(addManual(budget, tx))} />
        <ManualTxForm kind="gasto" defaultDate={today} onAdd={(tx) => onBudget(addManual(budget, tx))} />
      </div>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={monthId} className="font-semibold">{t.month}</label>
          <select id={monthId} value={month} onChange={(e) => { setMonthSel(e.target.value); setLimit(PAGE); setFilter('todas') }} className="min-h-11 rounded-xl border border-slate-300 bg-white px-3">
            {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            <option value="todos">{t.allMonths}</option>
          </select>
        </div>
        <label htmlFor={searchId} className="sr-only">{t.search}</label>
        <input
          id={searchId}
          type="search"
          placeholder={t.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-base"
        />
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label={t.category}>
          {chip('todas', t.all)}
          {chip('ingresos', t.incomes)}
          {chip('gastos', t.expenses)}
          {inMonth.some((e) => e.excluded) && chip('excluidos', t.excluded)}
          {present.map((c) => chip(c, es.spend[c]))}
        </div>
      </div>
      <p className="text-sm font-medium text-slate-700" aria-live="polite">{t.total(filtered.length, formatEuro(inc), formatEuro(out))}</p>

      <Card className="p-0 sm:p-0">
        {filtered.length ? (
          <>
            {groups.map((g) => (
            <div key={g.month}>
            <h2 className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold md:top-0">
              <span>{monthLabel(g.month)}</span>
              <span className="font-medium text-slate-600 tabular-nums">{t.monthSums(formatEuro(sums(filtered.filter((e) => e.date.startsWith(g.month))).inc), formatEuro(sums(filtered.filter((e) => e.date.startsWith(g.month))).out))}</span>
            </h2>
            <ul className="divide-y divide-slate-100">
              {g.rows.map((e) => (
                <li key={e.key} className={`px-4 py-3 ${e.excluded ? 'bg-slate-50' : ''}`}>
                  <div className="flex items-center gap-3">
                    <span className={`min-w-0 flex-1 ${e.excluded ? 'text-slate-500' : ''}`}>
                      <span className={`block break-words font-medium ${e.excluded ? 'line-through' : ''}`}>{e.description}</span>
                      <span className="text-sm text-slate-600">
                        {formatDate(e.date)} · {es.spend[e.category]}
                        {e.manual && <Tag>{t.manualTag}</Tag>}
                        {e.edited && <Tag>{t.editedTag}</Tag>}
                        {e.excluded && <Tag>{t.excludedTag}</Tag>}
                      </span>
                    </span>
                    <span className={`shrink-0 font-semibold tabular-nums ${e.amount > 0 ? 'text-emerald-700' : ''}`}>
                      {e.amount > 0 ? '+' : ''}{formatEuro(e.amount)}
                    </span>
                    <button
                      type="button"
                      aria-expanded={editing === e.key}
                      aria-label={t.editOf(e.description)}
                      onClick={() => setEditing(editing === e.key ? null : e.key)}
                      className="min-h-11 shrink-0 rounded-xl border border-slate-300 px-3 text-sm font-semibold hover:bg-slate-100"
                    >
                      {t.edit}
                    </button>
                  </div>
                  {editing === e.key && (
                    <TxEditor
                      tx={e}
                      excludedByCategory={planFor(budget, e.date.slice(0, 7)).excludedCategories.includes(e.category)}
                      onSave={(patch) => {
                        onBudget(editTx(budget, e, patch))
                        setEditing(null)
                      }}
                      onReset={() => {
                        onBudget(resetTx(budget, e))
                        setEditing(null)
                      }}
                      onRemove={() => {
                        onBudget(removeManual(budget, e))
                        setEditing(null)
                      }}
                      onClose={() => setEditing(null)}
                    />
                  )}
                </li>
              ))}
            </ul>
            </div>
            ))}
            {filtered.length > limit && (
              <div className="border-t border-slate-100 p-3 text-center">
                <button type="button" onClick={() => setLimit(limit + PAGE)} className="min-h-11 rounded-xl px-4 font-semibold text-indigo-700 hover:bg-indigo-50">{t.showMore}</button>
              </div>
            )}
          </>
        ) : (
          <p className="p-4 text-slate-600">{t.empty}</p>
        )}
      </Card>
    </div>
  )
}

function Tag({ children }: { children: string }) {
  return <span className="ml-2 inline-block rounded-full bg-slate-100 px-2 text-xs font-semibold text-slate-700">{children}</span>
}

function TxEditor({ tx, excludedByCategory, onSave, onReset, onRemove, onClose }: {
  tx: LedgerTx
  excludedByCategory: boolean
  onSave: (patch: { category?: SpendCategory; amount?: number; excluded?: boolean }) => void
  onReset: () => void
  onRemove: () => void
  onClose: () => void
}) {
  const [category, setCategory] = useState<SpendCategory>(tx.category)
  const [amount, setAmount] = useState(Math.abs(tx.amount).toFixed(2).replace('.', ','))
  const [kind, setKind] = useState<'ingreso' | 'gasto'>(tx.amount > 0 ? 'ingreso' : 'gasto')
  const [excluded, setExcluded] = useState(tx.excluded && !excludedByCategory)
  const [error, setError] = useState(false)
  const ids = { c: useId(), a: useId(), k: useId(), x: useId() }
  const input = 'min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2'

  return (
    <form
      className="mt-3 space-y-3 rounded-xl bg-slate-50 p-3 text-sm"
      onSubmit={(ev) => {
        ev.preventDefault()
        const value = Number(amount.trim().replace(/\./g, '').replace(',', '.'))
        if (!Number.isFinite(value) || value < 0) {
          setError(true)
          return
        }
        const signed = Math.round((kind === 'ingreso' ? value : -value) * 100) / 100
        onSave({
          ...(category !== tx.category ? { category } : {}),
          ...(signed !== tx.amount ? { amount: signed } : {}),
          ...(tx.manual ? {} : { excluded }),
        })
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor={ids.c} className="block font-medium">{t.category}</label>
          <select id={ids.c} value={category} onChange={(e) => setCategory(e.target.value as SpendCategory)} className={input}>
            {CATS.map((c) => <option key={c} value={c}>{es.spend[c]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={ids.k} className="block font-medium">{t.kind}</label>
          <select id={ids.k} value={kind} onChange={(e) => setKind(e.target.value as 'ingreso' | 'gasto')} className={input}>
            <option value="gasto">{t.kindExpense}</option>
            <option value="ingreso">{t.kindIncome}</option>
          </select>
        </div>
        <div>
          <label htmlFor={ids.a} className="block font-medium">{t.amount}</label>
          <input id={ids.a} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${input} text-right tabular-nums`} />
        </div>
      </div>
      {!tx.manual && (
        <label htmlFor={ids.x} className="flex min-h-11 items-center gap-3 font-medium">
          <input id={ids.x} type="checkbox" checked={excluded} onChange={(e) => setExcluded(e.target.checked)} className="h-5 w-5" />
          {t.excludeLabel}
        </label>
      )}
      {error && <p role="alert" className="text-red-800">{t.invalid}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="min-h-11 rounded-xl bg-indigo-700 px-4 font-semibold text-white hover:bg-indigo-800">{t.save}</button>
        <button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-slate-300 px-4 font-semibold hover:bg-white">{t.cancel}</button>
        {tx.manual ? (
          <button type="button" onClick={onRemove} className="min-h-11 rounded-xl border border-red-300 px-4 font-semibold text-red-800 hover:bg-red-50">{t.remove}</button>
        ) : (
          (tx.edited || tx.excluded) && <button type="button" onClick={onReset} className="min-h-11 rounded-xl border border-slate-300 px-4 font-semibold hover:bg-white">{t.undo}</button>
        )}
      </div>
    </form>
  )
}
