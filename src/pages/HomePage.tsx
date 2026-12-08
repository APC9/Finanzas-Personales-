import { es } from '../i18n/es'
import { href } from '../router'

export function HomePage({ hasData }: { hasData: boolean }) {
  const t = es.home
  return (
    <section aria-labelledby="home-heading" className="space-y-8">
      <div className="space-y-3">
        <h1 id="home-heading" className="text-3xl font-bold leading-tight sm:text-4xl">{t.heading}</h1>
        <p className="text-lg text-slate-700">{t.intro}</p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <a href={href('/subir')} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-700 px-6 py-3 text-lg font-semibold text-white hover:bg-indigo-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300">
            {t.cta}
          </a>
          {hasData && (
            <a href={href('/')} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-lg font-semibold hover:bg-slate-100">
              {t.continue}
            </a>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-xl font-bold">{t.stepsHeading}</h2>
        <ol className="space-y-2">
          {es.upload.steps.map((step, i) => (
            <li key={step} className="flex items-center gap-3">
              <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-800">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-950">
          <h2 className="font-bold">🔒 {t.privacyHeading}</h2>
          <p className="mt-1">{t.privacyText}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="font-bold">{t.freeHeading}</h2>
          <p className="mt-1 text-slate-700">{t.freeText}</p>
        </div>
      </div>
    </section>
  )
}
