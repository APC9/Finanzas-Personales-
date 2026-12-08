import { es } from '../i18n/es'
import { BANK_GUIDES } from '../data/bankGuides'

export function HelpPage() {
  const t = es.help
  return (
    <section aria-labelledby="help-heading" className="space-y-6">
      <h1 id="help-heading" className="text-3xl font-bold">{t.heading}</h1>
      <div className="space-y-3">
        <h2 className="text-xl font-bold">{t.downloadHeading}</h2>
        <p className="text-slate-700">{t.downloadIntro}</p>
        <div className="space-y-2">
          {BANK_GUIDES.map((b) => (
            <details key={b.id} className="rounded-xl border border-slate-200 bg-white">
              <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">{b.name}</summary>
              <ol className="list-decimal space-y-1 px-4 pb-4 pl-9">
                {b.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      </div>
      <div className="space-y-3">
        <h2 className="text-xl font-bold">{t.faqHeading}</h2>
        <dl className="space-y-4">
          {t.faq.map((f) => (
            <div key={f.q}>
              <dt className="font-semibold">{f.q}</dt>
              <dd className="text-slate-700">{f.a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
