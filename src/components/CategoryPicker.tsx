import { useId } from 'react'
import { es } from '../i18n/es'
import type { CategoryId } from '../data/merchants'
import type { CategoryValue } from '../review/draft'

const t = es.categoryPicker
const IDS = (Object.keys(es.categories) as (CategoryId | 'none')[]).filter((c): c is CategoryId => c !== 'none')
const OTHER = '__otra__'

/** Desplegable de categoría con la opción de escribir una nueva. */
export function CategoryPicker({ value, onChange, inputClass }: { value: CategoryValue; onChange: (v: CategoryValue) => void; inputClass: string }) {
  const ids = { sel: useId(), other: useId() }
  const selected = value.isOther ? OTHER : (value.category ?? '')
  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <label htmlFor={ids.sel} className="block font-semibold">{t.label}</label>
        <select
          id={ids.sel}
          value={selected}
          onChange={(e) => {
            const v = e.target.value
            if (v === OTHER) onChange({ category: null, custom: value.custom, isOther: true })
            else onChange({ category: (v || null) as CategoryId | null, custom: '', isOther: false })
          }}
          className={inputClass}
        >
          <option value="">{es.categories.none}</option>
          {IDS.map((c) => <option key={c} value={c}>{es.categories[c]}</option>)}
          <option value={OTHER}>{t.other}</option>
        </select>
      </div>
      {value.isOther && (
        <div className="space-y-1">
          <label htmlFor={ids.other} className="block font-semibold">{t.otherLabel}</label>
          <input id={ids.other} value={value.custom} placeholder={t.otherPh} onChange={(e) => onChange({ ...value, custom: e.target.value })} className={inputClass} />
        </div>
      )}
    </div>
  )
}
