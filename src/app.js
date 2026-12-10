import { loadState, saveState, localDate, getTodayActivities, toggleCompletion, getWeeklyProgress, createCalendar, validateRoutine } from './model.js';
import { requestNotifications, startReminderLoop } from './notifications.js';

const paths = {
  paw: '<ellipse cx="12" cy="15.5" rx="5" ry="4"/><ellipse cx="5.5" cy="9.5" rx="2" ry="2.8" transform="rotate(-25 5.5 9.5)"/><ellipse cx="10" cy="5.5" rx="2" ry="2.8"/><ellipse cx="15" cy="5.5" rx="2" ry="2.8"/><ellipse cx="19" cy="10" rx="2" ry="2.8" transform="rotate(25 19 10)"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  heart: '<path d="M20.5 5.5a5 5 0 0 0-7 0L12 7l-1.5-1.5a5 5 0 0 0-7 7L12 21l8.5-8.5a5 5 0 0 0 0-7z"/>',
  sparkles: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  edit: '<path d="m14 5 5 5M4 20l4-1L21 6l-4-4L4 15z"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  leaf: '<path d="M20 3C9 2 3 6 4 14c1 8 15 9 16-11ZM4 21 16 9"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8 12 3 3 5-6"/>'
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.paw}</svg>`;
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const uid = () => globalThis.crypto?.randomUUID?.() || `pet-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const weekdayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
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
  try {
    const result = saveState(state);
    if (result === false) throw new Error('storage');
    if (message) notify(message);
  } catch {
    notify('El navegador no pudo guardar tus cambios. Mantenlos abiertos y revisa el espacio de almacenamiento.');
  }
  render();
}
const petEmoji = pet => pet.species === 'cat' ? '🐈' : '🐕';
const avatar = (pet, size = '') => `<span class="pet-avatar ${['purple','peach','green'].includes(pet.color) ? pet.color : 'purple'} ${size}" aria-hidden="true">${petEmoji(pet)}</span>`;
const daysLabel = days => days.length === 7 ? 'Todos los días' : dayOrder.filter(day => days.includes(day)).map(day => weekdayNames[day]).join(', ');
const shortDate = date => new Date(`${date}T12:00:00`).toLocaleDateString('es', {day:'numeric', month:'short'});
function empty(message, action = 'routine', label = 'Crear una rutina') {
  return `<div class="empty-state">${icon('paw')}<h3>${escape(message)}</h3><p>Los pequeños momentos juntos empiezan aquí.</p><button class="button secondary" data-action="${action}">${icon('plus')}${label}</button></div>`;
}
function render() {
  if (state.notificationEnabled && globalThis.Notification?.permission !== 'granted') {
    state = {...state, notificationEnabled: false};
    saveState(state);
  }
  const focused = document.activeElement?.getAttribute('data-focus');
  const today = getTodayActivities(state);
  const completed = today.filter(item => item.completed).length;
  const nav = [{id:'today',text:'Hoy',icon:'home'}, {id:'pets',text:'Mis mascotas',icon:'paw'}, {id:'history',text:'Historial',icon:'calendar'}, {id:'reminders',text:'Recordatorios',icon:'bell'}];
  app.innerHTML = `<div class="app-shell">
    <aside class="sidebar"><a class="brand" href="#today" aria-label="Patitas, ir a Hoy"><span class="brand-mark">${icon('paw')}</span>patitas<span class="brand-dot">.</span></a><p class="brand-tagline">Pequeños paseos, grandes días.</p>
    <nav class="main-nav" aria-label="Navegación principal">${nav.map(item => `<button class="nav-item ${page === item.id ? 'active' : ''}" data-page="${item.id}" data-focus="nav-${item.id}" ${page === item.id ? 'aria-current="page"' : ''}>${icon(item.icon)}<span>${item.text}</span>${item.id === 'today' && today.length ? `<span class="nav-count">${today.length - completed}</span>` : ''}</button>`).join('')}</nav>
    <div class="sidebar-bottom"><div class="sidebar-note">${icon('heart')}<p>Su mundo es más bonito<br>cuando lo comparten contigo.</p></div><div class="device-note">${icon('shield')}<span>Guardado en este dispositivo</span></div></div></aside>
    <main class="main-content"><header class="topbar"><div class="topbar-breadcrumb">${icon('paw')}<span>Tu día con ellos</span></div><div class="topbar-right"><span class="topbar-date">${new Date().toLocaleDateString('es', {weekday:'long',day:'numeric',month:'long'})}</span><button class="button secondary small" data-action="pet">${icon('plus')}<span>Añadir mascota</span></button></div></header>
    <div class="page-content">${page === 'today' ? todayPage(today) : page === 'pets' ? petsPage() : page === 'history' ? historyPage() : remindersPage()}</div>
    <footer class="page-footer"><span>Hecho para quienes dejan huellitas en tu vida.</span>${icon('paw')}</footer></main></div>`;
  if (focused) app.querySelector(`[data-focus="${CSS.escape(focused)}"]`)?.focus({preventScroll:true});
}
function todayPage(today) {
  const nowTime = new Date().toTimeString().slice(0,5);
  const pending = today.filter(item => !item.completed);
  const next = pending.find(item => item.time >= nowTime) || pending[0];
  const completed = today.length - pending.length;
  const visible = today.filter(item => filter === 'all' || item.pet.species === filter);
  return `<div class="page-heading"><div><h1>Su momento favorito del día.</h1><p>Un poco de aire fresco. Mucho tiempo juntos.</p></div><span class="today-badge">${icon('sparkles')}Cada paseo cuenta</span></div>
    <section class="hero-card" aria-label="Tu próximo momento juntos"><div class="hero-copy"><span class="hero-eyebrow">La felicidad tiene cuatro patas</span><h2>Un paseo pequeño.<br>Una alegría enorme.</h2><p>Ellos ponen la emoción.<br>Nosotros te recordamos el momento.</p>${next ? `<div class="next-activity">${icon('clock')}<span>${next.overdue ? 'Pendiente de hoy' : 'Tu próximo momento'} <strong>${escape(next.time)} · ${escape(next.pet.name)}</strong></span></div><button class="button primary" data-action="show-today">Ver las actividades ${icon('arrow')}</button>` : `<div class="next-activity">${icon(today.length ? 'check' : 'paw')}<span>${today.length ? '¡Todo listo por hoy! Qué bonito equipo.' : 'Hagamos espacio para su momento favorito.'}</span></div><button class="button primary" data-action="routine">${icon('plus')}Crear una rutina</button>`}</div><img class="hero-art" src="/hero-pets.svg" alt="Un perro y un gato disfrutando un día juntos" /></section>
    <div class="dashboard-grid"><section class="today-panel" id="today-activities"><div class="section-heading"><div><h2>El plan de hoy <span class="count-badge">${today.length}</span></h2><p>${completed} de ${today.length} momentos compartidos</p></div><button class="button ghost small" data-action="routine">${icon('plus')}Nueva rutina</button></div>
    <div class="filter-tabs" role="group" aria-label="Filtrar actividades por mascota">${[['all','Todas'],['dog','Perros'],['cat','Gatos']].map(([value,label]) => `<button class="filter-tab ${filter === value ? 'active' : ''}" data-filter="${value}" data-focus="filter-${value}" aria-pressed="${filter === value}">${label}</button>`).join('')}</div>
    <div class="activity-list">${visible.length ? visible.map(activityRow).join('') : empty(filter === 'all' ? 'Hoy hay espacio para una nueva aventura.' : 'Sin actividades para este filtro.')}</div>
    <div class="daily-note">${icon('heart')}Lo importante es el ratito que pasan juntos.</div></section><aside class="right-column"><section class="family-panel"><div class="section-heading"><h2>Tu pequeña familia</h2><button class="icon-button" data-action="pet" aria-label="Añadir mascota">${icon('plus')}</button></div>${state.pets.length ? state.pets.map(pet => `<button class="pet-row" data-action="edit-pet" data-id="${escape(pet.id)}">${avatar(pet)}<span class="pet-row-info"><strong>${escape(pet.name)}</strong><span>${escape(pet.breed || (pet.species === 'cat' ? 'Compañero felino' : 'Compañero canino'))}</span></span>${icon('arrow')}</button>`).join('') : '<p class="muted">Añade a tu primer compañero.</p>'}<button class="family-link" data-page="pets">Ver mis mascotas ${icon('arrow')}</button></section>${weekPanel()}</aside></div>
    ${notificationBanner()}<p class="demo-note">${state.pets.some(pet => ['luna','milo','coco'].includes(pet.id)) ? 'Incluye mascotas de ejemplo. Personalízalas a tu gusto en Mis mascotas.' : 'Tus rutinas, a su ritmo. Puedes cambiar los horarios cuando quieras.'}</p>`;
}
function activityRow(item) {
  return `<article class="activity-row ${item.completed ? 'completed' : ''}"><div class="activity-time"><strong>${escape(item.time)}</strong><span>${item.completed ? 'Completado' : item.overdue ? 'Pendiente' : 'Programado'}</span></div>${avatar(item.pet)}<div class="activity-info"><h3>${escape(item.title)}</h3><p><strong>${escape(item.pet.name)}</strong><span class="meta-separator">·</span>${icon(item.kind === 'play' ? 'sparkles' : 'leaf')}${item.kind === 'play' ? 'Juego' : 'Paseo'}<span class="meta-separator">·</span>${item.duration} min</p></div><button class="complete-button ${item.completed ? 'is-complete' : ''}" data-action="complete" data-id="${escape(item.id)}" data-focus="complete-${escape(item.id)}" aria-label="${item.completed ? 'Deshacer' : 'Completar'} ${escape(item.title)} de ${escape(item.pet.name)}" aria-pressed="${item.completed}">${icon('check')}<span>${item.completed ? '¡Hecho!' : 'Completar'}</span></button><button class="icon-button routine-edit" data-action="edit-routine" data-id="${escape(item.id)}" aria-label="Editar ${escape(item.title)}">${icon('edit')}</button></article>`;
}
function weekPanel() {
  const week = getWeeklyProgress(state);
  const count = week.reduce((sum, day) => sum + day.completed, 0);
  const max = Math.max(1, ...week.map(day => day.total), ...week.map(day => day.completed));
  return `<section class="week-panel"><div class="section-heading"><h2>Juntos esta semana</h2>${icon('calendar')}</div><div class="week-summary"><strong>${count}</strong><span>momentos compartidos<br>en los últimos 7 días</span></div><div class="week-chart" role="img" aria-label="${escape(week.map(day => `${day.label}: ${day.completed} actividades completadas`).join(', '))}">${week.map(day => `<div class="week-day ${day.date === localDate(new Date()) ? 'current' : ''}"><div class="week-track"><span class="week-bar" style="height:${Math.max(4, day.completed / max * 100)}%" data-empty="${day.completed === 0}"></span></div><span class="week-label">${escape(day.label)}</span></div>`).join('')}</div><p class="week-caption">${count ? 'Cada momento suma. Sigan así.' : 'Su primera huellita de la semana empieza hoy.'}</p></section>`;
}
function notificationBanner() {
  return `<section class="notification-banner"><span class="notification-icon">${icon('bell')}</span><div><h3>${state.notificationEnabled ? 'Un aviso para su momento juntos.' : 'Que su paseo tenga un lugar en tu día.'}</h3><p>${state.notificationEnabled ? 'Los avisos funcionan mientras Patitas está abierta.' : 'Activa los avisos o lleva tus rutinas al calendario.'}</p></div><button class="button secondary small" data-page="reminders">Configurar recordatorios ${icon('arrow')}</button></section>`;
}
function petsPage() {
  return `<div class="page-heading"><div><h1>Tu pequeña familia.</h1><p>Cada personalidad, su propia rutina.</p></div><button class="button primary" data-action="routine">${icon('plus')}Nueva rutina</button></div>${state.pets.length ? `<div class="pets-grid">${state.pets.map(pet => `<section class="pet-card"><div class="pet-card-heading">${avatar(pet, 'large')}<div><h2>${escape(pet.name)}</h2><p>${pet.species === 'cat' ? 'Gato' : 'Perro'}${pet.breed ? ` · ${escape(pet.breed)}` : ''}</p></div><button class="icon-button" data-action="edit-pet" data-id="${escape(pet.id)}" aria-label="Editar a ${escape(pet.name)}">${icon('edit')}</button></div><div class="pet-routines">${state.routines.filter(routine => routine.petId === pet.id).map(routine => `<div class="routine-row"><span class="routine-icon">${icon(routine.kind === 'play' ? 'sparkles' : 'leaf')}</span><div><strong>${escape(routine.title)}</strong><p>${escape(routine.time)} · ${routine.duration} min</p><small>${daysLabel(routine.days)}</small></div><button class="icon-button" data-action="edit-routine" data-id="${escape(routine.id)}" aria-label="Editar ${escape(routine.title)}">${icon('edit')}</button></div>`).join('') || '<p class="muted">Su próxima aventura empieza con una rutina.</p>'}</div><div class="pet-card-actions"><button class="button ghost small" data-action="routine" data-pet="${escape(pet.id)}">${icon('plus')}Añadir rutina</button><button class="icon-button danger" data-action="delete-pet" data-id="${escape(pet.id)}" aria-label="Eliminar a ${escape(pet.name)}">${icon('trash')}</button></div></section>`).join('')}</div>` : empty('Conozcamos a tu familia.', 'pet', 'Añadir mascota')}<div class="care-note">${icon('heart')}<p>Los gatos también tienen su momento: puedes elegir juego en casa o un paseo con arnés si ya están acostumbrados.</p></div>`;
}
function historyPage() {
  const records = state.completions.map(completion => ({...completion, routine:state.routines.find(routine => routine.id === completion.routineId)})).filter(item => item.routine).sort((a,b) => b.date.localeCompare(a.date) || b.completedAt.localeCompare(a.completedAt));
  const groups = Map.groupBy ? Map.groupBy(records, item => item.date) : records.reduce((map,item) => map.set(item.date,[...(map.get(item.date)||[]),item]),new Map());
  return `<div class="page-heading"><div><h1>Una historia de huellitas.</h1><p>Esos ratitos que hacen más bonita su vida.</p></div></div><div class="history-layout"><section class="history-panel">${records.length ? [...groups].map(([date,items]) => `<div class="history-group"><h2>${date === localDate(new Date()) ? 'Hoy' : shortDate(date)}<span>${items.length} ${items.length === 1 ? 'actividad' : 'actividades'}</span></h2>${items.map(item => {const pet = state.pets.find(pet => pet.id === item.routine.petId);return pet ? `<article class="history-row">${avatar(pet)}<div><h3>${escape(item.routine.title)}</h3><p>${escape(pet.name)} · ${item.routine.duration} min</p></div><span class="history-check">${icon('check')}Completado</span></article>` : '';}).join('')}</div>`).join('') : empty('Las primeras huellitas están por venir.', 'show-today', 'Ver el plan de hoy')}</section><aside>${weekPanel()}</aside></div>`;
}
function remindersPage() {
  return `<div class="page-heading"><div><h1>Nos acordamos contigo.</h1><p>Un recordatorio, una cola que empieza a moverse.</p></div></div><section class="reminder-settings"><div class="settings-row"><span class="settings-icon">${icon('bell')}</span><div><h2>Avisos del navegador</h2><p>Recibe un aviso a la hora de cada actividad mientras Patitas esté abierta en este navegador.</p><span class="status-label ${state.notificationEnabled ? 'enabled' : ''}">${state.notificationEnabled ? 'Avisos activados' : 'Avisos por activar'}</span></div><button class="button ${state.notificationEnabled ? 'secondary' : 'primary'}" data-action="notifications">${state.notificationEnabled ? 'Desactivar avisos' : 'Activar avisos'}</button></div><div class="settings-row"><span class="settings-icon">${icon('calendar')}</span><div><h2>También en tu calendario</h2><p>Descarga tus rutinas e impórtalas en el calendario del teléfono. Incluyen un aviso 10 minutos antes, incluso cuando Patitas esté cerrada.</p><small>Comprueba que las notificaciones estén activadas en tu calendario. Si cambias una rutina, actualízala allí también.</small></div><button class="button secondary" data-action="calendar" ${state.routines.length ? '' : 'disabled'}>${icon('download')}Descargar calendario</button></div></section><section class="schedule-panel"><div class="section-heading"><h2>Tus rutinas</h2><button class="button ghost small" data-action="routine">${icon('plus')}Nueva rutina</button></div>${state.routines.length ? state.routines.map(routine => {const pet=state.pets.find(pet=>pet.id===routine.petId); return pet ? `<article class="routine-row">${avatar(pet)}<div><strong>${escape(routine.title)} · ${escape(pet.name)}</strong><p>${escape(routine.time)} · ${routine.duration} min · ${daysLabel(routine.days)}</p></div><button class="icon-button" data-action="edit-routine" data-id="${escape(routine.id)}" aria-label="Editar ${escape(routine.title)}">${icon('edit')}</button></article>` : '';}).join('') : empty('Prepara su primera rutina.')}</section>`;
}

function describeTrigger(element) {
  if (!element || !app.contains(element)) return null;
  const attributes = ['data-action', 'data-id', 'data-pet', 'data-page']
    .filter(name => element.hasAttribute(name))
    .map(name => [name, element.getAttribute(name)]);
  if (!attributes.length) return null;
  const selector = attributes.map(([name, value]) => `[${name}="${CSS.escape(value)}"]`).join('');
  return {selector, index: [...app.querySelectorAll(selector)].indexOf(element)};
}
function restoreDialogFocus() {
  const matching = dialogTrigger && app.querySelectorAll(dialogTrigger.selector);
  const trigger = matching?.[dialogTrigger.index] || matching?.[0];
  const target = trigger || app.querySelector('h1, main');
  if (!trigger) target?.setAttribute('tabindex', '-1');
  target?.focus({preventScroll: true});
}
function openDialog(title, content, onSubmit) {
  dialog.innerHTML = `<form><div class="dialog-header"><h2 id="dialog-title">${escape(title)}</h2><button type="button" class="icon-button" data-close aria-label="Cerrar">${icon('close')}</button></div>${content}<p id="form-error" class="form-error" role="alert"></p></form>`;
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.querySelectorAll('[data-cancel]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.querySelector('form').addEventListener('submit', event => {event.preventDefault();onSubmit(new FormData(event.currentTarget));if(!dialog.open)restoreDialogFocus();});
  dialog.showModal();
}
const formError = message => {dialog.querySelector('#form-error').textContent = message;};
function petDialog(id) {
  const pet = state.pets.find(pet=>pet.id===id);
  openDialog(pet ? `Editar a ${pet.name}` : 'Una nueva huellita en la familia', `<p class="dialog-intro">Empecemos por conocer a tu compañero.</p><div class="form-grid"><label class="field full">Nombre<input name="name" required maxlength="40" placeholder="¿Cómo se llama?" value="${escape(pet?.name||'')}" autofocus /></label><label class="field">Especie<select name="species"><option value="dog" ${pet?.species!=='cat'?'selected':''}>Perro</option><option value="cat" ${pet?.species==='cat'?'selected':''}>Gato</option></select></label><label class="field">Raza (opcional)<input name="breed" maxlength="60" placeholder="Mestizo, yorkie…" value="${escape(pet?.breed||'')}" /></label></div><div class="dialog-actions"><button type="button" class="button secondary" data-cancel>Cancelar</button><button class="button primary" type="submit">${pet?'Guardar cambios':'Añadir mascota'}</button></div>`, data => {
    const name = String(data.get('name')).trim();
    if(!name) return formError('Escribe el nombre de tu mascota.');
    const record = {id:pet?.id||uid(),name,species:data.get('species')==='cat'?'cat':'dog',breed:String(data.get('breed')).trim(),color:pet?.color||['purple','peach','green'][state.pets.length%3]};
    state = {...state,pets:pet?state.pets.map(item=>item.id===pet.id?record:item):[...state.pets,record]};
    dialog.close();persist(pet?'Cambios guardados.':`¡${name} ya es parte de la familia!`);
  });
}
function routineDialog(id, selectedPet) {
  if(!state.pets.length) {notify('Primero añade una mascota para crear su rutina.');petDialog();return;}
  const routine = state.routines.find(item=>item.id===id);
  const days = routine?.days||dayOrder;
  openDialog(routine?'Editar rutina':'Un momento para compartir', `<p class="dialog-intro">Elige cuándo y cómo van a disfrutar juntos.</p><div class="form-grid"><label class="field">Mascota<select name="petId">${state.pets.map(pet=>`<option value="${escape(pet.id)}" ${(routine?.petId||selectedPet)===pet.id?'selected':''}>${escape(pet.name)}</option>`).join('')}</select></label><label class="field">Actividad<select name="kind"><option value="walk" ${routine?.kind!=='play'?'selected':''}>Paseo</option><option value="play" ${routine?.kind==='play'?'selected':''}>Juego en casa</option></select></label><label class="field full">Nombre de la rutina<input name="title" required maxlength="70" placeholder="Paseo por el parque" value="${escape(routine?.title||'')}" /></label><label class="field">Hora<input type="time" name="time" required value="${escape(routine?.time||'08:00')}" /></label><label class="field">Duración en minutos<input type="number" name="duration" required min="1" max="240" value="${routine?.duration||20}" /></label><fieldset class="days-field full"><legend>Repetir los días</legend><div class="days-picker">${dayOrder.map(day=>`<label><input type="checkbox" name="days" value="${day}" ${days.includes(day)?'checked':''}/><span>${weekdayNames[day]}</span></label>`).join('')}</div></fieldset></div><div class="dialog-actions">${routine?`<button type="button" class="button ghost danger" data-delete-routine="${escape(routine.id)}">${icon('trash')}Eliminar</button>`:''}<button type="button" class="button secondary" data-cancel>Cancelar</button><button class="button primary" type="submit">${routine?'Guardar cambios':'Crear rutina'}</button></div>`,data=>{
    const record={id:routine?.id||uid(),petId:String(data.get('petId')),title:String(data.get('title')).trim(),kind:data.get('kind'),time:String(data.get('time')),duration:Number(data.get('duration')),days:data.getAll('days').map(Number)};
    const error=validateRoutine(record,state);if(error)return formError(error);
    state={...state,routines:routine?state.routines.map(item=>item.id===routine.id?record:item):[...state.routines,record]};
    dialog.close();persist('Rutina guardada. Ya tiene su lugar en el día.');
  });
  dialog.querySelector('[data-delete-routine]')?.addEventListener('click',()=>{dialog.close();deleteRoutine(id);});
}
function confirmDialog(title, description, action) {
  openDialog(title,`<p class="dialog-intro">${escape(description)}</p><div class="dialog-actions"><button type="button" class="button secondary" data-cancel>Cancelar</button><button type="submit" class="button primary danger">Eliminar</button></div>`,()=>{dialog.close();action();});
}
function deletePet(id) {
  const pet=state.pets.find(pet=>pet.id===id);if(!pet)return;
  confirmDialog(`¿Eliminar a ${pet.name}?`,'También se eliminarán sus rutinas y su historial de este dispositivo.',()=>{const routines=new Set(state.routines.filter(item=>item.petId===id).map(item=>item.id));state={...state,pets:state.pets.filter(item=>item.id!==id),routines:state.routines.filter(item=>item.petId!==id),completions:state.completions.filter(item=>!routines.has(item.routineId))};persist('Mascota eliminada.');});
}
function deleteRoutine(id) {
  confirmDialog('¿Eliminar esta rutina?','Se eliminarán esta rutina y sus registros del historial.',()=>{state={...state,routines:state.routines.filter(item=>item.id!==id),completions:state.completions.filter(item=>item.routineId!==id)};persist('Rutina eliminada.');});
}
function showToday() {page='today';filter='all';render();document.querySelector('#today-activities')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}
app.addEventListener('click',async event=>{
  const target=event.target.closest('button,a');if(!target)return;
  if(target.matches('.brand')) {event.preventDefault();page='today';render();return;}
  if(target.dataset.page){page=target.dataset.page;render();window.scrollTo({top:0});return;}
  if(target.dataset.filter){filter=target.dataset.filter;render();return;}
  const {action,id}=target.dataset;
  if (['pet', 'edit-pet', 'routine', 'edit-routine', 'delete-pet'].includes(action)) dialogTrigger = describeTrigger(target);
  if(action==='pet'||action==='edit-pet')petDialog(id);
  if(action==='routine'||action==='edit-routine')routineDialog(id,target.dataset.pet);
  if(action==='delete-pet')deletePet(id);
  if(action==='complete') {const wasDone=state.completions.some(item=>item.routineId===id&&item.date===localDate(new Date()));state=toggleCompletion(state,id);persist(wasDone?'Actividad de nuevo pendiente.':'¡Un momento más juntos! Actividad completada.');}
  if(action==='show-today')showToday();
  if(action==='notifications'){
    if(state.notificationEnabled){state={...state,notificationEnabled:false};persist('Avisos del navegador desactivados.');return;}
    target.disabled=true;
    try{const result=await requestNotifications();state={...state,notificationEnabled:result.enabled};persist(result.message);}catch{notify('No pudimos activar los avisos. Revisa los permisos del navegador.');target.disabled=false;}
  }
  if(action==='calendar'){
    const blob=new Blob([createCalendar(state)],{type:'text/calendar;charset=utf-8'});const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download='patitas-rutinas.ics';document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);notify('Calendario descargado. Impórtalo en tu app de calendario y comprueba sus avisos.');
  }
});
dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
render();
const stopReminders=startReminderLoop({getState:()=>state,onReminder:activity=>notify(`Es hora de ${activity.title.toLowerCase()} con ${activity.pet.name}. ¡A compartir un ratito!`)});
setInterval(()=>{if(!dialog.open&&document.visibilityState==='visible')render();},60000);
window.addEventListener('pagehide',event=>{if(!event.persisted)stopReminders();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!dialog.open)render();});
