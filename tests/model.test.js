import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, localDate, loadState, saveState, getTodayActivities, toggleCompletion, getWeeklyProgress, createCalendar, validateRoutine } from '../src/model.js';

const monday = new Date(2026, 11, 7, 12, 0);
const pet = { id: 'pet-test', name: 'Luna', species: 'dog', breed: 'Mestiza', color: 'purple' };
const routine = { id: 'routine-test', petId: pet.id, title: 'Paseo', kind: 'walk', time: '09:00', duration: 20, days: [1, 3, 5] };
const state = () => ({ pets: [{ ...pet }], routines: [{ ...routine, days: [...routine.days] }], completions: [], notificationEnabled: false });
const storage = (initial = null) => ({ value: initial, getItem() { return this.value; }, setItem(_key, value) { this.value = value; } });

test('localDate conserva el día del calendario local, incluyendo medianoche', () => {
  assert.equal(localDate(new Date(2026, 0, 2, 0, 1)), '2026-01-02');
  assert.equal(localDate(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});

test('las actividades respetan días de semana, orden y hora pendiente', () => {
  const data = state();
  data.routines.push({ ...routine, id: 'evening', time: '18:00' });
  data.routines.reverse();
  const activities = getTodayActivities(data, monday);
  assert.deepEqual(activities.map(item => item.id), ['routine-test', 'evening']);
  assert.equal(activities[0].pet.name, 'Luna');
  assert.equal(activities[0].overdue, true);
  assert.equal(activities[1].overdue, false);
  assert.equal(getTodayActivities(data, new Date(2026, 11, 8, 12)).length, 0);
});

test('completar y deshacer no altera otro día ni muta el estado original', () => {
  const original = state();
  const completed = toggleCompletion(original, routine.id, '2026-12-07');
  assert.equal(original.completions.length, 0);
  assert.equal(completed.completions.length, 1);
  assert.equal(getTodayActivities(completed, monday)[0].completed, true);
  assert.equal(getTodayActivities(completed, new Date(2026, 11, 9, 12))[0].completed, false);
  assert.equal(toggleCompletion(completed, routine.id, '2026-12-07').completions.length, 0);
});

test('el progreso cruza el año y contiene siete días terminando hoy', () => {
  const data = state();
  data.routines[0].days = [0, 1, 2, 3, 4, 5, 6];
  data.completions.push({ routineId: routine.id, date: '2025-12-31', completedAt: '2025-12-31T16:00:00.000Z' });
  const week = getWeeklyProgress(data, new Date(2026, 0, 3, 12));
  assert.equal(week.length, 7);
  assert.equal(week[0].date, '2025-12-28');
  assert.equal(week[6].date, '2026-01-03');
  assert.equal(week.find(day => day.date === '2025-12-31').completed, 1);
  assert.ok(week.every(day => day.total === 1));
});

test('persistencia guarda y recupera mascotas, rutinas y completados', () => {
  const data = toggleCompletion(state(), routine.id, '2026-12-07');
  const fake = storage();
  saveState(data, fake);
  assert.equal(typeof fake.value, 'string');
  const restored = loadState(fake);
  assert.equal(restored.pets[0].name, 'Luna');
  assert.equal(restored.routines[0].time, '09:00');
  assert.equal(restored.completions[0].date, '2026-12-07');
});

test('cambiar los días de una rutina conserva el progreso completado', () => {
  const data = toggleCompletion(state(), routine.id, '2026-12-09');
  data.routines[0].days = [1];
  const day = getWeeklyProgress(data, new Date(2026, 11, 9, 12)).find(item => item.date === '2026-12-09');
  assert.equal(day.completed, 1);
  assert.equal(day.total, 1);
});

test('datos corruptos y almacenamiento bloqueado permiten recuperar la app', () => {
  for (const raw of ['{broken', 'null', '42', '{"pets":"invalid"}']) {
    const recovered = loadState(storage(raw));
    assert.ok(Array.isArray(recovered.pets));
    assert.ok(Array.isArray(recovered.routines));
    assert.ok(Array.isArray(recovered.completions));
  }
  const recovered = loadState({ getItem() { throw new Error('blocked'); } });
  assert.ok(Array.isArray(recovered.pets));
});

test('calendario contiene recurrencia semanal, alarma y textos escapados', () => {
  const data = state();
  data.routines[0].title = 'Paseo, parque; agua\\juego\nTraer bolsa';
  const calendar = createCalendar(data);
  assert.match(calendar, /BEGIN:VCALENDAR/);
  assert.match(calendar, /END:VCALENDAR/);
  assert.match(calendar, /RRULE:FREQ=WEEKLY;[^\r\n]*BYDAY=MO,WE,FR/);
  assert.match(calendar, /BEGIN:VALARM/);
  assert.match(calendar, /TRIGGER:-PT10M/);
  assert.ok(calendar.includes('Paseo\\, parque\\; agua\\\\juego\\nTraer bolsa'));
  assert.equal((calendar.match(/BEGIN:VEVENT/g) || []).length, 1);
});

test('validación rechaza datos que no pueden generar una rutina', () => {
  const data = state();
  assert.equal(validateRoutine(routine, data), '');
  for (const invalid of [
    { ...routine, petId: 'unknown' },
    { ...routine, title: ' ' },
    { ...routine, time: '25:00' },
    { ...routine, time: '09:70' },
    { ...routine, duration: 0 },
    { ...routine, days: [] },
    { ...routine, days: [7] },
  ]) assert.ok(validateRoutine(invalid, data), JSON.stringify(invalid));
});

test('ejemplos iniciales incluyen perros y gatos con referencias válidas', () => {
  const initial = createInitialState(monday);
  assert.ok(initial.pets.some(item => item.species === 'dog'));
  assert.ok(initial.pets.some(item => item.species === 'cat'));
  assert.ok(initial.routines.every(item => initial.pets.some(p => p.id === item.petId)));
  assert.equal(initial.completions.length, 0);
});
