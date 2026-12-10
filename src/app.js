import { loadState, saveState, localDate, getTodayActivities, toggleCompletion, getWeeklyProgress, createCalendar, validateRoutine } from './model.js';
import { requestNotifications, startReminderLoop } from './notifications.js';
import { formatDate, formatTime, formatWeekday, getLocale, petBreed, routineTitle, setLocale, t } from './i18n.js';
import { playIntroOnce, replayIntro } from './intro.js';

const paths = {
  paw: '<ellipse cx="12" cy="15.5" rx="5" ry="4"/><ellipse cx="5.5" cy="9.5" rx="2" ry="2.8" transform="rotate(-25 5.5 9.5)"/><ellipse cx="10" cy="5.5" rx="2" ry="2.8"/><ellipse cx="15" cy="5.5" rx="2" ry="2.8"/><ellipse cx="19" cy="10" rx="2" ry="2.8" transform="rotate(25 19 10)"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  heart: '<path d="M20.5 5.5a5 5 0 0 0-7 0L12 7l-1.5-1.5a5 5 0 0 0-7 7L12 21l8.5-8.5a5 5 0 0 0 0-7z"/>',
  sparkles: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  edit: '<path d="m14 5 5 5M4 20l4-1L21 6l-4-4L4 15z"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  leaf: '<path d="M20 3C9 2 3 6 4 14c1 8 15 9 16-11ZM4 21 16 9"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8 12 3 3 5-6"/>'
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.paw}</svg>`;
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const uid = () => globalThis.crypto?.randomUUID?.() || `pet-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const tr = (key, params) => escape(t(key, params));
const dayOrder = [1, 2, 3, 4, 5, 6, 0];
let state = loadState();
let page = 'today';
let filter = 'all';
let toastTimer;
let dialogTrigger;
const app = document.querySelector('#app');
const dialog = document.createElement('dialog');
dialog.className = 'form-dialog';
dialog.setAttribute('aria-labelledby', 'dialog-title');
document.body.append(dialog);
const toast = document.createElement('div');
toast.id = 'toast';
toast.className = 'toast';
toast.setAttribute('role', 'status');
toast.setAttribute('aria-live', 'polite');
document.body.append(toast);

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('visible');
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 6500);
}

function persist(message) {
  if (saveState(state)) {
    if (message) notify(message);
  } else {
    notify(t('storageError'));
  }
  render();
}

const petPortrait = pet => `<svg class="pet-portrait" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pet.species === 'cat'
  ? '<path d="M7 14 6 6l8 5h4l8-5-1 8c2 3 2 7 0 10-2 3-5 4-9 4s-7-1-9-4c-2-3-2-7 0-10Z"/><path d="m8 19-5-1m5 5-5 1m21-5 5-1m-5 5 5 1M13 21l3 2 3-2m-3 2v3"/><circle cx="11.5" cy="17" r="1" fill="currentColor" stroke="none"/><circle cx="20.5" cy="17" r="1" fill="currentColor" stroke="none"/>'
  : '<path d="M9 10c1-4 13-4 14 0l2 10c1 5-3 8-9 8s-10-3-9-8Z"/><path d="M9 10 6 9c-3 0-5 10-3 12 1 2 4 0 5-2m15-9 3-1c3 0 5 10 3 12-1 2-4 0-5-2M13 21l3 2 3-2m-3 2v3"/><circle cx="12" cy="16" r="1" fill="currentColor" stroke="none"/><circle cx="20" cy="16" r="1" fill="currentColor" stroke="none"/>'}</svg>`;
const avatar = (pet, size = '') => `<span class="pet-avatar ${['purple', 'peach', 'green'].includes(pet.color) ? pet.color : 'purple'} ${size}" aria-hidden="true">${petPortrait(pet)}</span>`;
const daysLabel = days => days.length === 7 ? t('everyDay') : dayOrder.filter(day => days.includes(day)).map(day => formatWeekday(day)).join(', ');
const shortDate = date => formatDate(new Date(`${date}T12:00:00`), { day: 'numeric', month: 'short' });
const minutesShort = count => tr('minutesShort', { count });
const routineEditButton = (routine, className = '') => `<button class="icon-button ${className}" data-action="edit-routine" data-id="${escape(routine.id)}" aria-label="${tr('editRoutineLabel', { title: routineTitle(routine) })}">${icon('edit')}</button>`;

function empty(message, action = 'routine', label = 'createRoutine') {
  return `<div class="empty-state">${icon('paw')}<h3>${tr(message)}</h3><p>${tr('emptyDescription')}</p><button class="button secondary" data-action="${action}">${icon('plus')}${tr(label)}</button></div>`;
}

function render() {
  if (state.notificationEnabled && globalThis.Notification?.permission !== 'granted') {
    state = { ...state, notificationEnabled: false };
    saveState(state);
  }
  const locale = getLocale();
  document.documentElement.lang = locale;
  document.title = t('appTitle');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('description'));
  const focused = document.activeElement?.getAttribute('data-focus');
  const today = getTodayActivities(state);
  const remaining = today.filter(item => !item.completed).length;
  const nav = [['today', 'home'], ['pets', 'paw'], ['history', 'calendar'], ['reminders', 'bell']];
  app.innerHTML = `<div class="app-shell">
    <aside class="sidebar">
      <a class="brand" href="#today" aria-label="${tr('brandHome')}"><span class="brand-mark">${icon('paw')}</span>patitas<span class="brand-dot">.</span></a>
      <p class="brand-tagline">${tr('tagline')}</p>
      <nav class="main-nav" aria-label="${tr('navigation')}">
        ${nav.map(([id, symbol]) => `<button class="nav-item ${page === id ? 'active' : ''}" data-page="${id}" data-focus="nav-${id}" ${page === id ? 'aria-current="page"' : ''}>${icon(symbol)}<span>${tr(id)}</span>${id === 'today' && today.length ? `<span class="nav-count">${remaining}</span>` : ''}</button>`).join('')}
      </nav>
      <div class="sidebar-bottom">
        <div class="sidebar-note">${icon('heart')}<p>${tr('sidebarNote')}</p></div>
        <div class="device-note">${icon('shield')}<span>${tr('savedLocally')}</span></div>
      </div>
    </aside>
    <main class="main-content">
      <header class="topbar">
        <div class="topbar-breadcrumb">${icon('paw')}<span>${tr('breadcrumb')}</span></div>
        <div class="topbar-right">
          <span class="topbar-date">${escape(formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }))}</span>
          <div class="language-switch" role="group" aria-label="${tr('language')}">
            <button type="button" data-language="es" data-focus="language-es" lang="es" aria-label="Español" aria-pressed="${locale === 'es'}">ES</button>
            <button type="button" data-language="en" data-focus="language-en" lang="en" aria-label="English" aria-pressed="${locale === 'en'}">EN</button>
          </div>
          <button class="button secondary small" data-action="pet">${icon('plus')}<span>${tr('addPet')}</span></button>
        </div>
      </header>
      <div class="page-content">${page === 'today' ? todayPage(today) : page === 'pets' ? petsPage() : page === 'history' ? historyPage() : remindersPage()}</div>
      <footer class="page-footer"><span>${tr('footer')}</span>${icon('paw')}</footer>
    </main>
  </div>`;
  if (focused) app.querySelector(`[data-focus="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
  playIntroOnce(app);
}

function todayPage(today) {
  const nowTime = new Date().toTimeString().slice(0, 5);
  const pending = today.filter(item => !item.completed);
  const next = pending.find(item => item.time >= nowTime) || pending[0];
  const visible = today.filter(item => filter === 'all' || item.pet.species === filter);
  return `<div class="page-heading"><div><h1>${tr('todayHeading')}</h1><p>${tr('todaySubtitle')}</p></div><span class="today-badge">${icon('sparkles')}${tr('todayBadge')}</span></div>
    <section class="hero-card" aria-label="${tr('heroLabel')}">
      <div class="hero-copy">
        <span class="hero-eyebrow">${tr('heroEyebrow')}</span>
        <h2>${tr('heroHeading1')}<br>${tr('heroHeading2')}</h2>
        <p>${tr('heroDescription1')}<br>${tr('heroDescription2')}</p>
        ${next ? `<div class="next-activity">${icon('clock')}<span>${tr(next.overdue ? 'heroOverdue' : 'heroNext')} <strong>${escape(formatTime(next.time))} · ${escape(next.pet.name)}</strong></span></div><button class="button primary" data-action="show-today">${tr('showActivities')}</button>` : `<div class="next-activity">${icon(today.length ? 'check' : 'paw')}<span>${tr(today.length ? 'allDone' : 'noPlans')}</span></div><button class="button primary" data-action="routine">${icon('plus')}${tr('createRoutine')}</button>`}
        <button type="button" class="intro-replay button ghost small" data-action="replay-intro" data-focus="replay-intro">${tr('replayIntro')}</button>
      </div>
      <img class="hero-art" src="/hero-pets.svg" alt="${tr('heroArt')}" />
    </section>
    <div class="dashboard-grid">
      <section class="today-panel" id="today-activities">
        <div class="section-heading"><div><h2>${tr('plan')} <span class="count-badge">${today.length}</span></h2><p>${tr('sharedSoFar', { completed: today.length - pending.length, total: today.length })}</p></div><button class="button ghost small" data-action="routine">${icon('plus')}${tr('newRoutine')}</button></div>
        <div class="filter-tabs" role="group" aria-label="${tr('filterByPet')}">${[['all', 'all'], ['dog', 'dogs'], ['cat', 'cats']].map(([value, label]) => `<button class="filter-tab ${filter === value ? 'active' : ''}" data-filter="${value}" data-focus="filter-${value}" aria-pressed="${filter === value}">${tr(label)}</button>`).join('')}</div>
        <div class="activity-list">${visible.length ? visible.map(activityRow).join('') : empty(filter === 'all' ? 'emptyToday' : 'emptyFilter')}</div>
        <div class="daily-note">${icon('heart')}${tr('dailyNote')}</div>
      </section>
      <aside class="right-column">
        <section class="family-panel">
          <div class="section-heading"><h2>${tr('family')}</h2><button class="icon-button" data-action="pet" aria-label="${tr('addPet')}">${icon('plus')}</button></div>
          ${state.pets.length ? state.pets.map(pet => `<button class="pet-row" data-action="edit-pet" data-id="${escape(pet.id)}">${avatar(pet)}<span class="pet-row-info"><strong>${escape(pet.name)}</strong><span>${escape(petBreed(pet) || t(pet.species === 'cat' ? 'catCompanion' : 'dogCompanion'))}</span></span></button>`).join('') : `<p class="muted">${tr('firstPet')}</p>`}
          <button class="family-link" data-page="pets">${tr('seePets')}</button>
        </section>
        ${weekPanel()}
      </aside>
    </div>
    ${notificationBanner()}<p class="demo-note">${tr(state.pets.some(pet => ['luna', 'milo', 'coco'].includes(pet.id)) ? 'demoNote' : 'scheduleNote')}</p>`;
}

function activityRow(item) {
  const title = routineTitle(item);
  return `<article class="activity-row ${item.completed ? 'completed' : ''}">
    <div class="activity-time"><strong>${escape(formatTime(item.time))}</strong><span>${tr(item.completed ? 'completed' : item.overdue ? 'pending' : 'scheduled')}</span></div>
    ${avatar(item.pet)}
    <div class="activity-info"><h3>${escape(title)}</h3><p><strong>${escape(item.pet.name)}</strong><span class="meta-separator">·</span>${icon(item.kind === 'play' ? 'sparkles' : 'leaf')}${tr(item.kind)}<span class="meta-separator">·</span>${minutesShort(item.duration)}</p></div>
    <button class="complete-button ${item.completed ? 'is-complete' : ''}" data-action="complete" data-id="${escape(item.id)}" data-focus="complete-${escape(item.id)}" aria-label="${tr(item.completed ? 'undoActivity' : 'completeActivity', { title, pet: item.pet.name })}" aria-pressed="${item.completed}">${icon('check')}<span>${tr(item.completed ? 'done' : 'complete')}</span></button>
    ${routineEditButton(item, 'routine-edit')}
  </article>`;
}

function weekPanel() {
  const week = getWeeklyProgress(state);
  const count = week.reduce((sum, day) => sum + day.completed, 0);
  const max = Math.max(1, ...week.map(day => Math.max(day.total, day.completed)));
  const today = localDate();
  const completedByDay = week.map(day => t(day.completed === 1 ? 'weekDayActivity' : 'weekDayActivities', {
    day: formatDate(new Date(`${day.date}T12:00:00`), { weekday: 'long' }),
    count: day.completed,
  })).join(', ');
  return `<section class="week-panel">
    <div class="section-heading"><h2>${tr('weekTitle')}</h2>${icon('calendar')}</div>
    <div class="week-summary"><strong>${count}</strong><span>${tr(count === 1 ? 'weekMoment' : 'weekMoments')}<br>${tr('lastSevenDays')}</span></div>
    <div class="week-chart" role="img" aria-label="${escape(completedByDay)}">
      ${week.map(day => `<div class="week-day ${day.date === today ? 'current' : ''}"><div class="week-track"><span class="week-bar" style="height:${Math.max(4, day.completed / max * 100)}%" data-empty="${day.completed === 0}"></span></div><span class="week-label">${escape(formatDate(new Date(`${day.date}T12:00:00`), { weekday: 'short' }))}</span></div>`).join('')}
    </div>
    <p class="week-caption">${tr(count ? 'weekCaption' : 'emptyWeekCaption')}</p>
  </section>`;
}

function notificationBanner() {
  return `<section class="notification-banner">
    <span class="notification-icon">${icon('bell')}</span>
    <div><h3>${tr(state.notificationEnabled ? 'notificationBannerOn' : 'notificationBannerOff')}</h3><p>${tr(state.notificationEnabled ? 'notificationBannerOnDescription' : 'notificationBannerOffDescription')}</p></div>
    <button class="button secondary small" data-page="reminders">${tr('configureReminders')}</button>
  </section>`;
}

function petCard(pet) {
  const routines = state.routines.filter(routine => routine.petId === pet.id);
  const breed = petBreed(pet);
  return `<section class="pet-card">
    <div class="pet-card-heading">
      ${avatar(pet, 'large')}
      <div><h2>${escape(pet.name)}</h2><p>${tr(pet.species)}${breed ? ` · ${escape(breed)}` : ''}</p></div>
      <button class="icon-button" data-action="edit-pet" data-id="${escape(pet.id)}" aria-label="${tr('editPet', { pet: pet.name })}">${icon('edit')}</button>
    </div>
    <div class="pet-routines">${routines.length ? routines.map(routine => `<div class="routine-row">
      <span class="routine-icon">${icon(routine.kind === 'play' ? 'sparkles' : 'leaf')}</span>
      <div><strong>${escape(routineTitle(routine))}</strong><p>${escape(formatTime(routine.time))} · ${minutesShort(routine.duration)}</p><small>${escape(daysLabel(routine.days))}</small></div>
      ${routineEditButton(routine)}
    </div>`).join('') : `<p class="muted">${tr('emptyRoutines')}</p>`}</div>
    <div class="pet-card-actions">
      <button class="button ghost small" data-action="routine" data-pet="${escape(pet.id)}">${icon('plus')}${tr('addRoutine')}</button>
      <button class="icon-button danger" data-action="delete-pet" data-id="${escape(pet.id)}" aria-label="${tr('deletePet', { pet: pet.name })}">${icon('trash')}</button>
    </div>
  </section>`;
}

function petsPage() {
  return `<div class="page-heading"><div><h1>${tr('petsHeading')}</h1><p>${tr('petsSubtitle')}</p></div><button class="button primary" data-action="routine">${icon('plus')}${tr('newRoutine')}</button></div>
    ${state.pets.length ? `<div class="pets-grid">${state.pets.map(petCard).join('')}</div>` : empty('emptyPets', 'pet', 'addPet')}
    <div class="care-note">${icon('heart')}<p>${tr('catCare')}</p></div>`;
}

function historyRow(item) {
  const routine = item.routine;
  const pet = state.pets.find(pet => pet.id === routine.petId);
  if (!pet) return '';
  return `<article class="history-row">${avatar(pet)}<div><h3>${escape(routineTitle(routine))}</h3><p>${escape(pet.name)} · ${minutesShort(routine.duration)}</p></div><span class="history-check">${icon('check')}${tr('completed')}</span></article>`;
}

function historyPage() {
  const records = state.completions.map(completion => ({ ...completion, routine: state.routines.find(routine => routine.id === completion.routineId) }))
    .filter(item => item.routine)
    .sort((a, b) => b.date.localeCompare(a.date) || b.completedAt.localeCompare(a.completedAt));
  const groups = Map.groupBy ? Map.groupBy(records, item => item.date) : records.reduce((map, item) => map.set(item.date, [...(map.get(item.date) || []), item]), new Map());
  const today = localDate();
  return `<div class="page-heading"><div><h1>${tr('historyHeading')}</h1><p>${tr('historySubtitle')}</p></div></div>
    <div class="history-layout"><section class="history-panel">
      ${records.length ? [...groups].map(([date, items]) => `<div class="history-group"><h2>${date === today ? tr('today') : escape(shortDate(date))}<span>${tr(items.length === 1 ? 'historyActivity' : 'historyActivities', { count: items.length })}</span></h2>${items.map(historyRow).join('')}</div>`).join('') : empty('emptyHistory', 'show-today', 'seePlan')}
    </section><aside>${weekPanel()}</aside></div>`;
}

function scheduledRoutine(routine) {
  const pet = state.pets.find(pet => pet.id === routine.petId);
  if (!pet) return '';
  return `<article class="routine-row">${avatar(pet)}<div><strong>${escape(routineTitle(routine))} · ${escape(pet.name)}</strong><p>${escape(formatTime(routine.time))} · ${minutesShort(routine.duration)} · ${escape(daysLabel(routine.days))}</p></div>${routineEditButton(routine)}</article>`;
}

function remindersPage() {
  const enabled = state.notificationEnabled;
  return `<div class="page-heading"><div><h1>${tr('remindersHeading')}</h1><p>${tr('remindersSubtitle')}</p></div></div>
    <section class="reminder-settings">
      <div class="settings-row">
        <span class="settings-icon">${icon('bell')}</span>
        <div><h2>${tr('browserAlerts')}</h2><p>${tr('browserAlertsDescription')}</p><span class="status-label ${enabled ? 'enabled' : ''}">${tr(enabled ? 'alertsOn' : 'alertsOff')}</span></div>
        <button class="button ${enabled ? 'secondary' : 'primary'}" data-action="notifications">${tr(enabled ? 'disableAlerts' : 'enableAlerts')}</button>
      </div>
      <div class="settings-row">
        <span class="settings-icon">${icon('calendar')}</span>
        <div><h2>${tr('calendarHeading')}</h2><p>${tr('calendarDescription')}</p><small>${tr('calendarNote')}</small></div>
        <button class="button secondary" data-action="calendar" ${state.routines.length ? '' : 'disabled'}>${icon('download')}${tr('downloadCalendar')}</button>
      </div>
    </section>
    <section class="schedule-panel">
      <div class="section-heading"><h2>${tr('yourRoutines')}</h2><button class="button ghost small" data-action="routine">${icon('plus')}${tr('newRoutine')}</button></div>
      ${state.routines.length ? state.routines.map(scheduledRoutine).join('') : empty('emptySchedule')}
    </section>`;
}

function describeTrigger(element) {
  if (!element || !app.contains(element)) return null;
  const attributes = ['data-action', 'data-id', 'data-pet', 'data-page']
    .filter(name => element.hasAttribute(name))
    .map(name => [name, element.getAttribute(name)]);
  if (!attributes.length) return null;
  const selector = attributes.map(([name, value]) => `[${name}="${CSS.escape(value)}"]`).join('');
  return { selector, index: [...app.querySelectorAll(selector)].indexOf(element) };
}

function restoreDialogFocus() {
  const matching = dialogTrigger && app.querySelectorAll(dialogTrigger.selector);
  const trigger = matching?.[dialogTrigger.index] || matching?.[0];
  const target = trigger || app.querySelector('h1, main');
  if (!trigger) target?.setAttribute('tabindex', '-1');
  target?.focus({ preventScroll: true });
}

function openDialog(title, content, onSubmit) {
  dialog.innerHTML = `<form novalidate><div class="dialog-header"><h2 id="dialog-title">${escape(title)}</h2><button type="button" class="icon-button" data-close aria-label="${tr('close')}">${icon('close')}</button></div>${content}<p id="form-error" class="form-error" role="alert"></p></form>`;
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.querySelectorAll('[data-cancel]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    onSubmit(new FormData(event.currentTarget));
    if (!dialog.open) restoreDialogFocus();
  });
  dialog.showModal();
}

const formError = message => { dialog.querySelector('#form-error').textContent = message; };
const cancelButton = () => `<button type="button" class="button secondary" data-cancel>${tr('cancel')}</button>`;

function petDialog(id) {
  const pet = state.pets.find(pet => pet.id === id);
  const displayedBreed = (pet && petBreed(pet)) || '';
  openDialog(pet ? t('editPet', { pet: pet.name }) : t('petDialogTitle'), `
    <p class="dialog-intro">${tr('petDialogIntro')}</p>
    <div class="form-grid">
      <label class="field full">${tr('name')}<input name="name" required maxlength="40" placeholder="${tr('namePlaceholder')}" value="${escape(pet?.name)}" autofocus /></label>
      <label class="field">${tr('species')}<select name="species"><option value="dog" ${pet?.species !== 'cat' ? 'selected' : ''}>${tr('dog')}</option><option value="cat" ${pet?.species === 'cat' ? 'selected' : ''}>${tr('cat')}</option></select></label>
      <label class="field">${tr('breed')}<input name="breed" maxlength="60" placeholder="${tr('breedPlaceholder')}" value="${escape(displayedBreed)}" /></label>
    </div>
    <div class="dialog-actions">${cancelButton()}<button class="button primary" type="submit">${tr(pet ? 'save' : 'addPet')}</button></div>`, data => {
    const name = String(data.get('name')).trim();
    if (!name) return formError(t('missingPetName'));
    const breed = String(data.get('breed')).trim();
    const record = {
      id: pet?.id || uid(), name, species: data.get('species') === 'cat' ? 'cat' : 'dog',
      breed: pet && breed === displayedBreed ? pet.breed : breed,
      color: pet?.color || ['purple', 'peach', 'green'][state.pets.length % 3],
    };
    state = { ...state, pets: pet ? state.pets.map(item => item.id === pet.id ? record : item) : [...state.pets, record] };
    dialog.close();
    persist(t(pet ? 'saved' : 'petAdded', { pet: name }));
  });
}

function routineDialog(id, selectedPet) {
  if (!state.pets.length) {
    notify(t('petRequired'));
    petDialog();
    return;
  }
  const routine = state.routines.find(item => item.id === id);
  const days = routine?.days || dayOrder;
  const displayedTitle = routine ? routineTitle(routine) : '';
  openDialog(t(routine ? 'editRoutine' : 'routineDialogTitle'), `
    <p class="dialog-intro">${tr('routineDialogIntro')}</p>
    <div class="form-grid">
      <label class="field">${tr('petField')}<select name="petId">${state.pets.map(pet => `<option value="${escape(pet.id)}" ${(routine?.petId || selectedPet) === pet.id ? 'selected' : ''}>${escape(pet.name)}</option>`).join('')}</select></label>
      <label class="field">${tr('activity')}<select name="kind"><option value="walk" ${routine?.kind !== 'play' ? 'selected' : ''}>${tr('walk')}</option><option value="play" ${routine?.kind === 'play' ? 'selected' : ''}>${tr('indoorPlay')}</option></select></label>
      <label class="field full">${tr('routineName')}<input name="title" required maxlength="70" placeholder="${tr('routineNamePlaceholder')}" value="${escape(displayedTitle)}" /></label>
      <label class="field">${tr('time')}<input type="time" name="time" required value="${escape(routine?.time || '08:00')}" /></label>
      <label class="field">${tr('duration')}<input type="number" name="duration" required min="1" max="240" value="${routine?.duration || 20}" /></label>
      <fieldset class="days-field full"><legend>${tr('repeatOn')}</legend><div class="days-picker">${dayOrder.map(day => `<label><input type="checkbox" name="days" value="${day}" aria-label="${escape(formatWeekday(day, 'long'))}" ${days.includes(day) ? 'checked' : ''}/><span>${escape(formatWeekday(day))}</span></label>`).join('')}</div></fieldset>
    </div>
    <div class="dialog-actions">
      ${routine ? `<button type="button" class="button ghost danger" data-delete-routine="${escape(routine.id)}">${icon('trash')}${tr('delete')}</button>` : ''}
      ${cancelButton()}<button class="button primary" type="submit">${tr(routine ? 'save' : 'routineSubmit')}</button>
    </div>`, data => {
    const title = String(data.get('title')).trim();
    const record = {
      id: routine?.id || uid(), petId: String(data.get('petId')),
      title: routine && title === displayedTitle ? routine.title : title,
      kind: data.get('kind'), time: String(data.get('time')),
      duration: Number(data.get('duration')), days: data.getAll('days').map(Number),
    };
    const error = validateRoutine(record, state, getLocale());
    if (error) return formError(error);
    state = { ...state, routines: routine ? state.routines.map(item => item.id === routine.id ? record : item) : [...state.routines, record] };
    dialog.close();
    persist(t('routineSaved'));
  });
  dialog.querySelector('[data-delete-routine]')?.addEventListener('click', () => { dialog.close(); deleteRoutine(id); });
}

function confirmDialog(title, description, action) {
  openDialog(title, `<p class="dialog-intro">${escape(description)}</p><div class="dialog-actions">${cancelButton()}<button type="submit" class="button primary danger">${tr('delete')}</button></div>`, () => { dialog.close(); action(); });
}

function deletePet(id) {
  const pet = state.pets.find(pet => pet.id === id);
  if (!pet) return;
  confirmDialog(t('confirmDeletePet', { pet: pet.name }), t('confirmDeletePetDescription'), () => {
    const routines = new Set(state.routines.filter(item => item.petId === id).map(item => item.id));
    state = {
      ...state,
      pets: state.pets.filter(item => item.id !== id),
      routines: state.routines.filter(item => item.petId !== id),
      completions: state.completions.filter(item => !routines.has(item.routineId)),
    };
    persist(t('petDeleted'));
  });
}

function deleteRoutine(id) {
  confirmDialog(t('confirmDeleteRoutine'), t('confirmDeleteRoutineDescription'), () => {
    state = {
      ...state,
      routines: state.routines.filter(item => item.id !== id),
      completions: state.completions.filter(item => item.routineId !== id),
    };
    persist(t('routineDeleted'));
  });
}

function showToday() {
  page = 'today';
  filter = 'all';
  render();
  document.querySelector('#today-activities')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
}

app.addEventListener('click', async event => {
  const target = event.target.closest('button,a');
  if (!target) return;
  if (target.matches('.brand')) { event.preventDefault(); page = 'today'; render(); return; }
  if (target.dataset.page) { page = target.dataset.page; render(); window.scrollTo({ top: 0 }); return; }
  if (target.dataset.filter) { filter = target.dataset.filter; render(); return; }
  if (target.dataset.language) {
    if (target.dataset.language === getLocale()) return;
    setLocale(target.dataset.language);
    clearTimeout(toastTimer);
    toast.classList.remove('visible');
    toast.textContent = '';
    target.focus({ preventScroll: true });
    render();
    return;
  }
  const { action, id } = target.dataset;
  if (['pet', 'edit-pet', 'routine', 'edit-routine', 'delete-pet'].includes(action)) dialogTrigger = describeTrigger(target);
  if (action === 'pet' || action === 'edit-pet') petDialog(id);
  if (action === 'routine' || action === 'edit-routine') routineDialog(id, target.dataset.pet);
  if (action === 'delete-pet') deletePet(id);
  if (action === 'complete') {
    const wasDone = state.completions.some(item => item.routineId === id && item.date === localDate());
    state = toggleCompletion(state, id);
    persist(t(wasDone ? 'activityUndo' : 'activityCompleted'));
  }
  if (action === 'show-today') showToday();
  if (action === 'replay-intro') replayIntro(app);
  if (action === 'notifications') {
    if (state.notificationEnabled) {
      state = { ...state, notificationEnabled: false };
      persist(t('notificationsDisabled'));
      return;
    }
    target.disabled = true;
    try {
      const result = await requestNotifications(getLocale);
      state = { ...state, notificationEnabled: result.enabled };
      persist(result.message);
    } catch {
      notify(t('notificationError'));
      target.disabled = false;
    }
  }
  if (action === 'calendar') {
    const blob = new Blob([createCalendar(state, new Date(), getLocale())], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = t('calendarFilename');
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    notify(t('calendarDownloaded'));
  }
});

dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
render();
const stopReminders = startReminderLoop({
  getState: () => state,
  getLocale,
  onReminder: activity => notify(t('activityReminder', { title: routineTitle(activity), pet: activity.pet.name })),
});
setInterval(() => { if (!dialog.open && document.visibilityState === 'visible') render(); }, 60000);
window.addEventListener('pagehide', event => { if (!event.persisted) stopReminders(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !dialog.open) render(); });
