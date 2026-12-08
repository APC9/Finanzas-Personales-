const euro = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const dateFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export const formatEuro = (n: number): string => euro.format(n)
export const formatDate = (iso: string): string => dateFmt.format(new Date(`${iso}T00:00:00Z`))
