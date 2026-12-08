import type { ColumnMapping, ColumnSuggestion, RawTable } from '../types'
import { simplify } from '../text'
import { BANK_PRESETS, type BankPreset } from './presets'

export { BANK_PRESETS }
export type { BankPreset }

function findIndex(header: string[], names: string[] | undefined): number | undefined {
  if (!names) return undefined
  for (const name of names) {
    const i = header.indexOf(name)
    if (i >= 0) return i
  }
  return undefined
}

/** Si la cabecera coincide con un banco conocido, devuelve sus columnas. */
export function matchBankPreset(table: RawTable): ColumnSuggestion | null {
  const limit = Math.min(table.length, 40)
  for (let r = 0; r < limit; r++) {
    const header = table[r].map(simplify)
    for (const preset of BANK_PRESETS) {
      if (!preset.signature.every((s) => header.includes(s))) continue
      const date = findIndex(header, preset.date)
      const description = preset.description.map((d) => header.indexOf(d)).filter((i) => i >= 0)
      const amount = findIndex(header, preset.amount)
      const debit = findIndex(header, preset.debit)
      const credit = findIndex(header, preset.credit)
      if (date == null || !description.length || (amount == null && (debit == null || credit == null))) continue
      const mapping: ColumnMapping = { headerRow: r, date, description, amount, debit, credit }
      if (preset.signMode) mapping.signMode = preset.signMode
      return { mapping, confidence: 'alta', bankId: preset.id }
    }
  }
  return null
}

export function bankName(id: string | undefined): string | undefined {
  return BANK_PRESETS.find((p) => p.id === id)?.name
}
