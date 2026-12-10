import test from 'node:test';
import assert from 'node:assert/strict';
import { startReminderLoop, requestNotifications } from '../src/notifications.js';

function environment(t, minute = 0) {
  const RealDate = Date;
  let current = new RealDate(2026, 11, 7, 9, minute, 0).getTime();
  class Clock extends RealDate {
    constructor(...args) { super(...(args.length ? args : [current])); }
    static now() { return current; }
  }
  const originals = Object.fromEntries(['Date', 'localStorage', 'Notification', 'setInterval', 'clearInterval'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const stored = new Map();
  const notices = [];
  let tick;
  let cleared = false;
  Object.defineProperty(globalThis, 'Date', { configurable: true, writable: true, value: Clock });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) } });
  Object.defineProperty(globalThis, 'Notification', { configurable: true, writable: true, value: class {
    static permission = 'granted';
    static async requestPermission() { return this.permission; }
    constructor(title, options) { notices.push({ title, options }); }
  } });
  globalThis.setInterval = callback => { tick = callback; return 42; };
  globalThis.clearInterval = handle => { cleared = handle === 42; };
  t.after(() => {
    for (const [key, descriptor] of Object.entries(originals)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  return { notices, advance(minutes) { current += minutes * 60000; tick(); }, isCleared: () => cleared };
}

function state() {
  return {
    pets: [{ id: 'luna', name: 'Luna', species: 'dog' }],
    routines: [{ id: 'walk', petId: 'luna', title: 'Paseo', kind: 'walk', time: '09:00', days: [1], duration: 20 }],
    completions: [], notificationEnabled: true,
  };
}

test('avisa una vez por actividad y conserva la deduplicación al reiniciar', t => {
  const env = environment(t);
  const reminders = [];
  const options = { getState: state, onReminder: item => reminders.push(item) };
  const cleanup = startReminderLoop(options);
  assert.equal(reminders.length, 1);
  assert.equal(env.notices.length, 1);
  env.advance(1);
  assert.equal(reminders.length, 1);
  cleanup();
  assert.equal(env.isCleared(), true);
  startReminderLoop(options)();
  assert.equal(reminders.length, 1);
});

test('no dispara atrasados al abrir ni actividades completadas', t => {
  const env = environment(t, 3);
  let count = 0;
  startReminderLoop({ getState: state, onReminder: () => count++ })();
  assert.equal(count, 0);
  const done = state();
  done.routines[0].time = '09:03';
  done.completions.push({ routineId: 'walk', date: '2026-12-07', completedAt: new Date().toISOString() });
  startReminderLoop({ getState: () => done, onReminder: () => count++ })();
  assert.equal(count, 0);
  assert.equal(env.notices.length, 0);
});

test('con permiso desactivado mantiene el aviso dentro de la app', t => {
  const env = environment(t);
  const data = state();
  data.notificationEnabled = false;
  let count = 0;
  startReminderLoop({ getState: () => data, onReminder: () => count++ })();
  assert.equal(count, 1);
  assert.equal(env.notices.length, 0);
});

test('el permiso concedido, bloqueado o no disponible se explica al usuario', async t => {
  environment(t);
  assert.equal((await requestNotifications()).enabled, true);
  globalThis.Notification.permission = 'denied';
  const denied = await requestNotifications();
  assert.equal(denied.enabled, false);
  assert.match(denied.message, /bloqueados/);
  delete globalThis.Notification;
  const unsupported = await requestNotifications();
  assert.equal(unsupported.enabled, false);
  assert.match(unsupported.message, /calendario/);
});
