import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

/*
 * Pruebas de extremo a extremo sin backend: las respuestas son capturas reales de la API
 * (e2e/fixtures), servidas con page.route.
 */

const fixture = (nombre: string) => readFileSync(path.join(__dirname, 'fixtures', nombre), 'utf-8');
const json = (nombre: string) => ({ contentType: 'application/json', body: fixture(nombre) });

async function simularApi(page: Page) {
  for (const nombre of ['resumen', 'distritos', 'grupos', 'atipicos', 'modelos', 'regional']) {
    await page.route(`**/api/${nombre}`, (r) => r.fulfill(json(`${nombre}.json`)));
  }
  await page.route('**/api/pronostico', (r) => r.fulfill(json('pronostico.json')));
  await page.route('**/api/distritos/*', (r) => {
    const ubigeo = new URL(r.request().url()).pathname.split('/').pop();
    return r.fulfill(json(`distrito-${ubigeo}.json`));
  });
  await page.route('**/api/pronostico/200101?dias=*', (r) =>
    r.fulfill(json('pronostico-200101-dias33.json')),
  );
}

test('el panorama muestra las cifras del informe', async ({ page }) => {
  await simularApi(page);
  await page.goto('/');
  await expect(page.getByText('19 713 482').first()).toBeVisible();
  await expect(page.getByText('MAE 3,15 kWh')).toBeVisible();
  await expect(page.getByText('26,5 %')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sicchez' })).toBeVisible();
});

test('la vista de distritos busca, abre un distrito y ajusta los días facturados', async ({
  page,
}) => {
  await simularApi(page);
  await page.goto('/distritos');
  await expect(page.getByRole('heading', { level: 1, name: 'Piura' })).toBeVisible();
  await expect(page.getByText('189,8')).toBeVisible();

  const slider = page.getByRole('slider', { name: 'Días facturados supuestos' });
  await slider.focus();
  await slider.fill('33');
  await expect(page.getByText('200,4')).toBeVisible();
  await expect(page.getByText('33,0 días')).toBeVisible();

  await page.getByRole('searchbox', { name: 'Buscar distrito' }).fill('sapil');
  await expect(page.getByText('1 de 78 distritos')).toBeVisible();
  await page.getByRole('button', { name: /Sapillica/ }).click();
  await expect(page).toHaveURL(/ubigeo=200208/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sapillica' })).toBeVisible();
  await expect(page.getByText('Feb 2025', { exact: false }).first()).toBeVisible();
});

test('grupos, atípicos y modelos cargan sus resultados', async ({ page }) => {
  await simularApi(page);
  await page.goto('/grupos');
  await expect(page.getByText('k = 3: 0,587')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Salitral (Morropon)' })).toBeVisible();
  await expect(page.getByText('Componente 1 (99,4 %)')).toBeVisible();
  await expect(page.getByText('68 de 78')).toBeVisible();
  await expect(page.getByText('0,646', { exact: false })).toBeVisible();

  await page.goto('/atipicos');
  await expect(page.getByText('0,837').first()).toBeVisible();
  await expect(page.getByText('ε = 0,837')).toBeVisible();
  await expect(page.getByText('Variación interanual (log × 100)')).toBeVisible();
  await expect(page.getByRole('row', { name: /Sapillica Ayabaca Feb 2025/ })).toBeVisible();

  await page.goto('/modelos');
  await expect(page.getByText('3,15 kWh').first()).toBeVisible();
  await expect(page.getByText('Pronosticado (kWh)')).toBeVisible();
  await expect(page.getByRole('row', { name: /Random Forest .* Empate/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Ingenuo \(mes anterior\) .* SVR mejor/ })).toBeVisible();
  await expect(page.getByText('MAE 3,15 kWh; R² 0,986.', { exact: false })).toBeVisible();
  await page.getByRole('radio', { name: /Corrida 1 · prueba 2026/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Nivel del consumo · prueba temporal 2026' }),
  ).toBeVisible();
  await expect(page.getByText('Diverge en la iteración', { exact: false })).toBeVisible();
});

test('un distrito inexistente muestra el error del backend', async ({ page }) => {
  await simularApi(page);
  await page.route('**/api/distritos/999999', (r) =>
    r.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({
        detail: 'ubigeo desconocido: 999999',
        error_code: 'DISTRITO_NO_ENCONTRADO',
      }),
    }),
  );
  await page.goto('/distritos?ubigeo=999999');
  await expect(page.getByText('El distrito no existe en el panel de ENOSA.')).toBeVisible();
});
