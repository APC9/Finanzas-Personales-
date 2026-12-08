import { useEffect, useState } from 'react'

export type Theme = 'claro' | 'oscuro'
const KEY = 'tema'

function initial(): Theme {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'claro' || saved === 'oscuro') return saved
  } catch {
    /* sin localStorage */
  }
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'
}

/** Tema claro u oscuro (opcional). Se recuerda en este dispositivo. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(initial)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'oscuro')
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      /* sin localStorage */
    }
  }, [theme])
  return [theme, () => setTheme((t) => (t === 'oscuro' ? 'claro' : 'oscuro'))]
}
