# Patitas

Patitas helps organize walks, play sessions, and reminders for dogs and cats. It includes pet profiles, weekly routines, a daily plan, and activity history. The interface starts in Spanish and can switch to English; your language choice is saved in this browser. The animated welcome can be replayed, and it respects the device's reduced-motion setting.

## Run locally

Requires Node.js 22 or later. The app has no runtime dependencies.

```sh
npm run dev
```

Open the local address printed by the server (normally `http://localhost:5173`). Example profiles can be personalized or removed. Pet and routine data stay in this browser and device; they do not sync between devices. Clearing browser data removes the saved information.

## Reminders

Browser reminders are checked while Patitas is open. They depend on browser permissions, and a suspended or closed tab cannot guarantee delivery. For reminders while Patitas is closed, download the `.ics` calendar and import it into your calendar app. The export includes weekly events and an alert ten minutes before each activity. If you later change a routine, update the imported calendar; importing again may create duplicates.

## Verify and distribute

```sh
npm test
npm run build
```

The automated tests cover local dates, scheduled days, reversible completions, weekly progress, storage recovery, and calendar export. The build creates static files in `dist/`, which can be served over HTTPS. Patitas has no accounts, push notification server, Supabase connection, or remote data sync.

## Optional browser smoke test

With the local server running and Playwright available, run:

```sh
node tests/browser-smoke.mjs
```

The smoke test covers the core create/edit/complete/history/delete/export flow, Spanish and English, language persistence, authored text, reduced motion, and responsive layouts. It checks 320, 360, 390, 768, 900, and 1440 pixel widths. Playwright is an optional test tool, not an app dependency. Set `BASE_URL` if the server uses another address, `PLAYWRIGHT_MODULE` if Playwright is installed outside the project, and `CHROME_PATH` to use a system Chrome executable instead of Playwright's Chromium.
