import { getTodayActivities } from './model.js';
import { routineTitle, t } from './i18n.js';

export const REMINDER_STORAGE_KEY = 'patitas-reminders-v1';

export async function requestNotifications(locale = 'es') {
  const result = (enabled, key) => ({ enabled, message: t(key, {}, typeof locale === 'function' ? locale() : locale) });
  if (!('Notification' in globalThis)) return result(false, 'notificationsUnsupported');
  if (globalThis.isSecureContext === false) return result(false, 'notificationsInsecure');
  try {
    const permission = await globalThis.Notification.requestPermission();
    if (permission === 'granted') return result(true, 'notificationsGranted');
    if (permission === 'denied') return result(false, 'notificationsDenied');
    return result(false, 'notificationsDeferred');
  } catch {
    return result(false, 'notificationsFailed');
  }
}

export function startReminderLoop({ getState, onReminder, getLocale = () => 'es' }) {
  const startedAt = new Date();
  startedAt.setSeconds(0, 0);
  const seen = new Map();

  function readSeen() {
    try {
      const stored = JSON.parse(globalThis.localStorage?.getItem(REMINDER_STORAGE_KEY) || '{}');
      if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
        Object.entries(stored).forEach(([key, value]) => { if (typeof value === 'number') seen.set(key, value); });
      }
    } catch { /* In-memory deduplication remains available without storage. */ }
  }

  function tick() {
    const now = new Date();
    const state = getState();
    readSeen();
    for (const [key, timestamp] of seen) if (now.getTime() - timestamp > 8 * 86400000) seen.delete(key);
    for (const activity of getTodayActivities(state, now)) {
      if (activity.completed) continue;
      const [hours, minutes] = activity.time.split(':').map(Number);
      const due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
      const delay = now.getTime() - due.getTime();
      if (due < startedAt || delay < 0 || delay > 120000) continue;
      const key = `${activity.date}/${activity.id}/${activity.time}`;
      if (seen.has(key)) continue;
      seen.set(key, now.getTime());
      try { globalThis.localStorage?.setItem(REMINDER_STORAGE_KEY, JSON.stringify(Object.fromEntries(seen))); } catch { /* Memory is sufficient for the current session. */ }
      if (state.notificationEnabled && globalThis.Notification?.permission === 'granted') {
        try {
          const locale = getLocale();
          const notification = new globalThis.Notification(t('notificationTitle', { pet: activity.pet.name }, locale), {
            body: t('notificationBody', { title: routineTitle(activity, locale), count: activity.duration }, locale),
            icon: '/favicon.svg',
            tag: key,
            lang: locale,
          });
          notification.onclick = () => { globalThis.focus?.(); notification.close(); };
        } catch { /* The visible reminder is still delivered on unsupported devices. */ }
      }
      onReminder?.(activity);
    }
  }

  tick();
  const interval = globalThis.setInterval(tick, 15000);
  const onVisibility = () => { if (globalThis.document?.visibilityState === 'visible') tick(); };
  globalThis.document?.addEventListener('visibilitychange', onVisibility);
  return () => {
    globalThis.clearInterval(interval);
    globalThis.document?.removeEventListener('visibilitychange', onVisibility);
  };
}
