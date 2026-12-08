import { useEffect, useState } from 'react'

export type Route = '/' | '/subir' | '/suscripciones' | '/gastos' | '/mas' | '/privacidad' | '/ayuda'

const ROUTES: Route[] = ['/', '/subir', '/suscripciones', '/gastos', '/mas', '/privacidad', '/ayuda']

function current(): Route {
  let h = window.location.hash.replace(/^#/, '') || '/'
  if (h === '/resultados') h = '/suscripciones' // dirección antigua
  return (ROUTES as string[]).includes(h) ? (h as Route) : '/'
}

/** Router mínimo por hash: funciona en cualquier alojamiento estático sin configurar nada. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(current)
  useEffect(() => {
    const onChange = () => {
      setRoute(current())
      window.scrollTo(0, 0)
      document.getElementById('contenido')?.focus()
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export function navigate(route: Route): void {
  window.location.hash = route
}

export const href = (route: Route): string => `#${route}`
