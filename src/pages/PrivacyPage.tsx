import { es } from '../i18n/es'

export function PrivacyPage() {
  const t = es.privacy
  return (
    <section aria-labelledby="privacy-heading" className="space-y-4">
      <h1 id="privacy-heading" className="text-3xl font-bold">{t.heading}</h1>
      {t.paragraphs.map((p) => (
        <p key={p} className="text-slate-800">{p}</p>
      ))}
      <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">{es.app.disclaimer}</p>
    </section>
  )
}
