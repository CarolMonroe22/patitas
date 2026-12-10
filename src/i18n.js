export const LANGUAGE_STORAGE_KEY = 'patitas-language';

const messages = {
  appTitle: ['Patitas · Su momento favorito del día', 'Patitas · Their favorite time of day'],
  description: ['Un poquito de aire, un montón de felicidad. Organiza los paseos y el juego de tus perros y gatos con Patitas.', 'Make time for fresh air and happy paws. Plan walks and playtime for your dogs and cats with Patitas.'],
  brandHome: ['Patitas, ir a Hoy', 'Patitas, go to Today'],
  tagline: ['Pequeños paseos, grandes días.', 'Little walks, big days.'],
  navigation: ['Navegación principal', 'Main navigation'],
  today: ['Hoy', 'Today'],
  pets: ['Mis mascotas', 'My pets'],
  history: ['Historial', 'History'],
  reminders: ['Recordatorios', 'Reminders'],
  sidebarNote: ['Su mundo es más bonito cuando lo comparten contigo.', 'Their world is brighter when they share it with you.'],
  savedLocally: ['Guardado en este dispositivo', 'Saved on this device'],
  breadcrumb: ['Tu día con ellos', 'Your day together'],
  language: ['Idioma', 'Language'],
  addPet: ['Añadir mascota', 'Add a pet'],
  footer: ['Hecho para quienes dejan huellitas en tu vida.', 'Made for the little paws that leave a mark on your life.'],
  storageError: ['El navegador no pudo guardar tus cambios. Mantén Patitas abierta y revisa el espacio de almacenamiento.', 'Your browser could not save your changes. Keep Patitas open and check your storage settings.'],
  everyDay: ['Todos los días', 'Every day'],
  emptyDescription: ['Los pequeños momentos juntos empiezan aquí.', 'Little moments together start here.'],
  createRoutine: ['Crear una rutina', 'Create a routine'],
  todayHeading: ['Su momento favorito del día.', 'Their favorite time of day.'],
  todaySubtitle: ['Un poco de aire fresco. Mucho tiempo juntos.', 'A little fresh air. More time together.'],
  todayBadge: ['Cada paseo cuenta', 'Every walk counts'],
  heroLabel: ['Su próximo momento juntos', 'Your next moment together'],
  heroEyebrow: ['La felicidad tiene cuatro patas', 'Happiness has four paws'],
  heroHeading1: ['Un paseo pequeño.', 'A little walk.'],
  heroHeading2: ['Una alegría enorme.', 'A whole lot of joy.'],
  heroDescription1: ['Ellos ponen la emoción.', 'They bring the excitement.'],
  heroDescription2: ['Nosotros te recordamos el momento.', 'We’ll remind you when it’s time.'],
  heroOverdue: ['Pendiente de hoy', 'Still to do today'],
  heroNext: ['Tu próximo momento', 'Coming up next'],
  showActivities: ['Ver las actividades', 'See today’s activities'],
  allDone: ['¡Todo listo por hoy! Qué bonito equipo.', 'All done for today. What a team!'],
  noPlans: ['Hagamos espacio para su momento favorito.', 'Let’s make room for their favorite part of the day.'],
  heroArt: ['Un perro y un gato disfrutando un día juntos', 'A dog and cat enjoying the day together'],
  replayIntro: ['Repetir bienvenida', 'Replay welcome'],
  plan: ['El plan de hoy', 'Today’s plan'],
  sharedSoFar: ['{completed} de {total} momentos compartidos', '{completed} of {total} moments shared'],
  newRoutine: ['Nueva rutina', 'New routine'],
  filterByPet: ['Filtrar actividades por mascota', 'Filter activities by pet'],
  all: ['Todas', 'All'],
  dogs: ['Perros', 'Dogs'],
  cats: ['Gatos', 'Cats'],
  emptyToday: ['Hoy hay espacio para una nueva aventura.', 'There’s room for a new adventure today.'],
  emptyFilter: ['Sin actividades para este filtro.', 'No activities match this filter.'],
  dailyNote: ['Lo importante es el ratito que pasan juntos.', 'The time you spend together is what matters.'],
  family: ['Tu pequeña familia', 'Your little family'],
  catCompanion: ['Compañero felino', 'Feline friend'],
  dogCompanion: ['Compañero canino', 'Canine friend'],
  firstPet: ['Añade a tu primer compañero.', 'Add your first companion.'],
  seePets: ['Ver mis mascotas', 'See my pets'],
  demoNote: ['Incluye mascotas de ejemplo. Personalízalas a tu gusto en Mis mascotas.', 'Patitas starts with example pets. Make them your own in My pets.'],
  scheduleNote: ['Tus rutinas, a su ritmo. Puedes cambiar los horarios cuando quieras.', 'Make these routines work for you. You can change the schedule anytime.'],
  completed: ['Completado', 'Completed'],
  pending: ['Pendiente', 'Overdue'],
  scheduled: ['Programado', 'Scheduled'],
  play: ['Juego', 'Play'],
  walk: ['Paseo', 'Walk'],
  minutesShort: ['{count} min', '{count} min'],
  undoActivity: ['Deshacer {title} de {pet}', 'Undo {title} for {pet}'],
  completeActivity: ['Completar {title} de {pet}', 'Complete {title} for {pet}'],
  done: ['¡Hecho!', 'Done!'],
  complete: ['Completar', 'Complete'],
  editRoutineLabel: ['Editar {title}', 'Edit {title}'],
  weekTitle: ['Juntos esta semana', 'Together this week'],
  weekMoment: ['momento compartido', 'moment shared'],
  weekMoments: ['momentos compartidos', 'moments shared'],
  lastSevenDays: ['en los últimos 7 días', 'over the last 7 days'],
  weekDayActivity: ['{day}. {count} actividad completada', '{day}. {count} activity completed'],
  weekDayActivities: ['{day}. {count} actividades completadas', '{day}. {count} activities completed'],
  weekCaption: ['Cada momento suma. Sigan así.', 'Every moment adds up. Keep it going.'],
  emptyWeekCaption: ['Su primera huellita de la semana empieza hoy.', 'Make your first little pawprint of the week today.'],
  notificationBannerOn: ['Un aviso para su momento juntos.', 'A reminder for your time together.'],
  notificationBannerOff: ['Que su paseo tenga un lugar en tu día.', 'Make time for their walk.'],
  notificationBannerOnDescription: ['Los avisos funcionan mientras Patitas está abierta.', 'Reminders work while Patitas is open.'],
  notificationBannerOffDescription: ['Activa los avisos o lleva tus rutinas al calendario.', 'Turn on browser reminders or add your routines to your calendar.'],
  configureReminders: ['Configurar recordatorios', 'Set up reminders'],
  petsHeading: ['Tu pequeña familia.', 'Your little family.'],
  petsSubtitle: ['Cada personalidad, su propia rutina.', 'A routine for every personality.'],
  cat: ['Gato', 'Cat'],
  dog: ['Perro', 'Dog'],
  editPet: ['Editar a {pet}', 'Edit {pet}'],
  emptyRoutines: ['Su próxima aventura empieza con una rutina.', 'Their next adventure starts with a routine.'],
  addRoutine: ['Añadir rutina', 'Add a routine'],
  deletePet: ['Eliminar a {pet}', 'Delete {pet}'],
  emptyPets: ['Conozcamos a tu familia.', 'Let’s meet your family.'],
  catCare: ['Los gatos también tienen su momento: puedes elegir juego en casa o un paseo con arnés si ya están acostumbrados.', 'Cats get their own time, too. Try playing at home or going for a walk if they’re already comfortable in a harness.'],
  historyHeading: ['Una historia de huellitas.', 'A trail of little pawprints.'],
  historySubtitle: ['Esos ratitos que hacen más bonita su vida.', 'The little moments that make their days brighter.'],
  historyActivity: ['{count} actividad', '{count} activity'],
  historyActivities: ['{count} actividades', '{count} activities'],
  emptyHistory: ['Las primeras huellitas están por venir.', 'The first pawprints are still ahead.'],
  seePlan: ['Ver el plan de hoy', 'See today’s plan'],
  remindersHeading: ['Nos acordamos contigo.', 'We’ll help you remember.'],
  remindersSubtitle: ['Un recordatorio, una cola que empieza a moverse.', 'A little reminder to get tails wagging.'],
  browserAlerts: ['Avisos del navegador', 'Browser reminders'],
  browserAlertsDescription: ['Recibe un aviso a la hora de cada actividad mientras Patitas esté abierta en este navegador.', 'Get a reminder when each activity starts while Patitas is open in this browser.'],
  alertsOn: ['Avisos activados', 'Reminders on'],
  alertsOff: ['Avisos por activar', 'Reminders off'],
  disableAlerts: ['Desactivar avisos', 'Turn off reminders'],
  enableAlerts: ['Activar avisos', 'Turn on reminders'],
  calendarHeading: ['También en tu calendario', 'In your calendar, too'],
  calendarDescription: ['Descarga tus rutinas e impórtalas en el calendario del teléfono. Incluyen un aviso 10 minutos antes, incluso cuando Patitas esté cerrada.', 'Download your routines and import them into your phone’s calendar. Each comes with a reminder 10 minutes before it starts, even when Patitas is closed.'],
  calendarNote: ['Comprueba que las notificaciones estén activadas en tu calendario. Si cambias una rutina, actualízala allí también.', 'Check that calendar notifications are turned on. If you change a routine, update it in your calendar too.'],
  downloadCalendar: ['Descargar calendario', 'Download calendar'],
  yourRoutines: ['Tus rutinas', 'Your routines'],
  emptySchedule: ['Prepara su primera rutina.', 'Set up their first routine.'],
  close: ['Cerrar', 'Close'],
  petDialogTitle: ['Una nueva huellita en la familia', 'A new paw in the family'],
  petDialogIntro: ['Empecemos por conocer a tu compañero.', 'Let’s get to know your companion.'],
  name: ['Nombre', 'Name'],
  namePlaceholder: ['¿Cómo se llama?', 'What’s their name?'],
  species: ['Especie', 'Species'],
  breed: ['Raza (opcional)', 'Breed (optional)'],
  breedPlaceholder: ['Mestizo, yorkie…', 'Mixed breed, Yorkie…'],
  cancel: ['Cancelar', 'Cancel'],
  save: ['Guardar cambios', 'Save changes'],
  missingPetName: ['Escribe el nombre de tu mascota.', 'Enter your pet’s name.'],
  saved: ['Cambios guardados.', 'Changes saved.'],
  petAdded: ['¡{pet} ya es parte de la familia!', '{pet} is part of the family!'],
  petRequired: ['Primero añade una mascota para crear su rutina.', 'Add a pet first to create a routine.'],
  editRoutine: ['Editar rutina', 'Edit routine'],
  routineDialogTitle: ['Un momento para compartir', 'A moment to share'],
  routineDialogIntro: ['Elige cuándo y cómo van a disfrutar juntos.', 'Choose when and how you’ll spend time together.'],
  petField: ['Mascota', 'Pet'],
  activity: ['Actividad', 'Activity'],
  indoorPlay: ['Juego en casa', 'Indoor play'],
  routineName: ['Nombre de la rutina', 'Routine name'],
  routineNamePlaceholder: ['Paseo por el parque', 'A walk in the park'],
  time: ['Hora', 'Time'],
  duration: ['Duración en minutos', 'Duration in minutes'],
  repeatOn: ['Repetir los días', 'Repeat on'],
  delete: ['Eliminar', 'Delete'],
  routineSubmit: ['Crear rutina', 'Create routine'],
  routineSaved: ['Rutina guardada. Ya tiene su lugar en el día.', 'Routine saved. It has a place in your day.'],
  confirmDeletePet: ['¿Eliminar a {pet}?', 'Delete {pet}?'],
  confirmDeletePetDescription: ['También se eliminarán sus rutinas y su historial de este dispositivo.', 'This will also delete their routines and history from this device.'],
  petDeleted: ['Mascota eliminada.', 'Pet deleted.'],
  confirmDeleteRoutine: ['¿Eliminar esta rutina?', 'Delete this routine?'],
  confirmDeleteRoutineDescription: ['Se eliminarán esta rutina y sus registros del historial.', 'This will delete the routine and its history.'],
  routineDeleted: ['Rutina eliminada.', 'Routine deleted.'],
  activityUndo: ['Actividad de nuevo pendiente.', 'Activity marked incomplete.'],
  activityCompleted: ['¡Un momento más juntos! Actividad completada.', 'Another moment together! Activity completed.'],
  notificationsDisabled: ['Avisos del navegador desactivados.', 'Browser reminders are off.'],
  notificationError: ['No pudimos activar los avisos. Revisa los permisos del navegador.', 'We couldn’t turn on reminders. Check your browser permissions.'],
  calendarFilename: ['patitas-rutinas.ics', 'patitas-routines.ics'],
  calendarDownloaded: ['Calendario descargado. Impórtalo en tu app de calendario y comprueba sus avisos.', 'Calendar downloaded. Import it into your calendar app and check its reminders.'],
  activityReminder: ['Es hora de compartir un ratito con {pet}. {title}', 'It’s time to get together with {pet}. {title}'],
  seedMiloBreed: ['Gato doméstico', 'Domestic cat'],
  seedLunaMorning: ['A explorar el barrio', 'Explore the neighborhood'],
  seedMiloPlay: ['Su ratito de juego', 'A little playtime'],
  seedCocoAfternoon: ['Una vuelta por el parque', 'A lap around the park'],
  seedLunaEvening: ['Paseo bajo las estrellas', 'A walk under the stars'],
  validationPet: ['Elige una mascota para esta actividad.', 'Choose a pet for this activity.'],
  validationName: ['Escribe un nombre de hasta 100 caracteres.', 'Enter a name up to 100 characters long.'],
  validationKind: ['Elige paseo o juego.', 'Choose a walk or playtime.'],
  validationTime: ['Elige una hora válida.', 'Choose a valid time.'],
  validationDuration: ['La duración debe ser de 1 a 240 minutos.', 'Duration must be between 1 and 240 minutes.'],
  validationDays: ['Elige al menos un día de la semana.', 'Choose at least one day of the week.'],
  calendarProduct: ['-//Patitas//Paseos y juego//ES', '-//Patitas//Walks and play//EN'],
  calendarSummary: ['{title} con {pet}', '{title} with {pet}'],
  calendarWalk: ['Paseo de {count} minutos con {pet}. Programado en Patitas.', 'A {count}-minute walk with {pet}. Scheduled in Patitas.'],
  calendarPlay: ['Juego de {count} minutos con {pet}. Programado en Patitas.', '{count} minutes of playtime with {pet}. Scheduled in Patitas.'],
  notificationsUnsupported: ['Este navegador no admite avisos. Exporta tus rutinas al calendario para recibir recordatorios.', 'This browser does not support reminders. Use your calendar to get reminders for your routines.'],
  notificationsInsecure: ['Los avisos necesitan una conexión segura. Puedes usar el calendario para recibir recordatorios.', 'Browser reminders require a secure connection. You can use your calendar to get reminders.'],
  notificationsGranted: ['Avisos activados. Mantén Patitas abierta para recibirlos, o exporta tus rutinas al calendario.', 'Reminders are on. Keep Patitas open to receive them, or export your routines to your calendar.'],
  notificationsDenied: ['Los avisos están bloqueados. Puedes permitirlos en la configuración del navegador o usar el calendario.', 'Notifications are blocked. Allow them in your browser settings or use your calendar.'],
  notificationsDeferred: ['Puedes activar los avisos cuando quieras. El calendario también puede recordártelo.', 'You can turn on reminders anytime. Your calendar can also remind you.'],
  notificationsFailed: ['No se pudieron activar los avisos. Exporta tus rutinas al calendario para recibir recordatorios.', 'Reminders could not be turned on. Export your routines to get calendar reminders.'],
  notificationTitle: ['¡Es el momento de {pet}!', 'It’s {pet}’s time!'],
  notificationBody: ['{title}. {count} minutos para disfrutar juntos.', '{title}. {count} minutes to enjoy together.'],
};

let language;

export function getLocale() {
  if (!language) {
    try {
      language = globalThis.localStorage?.getItem(LANGUAGE_STORAGE_KEY) === 'en' ? 'en' : 'es';
    } catch {
      language = 'es';
    }
  }
  return language;
}

export function setLocale(locale) {
  if (locale !== 'es' && locale !== 'en') return getLocale();
  language = locale;
  try {
    globalThis.localStorage?.setItem(LANGUAGE_STORAGE_KEY, locale);
  } catch { /* Keep the selected language for the current session. */ }
  return language;
}

export function t(key, params = {}, locale = getLocale()) {
  const entry = Object.hasOwn(messages, key) ? messages[key] : null;
  const template = entry?.[locale === 'en' ? 1 : 0] ?? entry?.[0] ?? key;
  return template.replace(/\{(\w+)\}/g, (token, name) => params[name] ?? token);
}

const demoTitles = {
  'luna-morning': 'seedLunaMorning',
  'milo-play': 'seedMiloPlay',
  'coco-afternoon': 'seedCocoAfternoon',
  'luna-evening': 'seedLunaEvening',
};

export function routineTitle(routine, locale = getLocale()) {
  const key = Object.hasOwn(demoTitles, routine.id) ? demoTitles[routine.id] : null;
  return key && routine.title === t(key, {}, 'es') ? t(key, {}, locale) : routine.title;
}

export function petBreed(pet, locale = getLocale()) {
  return pet.id === 'milo' && pet.breed === t('seedMiloBreed', {}, 'es') ? t('seedMiloBreed', {}, locale) : pet.breed;
}

const intlLocale = locale => locale === 'en' ? 'en-US' : 'es';

export function formatDate(date, options, locale = getLocale()) {
  return date.toLocaleDateString(intlLocale(locale), options);
}

export function formatWeekday(day, width = 'short', locale = getLocale()) {
  const date = new Date(2026, 0, 4 + day, 12);
  const label = formatDate(date, { weekday: width }, locale);
  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}

export function formatTime(time, locale = getLocale()) {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date(2026, 0, 4, hours, minutes);
  return date.toLocaleTimeString(intlLocale(locale), { hour: locale === 'en' ? 'numeric' : '2-digit', minute: '2-digit' });
}
