import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }

export function Button({ variant = 'primary', className = '', ...props }: Props) {
  const base =
    'inline-flex min-h-11 items-center justify-center rounded-xl px-5 py-3 text-base font-semibold focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300 disabled:opacity-50'
  const styles =
    variant === 'primary'
      ? 'bg-indigo-700 text-white hover:bg-indigo-800'
      : 'border border-slate-300 bg-white text-slate-900 hover:bg-slate-100'
  return <button type="button" className={`${base} ${styles} ${className}`} {...props} />
}
