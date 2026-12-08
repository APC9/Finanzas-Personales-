import { useState } from 'react'
import { es } from '../i18n/es'
import { Button } from './Button'

interface Props {
  hasData: boolean
  onDownloadCsv: () => void
  onDownloadPdf: () => void
  onDeleteAll: () => Promise<void>
}

/** Botones siempre visibles: "Descargar mi lista" y "Borrar todos mis datos". */
export function DataActions({ hasData, onDownloadCsv, onDownloadPdf, onDeleteAll }: Props) {
  const [confirming, setConfirming] = useState(false)
  const [done, setDone] = useState(false)
  const t = es.nav

  return (
    <div className="space-y-3 print:hidden">
      {hasData && (
        <details className="rounded-xl border border-slate-200 bg-white">
          <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">{t.download}</summary>
          <div className="flex flex-col gap-2 px-4 pb-4 sm:flex-row">
            <Button variant="secondary" onClick={onDownloadCsv}>
              {t.downloadCsv}
            </Button>
            <Button variant="secondary" onClick={onDownloadPdf} aria-describedby="pdf-hint">
              {t.downloadPdf}
            </Button>
          </div>
          <p id="pdf-hint" className="px-4 pb-4 text-sm text-slate-600">
            {t.pdfHint}
          </p>
        </details>
      )}

      {confirming ? (
        <div role="alertdialog" aria-labelledby="delete-q" className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <p id="delete-q" className="text-red-900">
            {t.deleteConfirm}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              className="bg-red-700 hover:bg-red-800"
              onClick={async () => {
                await onDeleteAll()
                setConfirming(false)
                setDone(true)
              }}
            >
              {t.deleteYes}
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)} autoFocus>
              {t.deleteNo}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="secondary"
          className="w-full border-red-300 text-red-800 hover:bg-red-50"
          onClick={() => {
            setDone(false)
            setConfirming(true)
          }}
        >
          {t.deleteAll}
        </Button>
      )}
      {done && (
        <p role="status" className="rounded-xl bg-emerald-50 p-3 text-emerald-900">
          {t.deleted}
        </p>
      )}
    </div>
  )
}
