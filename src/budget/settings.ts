import { get, set } from 'idb-keyval'
import type { SpendCategory } from '../finance/categorize'

export interface SavingGoal {
  id: string
  name: string
  goal: number
  saved: number
}

export interface Debt {
  id: string
  name: string
  day: number | null
  planned: number
  paid: number
}

/** Cambios que la persona hace a un movimiento del banco. */
export interface TxEdit {
  category?: SpendCategory
  /** Importe con signo (negativo = gasto, positivo = ingreso). */
  amount?: number
  /** No contar este movimiento (p. ej. dinero de otra persona). */
  excluded?: boolean
}

/** Movimiento añadido a mano (pago en efectivo, nómina que no aparece…). */
export interface ManualTx {
  id: string
  date: string
  description: string
  /** Negativo = gasto, positivo = ingreso. */
  amount: number
  category: SpendCategory
}

/** Lo que la persona planifica para UN mes. Cada mes es independiente. */
export interface MonthPlan {
  /** Ingresos previstos del mes. */
  incomePlan: number | null
  /** Presupuesto del mes por categoría. Solo estas categorías salen en "Gastos por categoría". */
  categoryBudgets: Partial<Record<SpendCategory, number>>
  savings: SavingGoal[]
  debts: Debt[]
  notes: string
  /** Cuánto apartas este mes para ahorrar. */
  monthlySaving: number | null
  /** Categorías que no se cuentan este mes (p. ej. Bizum que no son tuyos). */
  excludedCategories: SpendCategory[]
  /** "Gastado" escrito a mano por categoría este mes (sustituye al calculado con los movimientos). */
  categorySpent?: Partial<Record<SpendCategory, number>>
  /** Categorías ya pagadas del todo este mes (p. ej. el alquiler pactado más bajo): lo que sobra no se cuenta como pendiente. */
  closedCategories?: SpendCategory[]
}

export interface BudgetSettings {
  version: 2
  /** Plan de cada mes, por clave aaaa-mm. */
  months: Record<string, MonthPlan>
  /** Cambios a movimientos del banco, por clave de movimiento (ver `ledger.ts`). Cada movimiento ya es de un mes. */
  txEdits: Record<string, TxEdit>
  /** Movimientos añadidos a mano (cada uno con su fecha, así que pertenece a su mes). */
  manualTx: ManualTx[]
  /** Saldo de tu cuenta en una fecha (lo escribes tú). El saldo de hoy se estima sumando los movimientos posteriores. */
  balance?: { amount: number; date: string }
  /** Día del mes en que cobras la nómina (para el saldo esperado). */
  payday?: number
  /** Total que tienes ahorrado (lo escribes tú) y sus ingresos/retiradas. */
  savingsTotal?: number
  savingsLog?: { id: string; date: string; amount: number }[]
  /** Última subida cuyo aviso ya se cerró. */
  importSeen?: string
  /** Plan de la versión anterior (sin meses), pendiente de asignar al último mes. */
  legacy?: MonthPlan
}

export const EMPTY_PLAN: MonthPlan = { incomePlan: null, categoryBudgets: {}, savings: [], debts: [], notes: '', monthlySaving: null, excludedCategories: [] }
export const EMPTY_BUDGET: BudgetSettings = { version: 2, months: {}, txEdits: {}, manualTx: [] }

export function planFor(b: BudgetSettings, month: string): MonthPlan {
  return b.months[month] ?? EMPTY_PLAN
}

export function setPlan(b: BudgetSettings, month: string, patch: Partial<MonthPlan>): BudgetSettings {
  return { ...b, months: { ...b.months, [month]: { ...planFor(b, month), ...patch } } }
}

/** ¿Tiene el mes algo planificado? */
export function hasPlan(b: BudgetSettings, month: string): boolean {
  const p = b.months[month]
  return Boolean(p && (p.incomePlan != null || Object.keys(p.categoryBudgets).length || p.savings.length || p.debts.length || p.monthlySaving != null || p.excludedCategories.length || p.notes))
}

/** Copia el plan de un mes a otro (ahorro y deudas empiezan sin pagar). */
export function copyPlan(b: BudgetSettings, from: string, to: string): BudgetSettings {
  const p = planFor(b, from)
  return setPlan(b, to, {
    ...p,
    notes: '',
    // Lo gastado y lo ya pagado es de cada mes: no se copia.
    categorySpent: undefined,
    closedCategories: undefined,
    savings: p.savings.map((s) => ({ ...s, id: newId(), saved: 0 })),
    debts: p.debts.map((d) => ({ ...d, id: newId(), paid: 0 })),
  })
}

/** Asigna el plan antiguo (sin meses) a `month`. */
export function adoptLegacy(b: BudgetSettings, month: string): BudgetSettings {
  if (!b.legacy) return b
  const { legacy, ...rest } = b
  return hasPlan(rest, month) ? rest : setPlan(rest, month, legacy)
}

/** Convierte lo guardado (también versiones antiguas) al formato actual. */
export function migrateBudget(raw: unknown): BudgetSettings {
  if (!raw || typeof raw !== 'object') return EMPTY_BUDGET
  const r = raw as Record<string, unknown>
  if (r.version === 2) return { ...EMPTY_BUDGET, ...(r as unknown as BudgetSettings) }
  if (r.version === 1) {
    const legacy: MonthPlan = {
      incomePlan: (r.incomePlan as number | null) ?? null,
      categoryBudgets: (r.categoryBudgets as MonthPlan['categoryBudgets']) ?? {},
      savings: (r.savings as SavingGoal[]) ?? [],
      debts: (r.debts as Debt[]) ?? [],
      notes: (r.notes as string) ?? '',
      monthlySaving: (r.monthlySaving as number | null) ?? null,
      excludedCategories: (r.excludedCategories as SpendCategory[]) ?? [],
    }
    return { version: 2, months: {}, txEdits: (r.txEdits as BudgetSettings['txEdits']) ?? {}, manualTx: (r.manualTx as ManualTx[]) ?? [], legacy }
  }
  return EMPTY_BUDGET
}

const KEY = 'presupuesto'

export async function loadBudget(): Promise<BudgetSettings> {
  try {
    return migrateBudget(await get(KEY))
  } catch {
    return EMPTY_BUDGET
  }
}

export async function saveBudget(b: BudgetSettings): Promise<void> {
  try {
    await set(KEY, b)
  } catch {
    /* sin almacenamiento */
  }
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
