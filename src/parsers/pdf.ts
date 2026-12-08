import type { RawTable } from './types'
import { itemsToLines, linesToTable, type PdfTextItem } from './pdfTable'

type PdfJs = typeof import('pdfjs-dist')

export class PdfError extends Error {
  code: 'pdf-no-text' | 'pdf-password'
  constructor(code: 'pdf-no-text' | 'pdf-password') {
    super(code)
    this.code = code
  }
}

/** Saca los trozos de texto con su posición. Recibe pdf.js para poder probarlo en Node. */
export async function extractPdfItems(pdfjs: PdfJs, bytes: Uint8Array): Promise<PdfTextItem[]> {
  const task = pdfjs.getDocument({ data: bytes })
  try {
    const doc = await task.promise
    const items: PdfTextItem[] = []
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p)
      const content = await page.getTextContent()
      for (const raw of content.items) {
        if (!('str' in raw)) continue
        items.push({
          str: raw.str,
          x: raw.transform[4],
          y: raw.transform[5],
          width: raw.width,
          height: raw.height || Math.abs(raw.transform[3]) || 10,
          page: p,
        })
      }
    }
    return items
  } catch (err) {
    if (err instanceof Error && err.name === 'PasswordException') throw new PdfError('pdf-password')
    throw err
  } finally {
    await task.destroy()
  }
}

export function pdfItemsToTable(items: PdfTextItem[]): RawTable {
  if (!items.some((i) => i.str.trim() !== '')) throw new PdfError('pdf-no-text')
  return linesToTable(itemsToLines(items))
}

/**
 * Lee el texto de un PDF dentro del navegador (pdf.js, sin red) y reconstruye
 * la tabla de movimientos. Los PDF escaneados (fotos) no tienen texto y no se pueden leer.
 */
export async function parsePdf(bytes: Uint8Array): Promise<RawTable> {
  const pdfjs = await import('pdfjs-dist')
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  }
  return pdfItemsToTable(await extractPdfItems(pdfjs, bytes))
}
