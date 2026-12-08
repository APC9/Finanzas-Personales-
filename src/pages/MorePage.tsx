import { es } from '../i18n/es'
import { href } from '../router'
import { Card } from '../components/Card'
import { Icon, type IconName } from '../components/Icon'
import { DataActions } from '../components/DataActions'

interface Props {
  hasData: boolean
  onDownloadCsv: () => void
  onDownloadPdf: () => void
  onDeleteAll: () => Promise<void>
}

function Row({ to, icon, label }: { to: Parameters<typeof href>[0]; icon: IconName; label: string }) {
  return (
    <a href={href(to)} className="flex min-h-12 items-center justify-between gap-3 px-1 py-2 hover:text-indigo-700">
      <span className="flex items-center gap-3 font-medium"><Icon name={icon} />{label}</span>
      <Icon name="arrow" className="h-4 w-4 text-slate-400" />
    </a>
  )
}

export function MorePage(props: Props) {
  const t = es.more
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold sm:text-3xl">{t.title}</h1>
      <Card title={t.dataTitle}>
        <p className="-mt-2 mb-3 text-sm text-slate-600">{t.dataHint}</p>
        <DataActions {...props} />
      </Card>
      <Card title={t.infoTitle}>
        <div className="divide-y divide-slate-100">
          <Row to="/subir" icon="upload" label={es.nav.upload} />
          <Row to="/ayuda" icon="help" label={es.nav.help} />
          <Row to="/privacidad" icon="lock" label={es.nav.privacy} />
        </div>
      </Card>
    </div>
  )
}
