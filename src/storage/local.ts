import { get, set, del, clear } from 'idb-keyval'
import type { ReviewSession } from '../review/review'

const SESSION_KEY = 'sesion-revision'

/** Guarda la lista en este dispositivo (IndexedDB). Nunca se envía a ningún sitio. */
export async function saveSession(session: ReviewSession): Promise<boolean> {
  try {
    await set(SESSION_KEY, session)
    return true
  } catch {
    return false
  }
}

export async function loadSession(): Promise<ReviewSession | null> {
  try {
    const s = (await get(SESSION_KEY)) as ReviewSession | undefined
    return s && s.version === 1 && Array.isArray(s.items) ? s : null
  } catch {
    return null
  }
}

export async function deleteSession(): Promise<void> {
  try {
    await del(SESSION_KEY)
  } catch {
    /* el almacenamiento puede no estar disponible */
  }
}

/** "Borrar todos mis datos": IndexedDB, localStorage y la caché de versiones anteriores. */
export async function clearAllData(): Promise<void> {
  try {
    await clear()
  } catch {
    /* sin IndexedDB */
  }
  try {
    localStorage.clear()
  } catch {
    /* sin localStorage */
  }
  try {
    if ('caches' in globalThis) {
      const keys = await caches.keys()
      await Promise.all(keys.map((k) => caches.delete(k)))
    }
  } catch {
    /* sin Cache API */
  }
}
