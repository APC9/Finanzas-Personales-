import type { SpendCategory } from '../finance/categorize'
import type { LedgerTx } from './ledger'
import { newId, planFor, setPlan, type BudgetSettings, type ManualTx, type TxEdit } from './settings'

const round2 = (n: number) => Math.round(n * 100) / 100

/** Cambia un movimiento del banco (o uno añadido a mano). Si el cambio deja el movimiento como estaba, se borra la edición. */
export function editTx(b: BudgetSettings, tx: LedgerTx, patch: TxEdit): BudgetSettings {
  if (tx.manual) {
    const id = tx.key.slice('manual|'.length)
    return {
      ...b,
      manualTx: b.manualTx.map((m) =>
        m.id === id ? { ...m, amount: patch.amount != null ? round2(patch.amount) : m.amount, category: patch.category ?? m.category } : m,
      ),
    }
  }
  const prev = b.txEdits[tx.key] ?? {}
  const next: TxEdit = { ...prev, ...patch }
  if (next.amount != null) next.amount = round2(next.amount)
  if (next.amount === tx.originalAmount) delete next.amount
  if (!next.excluded) delete next.excluded
  if (next.category == null) delete next.category
  const txEdits = { ...b.txEdits }
  if (Object.keys(next).length) txEdits[tx.key] = next
  else delete txEdits[tx.key]
  return { ...b, txEdits }
}

/** Deja un movimiento del banco como venía en el archivo. */
export function resetTx(b: BudgetSettings, tx: LedgerTx): BudgetSettings {
  const txEdits = { ...b.txEdits }
  delete txEdits[tx.key]
  return { ...b, txEdits }
}

/** Contar / no contar un movimiento. Los añadidos a mano se eliminan. */
export function toggleTx(b: BudgetSettings, tx: LedgerTx): BudgetSettings {
  if (tx.manual) return removeManual(b, tx)
  return editTx(b, tx, { excluded: !b.txEdits[tx.key]?.excluded })
}

/** Contar / no contar una categoría en un mes. */
export function toggleCategory(b: BudgetSettings, month: string, category: SpendCategory): BudgetSettings {
  const list = planFor(b, month).excludedCategories
  const has = list.includes(category)
  return setPlan(b, month, { excludedCategories: has ? list.filter((c) => c !== category) : [...list, category] })
}

export function addManual(b: BudgetSettings, tx: Omit<ManualTx, 'id'>): BudgetSettings {
  return { ...b, manualTx: [...b.manualTx, { ...tx, id: newId(), amount: round2(tx.amount), description: tx.description.trim() }] }
}

export function removeManual(b: BudgetSettings, tx: LedgerTx): BudgetSettings {
  const id = tx.key.slice('manual|'.length)
  return { ...b, manualTx: b.manualTx.filter((m) => m.id !== id) }
}
