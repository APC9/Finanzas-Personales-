export type TextEncodingName = 'utf-8' | 'windows-1252'

/**
 * Detecta si el archivo está en UTF-8 o en Windows-1252 (lo habitual en
 * exportaciones antiguas de bancos españoles) y lo convierte a texto.
 */
export function decodeText(bytes: Uint8Array): { text: string; encoding: TextEncodingName } {
  let start = 0
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) start = 3
  const body = bytes.subarray(start)
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(body)
    return { text, encoding: 'utf-8' }
  } catch {
    const text = new TextDecoder('windows-1252').decode(body)
    return { text, encoding: 'windows-1252' }
  }
}
