import { useId, useState, type DragEvent } from 'react'
import { es } from '../i18n/es'

interface Props {
  onFile: (file: File) => void
  busy: boolean
  error: string | null
  /** Ya hay datos guardados: se puede añadir o sustituir. */
  hasData?: boolean
  mode?: 'añadir' | 'sustituir'
  onMode?: (m: 'añadir' | 'sustituir') => void
}

export function UploadPage({ onFile, busy, error, hasData = false, mode = 'añadir', onMode }: Props) {
  const inputId = useId()
  const [dragging, setDragging] = useState(false)
  const t = es.upload

  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }

  return (
    <section aria-labelledby="upload-heading" className="space-y-6">
      <div className="space-y-2">
        <h1 id="upload-heading" className="text-3xl font-bold leading-tight">
          {t.heading}
        </h1>
        <p className="text-lg text-slate-700">{t.intro}</p>
      </div>

      <ol className="space-y-2">
        {t.steps.map((step, i) => (
          <li key={step} className="flex items-center gap-3 text-base">
            <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-800">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>

      {hasData && (
        <fieldset className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
          <legend className="px-1 font-bold">{t.modeLegend}</legend>
          {(['añadir', 'sustituir'] as const).map((m) => (
            <label key={m} className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 ${mode === m ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200'}`}>
              <input type="radio" name="modo" value={m} checked={mode === m} onChange={() => onMode?.(m)} className="mt-1 h-5 w-5" />
              <span>
                <span className="block font-semibold">{m === 'añadir' ? t.modeAdd : t.modeReplace}</span>
                <span className="text-sm text-slate-600">{m === 'añadir' ? t.modeAddHint : t.modeReplaceHint}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center transition ${
          dragging ? 'border-indigo-600 bg-indigo-50' : 'border-slate-300 bg-white'
        } focus-within:ring-4 focus-within:ring-indigo-300`}
      >
        <span className="inline-flex min-h-11 items-center rounded-xl bg-indigo-700 px-6 py-3 text-lg font-semibold text-white">
          {busy ? t.reading : t.button}
        </span>
        <span className="text-slate-600">{t.dropHint}</span>
        <span className="text-sm text-slate-600">{t.formats}</span>
        <input
          id={inputId}
          type="file"
          accept=".csv,.txt,.xlsx,.xls,.pdf,text/csv,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onFile(file)
            e.target.value = ''
          }}
        />
      </label>

      <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-4 text-base text-amber-950">
        <span aria-hidden="true">💡</span>
        {t.monthsTip}
      </p>

      <p className="flex items-start gap-2 rounded-xl bg-emerald-50 p-4 text-base text-emerald-900">
        <span aria-hidden="true">🔒</span>
        {t.privacy}
      </p>


      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-base text-red-900">
          {error}
        </p>
      )}
    </section>
  )
}
