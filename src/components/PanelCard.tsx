import type { ReactNode } from 'react'

import { BAND_COLORS, type BandColor } from './colors'

/** Tarjeta del panel con una banda de color arriba y su título. */
export function PanelCard({ title, color, children, className = '', bodyClassName = '', action }: { title: string; color: BandColor; children: ReactNode; className?: string; bodyClassName?: string; action?: ReactNode }) {
  return (
    <section className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white ${className}`}>
      <div className={`${BAND_COLORS[color]} flex min-h-10 items-center justify-between gap-2 px-4 py-2 text-white`}>
        <h2 className="text-sm font-bold uppercase tracking-wide">{title}</h2>
        {action}
      </div>
      <div className={`flex-1 p-4 ${bodyClassName}`}>{children}</div>
    </section>
  )
}

/** Celda numérica editable (formato español: 12,50). */
export function MoneyInput({ value, onChange, label, className = '', allowNegative = false }: { value: number | null; onChange: (v: number | null) => void; label: string; className?: string; allowNegative?: boolean }) {
  const text = value == null ? '' : String(value).replace('.', ',')
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      defaultValue={text}
      key={text}
      placeholder="—"
      onBlur={(e) => {
        const raw = e.target.value.trim()
        if (raw === '') return onChange(null)
        const n = Number(raw.replace(/\./g, '').replace(',', '.').replace('−', '-'))
        onChange(Number.isFinite(n) && (allowNegative || n >= 0) ? Math.round(n * 100) / 100 : value)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
      }}
      className={`min-h-11 rounded-lg border border-slate-200 bg-slate-50 text-right tabular-nums focus:border-indigo-500 focus:bg-white focus:outline-none ${/\bw-/.test(className) ? '' : 'w-24'} ${/\bpx-/.test(className) ? '' : 'px-2'} ${className}`}
    />
  )
}
