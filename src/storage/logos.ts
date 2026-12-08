import { get, set } from 'idb-keyval'

const LOGOS_KEY = 'logos'

/** Logos que la persona ha subido, guardados solo en este dispositivo. Se conservan entre extractos. */
export type LogoMap = Record<string, string>

/** Clave estable del logo: el servicio conocido o, si no, el nombre. */
export function logoKey(item: { merchantId?: string; name: string }): string {
  return item.merchantId ?? `nombre:${item.name.trim().toLowerCase()}`
}

export async function loadLogos(): Promise<LogoMap> {
  try {
    return ((await get(LOGOS_KEY)) as LogoMap | undefined) ?? {}
  } catch {
    return {}
  }
}

export async function saveLogos(logos: LogoMap): Promise<void> {
  try {
    await set(LOGOS_KEY, logos)
  } catch {
    /* sin almacenamiento: el logo dura hasta cerrar la página */
  }
}

export const MAX_LOGO_FILE_BYTES = 5 * 1024 * 1024

/**
 * Reduce la imagen a un cuadrado de 128 px y la convierte en texto (data URL) para guardarla.
 * Todo en el navegador: la imagen no se envía a ningún sitio.
 */
export async function imageToLogo(file: File, size = 128): Promise<string> {
  if (!file.type.startsWith('image/') || file.size > MAX_LOGO_FILE_BYTES) throw new Error('logo-invalid')
  // Con <img> valen también los SVG (createImageBitmap no los admite).
  const url = URL.createObjectURL(file)
  const bitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('logo-invalid'))
    img.src = url
  }).finally(() => setTimeout(() => URL.revokeObjectURL(url), 0))
  const width = bitmap.naturalWidth || size
  const height = bitmap.naturalHeight || size
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('logo-invalid')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size, size)
  // "contain": que se vea entero, centrado
  const scale = Math.min(size / width, size / height)
  const w = width * scale
  const h = height * scale
  ctx.drawImage(bitmap, (size - w) / 2, (size - h) / 2, w, h)
  return canvas.toDataURL('image/png')
}
