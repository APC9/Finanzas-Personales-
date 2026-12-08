import { useId, useMemo, useState } from 'react'
import { es } from '../i18n/es'
import { bankName, extractCharges, type ColumnMapping, type ColumnSuggestion, type RawTable, type SourceKind } from '../parsers'
import { formatDate, formatEuro } from '../format'
import { Button } from '../components/Button'

interface Props {
  table: RawTable
  kind: SourceKind
  suggestion: ColumnSuggestion | null
  onConfirm: (mapping: ColumnMapping) => void
  onBack: () => void
}

const t = es.confirm

function initialMapping(table: RawTable, suggestion: ColumnSuggestion | null): ColumnMapping {
  if (suggestion) return { signMode: 'tal-cual', ...suggestion.mapping }
  return { headerRow: -1, date: 0, description: [1], amount: Math.min(2, (table[0]?.length ?? 3) - 1), signMode: 'tal-cual' }
}

export function ConfirmColumnsPage({ table, kind, suggestion, onConfirm, onBack }: Props) {
  const [mapping, setMapping] = useState<ColumnMapping>(() => initialMapping(table, suggestion))
  const split = mapping.amount == null
  const ids = { date: useId(), desc: useId(), amount: useId(), debit: useId(), credit: useId() }

  const width = useMemo(() => Math.max(...table.slice(0, 200).map((r) => r.length)), [table])
  const options = useMemo(() => {
    const header = mapping.headerRow >= 0 ? table[mapping.headerRow] : undefined
    const sampleRow = table[mapping.headerRow + 1] ?? []
    return Array.from({ length: width }, (_, i) => {
      const name = header?.[i]?.trim()
      const sample = (sampleRow[i] ?? '').slice(0, 28)
      return { value: i, label: name ? `${name}${sample ? ` (${sample})` : ''}` : t.column(i + 1, sample) }
    })
  }, [table, width, mapping.headerRow])

  const result = useMemo(() => extractCharges(table, mapping), [table, mapping])
  const bank = bankName(suggestion?.bankId)

  const select = (id: string, label: string, value: number | undefined, onChange: (v: number) => void) => (
    <div className="space-y-1">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(Number(e.target.value))}
        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )

  const radio = <V extends string>(name: string, value: V, current: V, label: string, onChange: (v: V) => void) => (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input type="radio" name={name} checked={current === value} onChange={() => onChange(value)} className="h-5 w-5" />
      {label}
    </label>
  )

  return (
    <section aria-labelledby="confirm-heading" className="space-y-6">
      <div className="space-y-2">
        <h1 id="confirm-heading" className="text-2xl font-bold">
          {t.heading}
        </h1>
        <p className="text-slate-700">{bank ? t.bankKnown(bank) : t.bankUnknown}</p>
        {(!suggestion || suggestion.confidence === 'baja') && <p className="rounded-xl bg-amber-50 p-3 text-amber-900">{t.lowConfidence}</p>}
        {kind === 'pdf' && <p className="rounded-xl bg-amber-50 p-3 text-amber-900">{t.pdfNote}</p>}
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
        {select(ids.date, t.dateLabel, mapping.date, (v) => setMapping({ ...mapping, date: v }))}
        {select(ids.desc, t.descriptionLabel, mapping.description[0], (v) => setMapping({ ...mapping, description: [v] }))}

        <fieldset className="space-y-1">
          <legend className="font-semibold">{t.amountModeLabel}</legend>
          {radio('amount-mode', 'single', split ? 'split' : 'single', t.amountModeSingle, () =>
            setMapping({ ...mapping, amount: mapping.debit ?? mapping.amount ?? 0, debit: undefined, credit: undefined }),
          )}
          {radio('amount-mode', 'split', split ? 'split' : 'single', t.amountModeSplit, () =>
            setMapping({ ...mapping, debit: mapping.amount ?? 0, credit: Math.min((mapping.amount ?? 0) + 1, width - 1), amount: undefined }),
          )}
        </fieldset>

        {split ? (
          <>
            {select(ids.debit, t.debitLabel, mapping.debit, (v) => setMapping({ ...mapping, debit: v }))}
            {select(ids.credit, t.creditLabel, mapping.credit, (v) => setMapping({ ...mapping, credit: v }))}
          </>
        ) : (
          <>
            {select(ids.amount, t.amountLabel, mapping.amount, (v) => setMapping({ ...mapping, amount: v }))}
            <fieldset className="space-y-1">
              <legend className="font-semibold">{t.signLabel}</legend>
              {radio('sign', 'tal-cual', mapping.signMode ?? 'tal-cual', t.signAsIs, (v) => setMapping({ ...mapping, signMode: v }))}
              {radio('sign', 'invertir', mapping.signMode ?? 'tal-cual', t.signInvert, (v) => setMapping({ ...mapping, signMode: v }))}
              {radio('sign', 'todo-cargos', mapping.signMode ?? 'tal-cual', t.signAllCharges, (v) => setMapping({ ...mapping, signMode: v }))}
            </fieldset>
          </>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-bold">{t.previewHeading}</h2>
        {result.charges.length ? (
          <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {result.charges.slice(-5).reverse().map((c, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3 p-3">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{c.description}</span>
                  <span className="text-sm text-slate-600">{formatDate(c.date)}</span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums">{formatEuro(c.amount)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status" className="rounded-xl bg-amber-50 p-3 text-amber-900">
            {t.previewEmpty}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => onConfirm(mapping)} disabled={!result.charges.length}>
          {t.ok}
        </Button>
        <Button variant="secondary" onClick={onBack}>
          {t.back}
        </Button>
      </div>
    </section>
  )
}
