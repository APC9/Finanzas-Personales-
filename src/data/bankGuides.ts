/** Cómo descargar el archivo de movimientos en cada banco. Pasos orientativos: las webs de los bancos cambian. */
export interface BankGuide {
  id: string
  name: string
  steps: string[]
}

export const BANK_GUIDES: BankGuide[] = [
  { id: 'bbva', name: 'BBVA', steps: ['Entra en bbva.es desde el ordenador.', 'Abre tu cuenta y ve a "Movimientos".', 'Elige las fechas (los últimos 12 meses) y pulsa el icono de descargar. Elige Excel.'] },
  { id: 'caixabank', name: 'CaixaBank', steps: ['Entra en CaixaBankNow desde el ordenador.', 'Abre tu cuenta y ve a "Movimientos".', 'Filtra por fechas y pulsa "Exportar" en Excel.'] },
  { id: 'santander', name: 'Santander', steps: ['Entra en la web de Santander.', 'Abre tu cuenta y pulsa "Ver movimientos".', 'Elige el periodo y descarga en Excel.'] },
  { id: 'ing', name: 'ING', steps: ['Entra en ing.es desde el ordenador.', 'Abre tu cuenta y ve a "Movimientos".', 'Elige las fechas y pulsa "Descargar" en Excel.'] },
  { id: 'sabadell', name: 'Sabadell', steps: ['Entra en la web de Sabadell.', 'Abre tu cuenta y ve a "Consulta de movimientos".', 'Elige el periodo y descarga en Excel o CSV.'] },
  { id: 'revolut', name: 'Revolut', steps: ['En la app, abre tu cuenta en euros.', 'Toca "Extracto".', 'Elige "Excel" o "CSV", el periodo y genera el archivo.'] },
  { id: 'n26', name: 'N26', steps: ['Entra en la web de N26.', 'Ve a "Descargas" o "Extractos".', 'Elige "CSV" y el periodo.'] },
  { id: 'otro', name: 'Otro banco', steps: ['Entra en la web o la app de tu banco.', 'Busca "Movimientos" o "Extracto" de tu cuenta o tarjeta.', 'Descárgalo en Excel o CSV si puedes; si solo hay PDF, también vale.'] },
]
