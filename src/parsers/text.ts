/** Pasa a minúsculas, quita tildes y espacios de más. Útil para comparar cabeceras. */
export function simplify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9€()]+/g, ' ')
    .trim()
}
