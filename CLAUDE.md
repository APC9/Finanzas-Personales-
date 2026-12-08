# Finanzas Personales · Impulso Club

Reglas del proyecto. Léelas antes de escribir código y respétalas en cada cambio.

## 1. Qué es este proyecto

Una web gratuita de Impulso Club que ayuda a personas **sin conocimientos técnicos** a descubrir cuánto pagan en suscripciones.
La persona sube el extracto de su banco (CSV, Excel o PDF, de cualquier banco), la herramienta detecta los cobros que se repiten y le muestra
una lista clara con el total al mes y al año, para que decida qué cancelar.

Además, la app hace de **panel de finanzas sencillo**: con el mismo archivo muestra ingresos y gastos medios al mes,
lo que queda, en qué se va el dinero por categoría, mes a mes y los próximos cobros. Todo en el navegador, igual que
las suscripciones.

Público: gente normal, sin perfil técnico, muchas veces desde el móvil. Tono Impulso Club: cercano, de "compañero de viaje", nunca de gurú.

## 2. Reglas de oro (no negociables)

1. **Los datos nunca salen del navegador.** Todo se procesa en el dispositivo de la persona. Prohibido enviar
   movimientos, importes, nombres de comercios o el archivo a cualquier servidor, API, IA externa o servicio de analítica.
2. **Sin backend y sin base de datos en el servidor.** La web es 100 % estática (HTML, CSS y JS). Se puede alojar en cualquier sitio.
3. **Sin registro ni cuentas.** Se abre y se usa.
4. **Sin cookies de seguimiento ni píxeles** en las páginas donde se cargan datos. Si hay analítica, que sea sin cookies,
   solo de visitas a la portada y nunca en la página de la herramienta.
5. **Sin dependencias de CDN en tiempo de ejecución.** Todas las librerías van empaquetadas en el build.
6. **Gratis de verdad:** nada de muros de pago ni datos que se piden a cambio del resultado. Un aviso opcional de
   "únete a Impulso Club" al final está permitido; un formulario obligatorio, no.
7. **Si dudas entre hacerlo potente o hacerlo simple, elige simple.**

## 3. Stack

- Vite + React + TypeScript (modo `strict`).
- Tailwind CSS para los estilos.
- `papaparse` para CSV, SheetJS para Excel y `pdfjs-dist` (pdf.js) para PDF, ejecutados en el navegador.
  SheetJS se instala como `@e965/xlsx` (réplica en npm de SheetJS 0.20.3, Apache 2.0), porque el paquete `xlsx`
  de npm se quedó en la 0.18.5, que tiene fallos de seguridad conocidos. Las librerías de Excel y PDF se cargan
  con `import()` solo cuando hacen falta.
- Almacenamiento local: `localStorage` para ajustes e IndexedDB (con `idb-keyval`) para los datos. Todo con try/catch,
  porque el almacenamiento puede fallar o venir vacío.
- Tests: Vitest para la lógica y Playwright para el flujo completo.
- Despliegue: build estático (`dist/`) servido con Cloudflare Pages.

No añadas librerías nuevas sin justificarlo en el PR. Cuantas menos, mejor.

## 4. Estructura

```
src/
  parsers/        # lectura de archivos y formatos de cada banco
  detection/      # agrupar comercios, detectar periodicidad y puntuar
  data/           # diccionario de servicios conocidos y guías de cancelación
  storage/        # guardar, exportar y borrar los datos locales
  components/     # UI reutilizable
  pages/          # Inicio, Subir, Resultados, Privacidad, Ayuda
  i18n/es.ts      # TODOS los textos visibles, en un único sitio
tests/fixtures/   # extractos de ejemplo ANONIMIZADOS
```

La lógica de `parsers/` y `detection/` son funciones puras, sin React, y con tests.

## 5. Importar extractos

- Formatos aceptados: `.csv`, `.xlsx`, `.xls` y `.pdf` (PDF con texto; los escaneados o fotos no se pueden leer
  y se avisa con un mensaje amable).
- **Cualquier banco.** La app adivina sola qué columna es la fecha, el concepto y el importe mirando el contenido
  (y la cabecera si la hay), en `parsers/detectColumns.ts`. Admite importe en una columna o en dos (cargo y abono),
  detecta y descarta la columna de saldo y funciona aunque el archivo no tenga cabecera.
- **Siempre se confirma.** Antes de seguir, la persona ve sus últimos gastos con las columnas elegidas y puede
  cambiarlas, indicar si los gastos vienen sin signo menos o si todo son gastos.
- Atajos para BBVA, CaixaBank, Santander, ING, Sabadell, Revolut y N26 en `parsers/banks/presets.ts`: si la
  cabecera coincide, aciertan a la primera. Cada uno tiene su extracto de prueba inventado en `tests/fixtures/`
  (se generan con `npm run fixtures`).
- **PDF:** se lee el texto con pdf.js, se agrupa en líneas por su posición y se buscan líneas con fecha al principio
  e importes al final (`parsers/pdfTable.ts`). Si el PDF no pone signo, se deduce de cómo cambia el saldo.
- Formato español: decimales con coma (`12,99`), miles con punto (`1.234,56`), fechas `dd/mm/aaaa` y codificación
  UTF-8 o Windows-1252 (hay que detectarla).
- Hay que ignorar las cabeceras y filas de resumen que meten los bancos antes y después de la tabla.
- Solo cuentan los cargos (importes negativos o la columna de cargo). Los ingresos se descartan.
- Archivo de hasta 10 MB y unos 24 meses de movimientos. Si es más grande, avisa con un mensaje amable.

## 6. Detectar suscripciones

1. **Normalizar el concepto:** quitar fechas, números de tarjeta, referencias, prefijos del banco ("COMPRA TARJ.",
   "RECIBO", "ADEUDO SEPA"…), mayúsculas y espacios de más. Ejemplo: `COMPRA TARJ. 4417 NETFLIX.COM 12/11` → `netflix`.
2. **Reconocer servicios conocidos** con el diccionario `data/merchants.ts` (Netflix, Spotify, Amazon Prime, Google One,
   Apple, Disney+, HBO Max, DAZN, Metricool, Canva, Adobe, ChatGPT, gimnasios, telefonía, seguros…): nombre bonito,
   categoría y enlace para cancelar.
3. **Agrupar** los cargos por comercio normalizado.
4. **Calcular la periodicidad** a partir de los días entre cobros:
   - semanal: 6–8 días
   - mensual: 27–33 días
   - trimestral: 85–95 días
   - anual: 355–375 días
5. **Tolerar cambios de importe** de hasta ±15 %, porque los precios suben. Se muestra el último importe.
6. **Puntuar la confianza** (alta, media o baja) según el número de repeticiones, la regularidad y si es un servicio conocido.
   - Mensual: 2 cobros como mínimo para "media" y 3 o más para "alta".
   - Anual: 1 cobro de un servicio conocido ya cuenta como "baja", y 2 como "alta".
7. **Nada es definitivo:** la persona puede confirmar, descartar, editar o añadir suscripciones a mano.
8. **Totales:** gasto al mes, gasto al año y "si cancelas lo que marcaste, ahorras X € al año".

Cada regla de detección tiene sus tests. Los falsos positivos (supermercado, gasolina, Bizum) son peores que los falsos negativos.

## 7. Experiencia para personas sin conocimientos técnicos

- **Diseño de panel minimalista:** tarjetas blancas con borde fino, celdas con una cifra grande y su etiqueta, botones
  grandes con texto (los iconos siempre acompañan a un texto). Menú inferior de 4 pestañas en el móvil (Panel,
  Suscripciones, Gastos, Más) y menú lateral fijo en el ordenador. Gráficos con CSS, sin librerías.
- **Panel de gestión tipo presupuesto mensual:** resumen, disponible, días restantes, flujo de dinero, previsto vs real,
  reparto por categorías, consejos, ingresos, ahorro, recibos pagados, gastos por categoría y deudas. Lo que escribe la
  persona (previstos, ahorro, deudas, notas) se guarda solo en su dispositivo (IndexedDB, clave `presupuesto`). Todas
  las cifras las calcula el código (`src/budget/report.ts`), nunca la IA.
- **Todo editable:** la persona puede cambiar categoría o importe de un movimiento, marcarlo como "no contar", no
  contar una categoría entera (p. ej. Bizum de un familiar), añadir ingresos o gastos en efectivo y un ahorro mensual.
  Se guarda como capa aparte (`src/budget/ledger.ts` y `edit.ts`); el extracto original no se toca.
- **Cada mes es independiente:** previstos, ingresos previstos, ahorro, deudas, notas y categorías excluidas se guardan
  por mes (`months[aaaa-mm]`), con un botón para copiar el mes anterior. "Gastos por categoría" solo muestra categorías
  con presupuesto (nunca suscripciones); el resto va a "Gastos no previstos", uno a uno, con su total.
- **Subir más archivos sin duplicar:** por defecto se actualiza (`src/review/merge.ts`): en el periodo del archivo
  nuevo manda el archivo; fuera se conserva lo que había; se mantiene lo revisado de cada suscripción. Opción
  "Empezar de cero". Tras subir, aviso con nuevos/repetidos/quitados y comprobación del saldo.
- **Saldo actual y saldo esperado:** el saldo actual lo escribe la persona (con su fecha) y se le suman los movimientos
  posteriores; nunca se da por recibido un dinero que no ha llegado. El saldo esperado a fin de mes suma ingresos por recibir
  y resta recibos, deudas y presupuestos pendientes (`src/budget/expected.ts`). "Total ahorrado" editable con ingresos/retiradas.
- **Recomendar al menos 3 meses de movimientos** (mejor 12): consejo al subir y aviso si el archivo cubre menos.
- **Colores:** cada tarjeta lleva un color distinto (`src/components/colors.ts`). **Tema oscuro opcional** con un botón
  en la cabecera; se guarda en `localStorage` (`tema`). Comprueba el contraste en los dos temas.
- **Tres pasos y nada más:** 1) descarga tu extracto, 2) súbelo aquí, 3) revisa tus suscripciones.
- **Pantalla de confirmación** tras subir el archivo: "Comprueba que lo hemos entendido bien", con los últimos
  gastos de ejemplo y las columnas que se pueden cambiar.
- **Guía por banco** con capturas o un vídeo corto: "Cómo descargar el extracto en BBVA", etc.
- **Lenguaje sencillo:** nada de "CSV", "parsear" ni "periodicidad" en la interfaz. Di "archivo del banco" y "cada mes".
- **Diseño mobile-first**, botones grandes (al menos 44 px) y texto base de 16 px o más.
- **Accesibilidad WCAG 2.1 AA:** buen contraste, navegable con teclado, etiquetas en los formularios y textos alternativos.
- **Mensaje de privacidad visible** junto al botón de subir: "Tu archivo no sale de tu móvil u ordenador. No lo vemos ni lo guardamos."
- **Errores con solución,** nunca técnicos: "No hemos reconocido este archivo. ¿Lo descargaste en formato Excel o CSV? Mira cómo hacerlo."
- **Siempre visibles:** un botón "Borrar todos mis datos" y otro "Descargar mi lista" (CSV y PDF).
- **Todos los textos en `i18n/es.ts`.** Nada de textos escritos directamente en los componentes.

## 8. Alcance

**MVP (versión 1):** panel de finanzas (ingresos, gastos, ahorro, categorías, mes a mes, próximos cobros), lista de
gastos con buscador y filtros, subir el extracto (CSV, Excel o PDF de cualquier banco, con confirmación de columnas), detectar, revisar y editar la lista, ver los totales, guías de cancelación de los
20 servicios más comunes, exportar y borrar.

**Más adelante (no empezar sin decidirlo):** recordatorios de próximos cobros en el
calendario (.ics), comparar varios meses, instalarla como app (PWA), más bancos e importar desde Wallos.

**Fuera de alcance:** conectarse al banco por API u open banking, cuentas de usuario y cancelar
suscripciones en nombre de la persona.

## 9. Legal y textos obligatorios

- Página de **Privacidad** explicando en lenguaje claro que los datos se procesan solo en el dispositivo.
- **Aviso:** "Herramienta orientativa. No es asesoramiento financiero. Revisa siempre tus cargos con tu banco."
- Los nombres y logos de servicios solo se usan para identificarlos, sin dar a entender que hay colaboración con ellos.
- **Logos:** cada suscripción es una tarjeta en cuadrícula con sus iniciales; la persona puede subir el logo que quiera
  (se reduce a 128 px y se guarda solo en su dispositivo, por servicio). Nunca se piden logos a servicios externos
  (Clearbit, favicons de Google…), porque eso enviaría fuera los nombres de sus suscripciones.
- Licencia del código: MIT. Consulta `LICENSE` y la sección de licencia y marca del README.

## 10. Calidad: cuándo algo está terminado

- `npm run lint`, `npm run typecheck` y `npm test` pasan sin errores.
- La lógica nueva de parsers o detección tiene tests con fixtures anonimizados.
- Probado en móvil (375 px) y escritorio.
- Pestaña Network revisada: **ninguna petición contiene datos del usuario.**
- Lighthouse: Accesibilidad ≥ 95 y Rendimiento ≥ 90.
- Nunca subas al repositorio extractos reales, ni siquiera los míos. Solo datos inventados o anonimizados.

## 11. Cómo trabajar en este repo

- Commits pequeños y descriptivos, en español.
- Antes de un cambio grande, propón el plan y espera confirmación.
- Si una regla de este archivo choca con lo que se pide, avisa antes de saltártela.
