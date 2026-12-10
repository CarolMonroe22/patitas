import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/El_Salvador', acceptDownloads: true });
const page = await context.newPage();
const baseUrl = process.env.BASE_URL || 'http://localhost:5173';
page.setDefaultTimeout(10000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('patitas-v1')));
const nav = target => page.locator(`.main-nav [data-page="${target}"]`).click();
const dialog = page.getByRole('dialog');
const language = code => page.locator(`.language-switch [data-language="${code}"]`).click();
const checkOverflow = async label => {
  const result = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  assert.ok(result.document <= result.viewport, `${label}: horizontal overflow ${JSON.stringify(result)}`);
};
const checkTouchTargets = async label => {
  const small = await page.locator('.main-nav button, .language-switch button, .button, .filter-tab, .icon-button, .complete-button').evaluateAll(elements => elements
    .filter(element => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return style.display !== 'none' && rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44);
    })
    .map(element => ({ text: element.innerText.trim(), label: element.getAttribute('aria-label'), width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height })));
  assert.deepEqual(small, [], `${label}: touch targets below 44px`);
};
try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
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

  // Verify language switching leaves user-authored values untouched.
  await page.locator('.topbar [data-action="pet"]').click();
  await dialog.getByLabel('Nombre', { exact: true }).fill('QA Nube');
  await dialog.getByLabel('Especie').selectOption('cat');
  await dialog.getByRole('button', { name: 'Añadir mascota', exact: true }).click();
  await nav('pets');
  let qaPetCard = page.locator('.pet-card').filter({ has: page.getByRole('heading', { name: 'QA Nube', exact: true }) });
  await qaPetCard.getByRole('button', { name: 'Añadir rutina', exact: true }).click();
  await dialog.locator('select[name="kind"]').selectOption('play');
  await dialog.getByLabel('Nombre de la rutina', { exact: true }).fill('QA juego diario');
  await dialog.getByLabel('Hora', { exact: true }).fill('23:58');
  await dialog.getByLabel('Duración en minutos').fill('15');
  await dialog.getByRole('button', { name: 'Crear rutina', exact: true }).click();
  const authored = await state();
  assert.ok(authored.pets.some(item => item.name === 'QA Nube'));
  assert.ok(authored.routines.some(item => item.title === 'QA juego diario'));

  await language('en');
  await page.waitForFunction(() => document.documentElement.lang === 'en' && localStorage.getItem('patitas-language') === 'en');
  assert.equal(await page.locator('.language-switch [data-language="en"]').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await page.locator('.main-nav [data-page] span:not(.nav-count)').allInnerTexts(), ['Today', 'My pets', 'History', 'Reminders']);
  assert.deepEqual(await state(), authored, 'language change must not rewrite user-authored data');
  const englishHeadings = {
    today: 'Their favorite time of day.',
    pets: 'Your little family.',
    history: 'A trail of little pawprints.',
    reminders: 'We’ll help you remember.',
  };
  for (const target of ['today', 'pets', 'history', 'reminders']) {
    await nav(target);
    const heading = (await page.locator('.page-heading h1').innerText()).trim();
    assert.equal(heading, englishHeadings[target], `English heading missing on ${target}`);
    await checkOverflow(`EN ${target}`);
  }
  await nav('pets');
  await page.getByRole('heading', { name: 'QA Nube', exact: true }).waitFor();
  await page.getByText('QA juego diario', { exact: true }).waitFor();
  await page.locator('.topbar [data-action="pet"]').click();
  assert.ok(await dialog.getByLabel('Name', { exact: true }).count(), 'pet form labels should be English');
  assert.ok(await dialog.getByLabel('Breed (optional)', { exact: true }).count());
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  qaPetCard = page.locator('.pet-card').filter({ has: page.getByRole('heading', { name: 'QA Nube', exact: true }) });
  await qaPetCard.getByRole('button', { name: 'Add a routine', exact: true }).click();
  assert.ok(await dialog.getByLabel('Routine name', { exact: true }).count(), 'routine labels should be English');
  assert.equal(await dialog.locator('fieldset legend').innerText(), 'Repeat on');
  await dialog.getByLabel('Routine name', { exact: true }).fill('QA invalid routine');
  for (const checkbox of await dialog.locator('input[name="days"]').all()) await checkbox.uncheck();
  await dialog.getByRole('button', { name: 'Create routine', exact: true }).click();
  const validation = await dialog.locator('[role="alert"]').innerText();
  assert.equal(validation.trim(), 'Choose at least one day of the week.');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.deepEqual(await state(), authored, 'validation and language changes must preserve authored data');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  assert.equal(await page.evaluate(() => localStorage.getItem('patitas-language')), 'en');
  assert.deepEqual(await state(), authored, 'locale should survive reload without changing app data');
  console.log('PASS inglés en cuatro pantallas, formularios, validación, recarga y datos personalizados');

  await nav('today');
  await page.locator('[data-action="replay-intro"]').click();
  await page.locator('.hero-card.is-introducing').waitFor();
  const introState = await page.evaluate(() => ({
    runningAnimations: document.querySelector('.hero-card').getAnimations({ subtree: true }).filter(animation => animation.playState === 'running').length,
    ctaEnabled: !document.querySelector('.hero-copy button')?.disabled,
  }));
  assert.ok(introState.runningAnimations > 0, 'welcome replay should animate when motion is allowed');
  assert.ok(introState.ctaEnabled, 'welcome CTA should remain usable during the intro');
  await page.waitForFunction(() => !document.querySelector('.hero-card')?.classList.contains('is-introducing'), { timeout: 3000 });
  console.log('PASS bienvenida animada, CTA disponible y finalización automática');

  const reducedPage = await context.newPage();
  await reducedPage.emulateMedia({ reducedMotion: 'reduce' });
  await reducedPage.goto(baseUrl, { waitUntil: 'networkidle' });
  await reducedPage.locator('[data-action="replay-intro"]').click();
  await reducedPage.locator('.hero-card.is-introducing').waitFor();
  const reducedMotion = await reducedPage.locator('.hero-art .pet-dog, .hero-art .pet-cat, .hero-art .dog-tail, .hero-art .cat-tail, .hero-art .scene-heart').evaluateAll(elements => elements.map(element => ({
    name: getComputedStyle(element).animationName,
    transform: getComputedStyle(element).transform,
  })));
  assert.ok(reducedMotion.length > 0, 'intro illustration motion targets should exist');
  assert.ok(reducedMotion.every(item => item.name === 'none' && item.transform === 'none'), `reduced-motion intro should suppress movement: ${JSON.stringify(reducedMotion)}`);
  await reducedPage.locator('[data-action="replay-intro"]').click();
  await reducedPage.waitForTimeout(40);
  const replayTransforms = await reducedPage.locator('.hero-art .pet-dog, .hero-art .pet-cat, .hero-art .dog-tail, .hero-art .cat-tail, .hero-art .scene-heart').evaluateAll(elements => elements.map(element => getComputedStyle(element).transform));
  assert.ok(replayTransforms.every(transform => transform === 'none'), `replay should respect reduced motion: ${JSON.stringify(replayTransforms)}`);
  await reducedPage.close();
  console.log('PASS introducción y reproducción respetan movimiento reducido');

  await language('es');
  await page.waitForFunction(() => document.documentElement.lang === 'es' && localStorage.getItem('patitas-language') === 'es');
  await page.locator('.topbar [data-action="pet"]').click();
  assert.ok(await dialog.getByLabel('Nombre', { exact: true }).count(), 'pet form labels should return to Spanish');
  await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();
  for (const width of [320, 360, 390, 768, 900, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 1000 });
    for (const locale of ['es', 'en']) {
      if (locale === 'en') await language('en');
      else if (await page.evaluate(() => document.documentElement.lang) !== 'es') await language('es');
      for (const target of ['today', 'pets', 'history', 'reminders']) {
        await nav(target);
        await checkOverflow(`${width} ${locale} ${target}`);
        if (width <= 390) await checkTouchTargets(`${width} ${locale} ${target}`);
      }
      await page.locator('.topbar [data-action="pet"]').click();
      await checkOverflow(`${width} ${locale} pet dialog`);
      await dialog.getByRole('button', { name: locale === 'en' ? 'Cancel' : 'Cancelar', exact: true }).click();
    }
  }
  assert.deepEqual(errors, []);
  console.log('PASS ES/EN responsive 320, 360, 390, 768, 900 y 1440, sin overflow ni errores de consola');
} catch (error) {
  console.error('QA ERROR DETAILS', JSON.stringify({ errors, dialog: await dialog.count() ? await dialog.innerText() : '', page: await page.locator('body').innerText() }));
  throw error;
} finally {
  await context.close();
  await browser.close();
}
