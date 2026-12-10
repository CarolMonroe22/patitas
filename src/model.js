import { routineTitle, t } from './i18n.js';

export const STORAGE_KEY = 'patitas-v1';

const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const pad = (number) => String(number).padStart(2, '0');

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isLocalDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  return localDate(new Date(year, month - 1, day, 12)) === value;
}

export function createInitialState() {
  return {
    pets: [
      { id: 'luna', name: 'Luna', species: 'dog', breed: 'Golden retriever', color: 'purple' },
      { id: 'milo', name: 'Milo', species: 'cat', breed: t('seedMiloBreed', {}, 'es'), color: 'peach' },
      { id: 'coco', name: 'Coco', species: 'dog', breed: 'Beagle', color: 'green' },
    ],
    routines: [
      { id: 'luna-morning', petId: 'luna', title: t('seedLunaMorning', {}, 'es'), kind: 'walk', time: '08:00', duration: 30, days: [...ALL_DAYS] },
      { id: 'milo-play', petId: 'milo', title: t('seedMiloPlay', {}, 'es'), kind: 'play', time: '12:30', duration: 15, days: [...ALL_DAYS] },
      { id: 'coco-afternoon', petId: 'coco', title: t('seedCocoAfternoon', {}, 'es'), kind: 'walk', time: '17:30', duration: 25, days: [...ALL_DAYS] },
      { id: 'luna-evening', petId: 'luna', title: t('seedLunaEvening', {}, 'es'), kind: 'walk', time: '19:00', duration: 20, days: [...ALL_DAYS] },
    ],
    completions: [],
    notificationEnabled: false,
  };
}

export function validateRoutine(routine, state, locale = 'es') {
  if (!routine || !state?.pets?.some((pet) => pet.id === routine.petId)) return t('validationPet', {}, locale);
  if (typeof routine.title !== 'string' || !routine.title.trim() || routine.title.length > 100) return t('validationName', {}, locale);
  if (!['walk', 'play'].includes(routine.kind)) return t('validationKind', {}, locale);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(routine.time)) return t('validationTime', {}, locale);
  if (!Number.isInteger(routine.duration) || routine.duration < 1 || routine.duration > 240) return t('validationDuration', {}, locale);
  if (!Array.isArray(routine.days) || !routine.days.length || routine.days.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) return t('validationDays', {}, locale);
  return '';
}

function cleanState(value) {
  if (!value || !Array.isArray(value.pets) || !Array.isArray(value.routines) || !Array.isArray(value.completions)) return createInitialState();
  const ids = new Set();
  const pets = value.pets.filter((pet) => {
    if (!pet || typeof pet.id !== 'string' || !pet.id || pet.id.length > 100 || ids.has(pet.id) || typeof pet.name !== 'string' || !pet.name.trim() || !['dog', 'cat'].includes(pet.species)) return false;
    ids.add(pet.id);
    return true;
  }).map((pet) => ({ id: pet.id.slice(0, 100), name: pet.name.trim().slice(0, 50), species: pet.species, breed: typeof pet.breed === 'string' ? pet.breed.slice(0, 80) : '', color: ['purple', 'peach', 'green'].includes(pet.color) ? pet.color : 'purple' }));
  const routineIds = new Set();
  const routines = value.routines.filter((routine) => {
    if (!routine || typeof routine.id !== 'string' || !routine.id || routine.id.length > 100 || routineIds.has(routine.id) || validateRoutine(routine, { pets })) return false;
    routineIds.add(routine.id);
    return true;
  }).map((routine) => ({ id: routine.id.slice(0, 100), petId: routine.petId, title: routine.title.trim(), kind: routine.kind, time: routine.time, duration: routine.duration, days: [...new Set(routine.days)].sort() }));
  const completionKeys = new Set();
  const completions = value.completions.filter((entry) => {
    if (!entry || !routineIds.has(entry.routineId) || !isLocalDate(entry.date) || typeof entry.completedAt !== 'string' || !Number.isFinite(Date.parse(entry.completedAt))) return false;
    const key = `${entry.routineId}/${entry.date}`;
    if (completionKeys.has(key)) return false;
    completionKeys.add(key);
    return true;
  }).map(({ routineId, date, completedAt }) => ({ routineId, date, completedAt }));
  return { pets, routines, completions, notificationEnabled: value.notificationEnabled === true };
}

export function loadState(storage) {
  try {
    const raw = (storage ?? globalThis.localStorage)?.getItem(STORAGE_KEY);
    return raw ? cleanState(JSON.parse(raw)) : createInitialState();
  } catch {
    return createInitialState();
  }
}

export function saveState(state, storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    if (!target) return false;
    target.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function getTodayActivities(state, now = new Date()) {
  const date = localDate(now);
  const minutes = now.getHours() * 60 + now.getMinutes();
  return state.routines.filter((routine) => routine.days.includes(now.getDay())).map((routine) => {
    const pet = state.pets.find((entry) => entry.id === routine.petId);
    const completed = state.completions.some((entry) => entry.routineId === routine.id && entry.date === date);
    const [hours, mins] = routine.time.split(':').map(Number);
    return { ...routine, pet, completed, overdue: !completed && hours * 60 + mins < minutes, date };
  }).filter((activity) => activity.pet).sort((a, b) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id));
}

export function toggleCompletion(state, routineId, date = localDate()) {
  if (!state.routines.some((routine) => routine.id === routineId) || !isLocalDate(date)) return state;
  const exists = state.completions.some((entry) => entry.routineId === routineId && entry.date === date);
  return { ...state, completions: exists ? state.completions.filter((entry) => !(entry.routineId === routineId && entry.date === date)) : [...state.completions, { routineId, date, completedAt: new Date().toISOString() }] };
}

export function getWeeklyProgress(state, now = new Date()) {
  const validRoutineIds = new Set(state.routines.map((routine) => routine.id));
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + index, 12);
    const dateKey = localDate(date);
    const activities = getTodayActivities(state, date);
    const completedIds = new Set(state.completions
      .filter((entry) => entry.date === dateKey && validRoutineIds.has(entry.routineId))
      .map((entry) => entry.routineId));
    // A later schedule edit must not erase an activity already completed that day.
    const totalIds = new Set([...activities.map((activity) => activity.id), ...completedIds]);
    return { date: dateKey, label: WEEKDAYS[date.getDay()], completed: completedIds.size, total: totalIds.size };
  });
}

const escapeCalendar = (value) => String(value).replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
const calendarDate = (date) => `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;

function foldLine(line) {
  const encoder = new TextEncoder();
  let output = '';
  let length = 0;
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (length + bytes > 75) { output += '\r\n '; length = 1; }
    output += character;
    length += bytes;
  }
  return output;
}

export function createCalendar(state, now = new Date(), locale = 'es') {
  const weekdays = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:${t('calendarProduct', {}, locale)}`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Patitas'];
  for (const routine of state.routines) {
    if (validateRoutine(routine, state)) continue;
    const pet = state.pets.find((entry) => entry.id === routine.petId);
    const [hour, minute] = routine.time.split(':').map(Number);
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0);
    if (start < now) start.setDate(start.getDate() + 1);
    while (!routine.days.includes(start.getDay())) start.setDate(start.getDate() + 1);
    const end = new Date(start.getTime() + routine.duration * 60000);
    const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const summary = escapeCalendar(t('calendarSummary', { title: routineTitle(routine, locale), pet: pet.name }, locale));
    const description = escapeCalendar(t(routine.kind === 'play' ? 'calendarPlay' : 'calendarWalk', { count: routine.duration, pet: pet.name }, locale));
    lines.push('BEGIN:VEVENT', `UID:${encodeURIComponent(routine.id)}@patitas.local`, `DTSTAMP:${stamp}`, `DTSTART:${calendarDate(start)}`, `DTEND:${calendarDate(end)}`, `RRULE:FREQ=WEEKLY;BYDAY=${[...new Set(routine.days)].sort().map((day) => weekdays[day]).join(',')}`, `SUMMARY:${summary}`, `DESCRIPTION:${description}`, 'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', `DESCRIPTION:${summary}`, 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
