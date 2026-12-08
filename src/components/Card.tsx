import type { ReactNode } from 'react'

/** Tarjeta base del panel: blanca, borde fino, esquinas redondeadas. */
export function Card({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** Celda con una cifra grande y su etiqueta. */
export function StatTile({ label, value, hint, tone = 'plain', testId }: { label: string; value: string; hint?: string; tone?: 'plain' | 'accent' | 'good' | 'bad'; testId?: string }) {
  const tones = {
    plain: 'border-slate-200 bg-white text-slate-900',
    accent: 'border-indigo-700 bg-indigo-700 text-white',
    good: 'border-emerald-200 bg-emerald-50 text-emerald-950',
    bad: 'border-rose-200 bg-rose-50 text-rose-950',
  }
  return (
    <div className={`rounded-2xl border p-4 ${tones[tone]}`}>
      <p className={`text-sm font-medium ${tone === 'accent' ? 'text-white/85' : 'text-slate-600'}`}>{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums min-[380px]:text-2xl sm:text-3xl" data-testid={testId}>{value}</p>
      {hint && <p className={`mt-1 text-sm ${tone === 'accent' ? 'text-white/85' : 'text-slate-600'}`}>{hint}</p>}
    </div>
  )
}
