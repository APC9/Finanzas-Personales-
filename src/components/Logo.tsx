const COLORS = ['bg-indigo-100 text-indigo-800', 'bg-emerald-100 text-emerald-800', 'bg-amber-100 text-amber-900', 'bg-rose-100 text-rose-800', 'bg-sky-100 text-sky-800', 'bg-violet-100 text-violet-800', 'bg-teal-100 text-teal-800']

function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean)
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?').slice(0, 2)).toUpperCase()
}

function colorFor(name: string): string {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return COLORS[h % COLORS.length]
}

/** Logo de la suscripción: el que subió la persona o, si no hay, sus iniciales en un color. */
export function Logo({ name, src, size = 'md' }: { name: string; src?: string; size?: 'sm' | 'md' | 'lg' }) {
  const box = { sm: 'h-10 w-10 text-sm', md: 'h-12 w-12 text-base', lg: 'h-14 w-14 text-lg' }[size]
  if (src) return <img src={src} alt="" className={`${box} shrink-0 rounded-xl border border-slate-200 bg-white object-contain`} />
  return (
    <span aria-hidden="true" className={`${box} ${colorFor(name)} flex shrink-0 items-center justify-center rounded-xl font-bold`}>
      {initials(name)}
    </span>
  )
}
