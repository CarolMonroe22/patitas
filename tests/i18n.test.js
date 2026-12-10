import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LANGUAGE_STORAGE_KEY, formatWeekday, getLocale, petBreed, routineTitle, setLocale, t } from '../src/i18n.js';

function withStorage(t, initial = null) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map(initial === null ? [] : [[LANGUAGE_STORAGE_KEY, initial]]);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  return values;
}

test('Spanish is the default and supported locale changes persist', t => {
  const values = withStorage(t);
  assert.equal(getLocale(), 'es');
  assert.equal(setLocale('en'), 'en');
  assert.equal(values.get(LANGUAGE_STORAGE_KEY), 'en');
  assert.equal(setLocale('es'), 'es');
  assert.equal(values.get(LANGUAGE_STORAGE_KEY), 'es');
  assert.equal(setLocale('fr'), 'es');
});

test('translated messages interpolate values and unknown keys remain visible', ctx => {
  withStorage(ctx, 'en');
  setLocale('en');
  assert.equal(t('undoActivity', { title: 'Walk', pet: 'Luna' }), 'Undo Walk for Luna');
  assert.equal(t('validationDays', {}, 'es'), 'Elige al menos un día de la semana.');
  assert.equal(t('validationDays', {}, 'en'), 'Choose at least one day of the week.');
  assert.equal(t('missingTranslationKey'), 'missingTranslationKey');
});

test('demo names translate while user-authored names remain unchanged', t => {
  withStorage(t, 'en');
  setLocale('en');
  assert.equal(routineTitle({ id: 'luna-morning', title: 'A explorar el barrio' }), 'Explore the neighborhood');
  assert.equal(routineTitle({ id: 'custom-routine', title: 'Paseo favorito' }), 'Paseo favorito');
  assert.equal(petBreed({ id: 'milo', breed: 'Gato doméstico' }), 'Domestic cat');
  assert.equal(petBreed({ id: 'custom-pet', breed: 'Gato doméstico' }), 'Gato doméstico');
});

test('weekday labels follow the selected locale', t => {
  withStorage(t, 'es');
  assert.equal(formatWeekday(1, 'long', 'es'), 'Lunes');
  assert.equal(formatWeekday(1, 'long', 'en'), 'Monday');
});

test('every statically referenced app translation has Spanish and English text', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  const keys = [...source.matchAll(/\bt\('([A-Za-z0-9]+)'/g)].map(match => match[1]);
  assert.ok(keys.length >= 15, `expected broad app translation coverage, found ${keys.length} static keys`);
  for (const key of new Set(keys)) {
    assert.notEqual(t(key, {}, 'es'), key, `missing Spanish translation for ${key}`);
    assert.notEqual(t(key, {}, 'en'), key, `missing English translation for ${key}`);
  }
});
