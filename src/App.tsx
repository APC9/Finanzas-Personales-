import { useEffect, useState } from 'react'
import { es } from './i18n/es'
import { useRoute, href, navigate, type Route } from './router'
import { categoryLabel, type ReviewItem, type ReviewSession } from './review/review'
import { saveSession, loadSession, clearAllData } from './storage/local'
import { toCsv, downloadText } from './storage/export'
import { loadLogos, saveLogos, logoKey, type LogoMap } from './storage/logos'
import { DashboardPage } from './pages/DashboardPage'
import { UploadFlow } from './pages/UploadFlow'
import { ResultsPage } from './pages/ResultsPage'
import { ExpensesPage } from './pages/ExpensesPage'
import { MorePage } from './pages/MorePage'
import { HelpPage } from './pages/HelpPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { DataActions } from './components/DataActions'
import { ActionSheet } from './components/ActionSheet'
import { SupportCard } from './components/SupportCard'
import { Icon, type IconName } from './components/Icon'
import { adoptLegacy, loadBudget, saveBudget, EMPTY_BUDGET, type BudgetSettings } from './budget/settings'
import { availableMonths } from './budget/report'
import { useTheme } from './theme'

const NAV: { route: Route; label: string; icon: IconName }[] = [
  { route: '/', label: es.nav.home, icon: 'panel' },
  { route: '/suscripciones', label: es.nav.subscriptions, icon: 'subs' },
  { route: '/gastos', label: es.nav.expenses, icon: 'expenses' },
  { route: '/mas', label: es.nav.more, icon: 'more' },
]

export default function App() {
  const route = useRoute()
  const [session, setSession] = useState<ReviewSession | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [sheet, setSheet] = useState<'datos' | null>(null)
  const [logos, setLogos] = useState<LogoMap>({})
  const [budget, setBudgetState] = useState<BudgetSettings>(EMPTY_BUDGET)
  const [theme, toggleTheme] = useTheme()

  useEffect(() => {
    let alive = true
    Promise.all([loadSession(), loadBudget()]).then(([s, b]) => {
      if (!alive) return
      if (s) setSession(s)
      // Presupuesto de la versión sin meses: se queda en el último mes del extracto.
      const latest = s?.transactions?.length ? availableMonths(s.transactions)[0] : undefined
      if (b.legacy && latest) {
        const migrated = adoptLegacy(b, latest)
        setBudgetState(migrated)
        void saveBudget(migrated)
      } else setBudgetState(b)
    })
    loadLogos().then((l) => {
      if (alive) setLogos(l)
    })
    return () => {
      alive = false
    }
  }, [])

  const persist = async (next: ReviewSession) => {
    setSession(next)
    setSaveFailed(!(await saveSession(next)))
  }

  const changeItems = (items: ReviewItem[]) => {
    if (session) void persist({ ...session, items })
  }

  const downloadCsv = () => {
    if (!session) return
    const csv = toCsv(session.items, {
      headers: [...es.csv.headers],
      periodicity: es.periodicity,
      status: es.status,
      yes: es.csv.yes,
      no: es.csv.no,
      category: (i) => categoryLabel(i, es.categories),
    })
    downloadText(es.csv.filename, csv, 'text/csv;charset=utf-8')
  }

  const downloadPdf = () => {
    setSheet(null)
    if (route !== '/suscripciones') navigate('/suscripciones')
    setTimeout(() => window.print(), 300)
  }

  const deleteAll = async () => {
    await clearAllData()
    setSession(null)
    setLogos({})
    setBudgetState(EMPTY_BUDGET)
  }

  const changeBudget = (b: BudgetSettings) => {
    setBudgetState(b)
    void saveBudget(b)
  }

  const changeLogo = (item: ReviewItem, logo: string | null) => {
    const next = { ...logos }
    if (logo) next[logoKey(item)] = logo
    else delete next[logoKey(item)]
    setLogos(next)
    void saveLogos(next)
  }

  const dataProps = { hasData: Boolean(session), onDownloadCsv: downloadCsv, onDownloadPdf: downloadPdf, onDeleteAll: deleteAll }
  const isActive = (r: Route) => route === r || (r === '/mas' && (route === '/ayuda' || route === '/privacidad'))

  return (
    <div className="min-h-screen md:flex">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-xl focus:bg-white focus:p-3">{es.app.skipToContent}</a>

      {/* Menú lateral (ordenador) */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 overflow-y-auto border-r border-slate-200 bg-white md:flex md:flex-col print:hidden">
        <a href={href('/')} className="flex items-center gap-3 px-4 py-5">
          <img src={`${import.meta.env.BASE_URL}logo-impulso.png`} alt="" width={48} height={48} className="logo-claro h-12 w-12 shrink-0 rounded-full" />
          <span>
            <span className="block text-xs font-semibold uppercase tracking-wider text-indigo-700">{es.app.brand}</span>
            <span className="block font-bold leading-tight">{es.app.title}</span>
          </span>
        </a>
        <nav aria-label={es.nav.menu} className="flex-1 px-3">
          <ul className="space-y-1">
            {NAV.map((n) => (
              <li key={n.route}>
                <a
                  href={href(n.route)}
                  aria-current={isActive(n.route) ? 'page' : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium ${isActive(n.route) ? 'bg-indigo-50 text-indigo-800' : 'text-slate-700 hover:bg-slate-100'}`}
                >
                  <Icon name={n.icon} />
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
          <a href={href('/subir')} className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-3 font-semibold text-white hover:bg-indigo-800">
            <Icon name="upload" />
            {es.nav.upload}
          </a>
        </nav>
        <SupportCard className="mx-3 mt-4" />
        <p className="px-5 py-4 text-xs text-slate-500">{es.app.disclaimer}</p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Cabecera: siempre con "Descargar mi lista" y "Borrar todos mis datos" a mano */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur md:justify-end print:hidden">
          <a href={href('/')} className="flex min-w-0 items-center gap-2 md:hidden">
            <img src={`${import.meta.env.BASE_URL}logo-impulso.png`} alt="" width={36} height={36} className="logo-claro h-9 w-9 shrink-0 rounded-full" />
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-indigo-700">{es.app.brand}</span>
              <span className="block truncate text-sm font-bold leading-tight">{es.app.title}</span>
            </span>
          </a>
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={toggleTheme} aria-pressed={theme === 'oscuro'} className="flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-slate-700 hover:bg-slate-100" title={theme === 'oscuro' ? es.theme.light : es.theme.dark}>
              <span aria-hidden="true" className="text-lg leading-none">{theme === 'oscuro' ? '☀' : '☾'}</span>
              <span className="hidden lg:inline">{theme === 'oscuro' ? es.theme.light : es.theme.dark}</span>
              <span className="sr-only lg:hidden">{es.theme.dark}</span>
            </button>
            {session && (
              <button type="button" onClick={() => setSheet('datos')} className="flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                <Icon name="download" />
                <span className="hidden sm:inline">{es.nav.download}</span>
                <span className="sm:hidden" aria-hidden="true">{es.nav.downloadShort}</span>
                <span className="sr-only sm:hidden">{es.nav.download}</span>
              </button>
            )}
            <button type="button" onClick={() => setSheet('datos')} className="flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">
              <Icon name="trash" />
              <span className="hidden sm:inline">{es.nav.deleteAll}</span>
              <span className="sm:hidden" aria-hidden="true">{es.nav.deleteShort}</span>
              <span className="sr-only sm:hidden">{es.nav.deleteAll}</span>
            </button>
          </div>
        </header>

        <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-[1800px] flex-1 px-3 pb-28 pt-4 focus:outline-none sm:px-4 md:px-6 md:pb-10">
          {route === '/' && <DashboardPage session={session} logos={logos} budget={budget} onBudget={changeBudget} />}
          {route === '/subir' && (
            <div className="mx-auto max-w-2xl">
              <UploadFlow
                previous={session}
                onDone={async (s) => {
                  await persist(s)
                  navigate('/')
                }}
              />
            </div>
          )}
          {route === '/suscripciones' && (
            <div>
              <ResultsPage session={session} onChange={changeItems} saveFailed={saveFailed} logos={logos} onLogo={changeLogo} />
            </div>
          )}
          {route === '/gastos' && <ExpensesPage session={session} budget={budget} onBudget={changeBudget} />}
          {route === '/mas' && (
            <div className="mx-auto max-w-2xl">
              <MorePage {...dataProps} />
            </div>
          )}
          {route === '/ayuda' && <div className="mx-auto max-w-2xl"><HelpPage /></div>}
          {route === '/privacidad' && <div className="mx-auto max-w-2xl"><PrivacyPage /></div>}
          <SupportCard className="mt-8 md:hidden" />
          <p className="mt-4 text-sm text-slate-500 md:hidden">{es.app.disclaimer}</p>
        </main>
      </div>

      {/* Menú inferior (móvil) */}
      <nav aria-label={es.nav.menu} className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
        <ul className="grid grid-cols-4">
          {NAV.map((n) => (
            <li key={n.route}>
              <a
                href={href(n.route)}
                aria-current={isActive(n.route) ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${isActive(n.route) ? 'text-indigo-700' : 'text-slate-600'}`}
              >
                <Icon name={n.icon} className="h-6 w-6" />
                {n.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <ActionSheet open={sheet === 'datos'} title={es.more.dataTitle} onClose={() => setSheet(null)} closeLabel={es.item.close}>
        <p className="text-sm text-slate-600">{es.more.dataHint}</p>
        <DataActions {...dataProps} />
      </ActionSheet>
    </div>
  )
}
