import { useEffect, useRef, type ReactNode } from 'react'

/** Ventana sencilla (diálogo nativo): accesible con teclado y se cierra con Escape. */
export function ActionSheet({ open, title, onClose, closeLabel, children }: { open: boolean; title: string; onClose: () => void; closeLabel: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal?.()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 backdrop:bg-slate-900/40"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="min-h-11 rounded-xl px-3 font-semibold text-slate-700 hover:bg-slate-100">{closeLabel}</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
