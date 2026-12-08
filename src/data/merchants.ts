export type CategoryId =
  | 'streaming'
  | 'musica'
  | 'software'
  | 'nube'
  | 'ia'
  | 'juegos'
  | 'lectura'
  | 'telefonia'
  | 'suministros'
  | 'seguros'
  | 'gimnasio'
  | 'comisiones'
  | 'otros'

export interface Merchant {
  id: string
  /** Nombre bonito para la persona. Si es `null`, se usa el del concepto (p. ej. "Gimnasio Barrio Fit"). */
  name: string | null
  category: CategoryId
  /** Palabras ya normalizadas (minúsculas, sin tildes) que identifican al comercio. */
  match: string[]
}

/**
 * Servicios de suscripción conocidos. Los nombres solo se usan para identificarlos,
 * sin dar a entender que hay colaboración con ellos.
 */
export const MERCHANTS: Merchant[] = [
  // Vídeo
  { id: 'netflix', name: 'Netflix', category: 'streaming', match: ['netflix', 'nflx'] },
  { id: 'amazon-prime', name: 'Amazon Prime', category: 'streaming', match: ['amazon prime', 'prime video', 'amzn prime', 'amznprime', 'primevideo'] },
  { id: 'disney-plus', name: 'Disney+', category: 'streaming', match: ['disney plus', 'disneyplus', 'disney'] },
  { id: 'hbo-max', name: 'HBO Max', category: 'streaming', match: ['hbo max', 'hbomax', 'hbo'] },
  { id: 'movistar-plus', name: 'Movistar Plus+', category: 'streaming', match: ['movistar plus', 'movistarplus'] },
  { id: 'dazn', name: 'DAZN', category: 'streaming', match: ['dazn'] },
  { id: 'filmin', name: 'Filmin', category: 'streaming', match: ['filmin'] },
  { id: 'skyshowtime', name: 'SkyShowtime', category: 'streaming', match: ['skyshowtime'] },
  { id: 'atresplayer', name: 'Atresplayer', category: 'streaming', match: ['atresplayer'] },
  { id: 'apple-tv', name: 'Apple TV+', category: 'streaming', match: ['apple tv'] },
  { id: 'crunchyroll', name: 'Crunchyroll', category: 'streaming', match: ['crunchyroll'] },
  { id: 'youtube-premium', name: 'YouTube Premium', category: 'streaming', match: ['youtube premium', 'youtubepremium', 'google youtube', 'youtube'] },
  { id: 'twitch', name: 'Twitch', category: 'streaming', match: ['twitch'] },
  // Música y audio
  { id: 'spotify', name: 'Spotify', category: 'musica', match: ['spotify'] },
  { id: 'apple-music', name: 'Apple Music', category: 'musica', match: ['apple music'] },
  { id: 'deezer', name: 'Deezer', category: 'musica', match: ['deezer'] },
  { id: 'tidal', name: 'Tidal', category: 'musica', match: ['tidal'] },
  { id: 'audible', name: 'Audible', category: 'lectura', match: ['audible'] },
  { id: 'storytel', name: 'Storytel', category: 'lectura', match: ['storytel'] },
  { id: 'kindle-unlimited', name: 'Kindle Unlimited', category: 'lectura', match: ['kindle unlimited', 'kindle'] },
  // Nube y software
  { id: 'apple', name: 'Apple (iCloud y suscripciones)', category: 'nube', match: ['apple bill', 'icloud', 'itunes', 'apple'] },
  { id: 'google-one', name: 'Google One', category: 'nube', match: ['google one', 'google storage', 'googleone'] },
  { id: 'dropbox', name: 'Dropbox', category: 'nube', match: ['dropbox'] },
  { id: 'microsoft-365', name: 'Microsoft 365', category: 'software', match: ['microsoft 365', 'office 365', 'microsoft office', 'msft', 'microsoft'] },
  { id: 'adobe', name: 'Adobe', category: 'software', match: ['adobe'] },
  { id: 'canva', name: 'Canva', category: 'software', match: ['canva'] },
  { id: 'metricool', name: 'Metricool', category: 'software', match: ['metricool'] },
  { id: 'notion', name: 'Notion', category: 'software', match: ['notion'] },
  { id: 'nordvpn', name: 'NordVPN', category: 'software', match: ['nordvpn', 'nord vpn'] },
  { id: 'surfshark', name: 'Surfshark', category: 'software', match: ['surfshark'] },
  { id: 'expressvpn', name: 'ExpressVPN', category: 'software', match: ['expressvpn'] },
  { id: 'linkedin', name: 'LinkedIn Premium', category: 'software', match: ['linkedin'] },
  { id: 'duolingo', name: 'Duolingo', category: 'software', match: ['duolingo'] },
  { id: 'chatgpt', name: 'ChatGPT', category: 'ia', match: ['chatgpt', 'openai'] },
  { id: 'claude', name: 'Claude', category: 'ia', match: ['claude ai', 'anthropic', 'claude'] },
  { id: 'patreon', name: 'Patreon', category: 'otros', match: ['patreon'] },
  { id: 'tinder', name: 'Tinder', category: 'otros', match: ['tinder'] },
  { id: 'glovo-prime', name: 'Glovo Prime', category: 'otros', match: ['glovo prime'] },
  { id: 'uber-one', name: 'Uber One', category: 'otros', match: ['uber one'] },
  // Juegos
  { id: 'xbox', name: 'Xbox Game Pass', category: 'juegos', match: ['xbox game pass', 'xbox'] },
  { id: 'playstation', name: 'PlayStation Plus', category: 'juegos', match: ['playstation', 'sony interactive', 'psn'] },
  { id: 'nintendo', name: 'Nintendo Switch Online', category: 'juegos', match: ['nintendo'] },
  // Telefonía e internet
  { id: 'movistar', name: 'Movistar', category: 'telefonia', match: ['movistar', 'telefonica'] },
  { id: 'vodafone', name: 'Vodafone', category: 'telefonia', match: ['vodafone'] },
  { id: 'orange', name: 'Orange', category: 'telefonia', match: ['orange'] },
  { id: 'digi', name: 'Digi', category: 'telefonia', match: ['digi mobil', 'digi spain', 'digi'] },
  { id: 'lowi', name: 'Lowi', category: 'telefonia', match: ['lowi'] },
  { id: 'o2', name: 'O2', category: 'telefonia', match: ['o2'] },
  { id: 'yoigo', name: 'Yoigo', category: 'telefonia', match: ['yoigo'] },
  { id: 'masmovil', name: 'MásMóvil', category: 'telefonia', match: ['masmovil', 'mas movil'] },
  { id: 'pepephone', name: 'Pepephone', category: 'telefonia', match: ['pepephone'] },
  { id: 'simyo', name: 'Simyo', category: 'telefonia', match: ['simyo'] },
  { id: 'jazztel', name: 'Jazztel', category: 'telefonia', match: ['jazztel'] },
  { id: 'finetwork', name: 'Finetwork', category: 'telefonia', match: ['finetwork'] },
  { id: 'telefonia', name: null, category: 'telefonia', match: ['telefonia', 'fibra', 'telecom'] },
  // Suministros
  { id: 'iberdrola', name: 'Iberdrola', category: 'suministros', match: ['iberdrola'] },
  { id: 'endesa', name: 'Endesa', category: 'suministros', match: ['endesa'] },
  { id: 'naturgy', name: 'Naturgy', category: 'suministros', match: ['naturgy'] },
  { id: 'holaluz', name: 'Holaluz', category: 'suministros', match: ['holaluz'] },
  { id: 'totalenergies', name: 'TotalEnergies', category: 'suministros', match: ['totalenergies'] },
  { id: 'repsol-luz', name: 'Repsol Luz y Gas', category: 'suministros', match: ['repsol luz', 'repsol electricidad'] },
  { id: 'suministros', name: null, category: 'suministros', match: ['aguas', 'canal de isabel', 'electricidad', 'energia'] },
  // Seguros
  { id: 'mapfre', name: 'Mapfre', category: 'seguros', match: ['mapfre'] },
  { id: 'axa', name: 'AXA', category: 'seguros', match: ['axa'] },
  { id: 'allianz', name: 'Allianz', category: 'seguros', match: ['allianz'] },
  { id: 'linea-directa', name: 'Línea Directa', category: 'seguros', match: ['linea directa'] },
  { id: 'mutua-madrilena', name: 'Mutua Madrileña', category: 'seguros', match: ['mutua madrilena'] },
  { id: 'sanitas', name: 'Sanitas', category: 'seguros', match: ['sanitas'] },
  { id: 'adeslas', name: 'Adeslas', category: 'seguros', match: ['adeslas'] },
  { id: 'dkv', name: 'DKV', category: 'seguros', match: ['dkv'] },
  { id: 'generali', name: 'Generali', category: 'seguros', match: ['generali'] },
  { id: 'zurich', name: 'Zurich', category: 'seguros', match: ['zurich'] },
  { id: 'seguros', name: null, category: 'seguros', match: ['seguro', 'seguros', 'aseguradora'] },
  // Gimnasios
  { id: 'basic-fit', name: 'Basic-Fit', category: 'gimnasio', match: ['basic fit', 'basicfit'] },
  { id: 'mcfit', name: 'McFit', category: 'gimnasio', match: ['mcfit'] },
  { id: 'altafit', name: 'Altafit', category: 'gimnasio', match: ['altafit'] },
  { id: 'viding', name: 'Viding', category: 'gimnasio', match: ['viding'] },
  { id: 'synergym', name: 'Synergym', category: 'gimnasio', match: ['synergym'] },
  { id: 'go-fit', name: 'GO fit', category: 'gimnasio', match: ['go fit', 'gofit'] },
  { id: 'anytime-fitness', name: 'Anytime Fitness', category: 'gimnasio', match: ['anytime fitness'] },
  { id: 'gimnasio', name: null, category: 'gimnasio', match: ['gimnasio', 'gym', 'fitness', 'crossfit', 'pilates', 'yoga'] },
  // Comisiones del banco
  { id: 'comisiones', name: null, category: 'comisiones', match: ['comision mantenimiento', 'comision de mantenimiento', 'cuota tarjeta', 'cuota anual tarjeta', 'comision administracion'] },
]

/**
 * Comercios que casi nunca son suscripciones aunque se repitan (supermercado, gasolina, Bizum…).
 * Se descartan para evitar falsos positivos.
 */
export const NOT_SUBSCRIPTIONS: string[] = [
  'mercadona', 'carrefour', 'lidl', 'aldi', 'dia', 'eroski', 'alcampo', 'consum', 'hipercor', 'caprabo', 'bonarea',
  'ahorramas', 'gadis', 'froiz', 'condis', 'bm supermercados', 'supermercado', 'supermercados', 'supermarket', 'hiper',
  'gasolinera', 'repsol', 'cepsa', 'moeve', 'galp', 'bp', 'shell', 'petronor', 'ballenoil', 'plenoil', 'estacion de servicio', 'carburantes',
  'bizum', 'cajero', 'reintegro', 'retirada', 'transferencia', 'traspaso', 'devolucion', 'ingreso', 'nomina',
  'farmacia', 'restaurante', 'bar', 'cafeteria', 'panaderia', 'mcdonalds', 'burger king', 'telepizza', 'glovo', 'just eat', 'uber eats',
  'peaje', 'parking', 'aparcamiento', 'renfe', 'metro', 'taxi', 'cabify', 'uber', 'bolt',
  'loteria', 'apuesta',
]
