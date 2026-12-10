# Patitas

Una aplicación personal para organizar paseos de perros y actividades de gatos. Primera entrega completa, después iteraciones de un cambio a la vez.

## Dirección visual

Canvas blanco #ffffff, tinta #242336, violeta #7052df, lavanda #f0edff, línea #eae8f0, texto secundario #777486. Los colores secundarios de las mascotas viven en tokens. Tipografía Avenir Next con fallback del sistema: títulos redondos de peso alto, datos pequeños legibles. Alineación izquierda y espacios amplios.

La base es móvil: navegación inferior fija con espacio para el área segura del teléfono, controles de al menos 44 px, formularios de una columna y agenda con acciones alineadas debajo del contenido. En escritorio, sidebar tranquila y agenda con familia a la derecha solo cuando hay ancho suficiente. Sin estadísticas inventadas: el progreso sale de actividades completadas.

La ilustración es el único gesto decorativo fuerte; el resto sirve para elegir mascotas, ver horarios y completar paseos. Sin numeración decorativa, encabezados en cursiva ni muro de tarjetas.

## Idiomas y bienvenida

Español predeterminado y selector ES/EN persistente. Se traducen la interfaz, los avisos, la exportación de calendario y los ejemplos originales. Los nombres y textos personalizados conservan lo que escribió la persona.

La bienvenida ocurre dentro de la portada durante menos de dos segundos: llegan el perro y el gato, se mueve una cola y aparece un corazón. No hay pantalla de espera ni bloqueo de la agenda. Se reproduce una vez por sesión y puede repetirse con un botón. Con movimiento reducido, la ilustración queda quieta y el texto usa solo un fundido breve.

## Responsabilidades

- Agente de datos: persistencia, agenda, calendario y avisos.
- Agente de interfaz: navegación, formularios y acciones.
- Agente de verificación: pruebas y documentación.
- Coordinación: diseño, estilos, servidor e integración, revisión escritorio y móvil.
