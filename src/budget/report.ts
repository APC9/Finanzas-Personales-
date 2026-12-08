import type { Transaction } from '../parsers/types'
import type { SpendCategory } from '../finance/categorize'
import { normalizeConcept } from '../detection/normalize'
import { matchMerchant } from '../detection/merchants'
import { counts, monthlyCost, reviewTotals, type ReviewItem } from '../review/review'
import type { Periodicity } from '../detection/types'
import { planFor, type BudgetSettings } from './settings'
import { buildLedger, type LedgerTx } from './ledger'

const round2 = (n: number) => Math.round(n * 100) / 100

export interface BillRow {
  id: string
  name: string
  /** Día del mes en que suele cobrarse. */
  day: number | null
  /** Importe de cada cobro (el cobrado si ya se pagó este mes). */
  amount: number
  periodicity: Periodicity
  /** Lo que supone al mes (igual que en la página de Suscripciones). */
  monthly: number
  /** ¿Toca pagarla este mes? */
  due: boolean
  paid: boolean
}

export interface CategoryRow {
  category: SpendCategory
  planned: number | null
  real: number
  /** Lo que sale de los movimientos (aunque hayas escrito otra cifra). */
  computed: number
  /** true si "Gastado" lo has escrito tú. */
  overridden: boolean
  /** true si la diste por pagada este mes: lo que sobra no se espera gastar. */
  closed: boolean
  /** planned − real (negativo = te has pasado). `null` si no hay presupuesto. */
  left: number | null
}

export interface FlowRow {
  key: 'ingresos' | 'facturas' | 'previstos' | 'noPrevistos' | 'ahorro' | 'deudas'
  planned: number | null
  real: number
}

export type Tip =
  | { kind: 'overspent'; amount: number }
  | { kind: 'over-category'; category: SpendCategory; amount: number }
  | { kind: 'subs-share'; pct: number }
  | { kind: 'bills-pending'; count: number }
  | { kind: 'good'; amount: number }
  | { kind: 'no-budget' }

export interface MonthReport {
  month: string
  income: number
  pendingIncome: number
  pendingExpenses: number
  pendingBudgets: number
  pendingSaving: number
  pendingDebts: number
  pendingBills: number
  outPlanned: number
  outReal: number
  spentWithDebts: number
  scheduled: LedgerTx[]
  /** Ingresos del mes, también los que no se cuentan (para poder volver a contarlos). */
  incomeRows: LedgerTx[]
  /** Movimientos del mes que cuentan (sin los excluidos). */
  counted: LedgerTx[]
  /** Lo que no se cuenta este mes por categoría excluida (en positivo). */
  excludedByCategory: { category: SpendCategory; amount: number }[]
  bills: BillRow[]
  /** Total al mes de tus suscripciones: la MISMA cifra que "Al mes" en la página de Suscripciones. */
  billsTotal: number
  /** Lo que toca pagar este mes. */
  billsDue: number
  /** Lo ya cobrado este mes. */
  billsPaid: number
  /** Solo las categorías con presupuesto este mes (sin suscripciones). */
  categories: CategoryRow[]
  /** Gastos que no entran en ninguna categoría con presupuesto, uno a uno. */
  unplanned: LedgerTx[]
  unplannedTotal: number
  /** Todo el gasto variable por categoría. */
  spendByCategory: { category: SpendCategory; amount: number }[]
  /** Gasto del mes: previsto (recibos cobrados + categorías con presupuesto) y no previsto. */
  spentPlanned: number
  spentUnplanned: number
  /** Todo lo que ha salido este mes (sin contar lo excluido). */
  spentTotal: number
  flow: FlowRow[]
  remainingPlanned: number | null
  remainingReal: number
  /** % del presupuesto previsto (facturas + gastos + ahorro + deudas) ya gastado. */
  budgetUsedPct: number | null
  savingsGoal: number
  savingsSaved: number
  monthlySaving: number
  debtsPlanned: number
  debtsPaid: number
  tips: Tip[]
}

/** Meses (aaaa-mm) que hay en los movimientos, del más reciente al más antiguo. */
export function availableMonths(transactions: Pick<Transaction, 'date'>[]): string[] {
  return [...new Set(transactions.map((t) => t.date.slice(0, 7)))].sort().reverse()
}

function sameService(item: ReviewItem, description: string): boolean {
  const n = normalizeConcept(description)
  const m = matchMerchant(n)
  if (item.merchantId && m?.id === item.merchantId) return true
  const name = item.name.toLowerCase()
  return n.includes(name) || name.includes(n)
}

/**
 * Informe de un mes, al estilo de una hoja de presupuesto: previsto frente a real.
 * Todas las cifras las calcula el código (nunca la IA).
 */
export function monthReport(transactions: Transaction[], month: string, items: ReviewItem[], settings: BudgetSettings, asOf?: string): MonthReport {
  const plan = planFor(settings, month)
  const ledger = buildLedger(transactions, settings).filter((t) => t.date.startsWith(month))
  const isScheduled = (t: LedgerTx) => Boolean(asOf && t.manual && t.date > asOf)
  const counted = ledger.filter((t) => !t.excluded && !isScheduled(t))
  const scheduled = ledger.filter((t) => !t.excluded && isScheduled(t))
  const scheduledExpenses = scheduled.filter((t) => t.amount < 0)
  const expenses = counted.filter((t) => t.amount < 0)
  const incomeRows = ledger.filter((t) => t.amount > 0).sort((a, b) => a.date.localeCompare(b.date))
  const income = round2(counted.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0))

  const excludedCats = new Map<SpendCategory, number>()
  for (const t of ledger) {
    if (!plan.excludedCategories.includes(t.category)) continue
    excludedCats.set(t.category, (excludedCats.get(t.category) ?? 0) + Math.abs(t.amount))
  }
  for (const c of plan.excludedCategories) if (!excludedCats.has(c)) excludedCats.set(c, 0)

  // Recibos y suscripciones: las mismas que cuentan en la página de Suscripciones.
  // "Pagada" si hay un cargo parecido este mes. Los cargos de suscripción que no están en tu lista van a "no previstos".
  const used = new Set<LedgerTx>()
  const scheduledBills = new Set<LedgerTx>()
  const bills: BillRow[] = items
    .filter(counts)
    .map((i) => {
      const due = i.periodicity === 'mensual' || i.periodicity === 'semanal' || (i.nextDate ?? '').startsWith(month) || (i.lastDate ?? '').startsWith(month)
      const charge = due ? expenses.find((t) => !used.has(t) && sameService(i, t.description) && Math.abs(Math.abs(t.amount) - i.amount) <= i.amount * 0.15 + 0.01) : undefined
      if (charge) used.add(charge)
      const scheduledCharge = due && !charge ? scheduledExpenses.find((t) => !scheduledBills.has(t) && sameService(i, t.description) && Math.abs(Math.abs(t.amount) - i.amount) <= i.amount * 0.15 + 0.01) : undefined
      if (scheduledCharge) scheduledBills.add(scheduledCharge)
      const day = Number((charge?.date ?? scheduledCharge?.date ?? i.lastDate ?? i.nextDate ?? '').slice(8, 10)) || null
      const amount = due && i.periodicity === 'semanal' ? monthlyCost(i) : i.amount
      return { id: i.id, name: i.name, day, amount: round2(charge ? -charge.amount : scheduledCharge && i.periodicity !== 'semanal' ? -scheduledCharge.amount : amount), periodicity: i.periodicity, monthly: monthlyCost(i), due, paid: Boolean(charge) }
    })
    .sort((a, b) => Number(b.due) - Number(a.due) || (a.day ?? 99) - (b.day ?? 99))
  const billsTotal = reviewTotals(items).monthly
  const billsDue = round2(bills.filter((b) => b.due).reduce((s, b) => s + b.amount, 0))
  const pendingBills = round2(bills.filter((b) => b.due && !b.paid).reduce((s, b) => s + b.amount, 0))
  const billsPaid = round2(bills.filter((b) => b.paid).reduce((s, b) => s + b.amount, 0))

  // Gastos variables: por categoría con presupuesto, y el resto como "no previstos"
  const variable = expenses.filter((t) => !used.has(t))
  const budgeted = new Set((Object.keys(plan.categoryBudgets) as SpendCategory[]).filter((c) => c !== 'suscripciones' && !plan.excludedCategories.includes(c)))
  const byCat = new Map<SpendCategory, number>()
  for (const c of budgeted) byCat.set(c, 0)
  const unplanned: LedgerTx[] = []
  const spend = new Map<SpendCategory, number>()
  for (const t of variable) {
    spend.set(t.category, (spend.get(t.category) ?? 0) + -t.amount)
    if (budgeted.has(t.category)) byCat.set(t.category, byCat.get(t.category)! + -t.amount)
    else unplanned.push(t)
  }
  unplanned.sort((a, b) => a.date.localeCompare(b.date))
  const categories: CategoryRow[] = [...byCat.entries()]
    .map(([category, real]) => {
      const planned = plan.categoryBudgets[category] ?? 0
      const manual = plan.categorySpent?.[category]
      const value = manual ?? real
      const closed = (plan.closedCategories ?? []).includes(category)
      const left = round2(planned - value)
      return { category, planned, real: round2(value), computed: round2(real), overridden: manual != null, closed, left: closed ? Math.min(0, left) : left }
    })
    .sort((a, b) => b.real - a.real)
  const unplannedTotal = round2(unplanned.reduce((s, t) => s - t.amount, 0))
  const variableReal = round2(categories.reduce((s, c) => s + c.real, 0) + unplannedTotal)
  const hasBudgets = categories.length > 0
  const variablePlanned = hasBudgets ? round2(categories.reduce((s, c) => s + (c.planned ?? 0), 0)) : null

  const monthlySaving = round2(plan.monthlySaving ?? 0)
  // En el flujo del mes solo cuenta lo que apartas ESTE mes. Las metas (p. ej. 10.000 €) son a largo plazo.
  const savingsGoal = monthlySaving
  const savingsSaved = round2((settings.savingsLog ?? [])
    .filter((entry) => entry.date.startsWith(month))
    .reduce((sum, entry) => sum + entry.amount, 0))
  const debtsPlanned = round2(plan.debts.reduce((s, d) => s + d.planned, 0))
  const debtsPaid = round2(plan.debts.reduce((s, d) => s + d.paid, 0))

  const scheduledIncome = scheduled.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0)
  const pendingIncome = round2(Math.max(scheduledIncome, (plan.incomePlan ?? 0) - income))
  const otherScheduledExpenses = scheduledExpenses.filter((t) => !scheduledBills.has(t))
  const pendingExpenses = round2(otherScheduledExpenses.reduce((s, t) => s - t.amount, 0))
  const pendingBudgets = round2(categories.reduce((s, c) => {
    const scheduledForCategory = otherScheduledExpenses.filter((t) => t.category === c.category).reduce((sum, t) => sum - t.amount, 0)
    return s + Math.max(0, (c.left ?? 0) - scheduledForCategory)
  }, 0))
  const pendingSaving = round2(Math.max(0, monthlySaving - Math.max(0, savingsSaved)))
  const pendingDebts = round2(plan.debts.reduce((s, d) => s + Math.max(0, d.planned - d.paid), 0))

  const flow: FlowRow[] = [
    { key: 'ingresos', planned: plan.incomePlan, real: income },
    { key: 'facturas', planned: billsDue, real: billsPaid },
    { key: 'previstos', planned: variablePlanned, real: round2(categories.reduce((s, c) => s + c.real, 0)) },
    { key: 'noPrevistos', planned: null, real: unplannedTotal },
    { key: 'ahorro', planned: savingsGoal, real: savingsSaved },
    { key: 'deudas', planned: debtsPlanned, real: debtsPaid },
  ]
  const spentTotal = round2(billsPaid + variableReal)
  const spentWithDebts = round2(spentTotal + debtsPaid)
  const outPlanned = round2(billsDue + (variablePlanned ?? 0) + savingsGoal + debtsPlanned)
  const outReal = round2(spentWithDebts + savingsSaved)
  const remainingReal = round2(income - outReal)
  const remainingPlanned = plan.incomePlan != null ? round2(plan.incomePlan - outPlanned) : null
  const budgetUsedPct = variablePlanned != null && outPlanned > 0 ? Math.round((outReal / outPlanned) * 100) : null

  // Consejos (reglas sencillas, sin IA)
  const tips: Tip[] = []
  if (remainingReal < 0) tips.push({ kind: 'overspent', amount: round2(-remainingReal) })
  const worst = categories.filter((c) => c.left != null && c.left < 0).sort((a, b) => a.left! - b.left!)[0]
  if (worst) tips.push({ kind: 'over-category', category: worst.category, amount: round2(-worst.left!) })
  const pending = bills.filter((b) => b.due && !b.paid).length
  if (pending) tips.push({ kind: 'bills-pending', count: pending })
  const totalOut = billsPaid + variableReal
  if (totalOut > 0 && billsPaid / totalOut >= 0.1) tips.push({ kind: 'subs-share', pct: Math.round((billsPaid / totalOut) * 100) })
  if (!hasBudgets) tips.push({ kind: 'no-budget' })
  if (remainingReal > 0 && !worst) tips.unshift({ kind: 'good', amount: remainingReal })

  return {
    month,
    income,
    pendingIncome,
    pendingExpenses,
    pendingBudgets,
    pendingSaving,
    pendingDebts,
    pendingBills,
    outPlanned,
    outReal,
    spentWithDebts,
    scheduled,
    incomeRows,
    counted,
    excludedByCategory: [...excludedCats.entries()].map(([category, amount]) => ({ category, amount: round2(amount) })),
    bills,
    billsTotal,
    billsDue,
    billsPaid,
    categories,
    unplanned,
    unplannedTotal,
    spendByCategory: [...spend.entries()].map(([category, amount]) => ({ category, amount: round2(amount) })).sort((a, b) => b.amount - a.amount),
    spentPlanned: round2(billsPaid + categories.reduce((s, c) => s + c.real, 0)),
    spentUnplanned: unplannedTotal,
    spentTotal,
    flow,
    remainingPlanned,
    remainingReal,
    budgetUsedPct,
    savingsGoal,
    savingsSaved,
    monthlySaving,
    debtsPlanned,
    debtsPaid,
    tips: tips.slice(0, 3),
  }
}
