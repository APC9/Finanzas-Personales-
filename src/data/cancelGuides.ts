/**
 * Guías de cancelación de los 20 servicios más comunes.
 * Los enlaces llevan a la página oficial de cada servicio; revísalos antes de publicar,
 * porque las webs cambian. Los nombres solo se usan para identificar el servicio.
 */
export interface CancelGuide {
  merchantId: string
  url: string
  steps: string[]
}

export const CANCEL_GUIDES: CancelGuide[] = [
  { merchantId: 'netflix', url: 'https://www.netflix.com/cancelplan', steps: ['Entra en tu cuenta de Netflix.', 'Pulsa "Cancelar suscripción".', 'Confirma. Podrás verlo hasta el final del periodo pagado.'] },
  { merchantId: 'spotify', url: 'https://www.spotify.com/es/account/subscription/', steps: ['Entra en tu cuenta en la web de Spotify.', 'Ve a "Gestionar tu plan".', 'Pulsa "Cancelar Premium".'] },
  { merchantId: 'amazon-prime', url: 'https://www.amazon.es/mc', steps: ['Entra en "Gestionar mi suscripción a Prime".', 'Pulsa "Cancelar suscripción".', 'Sigue los pasos hasta confirmar.'] },
  { merchantId: 'disney-plus', url: 'https://www.disneyplus.com/account', steps: ['Entra en tu cuenta de Disney+ desde la web.', 'Elige tu suscripción.', 'Pulsa "Cancelar suscripción".'] },
  { merchantId: 'hbo-max', url: 'https://www.hbomax.com', steps: ['Entra en tu cuenta desde la web.', 'Ve a "Suscripción".', 'Pulsa "Cancelar suscripción".'] },
  { merchantId: 'youtube-premium', url: 'https://www.youtube.com/paid_memberships', steps: ['Abre "Compras y suscripciones" en YouTube.', 'Elige YouTube Premium.', 'Pulsa "Desactivar" o "Cancelar suscripción".'] },
  { merchantId: 'apple', url: 'https://support.apple.com/es-es/118428', steps: ['En el iPhone, abre Ajustes y toca tu nombre.', 'Toca "Suscripciones".', 'Elige la suscripción y toca "Cancelar suscripción".'] },
  { merchantId: 'google-one', url: 'https://one.google.com/settings', steps: ['Entra en los ajustes de Google One.', 'Pulsa "Cancelar suscripción".', 'Confirma.'] },
  { merchantId: 'dazn', url: 'https://www.dazn.com/es-ES/myaccount', steps: ['Entra en "Mi cuenta" en la web de DAZN.', 'Ve a tu suscripción.', 'Pulsa "Cancelar suscripción".'] },
  { merchantId: 'movistar-plus', url: 'https://www.movistar.es', steps: ['Entra en Mi Movistar o llama al servicio de atención al cliente.', 'Pide la baja de Movistar Plus+.', 'Guarda el número o la confirmación de la baja.'] },
  { merchantId: 'microsoft-365', url: 'https://account.microsoft.com/services', steps: ['Entra en "Servicios y suscripciones" de tu cuenta Microsoft.', 'Elige Microsoft 365.', 'Pulsa "Cancelar suscripción".'] },
  { merchantId: 'adobe', url: 'https://account.adobe.com/plans', steps: ['Entra en tu cuenta de Adobe.', 'Ve a "Planes".', 'Pulsa "Gestionar plan" y luego "Cancelar plan". Ojo: algunos planes anuales tienen penalización.'] },
  { merchantId: 'canva', url: 'https://www.canva.com/settings/billing-and-plans', steps: ['Entra en "Facturación y planes" de Canva.', 'Elige tu plan.', 'Pulsa "Cancelar suscripción".'] },
  { merchantId: 'chatgpt', url: 'https://chatgpt.com', steps: ['Entra en ChatGPT y abre "Configuración".', 'Ve a "Cuenta" o "Suscripción".', 'Pulsa "Cancelar plan".'] },
  { merchantId: 'xbox', url: 'https://account.microsoft.com/services', steps: ['Entra en "Servicios y suscripciones" de tu cuenta Microsoft.', 'Elige Xbox Game Pass.', 'Pulsa "Cancelar suscripción".'] },
  { merchantId: 'playstation', url: 'https://www.playstation.com/es-es/support/subscriptions/', steps: ['En la consola o en la web, entra en "Gestión de cuenta".', 'Ve a "Suscripciones".', 'Elige PlayStation Plus y desactiva la renovación automática.'] },
  { merchantId: 'audible', url: 'https://www.audible.es', steps: ['Entra en Audible desde el navegador (no desde la app).', 'Ve a "Detalles de la cuenta".', 'Pulsa "Cancelar suscripción".'] },
  { merchantId: 'filmin', url: 'https://www.filmin.es', steps: ['Entra en tu cuenta de Filmin.', 'Ve a "Mi suscripción".', 'Pulsa "Cancelar suscripción".'] },
  { merchantId: 'deezer', url: 'https://www.deezer.com', steps: ['Entra en Deezer desde la web.', 'Ve a "Gestionar mi suscripción".', 'Pulsa "Cancelar suscripción".'] },
  { merchantId: 'metricool', url: 'https://app.metricool.com', steps: ['Entra en Metricool.', 'Ve a "Facturación" o "Plan".', 'Pulsa "Cancelar suscripción".'] },
]

export function cancelGuideFor(merchantId: string | undefined): CancelGuide | undefined {
  return merchantId ? CANCEL_GUIDES.find((g) => g.merchantId === merchantId) : undefined
}
