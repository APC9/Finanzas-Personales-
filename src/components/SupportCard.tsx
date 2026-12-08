import { es } from '../i18n/es'

const DONATION_URL = 'https://revolut.me/apc91'
const YOUTUBE_URL = 'https://www.youtube.com/@impulsoClub'

export function SupportCard({ className }: { className: string }) {
  const t = es.support
  const linkClass = 'inline-flex min-h-11 items-center justify-center rounded-lg px-2 py-2 text-center font-semibold focus-visible:outline-2 focus-visible:outline-offset-2'

  return (
    <section aria-label={t.title} className={`space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm print:hidden ${className}`}>
      <h2 className="font-bold">{t.title}</h2>
      <p className="text-slate-700">{t.intro}</p>
      <img
        src={`${import.meta.env.BASE_URL}revolut-apc91-qr.png`}
        alt={t.qrAlt}
        width={296}
        height={296}
        className="mx-auto h-28 w-28 rounded-md"
      />
      <a href={DONATION_URL} target="_blank" rel="noopener noreferrer" className={`${linkClass} w-full bg-indigo-700 text-white hover:bg-indigo-800`}>
        {t.donate}
      </a>
      <p className="text-slate-700">{t.youtubeText}</p>
      <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className={`${linkClass} w-full border border-slate-300 bg-white hover:bg-slate-100`}>
        {t.youtube}
      </a>
    </section>
  )
}
