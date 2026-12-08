# Finanzas Personales

Aplicación web gratuita de Impulso Club para organizar un presupuesto mensual, revisar gastos y detectar suscripciones a partir de extractos CSV, Excel o PDF con texto.

- Compara ingresos y gastos previstos con los registrados.
- Revisa cobros recurrentes y controla deudas y ahorro.
- Importa extractos y guarda los datos en tu navegador. Puedes usar la aplicación sin cuenta.

La aplicación se publica como una web estática. Los extractos se procesan en el dispositivo y se guardan en IndexedDB. El análisis de los extractos usa reglas locales.

## Empezar

Usa Node.js 24 LTS y npm. Desde la carpeta del proyecto:

```bash
npm ci
npm run dev
```

Abre la URL que muestra Vite. Prueba la importación con los extractos ficticios de `tests/fixtures/`. Para generar la versión estática ejecuta `npm run build`. El resultado queda en `dist/`.

## Comandos

| Comando | Para qué |
| --- | --- |
| `npm run dev` | Web en modo desarrollo |
| `npm test` | Tests de la lógica (Vitest) |
| `npm run typecheck` | Comprobar tipos de TypeScript |
| `npm run lint` | Revisar el código |
| `npm run build` | Generar la web estática en `dist/` |
| `npm run test:e2e` | Pruebas en el navegador (Playwright). La primera vez: `npx playwright install chromium` |
| `npm run fixtures` | Volver a generar los extractos de prueba inventados |

Para contribuir, abre un issue o un pull request. Adjunta ejemplos ficticios si estás reportando un problema de importación. Las reglas del proyecto están en [CLAUDE.md](CLAUDE.md).

## Desplegar en Cloudflare Pages

En Cloudflare, crea un proyecto **Pages** con integración de Git e importa el repositorio de GitHub. Configura la rama donde publiques el código, por ejemplo `main`.

| Ajuste | Valor |
| --- | --- |
| Directorio raíz | Raíz del repositorio |
| Comando de compilación | `npm run build` |
| Directorio de salida | `dist` |
| Node.js | 24, indicado en `.node-version` |

Si prefieres publicar sin conectar GitHub, crea un proyecto de **carga directa**, ejecuta `npm ci` y `npm run build` en local y sube la carpeta `dist`. Cloudflare asignará una URL `pages.dev`.

## Licencia y marca

El código y la documentación original se distribuyen bajo la [licencia MIT](LICENSE). Puedes reutilizarlos, modificarlos y redistribuirlos conservando el aviso de copyright y la licencia en las copias.

La licencia del código no concede derechos sobre el nombre ni los logotipos de Impulso Club. Si publicas tu propia versión, usa tu identidad y retira o sustituye el QR y los enlaces de apoyo del proyecto original. Las dependencias y los modelos se rigen por sus propias licencias.
