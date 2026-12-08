import { useState } from 'react'
import { es } from '../i18n/es'
import { readStatement, extractCharges, StatementError, type ColumnMapping, type ReadResult } from '../parsers'
import { detectSubscriptions } from '../detection'
import { fromSubscription, type ReviewSession } from '../review/review'
import { mergeSession } from '../review/merge'
import { onlyCharges } from '../parsers/transactions'
import { UploadPage } from './UploadPage'
import { ConfirmColumnsPage } from './ConfirmColumnsPage'

/** Subir el archivo → confirmar columnas → detectar suscripciones. */
export function UploadFlow({ previous, onDone }: { previous: ReviewSession | null; onDone: (session: ReviewSession) => void }) {
  const [mode, setMode] = useState<'añadir' | 'sustituir'>('añadir')
  const [read, setRead] = useState<ReadResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = async (file: File) => {
    setBusy(true)
    setError(null)
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const result = await readStatement(file.name, bytes)
      if (!result.suggestion && result.table.length < 2) throw new StatementError('no-table-found')
      setRead(result)
    } catch (err) {
      setError(err instanceof StatementError ? es.errors[err.code] : es.errors.generic)
    } finally {
      setBusy(false)
    }
  }

  const handleConfirm = (mapping: ColumnMapping) => {
    if (!read) return
    const { transactions, from, to } = extractCharges(read.table, mapping)
    const detect = (txs: typeof transactions, end?: string) => detectSubscriptions(onlyCharges(txs), end).map(fromSubscription)
    onDone(mergeSession(previous, { transactions, from, to }, detect, mode === 'sustituir'))
    setRead(null)
  }

  if (read) {
    return <ConfirmColumnsPage table={read.table} kind={read.kind} suggestion={read.suggestion} onConfirm={handleConfirm} onBack={() => setRead(null)} />
  }
  return <UploadPage onFile={handleFile} busy={busy} error={error} hasData={Boolean(previous?.transactions?.length)} mode={mode} onMode={setMode} />
}
