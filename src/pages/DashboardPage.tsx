import { useMemo, useState, useId } from 'react'
import { es } from '../i18n/es'
import { formatDate, formatEuro } from '../format'
import { summarizeFinances } from '../finance/summary'
import { monthReport, availableMonths, type Tip } from '../budget/report'
import { copyPlan, hasPlan, newId, planFor, setPlan, type BudgetSettings, type MonthPlan } from '../budget/settings'
import { buildLedger } from '../budget/ledger'
import { expectedBalance } from '../budget/expected'
import { addManual, editTx, toggleCategory, toggleTx } from '../budget/edit'
import { ManualTxForm } from '../components/ManualTxForm'
import { ShortPeriodNotice } from '../components/ShortPeriodNotice'
import type { SpendCategory } from '../finance/categorize'
import type { ReviewSession } from '../review/review'
import { PanelCard, MoneyInput } from '../components/PanelCard'
import { Logo } from '../components/Logo'
import { Icon } from '../components/Icon'
import { logoKey, type LogoMap } from '../storage/logos'
import { href } from '../router'
import { HomePage } from './HomePage'

const t = es.budget
const monthFmt = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const shortMonth = new Intl.DateTimeFormat('es-ES', { month: 'short', timeZone: 'UTC' })
const monthName = (m: string) => {
  const text = monthFmt.format(new Date(`${m}-01T00:00:00Z`))
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Colores fijos para el gráfico de dónde va el dinero. */
const ALL_CATS = Object.keys(es.spend) as SpendCategory[]
/** No se presupuestan: las suscripciones van en su tarjeta y los Bizum/transferencias no son un gasto previsto. */
const NOT_BUDGETABLE: SpendCategory[] = ['suscripciones', 'transferencias']

function tipText(tip: Tip): string {
  switch (tip.kind) {
    case 'overspent': return t.tipText.overspent(formatEuro(tip.amount))
    case 'over-category': return t.tipText.overCategory(es.spend[tip.category].toLowerCase(), formatEuro(tip.amount))
    case 'subs-share': return t.tipText.subsShare(tip.pct)
    case 'bills-pending': return t.tipText.billsPending(tip.count)
    case 'good': return t.tipText.good(formatEuro(tip.amount))
    case 'no-budget': return t.tipText.noBudget
  }
}

interface Props {
  session: ReviewSession | null
  logos: LogoMap
  budget: BudgetSettings
  onBudget: (b: BudgetSettings) => void
}

export function DashboardPage({ session, logos, budget, onBudget }: Props) {
  const transactions = useMemo(() => session?.transactions ?? [], [session])
  const ledger = useMemo(() => buildLedger(transactions, budget), [transactions, budget])
  const counted = useMemo(() => ledger.filter((x) => !x.excluded), [ledger])
  const months = useMemo(() => availableMonths(ledger), [ledger])
  const [month, setMonth] = useState<string | null>(null)
  const current = month && months.includes(month) ? month : months[0]
  const yearly = useMemo(() => (counted.length ? summarizeFinances(counted) : null), [counted])
  const monthId = useId()
  const [addCat, setAddCat] = useState<SpendCategory | ''>('')
  const [exCat, setExCat] = useState<SpendCategory | ''>('')
  const [move, setMove] = useState('')
  const [today] = useState(() => new Date().toLocaleDateString('sv-SE'))
  const balance = budget.balance
  const afterBalance = balance ? transactions.filter((x) => x.date > balance.date && x.date <= today) : []
  const estimated = balance ? Math.round((balance.amount + afterBalance.reduce((s, x) => s + x.amount, 0)) * 100) / 100 : null
  const balanceThrough = afterBalance.reduce((date, tx) => tx.date > date ? tx.date : date, balance?.date ?? '')
  const canProject = Boolean(current && balanceThrough.startsWith(current))
  const reportDate = canProject ? balanceThrough : today
  const report = current ? monthReport(transactions, current, session?.items ?? [], budget, reportDate) : null

  if (!session) return <HomePage hasData={false} />
  if (!report || !current) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{es.panel.title}</h1>
        <p className="rounded-2xl border border-slate-200 bg-white p-4">{es.panel.noTransactions}</p>
        <a href={href('/subir')} className="inline-flex min-h-11 items-center rounded-xl bg-indigo-700 px-5 font-semibold text-white">{es.nav.upload}</a>
      </div>
    )
  }

  const defaultDate = today.startsWith(current) ? today : `${current}-01`
  const plan = planFor(budget, current)
  const exp = estimated != null && canProject ? expectedBalance(estimated, report) : null
  const scheduledKeys = new Set(report.scheduled.map((tx) => tx.key))
  const moveSavings = (sign: 1 | -1) => {
    const n = Number(move.trim().replace(/\./g, '').replace(',', '.'))
    if (!Number.isFinite(n) || n <= 0) return
    const amount = Math.round(sign * n * 100) / 100
    onBudget({ ...budget, savingsTotal: Math.round(((budget.savingsTotal ?? 0) + amount) * 100) / 100, savingsLog: [...(budget.savingsLog ?? []), { id: newId(), date: today, amount }] })
    setMove('')
  }
  const tips = report.tips.map(tipText)
  const lastImport = session.lastImport
  const showImport = lastImport && budget.importSeen !== lastImport.at
  const catPlanned = report.categories.reduce((s, c) => s + (c.planned ?? 0), 0)
  const catReal = report.categories.reduce((s, c) => s + c.real, 0)
  const donutCats = [
    { key: 'previstos', label: t.spentPlanned, hint: t.spentPlannedHint(formatEuro(report.billsPaid), formatEuro(catReal), formatEuro(report.debtsPaid)), real: report.spentPlanned + report.debtsPaid, color: '#2563eb' },
    { key: 'no-previstos', label: t.unplanned, hint: '', real: report.spentUnplanned, color: '#e11d48' },
  ]
  const donutTotal = report.spentWithDebts
  const plannedShare = donutTotal > 0 ? Math.round((donutCats[0].real / donutTotal) * 100) : 0
  const excludable = [...new Set(report.unplanned.map((u) => u.category))].filter((c) => !plan.excludedCategories.includes(c))
  const prevMonth = months[months.indexOf(current) + 1]
  const canCopy = !hasPlan(budget, current) && prevMonth && hasPlan(budget, prevMonth)
  const dueBills = report.bills.filter((b) => b.due)
  const paidCount = dueBills.filter((b) => b.paid).length
  const catLeft = Math.round(report.categories.reduce((s, c) => s + Math.max(0, c.left ?? 0), 0) * 100) / 100
  const surplus = (c: (typeof report.categories)[number]) => Math.round(((c.planned ?? 0) - c.real) * 100) / 100
  const favorTotal = Math.round(report.categories.filter((c) => c.closed).reduce((s, c) => s + Math.max(0, surplus(c)), 0) * 100) / 100
  const setFavor = (cat: SpendCategory, favor: boolean) => {
    const closed = (plan.closedCategories ?? []).filter((c) => c !== cat)
    setBudget({ closedCategories: favor ? [...closed, cat] : closed })
  }
  const missingCats = ALL_CATS.filter((c) => !NOT_BUDGETABLE.includes(c) && !report.categories.some((r) => r.category === c) && !plan.excludedCategories.includes(c))
  const setBudget = (patch: Partial<MonthPlan>) => onBudget(setPlan(budget, current, patch))

  const R = 52
  const C = 2 * Math.PI * R
  const arcs = donutCats.reduce<{ len: number; start: number }[]>((acc, c) => {
    const start = acc.length ? acc[acc.length - 1].start + acc[acc.length - 1].len : 0
    return [...acc, { len: (c.real / (donutTotal || 1)) * C, start }]
  }, [])

  return (
    <div className="space-y-4">
      <ShortPeriodNotice session={session} />
      {showImport && lastImport && (
        <div role="status" className="flex flex-col gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sky-950 sm:flex-row sm:items-center sm:justify-between" data-testid="aviso-subida">
          <div className="space-y-1">
            <p className="font-semibold">{lastImport.replaced ? t.importReplaced(lastImport.added) : t.importDone(lastImport.added, lastImport.repeated)}</p>
            {lastImport.removed > 0 && <p className="text-sm">{t.importRemoved(lastImport.removed)}</p>}
            <p className="text-sm">{estimated != null ? t.importCheckBalance(formatEuro(estimated)) : t.importAddBalance}</p>
          </div>
          <button type="button" onClick={() => onBudget({ ...budget, importSeen: lastImport.at })} className="min-h-11 shrink-0 rounded-xl border border-sky-300 bg-white px-4 font-semibold hover:bg-sky-100">{t.importOk}</button>
        </div>
      )}
      <section className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 sm:px-5">
        <h1 className="text-2xl font-bold">{t.title(monthName(current).toLowerCase())}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={monthId} className="text-sm font-medium text-slate-600">{t.monthLabel}</label>
          <select id={monthId} value={current} onChange={(e) => setMonth(e.target.value)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-3">
            {months.map((m) => (
              <option key={m} value={m}>{monthName(m)}</option>
            ))}
          </select>
          <a href={href('/subir')} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold hover:bg-slate-100">
            <Icon name="upload" className="h-4 w-4" />
            {es.panel.newFile}
          </a>
        </div>
        {canCopy && (
          <button type="button" onClick={() => onBudget(copyPlan(budget, prevMonth, current))} className="min-h-11 rounded-xl border border-dashed border-indigo-300 px-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
            {t.copyPrev(monthName(prevMonth).toLowerCase())}
          </button>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <PanelCard title={t.balanceNow} color={estimated != null && estimated < 0 ? 'rosa' : 'verde'} bodyClassName={estimated == null ? '' : estimated < 0 ? 'bg-rose-50' : 'bg-emerald-50'}>
          <div className="flex h-full flex-col gap-3">
            <div className="text-center">
              <p className={`text-4xl font-bold tabular-nums ${estimated != null && estimated < 0 ? 'text-rose-700' : 'text-emerald-700'}`} data-testid="saldo">{estimated != null ? formatEuro(estimated) : '—'}</p>
              <p className="mt-1 text-xs text-slate-600">
                {balance ? (afterBalance.length ? t.balanceEstimated(formatDate(balance.date), afterBalance.length) : t.balanceAt(formatDate(balance.date))) : t.balanceEmpty}
              </p>
            </div>
            <div className="mt-auto grid grid-cols-2 gap-2 text-sm">
              <label className="space-y-1">
                <span className="block text-xs font-semibold text-slate-600">{t.balanceAmount}</span>
                <MoneyInput className="w-full" allowNegative label={t.balanceAmount} value={balance?.amount ?? null} onChange={(v) => onBudget({ ...budget, balance: v == null ? undefined : { amount: v, date: balance?.date ?? today } })} />
              </label>
              <label className="space-y-1">
                <span className="block text-xs font-semibold text-slate-600">{t.balanceDate}</span>
                <input type="date" aria-label={t.balanceDate} value={balance?.date ?? today} disabled={!balance} onChange={(e) => balance && e.target.value && onBudget({ ...budget, balance: { ...balance, date: e.target.value } })} className="min-h-11 w-full rounded-lg border border-slate-200 bg-white px-2 disabled:opacity-50" />
              </label>
            </div>
          </div>
        </PanelCard>
        <PanelCard title={t.balanceExpected} color={exp && exp.expected < 0 ? 'rosa' : 'verde'} bodyClassName={exp == null ? '' : exp.expected < 0 ? 'bg-rose-50' : 'bg-emerald-50'}>
          {exp ? (
            <div className="space-y-2" data-testid="disponible" data-sign={exp.expected < 0 ? 'negativo' : 'positivo'}>
              <p className={`text-center text-4xl font-bold tabular-nums ${exp.expected < 0 ? 'text-rose-700' : 'text-emerald-700'}`} data-testid="saldo-esperado">{formatEuro(exp.expected)}</p>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between gap-2"><dt>{t.balanceNow}</dt><dd className="tabular-nums">{formatEuro(exp.current)}</dd></div>
                {exp.lines.filter((l) => l.amount !== 0).map((l) => (
                  <div key={l.key} className="flex justify-between gap-2">
                    <dt>{t.expectedLines[l.key]}</dt>
                    <dd className={`tabular-nums ${l.amount < 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{l.amount > 0 ? '+' : ''}{formatEuro(l.amount)}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-2 border-t border-slate-300 pt-1 font-bold"><dt>= {t.expectedTotal}</dt><dd className="tabular-nums">{formatEuro(exp.expected)}</dd></div>
              </dl>
            </div>
          ) : (
            <p className="text-sm text-slate-600">{balance ? t.balanceOtherMonth : t.balanceExpectedEmpty}</p>
          )}
        </PanelCard>
        <PanelCard title={t.summary} color="azul">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-600">{t.summaryMonth}</dt><dd className="font-semibold">{monthName(current)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-600">{t.summaryMoves}</dt><dd className="font-semibold">{report.counted.length}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-600">{t.summaryIncome}</dt><dd className="font-semibold tabular-nums" data-testid="panel-ingresos">{formatEuro(report.income)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-600">− {t.summaryExpense}</dt><dd className="font-semibold tabular-nums" data-testid="panel-gastos">{formatEuro(report.spentTotal)}</dd></div>
            {report.savingsSaved !== 0 && <div className="flex justify-between gap-3"><dt className="text-slate-600">− {t.flowRows.ahorro}</dt><dd className="font-semibold tabular-nums">{formatEuro(Math.abs(report.savingsSaved))}</dd></div>}
            {report.debtsPaid !== 0 && <div className="flex justify-between gap-3"><dt className="text-slate-600">− {t.flowRows.deudas}</dt><dd className="font-semibold tabular-nums">{formatEuro(report.debtsPaid)}</dd></div>}
            <div className="flex justify-between gap-3 border-t border-slate-200 pt-2"><dt className="text-slate-600">= {t.monthResult}</dt><dd className={`font-bold tabular-nums ${report.remainingReal < 0 ? 'text-rose-700' : 'text-emerald-700'}`} data-testid="panel-ahorro">{formatEuro(report.remainingReal)}</dd></div>
          </dl>
          <p className="mt-2 text-xs text-slate-500">{t.monthResultHint}</p>
        </PanelCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <PanelCard title={t.flow} color="azul">
          <table className="w-full text-sm">
            <thead className="text-xs text-slate-500">
              <tr><th scope="col" className="pb-2 text-left font-medium">{t.concept}</th><th scope="col" className="pb-2 text-right font-medium">{t.planned}</th><th scope="col" className="pb-2 text-right font-medium">{t.real}</th></tr>
            </thead>
            <tbody>
              {report.flow.map((f) => (
                <tr key={f.key} className="border-t border-slate-100">
                  <td className="py-2">{f.key === 'ingresos' ? '' : '− '}{t.flowRows[f.key]}</td>
                  <td className="py-2 pr-3 text-right tabular-nums text-slate-600">{f.planned == null ? '—' : formatEuro(f.planned)}</td>
                  <td className="py-2 text-right font-medium tabular-nums">{formatEuro(f.real)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-300 font-semibold">
                <th scope="row" className="py-2 text-left">{t.flowOutTotal}</th>
                <td className="py-2 pr-3 text-right tabular-nums">{formatEuro(-report.outPlanned || 0)}</td>
                <td className="py-2 text-right tabular-nums">{formatEuro(-report.outReal || 0)}</td>
              </tr>
              <tr className="border-t border-slate-300 font-bold">
                <th scope="row" className="py-2 text-left">{t.remaining}</th>
                <td className="py-2 pr-3 text-right tabular-nums">{report.remainingPlanned == null ? '—' : formatEuro(report.remainingPlanned)}</td>
                <td className={`py-2 text-right tabular-nums ${report.remainingReal < 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{formatEuro(report.remainingReal)}</td>
              </tr>
            </tfoot>
          </table>
        </PanelCard>
        <PanelCard title={t.whereMoney} color="turquesa">
          {donutTotal > 0 ? (
            <div className="flex flex-col items-center gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-label={t.whereMoney}>
                <circle cx="70" cy="70" r={R} fill="none" stroke="currentColor" strokeWidth="22" className="text-slate-100" />
                {donutCats.map((c, i) => (
                  <circle key={c.key} cx="70" cy="70" r={R} fill="none" stroke={c.color} strokeWidth="22" strokeDasharray={`${arcs[i].len} ${C - arcs[i].len}`} strokeDashoffset={-arcs[i].start} />
                ))}
              </svg>
              <ul className="grid w-full grid-cols-1 gap-2 text-sm">
                {donutCats.map((c) => (
                  <li key={c.key} className="flex items-start justify-between gap-2" data-testid={`donut-${c.key}`}>
                    <span className="flex min-w-0 items-start gap-2">
                      <span className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ background: c.color }} />
                      <span className="leading-tight">
                        <span className="block font-medium">{c.label}</span>
                        {c.hint && <span className="text-xs text-slate-600">{c.hint}</span>}
                      </span>
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      <span className="block font-bold">{c.key === 'previstos' ? plannedShare : 100 - plannedShare} %</span>
                      <span className="text-xs text-slate-600">{formatEuro(c.real)}</span>
                    </span>
                  </li>
                ))}
                <li className="flex justify-between border-t border-slate-200 pt-2 font-bold"><span>{t.spentTotal}</span><span className="tabular-nums">{formatEuro(donutTotal)}</span></li>
              </ul>
            </div>
          ) : (
            <p className="text-slate-600">{t.empty}</p>
          )}
        </PanelCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <PanelCard title={t.incomes} color="verde">
          {report.incomeRows.length ? (
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-500"><tr><th scope="col" className="pb-2 text-left font-medium">{t.source}</th><th scope="col" className="pb-2 text-right font-medium">{t.amount}</th><th scope="col"><span className="sr-only">{t.dontCount}</span></th></tr></thead>
              <tbody>
                {report.incomeRows.map((r) => (
                  <tr key={r.key} className={`border-t border-slate-100 ${r.excluded ? 'text-slate-500' : ''}`}>
                    <td className="py-1.5 pr-1 leading-tight">
                      <span className={`block break-words ${r.excluded ? 'line-through' : ''}`}>{r.description}</span>
                      <span className="text-xs text-slate-500">{formatDate(r.date)}</span>
                      {scheduledKeys.has(r.key) && <span className="ml-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800" data-testid="por-recibir">{t.pendingIncome}</span>}
                    </td>
                    <td className="py-1.5 text-right">
                      <MoneyInput className="w-24" label={`${t.amount}: ${r.description}`} value={r.amount} onChange={(v) => v != null && onBudget(editTx(budget, r, { amount: v }))} />
                    </td>
                    <td className="py-1.5 pl-1 text-right">
                      <RowToggle excluded={r.excluded} manual={r.manual} name={r.description} onClick={() => onBudget(toggleTx(budget, r))} />
                    </td>
                  </tr>
                ))}
                <tr className="border-t-2 border-slate-300 font-bold"><td className="py-2">{t.receivedIncome}</td><td className="py-2 text-right tabular-nums">{formatEuro(report.income)}</td><td /></tr>
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-600">{t.incomeEmpty}</p>
          )}
          {report.pendingIncome > 0 && <p className="mt-1 flex justify-between text-sm"><span>{t.expectedLines.ingresos}</span><strong className="tabular-nums">{formatEuro(report.pendingIncome)}</strong></p>}
          <div className="mt-3">
            <ManualTxForm kind="ingreso" defaultDate={defaultDate} onAdd={(tx) => onBudget(addManual(budget, tx))} />
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 text-sm">
            <span className="text-slate-600">{t.incomePlan}</span>
            <MoneyInput label={t.incomePlan} value={plan.incomePlan} onChange={(v) => setBudget({ incomePlan: v })} />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-sm">
            <span className="text-slate-600">{t.payday}</span>
            <MoneyInput label={t.payday} value={budget.payday ?? null} onChange={(v) => onBudget({ ...budget, payday: v == null ? undefined : Math.min(31, Math.max(1, Math.round(v))) })} />
          </div>
        </PanelCard>
        <PanelCard title={t.bills} color="oro" action={<span className="whitespace-nowrap text-xs font-semibold">{t.billsCount(paidCount, dueBills.length)}</span>}>
          {report.bills.length ? (
            <ul className="divide-y divide-slate-100">
              {report.bills.map((b) => {
                const it = session.items.find((i) => i.id === b.id)
                return (
                  <li key={b.id} className="flex items-center gap-3 py-2">
                    <Logo name={b.name} src={it ? logos[logoKey(it)] : undefined} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{b.name}</span>
                      <span className="text-xs text-slate-600">{formatEuro(b.amount)} · {es.periodicity[b.periodicity].toLowerCase()}{b.due && b.day ? ` · ${t.day} ${b.day}` : ''}</span>
                    </span>
                    {b.due ? (
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${b.paid ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'}`}>{b.paid ? t.yes : t.no}</span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{t.notDue}</span>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-slate-600">{t.empty}</p>
          )}
          <div className="mt-2 flex items-center justify-between border-t-2 border-slate-300 pt-2 text-sm font-bold">
            <span>{t.billsTotal}</span>
            <span className="tabular-nums" data-testid="recibos-total">{formatEuro(report.billsTotal)}</span>
          </div>
          <p className="mt-1 flex justify-between text-xs text-slate-600"><span>{t.billsDueMonth}</span><span className="tabular-nums">{formatEuro(report.billsDue)}</span></p>
          <p className="mt-1 flex justify-between text-xs text-slate-600"><span>{t.billsPaidMonth}</span><span className="tabular-nums" data-testid="recibos-cobrado">{formatEuro(report.billsPaid)}</span></p>
          <p className="mt-1 flex justify-between text-xs text-slate-600"><span>{t.expectedLines.recibos}</span><span className="tabular-nums">{formatEuro(report.pendingBills)}</span></p>
          <a href={href('/suscripciones')} className="mt-3 flex min-h-11 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50">+ {t.billsAdd}</a>
        </PanelCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <PanelCard title={t.expenses} color="rosa">
          {report.categories.length === 0 && <p className="mb-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{t.noCategories}</p>}
          {report.categories.length > 0 && <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full table-fixed text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <th scope="col" className="w-[37%] pb-2 text-left font-medium">{t.category}</th>
                <th scope="col" className="w-[19%] pb-2 text-right font-medium">{t.planned}</th>
                <th scope="col" className="w-[22%] pb-2 text-right font-medium">{t.spent}</th>
                <th scope="col" className="w-[22%] pb-2 text-right font-medium">{t.left}</th>
              </tr>
            </thead>
            <tbody>
              {report.categories.map((c) => (
                <tr key={c.category} className="border-t border-slate-100">
                  <td className="py-1.5 pr-1 leading-tight">
                    <span className="block break-words">{es.spend[c.category]}</span>
                    {surplus(c) > 0 && (
                      <span className="mt-1 flex flex-wrap gap-1" role="group" aria-label={t.surplusGroup(es.spend[c.category], formatEuro(surplus(c)))}>
                        <button
                          type="button"
                          aria-pressed={c.closed}
                          aria-label={t.favorLabel(es.spend[c.category], formatEuro(surplus(c)))}
                          title={t.favorLabel(es.spend[c.category], formatEuro(surplus(c)))}
                          onClick={() => setFavor(c.category, true)}
                          className={`inline-flex min-h-7 items-center rounded-full border px-2 text-[11px] font-semibold ${c.closed ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 text-slate-600'}`}
                        >
                          + {t.favor}
                        </button>
                        <button
                          type="button"
                          aria-pressed={!c.closed}
                          aria-label={t.pendingLabel(es.spend[c.category], formatEuro(surplus(c)))}
                          title={t.pendingLabel(es.spend[c.category], formatEuro(surplus(c)))}
                          onClick={() => setFavor(c.category, false)}
                          className={`inline-flex min-h-7 items-center rounded-full border px-2 text-[11px] font-semibold ${!c.closed ? 'border-rose-600 bg-rose-600 text-white' : 'border-slate-300 text-slate-600'}`}
                        >
                          − {t.toPay}
                        </button>
                      </span>
                    )}
                  </td>
                  <td className="py-1.5 pl-1 text-right">
                    <MoneyInput
                      className="w-full max-w-20 px-1"
                      label={`${t.planned}: ${es.spend[c.category]}`}
                      value={c.planned}
                      onChange={(v) => {
                        const next = { ...plan.categoryBudgets }
                        if (v == null) delete next[c.category]
                        else next[c.category] = v
                        setBudget({ categoryBudgets: next })
                      }}
                    />
                  </td>
                  <td className="py-1.5 pl-1 text-right">
                    <MoneyInput
                      className="w-full max-w-20 px-1"
                      label={`${t.spent}: ${es.spend[c.category]}`}
                      value={c.real}
                      onChange={(v) => {
                        const next = { ...(plan.categorySpent ?? {}) }
                        if (v == null || (!c.overridden && v === c.computed)) delete next[c.category]
                        else next[c.category] = v
                        setBudget({ categorySpent: next })
                      }}
                    />
                    {c.overridden && (
                      <button
                        type="button"
                        onClick={() => { const next = { ...(plan.categorySpent ?? {}) }; delete next[c.category]; setBudget({ categorySpent: next }) }}
                        aria-label={t.spentReset(es.spend[c.category], formatEuro(c.computed))}
                        title={t.spentReset(es.spend[c.category], formatEuro(c.computed))}
                        className="mt-0.5 block w-full text-right text-[11px] text-indigo-700 underline"
                      >
                        ↺ {formatEuro(c.computed)}
                      </button>
                    )}
                  </td>
                  <td className={`whitespace-nowrap py-1.5 pl-1 text-right text-xs 2xl:text-[13px] font-semibold tabular-nums ${c.left == null ? 'text-slate-400' : c.left < 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{c.left == null ? '—' : c.closed && surplus(c) > 0 ? <span className="block leading-tight text-emerald-700">+{formatEuro(surplus(c))}<span className="block text-[10px] font-normal">{t.favor.toLowerCase()}</span></span> : formatEuro(c.left)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-300 font-semibold">
                <td className="py-2 font-bold">{t.total}</td>
                <td className="whitespace-nowrap py-2 text-right text-xs tabular-nums 2xl:text-[13px]">{formatEuro(catPlanned)}</td>
                <td className="whitespace-nowrap py-2 pl-2 text-right text-xs 2xl:text-[13px] tabular-nums" data-testid="previstos-gastado">{formatEuro(catReal)}</td>
                <td className={`whitespace-nowrap py-2 pl-1 text-right text-xs 2xl:text-[13px] tabular-nums ${catLeft < 0 ? 'text-rose-700' : 'text-emerald-700'}`} ><span className="block leading-tight"><span data-testid="previstos-queda">{formatEuro(catLeft)}</span>{favorTotal > 0 && <span className="block text-[10px] font-normal">{t.toPay.toLowerCase()}</span>}</span></td>
              </tr>
            </tbody>
          </table>
          {favorTotal > 0 && <p className="mt-2 flex justify-between rounded-lg bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800"><span>{t.favorTotal}</span><span className="tabular-nums" data-testid="previstos-favor">+{formatEuro(favorTotal)}</span></p>}
          <p className="mt-2 text-xs text-slate-600">{t.spentHint}</p>
          </div>}
          {missingCats.length > 0 && (
            <div className="mt-3 flex gap-2">
              <select aria-label={t.addCategory} value={addCat} onChange={(e) => setAddCat(e.target.value as SpendCategory)} className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-2 text-sm">
                <option value="">{t.addCategory}…</option>
                {missingCats.map((c) => <option key={c} value={c}>{es.spend[c]}</option>)}
              </select>
              <button type="button" disabled={!addCat} onClick={() => { if (addCat) { setBudget({ categoryBudgets: { ...plan.categoryBudgets, [addCat]: 0 } }); setAddCat('') } }} className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm font-semibold disabled:opacity-50">+</button>
            </div>
          )}
        </PanelCard>
        <PanelCard title={t.unplanned} color="indigo">
          <p className="mb-2 text-xs text-slate-600">{t.unplannedHint}</p>
          {report.unplanned.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {report.unplanned.map((u) => (
                <li key={u.key} className="flex items-center gap-2 py-1">
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block break-words">{u.description}</span>
                    <span className="text-xs text-slate-500">{formatDate(u.date)} · {es.spend[u.category]}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">{formatEuro(-u.amount)}</span>
                  <RowToggle excluded={false} manual={u.manual} name={u.description} onClick={() => onBudget(toggleTx(budget, u))} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-600">{t.unplannedEmpty}</p>
          )}
          <div className="mt-2 flex items-center justify-between border-t-2 border-slate-300 pt-2 text-sm font-bold">
            <span>{t.total}</span>
            <span className="tabular-nums" data-testid="no-previstos-total">{formatEuro(report.unplannedTotal)}</span>
          </div>
        {report.excludedByCategory.length > 0 && (
          <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
            <p className="font-semibold">{t.notCounted}</p>
            <ul className="space-y-1">
              {report.excludedByCategory.map((x) => (
                <li key={x.category} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 leading-tight">{es.spend[x.category]} <span className="whitespace-nowrap text-slate-600 tabular-nums">· {formatEuro(x.amount)}</span></span>
                  <button type="button" onClick={() => onBudget(toggleCategory(budget, current, x.category))} aria-label={t.countCat(es.spend[x.category])} className="min-h-11 shrink-0 rounded-lg border border-slate-300 px-3 text-xs font-semibold hover:bg-white">{t.count}</button>
                </li>
              ))}
            </ul>
          </div>
        )}
          {excludable.length > 0 && (
            <div className="mt-3 flex gap-2">
              <select aria-label={t.excludeCategory} value={exCat} onChange={(e) => setExCat(e.target.value as SpendCategory)} className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-2 text-sm">
                <option value="">{t.excludeCategory}…</option>
                {excludable.map((c) => <option key={c} value={c}>{es.spend[c]}</option>)}
              </select>
              <button type="button" disabled={!exCat} onClick={() => { if (exCat) { onBudget(toggleCategory(budget, current, exCat)); setExCat('') } }} className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm font-semibold disabled:opacity-50">{t.dontCount}</button>
            </div>
          )}
          <div className="mt-3 space-y-2">
            <ManualTxForm kind="gasto" defaultDate={defaultDate} onAdd={(tx) => onBudget(addManual(budget, tx))} />
            <a href={href('/gastos')} className="block text-center text-sm font-semibold text-indigo-700 underline underline-offset-2">{t.editMoves}</a>
          </div>
        </PanelCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3 md:grid-cols-2">
        <PanelCard title={t.debts} color="violeta">
          <EditableRows
            rows={plan.debts}
            columns={[{ key: 'planned', label: t.planned }, { key: 'paid', label: t.paidDebt }]}
            onChange={(debts) => setBudget({ debts })}
            create={() => ({ id: newId(), name: '', day: null, planned: 0, paid: 0 })}
          />
          <p className="mt-2 flex justify-between text-sm"><span>{t.expectedLines.deudas}</span><strong className="tabular-nums">{formatEuro(report.pendingDebts)}</strong></p>
        </PanelCard>
        <PanelCard title={t.savings} color="turquesa">
          <div className="mb-3 flex items-center justify-between gap-2 text-sm">
            <span>
              <span className="block font-semibold">{t.monthlySaving}</span>
              <span className="text-xs text-slate-600">{t.monthlySavingHint}</span>
            </span>
            <MoneyInput label={t.monthlySaving} value={plan.monthlySaving} onChange={(v) => setBudget({ monthlySaving: v })} />
          </div>
          <dl className="mb-3 space-y-1 text-sm">
            <div className="flex justify-between gap-2"><dt>{t.savedThisMonth}</dt><dd className="font-semibold tabular-nums">{formatEuro(report.savingsSaved)}</dd></div>
            <div className="flex justify-between gap-2"><dt>{t.expectedLines.ahorro}</dt><dd className="font-semibold tabular-nums">{formatEuro(report.pendingSaving)}</dd></div>
          </dl>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t.goals}</p>
          <EditableRows
            rows={plan.savings}
            columns={[{ key: 'goal', label: t.goal }, { key: 'saved', label: t.saved }]}
            onChange={(savings) => setBudget({ savings })}
            create={() => ({ id: newId(), name: '', goal: 0, saved: 0 })}
          />
        </PanelCard>
        <PanelCard title={t.savingsTotal} color="turquesa">
          <div className="space-y-3">
            <p className="text-center text-4xl font-bold tabular-nums text-teal-700" data-testid="ahorro-total">{formatEuro(budget.savingsTotal ?? 0)}</p>
            <label className="flex items-center justify-between gap-2 text-sm">
              <span className="font-semibold">{t.savingsTotalEdit}</span>
              <MoneyInput label={t.savingsTotalEdit} value={budget.savingsTotal ?? null} onChange={(v) => onBudget({ ...budget, savingsTotal: v ?? 0 })} />
            </label>
            <div className="flex gap-2">
              <input aria-label={t.savingsMoveAmount} inputMode="decimal" placeholder={t.savingsMoveAmount} value={move} onChange={(e) => setMove(e.target.value)} className="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-right tabular-nums" />
              <button type="button" onClick={() => moveSavings(1)} className="min-h-11 shrink-0 rounded-xl bg-teal-700 px-3 text-sm font-semibold text-white hover:bg-teal-800">{t.savingsIn}</button>
              <button type="button" onClick={() => moveSavings(-1)} className="min-h-11 shrink-0 rounded-xl border border-slate-300 px-3 text-sm font-semibold hover:bg-slate-100">{t.savingsOut}</button>
            </div>
            {(budget.savingsLog ?? []).length > 0 && (
              <ul className="space-y-1 text-xs text-slate-600">
                {(budget.savingsLog ?? []).slice(-4).reverse().map((l) => (
                  <li key={l.id} className="flex justify-between"><span>{formatDate(l.date)}</span><span className={`tabular-nums ${l.amount < 0 ? 'text-rose-700' : 'text-emerald-700'}`}>{l.amount > 0 ? '+' : ''}{formatEuro(l.amount)}</span></li>
                ))}
              </ul>
            )}
          </div>
        </PanelCard>
      </div>

      <PanelCard title={t.tips} color="verde">
          <ul className="space-y-2">
            {tips.map((tip, i) => (
              <li key={i} className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-950">{tip}</li>
            ))}
          </ul>
          <label className="mt-3 block text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="notas">{t.notes}</label>
          <textarea
            id="notas"
            key={current}
            defaultValue={plan.notes}
            onBlur={(e) => setBudget({ notes: e.target.value })}
            placeholder={t.notesPlaceholder}
            rows={3}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </PanelCard>

      {yearly && yearly.months.length > 1 && (
        <PanelCard title={es.panel.monthsTitle} color="cielo">
          <div className="mb-3 flex gap-4 text-sm text-slate-600">
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-emerald-500" />{es.panel.monthsIncome}</span>
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-rose-400" />{es.panel.monthsExpense}</span>
          </div>
          <div className="flex h-44 items-end gap-2" role="img" aria-label={es.panel.monthsTitle}>
            {yearly.months.slice(-12).map((m) => {
              const max = Math.max(...yearly.months.slice(-12).map((x) => Math.max(x.income, x.expense)), 1)
              return (
                <button type="button" key={m.month} onClick={() => setMonth(m.month)} className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg pt-1 ${m.month === current ? 'bg-sky-50' : ''}`} aria-label={monthName(m.month)}>
                  <div className="flex h-32 w-full items-end justify-center gap-0.5 px-0.5">
                    <div className="w-1/2 max-w-5 rounded-t bg-emerald-500" style={{ height: `${(m.income / max) * 100}%` }} />
                    <div className="w-1/2 max-w-5 rounded-t bg-rose-400" style={{ height: `${(m.expense / max) * 100}%` }} />
                  </div>
                  <span className="text-xs text-slate-600">{shortMonth.format(new Date(`${m.month}-01T00:00:00Z`)).replace('.', '')}</span>
                </button>
              )
            })}
          </div>
        </PanelCard>
      )}
    </div>
  )
}

/** Botón de una fila: "no contar" / "volver a contar" (o eliminar si se añadió a mano). */
function RowToggle({ excluded, manual, name, onClick }: { excluded: boolean; manual: boolean; name: string; onClick: () => void }) {
  const label = manual ? t.removeTx(name) : excluded ? t.countTx(name) : t.dontCountTx(name)
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="min-h-11 min-w-9 rounded-lg text-slate-500 hover:bg-slate-100">
      {excluded ? '↺' : '✕'}
    </button>
  )
}

/** Tabla sencilla editable (ahorro y deudas). */
function EditableRows<T extends { id: string; name: string }>({ rows, columns, onChange, create }: {
  rows: T[]
  columns: { key: keyof T & string; label: string }[]
  onChange: (rows: T[]) => void
  create: () => T
}) {
  const total = (k: keyof T) => rows.reduce((s, r) => s + (Number(r[k]) || 0), 0)
  return (
    <div className="space-y-2">
      {rows.length > 0 && (
        <table className="w-full text-sm">
          <thead className="text-xs text-slate-500">
            <tr>
              <th scope="col" className="pb-1 text-left font-medium">{t.name}</th>
              {columns.map((c) => <th key={c.key} scope="col" className="pb-1 text-right font-medium">{c.label}</th>)}
              <th scope="col"><span className="sr-only">{t.removeRow}</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="py-1 pr-1">
                  <input aria-label={t.name} defaultValue={r.name} onBlur={(e) => onChange(rows.map((x) => (x.id === r.id ? { ...x, name: e.target.value } : x)))} className="min-h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2 focus:border-indigo-500 focus:bg-white focus:outline-none" />
                </td>
                {columns.map((c) => (
                  <td key={c.key} className="py-1 text-right">
                    <MoneyInput className="w-20" label={`${c.label}: ${r.name}`} value={Number(r[c.key]) || 0} onChange={(v) => onChange(rows.map((x) => (x.id === r.id ? { ...x, [c.key]: v ?? 0 } : x)))} />
                  </td>
                ))}
                <td className="py-1 pl-1 text-right">
                  <button type="button" onClick={() => onChange(rows.filter((x) => x.id !== r.id))} className="min-h-11 rounded-lg px-2 text-slate-500 hover:bg-slate-100" aria-label={`${t.removeRow} ${r.name}`}>✕</button>
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-slate-300 font-bold">
              <td className="py-2">{t.total}</td>
              {columns.map((c) => <td key={c.key} className="py-2 text-right tabular-nums">{formatEuro(total(c.key))}</td>)}
              <td />
            </tr>
          </tbody>
        </table>
      )}
      <button type="button" onClick={() => onChange([...rows, create()])} className="min-h-11 w-full rounded-xl border border-dashed border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50">+ {t.addRow}</button>
    </div>
  )
}
