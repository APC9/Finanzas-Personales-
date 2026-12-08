// Genera extractos de prueba INVENTADOS para los tests (ningún dato es real).
// Uso: npm run fixtures
import * as XLSX from '@e965/xlsx'
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'tests', 'fixtures')
mkdirSync(OUT, { recursive: true })

// ---- Movimientos inventados: de 2025-01 a 2025-12 ----
const movs = []
const add = (date, desc, amount) => movs.push({ date, desc, amount })
for (let m = 1; m <= 12; m++) {
  const mm = String(m).padStart(2, '0')
  add(`2025-${mm}-01`, 'NOMINA EMPRESA INVENTADA SL', 1650)
  add(`2025-${mm}-03`, `COMPRA TARJ. 4417 NETFLIX.COM ${mm}/03`, m < 7 ? -12.99 : -13.99)
  add(`2025-${mm}-05`, 'SPOTIFY P1A2B3C4 STOCKHOLM', -10.99)
  add(`2025-${mm}-07`, 'RECIBO GIMNASIO BARRIO FIT', -29.9)
  add(`2025-${mm}-10`, 'COMPRA TARJ. 4417 MERCADONA VALENCIA', -(40 + ((m * 37) % 50) + 0.45))
  add(`2025-${mm}-15`, 'ADEUDO SEPA TELEFONIA EJEMPLO SA', -25)
  add(`2025-${mm}-18`, `BIZUM ENVIADO A AMIGO ${m}`, -(5 + m))
  add(`2025-${mm}-22`, 'GASOLINERA REPSOL KM 12', -(45 + (m % 3) * 5.5))
}
add('2025-02-14', 'AMAZON PRIME ES ANUAL', -49.9)
add('2025-04-20', 'PAYPAL *CANVA PRO', -110)
movs.sort((a, b) => a.date.localeCompare(b.date))

// Saldo acumulado (empezando en 2.000 €)
let bal = 2000
for (const m of movs) {
  bal = Math.round((bal + m.amount) * 100) / 100
  m.balance = bal
}
const newestFirst = [...movs].reverse()

const es = (n) => n.toFixed(2).replace('.', ',')
const esThousands = (n) => {
  const [i, d] = Math.abs(n).toFixed(2).split('.')
  return (n < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d
}
const dmy = (iso) => iso.split('-').reverse().join('/')
const jsDate = (iso) => new Date(`${iso}T12:00:00Z`)

function writeXlsx(name, aoa, bookType = 'xlsx') {
  const ws = XLSX.utils.aoa_to_sheet(aoa, { cellDates: true, dateNF: 'dd/mm/yyyy' })
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Movimientos')
  writeFileSync(join(OUT, name), XLSX.write(wb, { type: 'buffer', bookType }))
}

// BBVA (.xlsx, fechas como fecha de Excel, cabecera con texto previo)
writeXlsx('bbva.xlsx', [
  ['Últimos movimientos'],
  ['Cuenta', 'ES00 0000 0000 0000 0000 0000'],
  [],
  ['F.Valor', 'Fecha', 'Concepto', 'Movimiento', 'Importe', 'Divisa', 'Disponible', 'Divisa', 'Observaciones'],
  ...newestFirst.map((m) => [jsDate(m.date), jsDate(m.date), m.desc, m.amount < 0 ? 'Pago con tarjeta' : 'Transferencia recibida', m.amount, 'EUR', m.balance, 'EUR', '']),
])

// CaixaBank (.xls antiguo)
writeXlsx(
  'caixabank.xls',
  [
    ['Movimientos de la cuenta'],
    [],
    ['Fecha', 'Fecha valor', 'Movimiento', 'Más datos', 'Importe', 'Saldo'],
    ...newestFirst.map((m) => [dmy(m.date), dmy(m.date), m.desc, '', es(m.amount), es(m.balance)]),
  ],
  'biff8',
)

// Santander (.xlsx, fechas como texto, importes con miles)
writeXlsx('santander.xlsx', [
  ['Consulta de movimientos'],
  ['Desde', '01/01/2025', 'Hasta', '31/12/2025'],
  [],
  ['Fecha Operación', 'Fecha Valor', 'Concepto', 'Importe', 'Saldo', 'Divisa'],
  ...newestFirst.map((m) => [dmy(m.date), dmy(m.date), m.desc, esThousands(m.amount), esThousands(m.balance), 'EUR']),
  [],
  ['Total cargos', '', '', esThousands(movs.filter((m) => m.amount < 0).reduce((s, m) => s + m.amount, 0))],
])

// ING (.xlsx)
writeXlsx('ing.xlsx', [
  ['Movimientos de la Cuenta NARANJA'],
  [],
  ['F. VALOR', 'CATEGORÍA', 'SUBCATEGORÍA', 'DESCRIPCIÓN', 'COMENTARIO', 'IMAGEN', 'IMPORTE (€)', 'SALDO (€)'],
  ...newestFirst.map((m) => [dmy(m.date), 'Otros gastos', '', m.desc, '', '', m.amount, m.balance]),
])

// Sabadell (.csv en Windows-1252 con ; y tildes)
{
  const lines = [
    'Cuenta;ES00 0000 0000 0000 0000 0000',
    'Titular;Persona Inventada Pérez',
    '',
    'F. Operativa;Concepto;F. Valor;Importe;Saldo;Referencia 1;Referencia 2',
    ...newestFirst.map((m) => [dmy(m.date), m.desc.replace('EMPRESA', 'COMPAÑÍA'), dmy(m.date), es(m.amount), es(m.balance), '0000', ''].join(';')),
  ]
  const text = lines.join('\r\n')
  // Codificar a Windows-1252 (latin1 cubre las tildes y la ñ)
  writeFileSync(join(OUT, 'sabadell.csv'), Buffer.from(text, 'latin1'))
}

// Revolut (.csv inglés, punto decimal)
{
  const lines = ['Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance']
  for (const m of movs) {
    lines.push([m.amount < 0 ? 'CARD_PAYMENT' : 'TOPUP', 'Current', `${m.date} 10:15:00`, `${m.date} 10:16:02`, `"${m.desc}"`, m.amount.toFixed(2), '0.00', 'EUR', 'COMPLETED', m.balance.toFixed(2)].join(','))
  }
  writeFileSync(join(OUT, 'revolut.csv'), lines.join('\n'))
}

// N26 (.csv con comillas)
{
  const lines = ['"Booking Date","Value Date","Partner Name","Partner Iban","Type","Payment Reference","Account Name","Amount (EUR)","Original Amount","Original Currency","Exchange Rate"']
  for (const m of movs) {
    lines.push([m.date, m.date, m.desc, '', m.amount < 0 ? 'Presentment' : 'Credit Transfer', '-', 'Cuenta principal', m.amount.toFixed(2), '', '', ''].map((v) => `"${v}"`).join(','))
  }
  writeFileSync(join(OUT, 'n26.csv'), lines.join('\n'))
}

// Banco desconocido: columnas Cargo / Abono en positivo, cabeceras raras
{
  const lines = ['Extracto generado el 02/01/2026', '', 'Día;Detalle de la operación;Cargo;Abono;Saldo final']
  for (const m of movs) lines.push([dmy(m.date), m.desc, m.amount < 0 ? es(-m.amount) : '', m.amount > 0 ? es(m.amount) : '', es(m.balance)].join(';'))
  lines.push('', ';Saldo final del periodo;;;' + es(bal))
  writeFileSync(join(OUT, 'desconocido-cargo-abono.csv'), lines.join('\n'))
}

// Banco desconocido sin cabecera, separado por tabuladores
{
  const lines = movs.map((m) => [dmy(m.date), m.desc, es(m.amount), es(m.balance)].join('\t'))
  writeFileSync(join(OUT, 'sin-cabecera.tsv.csv'), lines.join('\n'))
}

// PDF sencillo (texto, sin signos: el signo sale del saldo)
{
  const rows = movs.slice(0, 30)
  const textLines = []
  let y = 780
  textLines.push({ x: 50, y, cells: [[50, 'EXTRACTO DE CUENTA - BANCO INVENTADO']] })
  y -= 30
  textLines.push({ x: 50, y, cells: [[50, 'Fecha'], [120, 'Concepto'], [400, 'Importe'], [480, 'Saldo']] })
  for (const m of rows) {
    y -= 16
    if (y < 60) break
    textLines.push({ y, cells: [[50, dmy(m.date)], [120, m.desc], [400, esThousands(Math.abs(m.amount))], [480, esThousands(m.balance)]] })
  }
  writeFileSync(join(OUT, 'extracto.pdf'), makePdf(textLines))
}

function makePdf(lines) {
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  let content = 'BT /F1 9 Tf\n'
  for (const l of lines) for (const [x, t] of l.cells) content += `1 0 0 1 ${x} ${l.y} Tm (${esc(t)}) Tj\n`
  content += 'ET'
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ]
  let out = '%PDF-1.4\n'
  const offsets = []
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out, 'latin1'))
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = Buffer.byteLength(out, 'latin1')
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`
  for (const off of offsets) out += `${String(off).padStart(10, '0')} 00000 n \n`
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out, 'latin1')
}

// Resumen esperado para los tests
const charges = movs.filter((m) => m.amount < 0)
writeFileSync(
  join(OUT, 'expected.json'),
  JSON.stringify({ total: movs.length, charges: charges.length, firstDate: movs[0].date, lastDate: movs[movs.length - 1].date, pdfRows: Math.min(30, movs.length) }, null, 2),
)
console.log(`Fixtures generados en ${OUT}: ${movs.length} movimientos, ${charges.length} cargos`)
