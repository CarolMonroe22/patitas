# Patitas

Una aplicación en español para organizar paseos de perros y gatos, sesiones de juego y recordatorios. Incluye perfiles de mascotas, rutinas por día de la semana, seguimiento diario e historial.

## Uso local

Requiere Node.js 22 o posterior. No necesita instalar dependencias.

```sh
npm run dev
```

Abre `http://localhost:5173`. Los perfiles iniciales son ejemplos que puedes personalizar o eliminar. Los datos se guardan en el almacenamiento local de este navegador y dispositivo; no se sincronizan entre equipos. Borrar los datos del navegador también borra la información guardada.

## Recordatorios

Activa los avisos desde la sección Recordatorios y concede permiso en el navegador. La app comprueba las actividades mientras permanece abierta; los avisos dependen de los permisos y del funcionamiento del navegador. Una pestaña suspendida o cerrada no puede garantizar recordatorios.

Para recibir recordatorios sin mantener Patitas abierta, descarga el calendario `.ics` e impórtalo en tu aplicación de calendario. Incluye eventos semanales y una alarma diez minutos antes. Revisa las notificaciones y la zona horaria del calendario tras importar. La exportación es una copia: los cambios posteriores en Patitas requieren actualizar los eventos importados, y una nueva importación puede duplicarlos según tu calendario.

Los paseos de gatos son opcionales. Puedes elegir actividades de juego en casa para adaptar la rutina a tu mascota.

## Verificación y distribución

```sh
npm test
npm run build
```

Las pruebas verifican fechas locales, días programados, completados reversibles, progreso semanal, persistencia, recuperación de datos corruptos y exportación de calendario. El comando de construcción prepara los archivos estáticos en `dist/`.

La app usa JavaScript, HTML y CSS sin dependencias externas. Para publicarla, sirve el contenido de `dist/` mediante HTTPS. No incluye cuentas de usuario, un servidor de notificaciones push ni sincronización remota.

## Prueba opcional en navegador

Con el servidor local abierto y Playwright disponible en tu entorno de pruebas, ejecuta `node tests/browser-smoke.mjs`. Usa un perfil temporal aislado y verifica crear, editar, completar, deshacer, filtrar, eliminar y exportar, además de navegación a 1440 y 390 píxeles. Playwright es una herramienta opcional de desarrollo, no una dependencia de la aplicación.

Si Playwright está instalado fuera del proyecto, define `PLAYWRIGHT_MODULE` con la ruta de su módulo. Para usar Chrome instalado en el sistema, define `CHROME_PATH` con la ruta de su ejecutable; si no se define, usa el Chromium de Playwright.
