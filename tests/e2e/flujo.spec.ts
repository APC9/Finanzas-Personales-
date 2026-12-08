import { test, expect } from '@playwright/test'
import { join } from 'node:path'

const fixture = (name: string) => join(import.meta.dirname, '..', 'fixtures', name)

test.beforeEach(async ({ page }) => {
  // Ninguna petición puede salir de nuestro dominio.
  page.on('request', (req) => {
    const url = new URL(req.url())
    if (url.protocol === 'blob:' || url.protocol === 'data:') return // datos locales del navegador
    expect(new URL(req.url()).host, `petición externa: ${req.url()}`).toBe('localhost:4173')
  })
})

test('subir, confirmar, revisar, exportar y borrar', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('main').getByRole('link', { name: 'Empezar' }).click()
  await page.locator('input[type=file]').setInputFiles(fixture('desconocido-cargo-abono.csv'))

  await expect(page.getByRole('heading', { name: 'Comprueba que lo hemos entendido bien' })).toBeVisible()
  await page.getByRole('button', { name: 'Sí, está bien' }).click()

  // Panel de gestión (último mes del extracto)
  await expect(page.getByRole('heading', { name: 'Presupuesto de diciembre de 2025' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Resumen actual' })).toBeVisible()
  await expect(page.getByRole('row', { name: /Total de salidas/ })).toBeVisible()
  await expect(page.getByText('Resultado del mes estimado')).toHaveCount(0)
  await expect(page.getByTestId('panel-ingresos')).toHaveText(/1650,00\s€|1\.650,00\s€/)
  await expect(page.getByRole('heading', { name: '¿A dónde va tu dinero?' })).toBeVisible()
  await expect(page.getByText('4 de 4 pagados')).toBeVisible()
  // Sin saldo no hay saldo esperado (nunca damos por recibido lo que no ha llegado)
  await expect(page.getByText('Escribe tu saldo actual para ver con cuánto acabarás el mes.')).toBeVisible()
  // Recibos con su total y botón para añadir
  // Mismo total que en la página de Suscripciones (93,21 € al mes); cobrado este mes 79,88 €
  await expect(page.getByTestId('recibos-total')).toHaveText(/93,21/)
  await expect(page.getByTestId('recibos-cobrado')).toHaveText(/79,88/)
  // ¿A dónde va tu dinero?: previstos frente a no previstos
  await expect(page.getByTestId('donut-previstos')).toContainText('35 %')
  await expect(page.getByTestId('donut-no-previstos')).toContainText('65 %')
  await expect(page.getByRole('link', { name: '+ Añadir suscripción' })).toHaveAttribute('href', '#/suscripciones')
  // Sin presupuesto, todo va a "Gastos no previstos"
  await expect(page.getByTestId('no-previstos-total')).toHaveText(/146,45/)
  // Presupuesto de supermercado → sale de no previstos y "Queda" negativo
  await page.getByLabel('Añadir categoría').selectOption({ label: 'Supermercado' })
  await page.getByRole('button', { name: '+', exact: true }).click()
  const presupuesto = page.getByLabel('Previsto: Supermercado')
  await presupuesto.fill('50')
  await presupuesto.press('Enter')
  await expect(page.getByText(/Te has pasado .* en supermercado/)).toBeVisible()
  await expect(page.getByTestId('panel-ahorro')).toHaveText(/1423,67/)
  // Ahorro mensual, no contar los Bizum y un gasto en efectivo → se recalcula
  const ahorro = page.getByLabel('Ahorro cada mes')
  await ahorro.fill('100')
  await ahorro.press('Enter')
  await expect(page.getByTestId('panel-ahorro')).toHaveText(/1423,67/)
  await expect(page.getByTestId('no-previstos-total')).toHaveText(/62,00/)
  await page.getByLabel('No contar una categoría').selectOption({ label: 'Bizum y transferencias' })
  await page.getByRole('button', { name: 'No contar', exact: true }).click()
  await expect(page.getByTestId('panel-ahorro')).toHaveText(/1440,67/)
  await expect(page.getByText('No se cuentan', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '+ Añadir gasto en efectivo' }).click()
  await page.getByLabel('Concepto').fill('Mercado')
  await page.getByLabel('Importe (€)').fill('20')
  await page.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(page.getByTestId('panel-ahorro')).toHaveText(/1420,67/)
  await expect(page.getByTestId('no-previstos-total')).toHaveText(/65,00/)
  // Cada mes es independiente: noviembre no tiene el presupuesto de diciembre
  await page.getByLabel('Mes', { exact: true }).selectOption({ label: 'Noviembre de 2025' })
  await expect(page.getByLabel('Previsto: Supermercado')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Copiar el presupuesto de diciembre de 2025' })).toHaveCount(0)
  await page.getByLabel('Mes', { exact: true }).selectOption({ label: 'Diciembre de 2025' })
  await expect(page.getByLabel('Previsto: Supermercado')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Eliminar Mercado' })).toBeVisible()
  // Saldo en el banco
  await expect(page.getByText('Previsto vs real')).toHaveCount(0)
  await expect(page.getByText('Días restantes')).toHaveCount(0)
  const saldo = page.getByLabel('Saldo según tu banco')
  await saldo.fill('2000,50')
  await saldo.press('Enter')
  await page.getByLabel('A fecha de').fill('2025-12-31')
  await expect(page.getByTestId('saldo')).toHaveText(/2000,50/)
  await expect(page.getByTestId('disponible')).toHaveAttribute('data-sign', 'positivo')
  // El ahorro del mes (100) aún no apartado se resta del saldo esperado
  await expect(page.getByTestId('saldo-esperado')).toHaveText(/3321,17/)
  await expect(page.getByTestId('disponible').getByText('Salidas registradas')).toBeVisible()
  // Nómina prevista de 1700 €: solo han llegado 1650 → +50 por recibir, solo en el saldo esperado
  const previstos = page.getByLabel('Ingresos previstos al mes')
  await previstos.fill('1700')
  await previstos.press('Enter')
  await expect(page.getByTestId('saldo-esperado')).toHaveText(/3371,17/)
  await expect(page.getByTestId('saldo')).toHaveText(/2000,50/)
  // "Gastado" se puede corregir a mano: quedan 10 € de presupuesto por gastar → se restan del esperado
  const gastado = page.getByLabel('Gastado: Supermercado')
  await gastado.fill('40')
  await gastado.press('Enter')
  await expect(page.getByTestId('previstos-gastado')).toHaveText(/40,00/)
  await expect(page.getByTestId('saldo-esperado')).toHaveText(/3405,62/)
  // Sobran 10 €: "+ A favor" → solo se resta lo pagado; "− Por pagar" → se resta del saldo esperado
  await page.getByRole('button', { name: /Supermercado: los 10,00 € que sobran son a favor/ }).click()
  await expect(page.getByTestId('previstos-queda')).toHaveText(/0,00/)
  await expect(page.getByTestId('previstos-favor')).toHaveText(/10,00/)
  await expect(page.getByTestId('saldo-esperado')).toHaveText(/3415,62/)
  await page.getByRole('button', { name: /Supermercado: los 10,00 € que sobran están por pagar/ }).click()
  await expect(page.getByTestId('previstos-favor')).toHaveCount(0)
  await expect(page.getByTestId('saldo-esperado')).toHaveText(/3405,62/)
  await page.getByRole('button', { name: /Supermercado: volver a lo que dicen tus movimientos/ }).click()
  await expect(page.getByTestId('saldo-esperado')).toHaveText(/3371,17/)
  // Total ahorrado: ingresar y retirar
  await page.getByLabel('Importe', { exact: true }).fill('100')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page.getByTestId('ahorro-total')).toHaveText(/100,00/)
  await page.getByLabel('Importe', { exact: true }).fill('30')
  await page.getByRole('button', { name: 'Retirar' }).click()
  await expect(page.getByTestId('ahorro-total')).toHaveText(/70,00/)
  // Tema oscuro
  await page.getByRole('button', { name: /Tema oscuro/ }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.getByRole('button', { name: /Tema oscuro|Tema claro/ }).click()

  // Gastos con filtro
  await page.getByRole('navigation', { name: 'Menú principal' }).getByRole('link', { name: 'Movimientos' }).filter({ visible: true }).click()
  // Separados por mes: por defecto el último
  await expect(page.getByRole('heading', { name: 'Diciembre de 2025', level: 2 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Noviembre de 2025', level: 2 })).toHaveCount(0)
  await page.getByLabel('Mes', { exact: true }).selectOption({ label: 'Todos los meses' })
  await expect(page.getByRole('heading', { name: 'Noviembre de 2025', level: 2 })).toBeVisible()
  await page.getByRole('button', { name: 'Supermercado' }).click()
  await expect(page.getByText(/^12 movimientos/)).toBeVisible()
  // Editar un movimiento: no contarlo
  await page.getByRole('button', { name: /^Editar / }).first().click()
  await page.getByLabel('No contar este movimiento').check()
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('No se cuenta', { exact: true })).toBeVisible()

  // Suscripciones
  await page.getByRole('navigation', { name: 'Menú principal' }).getByRole('link', { name: 'Suscripciones' }).filter({ visible: true }).click()
  await expect(page.getByRole('heading', { name: 'Tus suscripciones' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Netflix' })).toBeVisible()
  await expect(page.getByTestId('subs-mes')).toHaveText(/93,21\s€/)

  // Marcar Netflix para cancelar → ahorro
  const netflix = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Netflix' }) })
  await netflix.getByLabel('Quiero cancelarla').check()
  await expect(page.getByTestId('ahorro')).toContainText('167,88')

  // Poner un logo (se guarda en el dispositivo)
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
  await netflix.getByText('Más opciones').click()
  await netflix.getByLabel('Poner logo').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: png })
  await expect(netflix.locator('img')).toHaveCount(1)
  await expect(netflix.getByRole('button', { name: 'Quitar logo' })).toBeVisible()

  // Descartar el gimnasio → baja el total
  const gym = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: 'Gimnasio Barrio Fit' }) })
  await gym.getByRole('button', { name: /^Descartar/ }).click()
  await expect(page.getByTestId('subs-mes')).toHaveText(/63,31\s€/)
  // Eliminar una descartada
  await page.getByText(/^Descartadas \(/).click()
  await gym.getByRole('button', { name: 'Eliminar: Gimnasio Barrio Fit' }).click()
  await expect(page.getByRole('heading', { name: 'Gimnasio Barrio Fit' })).toHaveCount(0)

  // Añadir una a mano
  await page.getByRole('button', { name: '+ Añadir una suscripción' }).click()
  await page.getByLabel('Nombre', { exact: true }).fill('Academia de inglés')
  await page.getByLabel('Importe de cada cobro (€)').fill('40')
  await page.getByLabel('Categoría').selectOption({ label: 'Otra (escríbela)…' })
  await page.getByLabel('Nombre de la categoría').fill('Educación')
  await page.getByLabel('Último cobro').fill('2025-12-10')
  await page.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Academia de inglés' })).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Academia de inglés' }).getByText('Educación')).toBeVisible()
  const academia = page.getByRole('listitem', { name: 'Academia de inglés' })
  await expect(academia.getByText('10 de diciembre de 2025')).toBeVisible()
  await expect(academia.getByText('Próximo cobro')).toBeVisible()
  await academia.getByRole('button', { name: 'Confirmar: Academia de inglés' }).click()
  await expect(academia.getByText('Confirmada')).toBeVisible()
  await expect(page.getByTestId('subs-mes')).toHaveText(/103,31\s€/)

  // Se guarda al recargar (también el logo)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Academia de inglés' })).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Netflix' }).locator('img')).toHaveCount(1)

  // Volver a subir el mismo archivo: no se duplica nada y se conserva lo revisado
  await page.goto('/#/subir')
  await expect(page.getByLabel('Actualizar mis datos (recomendado)')).toBeChecked()
  await page.locator('input[type=file]').setInputFiles(fixture('desconocido-cargo-abono.csv'))
  await page.getByRole('button', { name: 'Sí, está bien' }).click()
  await expect(page.getByTestId('aviso-subida')).toContainText(/0 movimientos nuevos y \d+ que ya estaban/)
  await expect(page.getByTestId('aviso-subida')).toContainText('2000,50')
  await page.getByRole('button', { name: 'Entendido' }).click()
  await expect(page.getByTestId('aviso-subida')).toHaveCount(0)
  await page.getByRole('navigation', { name: 'Menú principal' }).getByRole('link', { name: 'Suscripciones' }).filter({ visible: true }).click()
  await expect(page.getByTestId('ahorro')).toContainText('167,88')
  await expect(page.getByRole('heading', { name: 'Academia de inglés' })).toBeVisible()

  // Descargar CSV (desde la cabecera)
  await page.getByRole('banner').getByRole('button', { name: 'Descargar mi lista' }).click()
  await page.getByRole('dialog').getByText('Descargar mi lista').click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Descargar en Excel (CSV)' }).click()
  expect((await download).suggestedFilename()).toBe('mis-suscripciones.csv')

  // Borrar todo
  await page.getByRole('dialog').getByRole('button', { name: 'Borrar todos mis datos' }).click()
  await page.getByRole('button', { name: 'Sí, borrar todo' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByText('Todavía no has subido ningún archivo.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Todavía no has subido ningún archivo.')).toBeVisible()
})

test('PDF: avisa de que lo revises', async ({ page }) => {
  await page.goto('/#/subir')
  await page.locator('input[type=file]').setInputFiles(fixture('extracto.pdf'))
  await expect(page.getByText('Los PDF a veces se leen peor')).toBeVisible()
})

test('archivo no válido: mensaje con solución', async ({ page }) => {
  await page.goto('/#/subir')
  await page.locator('input[type=file]').setInputFiles({ name: 'foto.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([1, 2, 3, 4]) })
  await expect(page.getByRole('alert')).toContainText('No hemos reconocido este archivo')
})
