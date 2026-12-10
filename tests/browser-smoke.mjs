import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/El_Salvador', acceptDownloads: true });
const page = await context.newPage();
page.setDefaultTimeout(10000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('patitas-v1')));
const nav = target => page.locator(`.main-nav [data-page="${target}"]`).click();
const dialog = page.getByRole('dialog');
const checkOverflow = async label => {
  const result = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  assert.ok(result.document <= result.viewport, `${label}: horizontal overflow ${JSON.stringify(result)}`);
};
try {
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'Su momento favorito del día.' }).waitFor();
  await checkOverflow('desktop initial');
  await page.locator('.topbar [data-action="pet"]').click();
  await dialog.getByLabel('Nombre', { exact: true }).fill('QA Nube');
  await dialog.getByLabel('Especie').selectOption('cat');
  await dialog.getByLabel('Raza (opcional)').fill('Mestizo');
  await dialog.getByRole('button', { name: 'Añadir mascota', exact: true }).click();
  assert.ok(await page.evaluate(() => document.activeElement?.dataset.action === 'pet'), 'restaura el foco al crear mascota');
  assert.ok((await state()).pets.some(pet => pet.name === 'QA Nube' && pet.species === 'cat'));
  await nav('pets');
  await page.getByRole('button', { name: 'Editar a QA Nube', exact: true }).click();
  await dialog.getByLabel('Nombre', { exact: true }).fill('QA Nube editada');
  await dialog.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
  assert.ok((await state()).pets.some(pet => pet.name === 'QA Nube editada'));
  console.log('PASS crear y editar mascota');

  const petCard = page.locator('.pet-card').filter({ has: page.getByRole('heading', { name: 'QA Nube editada', exact: true }) });
  await petCard.getByRole('button', { name: 'Añadir rutina', exact: true }).click();
  await dialog.locator('select[name="kind"]').selectOption('play');
  await dialog.getByLabel('Nombre de la rutina', { exact: true }).fill('QA juego diario');
  await dialog.getByLabel('Hora', { exact: true }).fill('23:58');
  await dialog.getByLabel('Duración en minutos').fill('15');
  assert.equal(await dialog.locator('input[name="days"]:checked').count(), 7);
  await dialog.getByRole('button', { name: 'Crear rutina', exact: true }).click();
  let data = await state();
  const routine = data.routines.find(item => item.title === 'QA juego diario');
  assert.equal(routine.days.length, 7);
  await nav('today');
  await page.getByRole('button', { name: 'Completar QA juego diario de QA Nube editada', exact: true }).click();
  assert.ok((await state()).completions.some(item => item.routineId === routine.id));
  await nav('history');
  await page.getByRole('heading', { name: 'QA juego diario', exact: true }).waitFor();
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Deshacer QA juego diario de QA Nube editada', exact: true }).click();
  assert.ok(!(await state()).completions.some(item => item.routineId === routine.id));
  await nav('history');
  assert.equal(await page.getByRole('heading', { name: 'QA juego diario', exact: true }).count(), 0);
  console.log('PASS rutina, completar, historial, recargar, deshacer');

  await nav('today');
  await page.getByRole('button', { name: 'Perros', exact: true }).click();
  assert.equal(await page.getByRole('heading', { name: 'QA juego diario', exact: true }).count(), 0);
  await page.getByRole('button', { name: 'Gatos', exact: true }).click();
  await page.getByRole('heading', { name: 'QA juego diario', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Todas', exact: true }).click();
  assert.equal(await page.locator('.activity-row').count(), 5);
  console.log('PASS filtros');

  await nav('reminders');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar calendario', exact: true }).click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), 'patitas-rutinas.ics');
  const calendar = await readFile(await download.path(), 'utf8');
  assert.match(calendar, /QA juego diario/);
  assert.match(calendar, /TRIGGER:-PT10M/);
  console.log('PASS descarga calendario ICS');

  await nav('pets');
  await page.getByRole('button', { name: 'Eliminar a QA Nube editada', exact: true }).click();
  await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();
  assert.ok((await state()).pets.some(pet => pet.name === 'QA Nube editada'));
  await page.getByRole('button', { name: 'Eliminar a QA Nube editada', exact: true }).click();
  await dialog.getByRole('button', { name: 'Eliminar', exact: true }).click();
  data = await state();
  assert.ok(!data.pets.some(pet => pet.name === 'QA Nube editada'));
  assert.ok(!data.routines.some(item => item.id === routine.id));
  console.log('PASS cancelar y confirmar eliminación en cascada');

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    for (const target of ['today', 'pets', 'history', 'reminders']) {
      await nav(target);
      await checkOverflow(`${width} ${target}`);
    }
    await page.locator('.topbar [data-action="pet"]').click();
    await checkOverflow(`${width} pet dialog`);
    await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();
  }
  assert.deepEqual(errors, []);
  console.log('PASS navegación escritorio 1440 y móvil 390, sin overflow ni errores de consola');
} catch (error) {
  console.error('QA ERROR DETAILS', JSON.stringify({ errors, dialog: await dialog.count() ? await dialog.innerText() : '', page: await page.locator('body').innerText() }));
  throw error;
} finally {
  await context.close();
  await browser.close();
}
