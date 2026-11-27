# Pulido infantil · Ronda 1

Una pieza: la primera elección de módulos de C1 con Tess, desde `/play`. Las capturas conservan la escena 3D y el retrato 2D aprobado. La [comparación lado a lado](ronda-1/README.md) usa las referencias de Figma de la revisión 2.

| Defecto | Antes | Después | Estado |
| --- | --- | --- | --- |
| 1 · Dosis partida y medidor vacío | [C1, EN](ronda-1/antes-en-1280x800.png) | [EN](ronda-1/despues-en-1280x800.png) · [ES](ronda-1/despues-es-1280x800.png) | Hecho: una línea, tres zonas de color y marcador. El arco de Iris se conserva. |
| 2 · Marcas sueltas en el mapa y las esquinas | [C1, EN](ronda-1/antes-en-1024x768.png) | [EN](ronda-1/despues-en-1024x768.png) · [ES](ronda-1/despues-es-1024x768.png) | Hecho: sin cruces ni reglas decorativas; se conservan el norte, los anillos y la posición. |
| 4 · Tarjetas apretadas y texto diminuto | [C1, EN](ronda-1/antes-en-1280x800.png) | [EN](ronda-1/despues-en-1280x800.png) · [ES](ronda-1/despues-es-375x812.png) | Hecho: tres tarjetas de igual altura por tamaño, títulos de 20 px, iconos circulares y efectos con signos. El reloj indica un efecto posterior. |
| 5 · Retrato pequeño y jerarquía plana | [C1, EN](ronda-1/antes-en-1280x800.png) | [EN](ronda-1/despues-en-1280x800.png) · [ES](ronda-1/despues-es-1280x800.png) | Hecho: una barra con chaflán, retrato integrado, nombre ámbar, rol en tipo oración, etiqueta y compartimentos para los iconos. |
| 6 · Altavoz del objetivo cortado | [C1, EN, móvil](ronda-1/antes-en-375x812.png) | [EN](ronda-1/despues-en-375x812.png) · [ES](ronda-1/despues-es-375x812.png) | Hecho: dentro de la pantalla en las seis combinaciones; mide 64×64 px en escritorio y 48×48 px en móvil. |
| 3, 7, 8 y 9 · Fuente, intro, selector de idioma y mapa de Jezero | — | — | No hecho: ronda 2. |

## VERIFIED

- **Visual:** capturas en inglés y español a 1280×800, 1024×768 y 375×812. Se conservaron los modelos de la escena del juego. Las tarjetas usan las líneas y los chaflanes de las referencias; a 375 px se apilan y el retrato pasa a la cabecera.
- **Comportamiento:** la misma escena se abrió por el flujo real de C1 en Chromium. Se comprobaron tres respuestas, primera respuesta con foco, dosis en una línea, ausencia de marcas sueltas y controles dentro de la pantalla. Los textos completos de los efectos siguen disponibles mediante la descripción accesible, y se conservaron las reglas de costos y beneficios.
- **Auditoría de C1:** 41 de 42 comprobaciones de `tools/audit-ui.mjs` en la misma pestaña, con movimiento reducido. Pasaron los tamaños de los controles y el contraste medido (mínimo de 7,25:1 entre las 19 etiquetas medidas en cada combinación). Axe no detectó infracciones graves ni críticas.
- **Suite:** en `colonia-marte/`, `npx tsc --noEmit`, `npx vitest run` (340 pruebas) y `npm run build`; en la raíz, `npm run typecheck` y `npm test` (1233 pruebas). Vite avisó de un paquete compartido de 678 kB. El detector de Impeccable no encontró incidencias en los estilos modificados.

## NOT VERIFIED

- Visto bueno visual de María Paula y comprensión de los iconos con niñas y niños de 7 a 10 años.
- **Salida del foco con Tab:** el primer pase registró `focus does not exit the page` en español a 1024×768; la repetición pasó a ese tamaño, pero registró el mismo mensaje a 1280×800. Se recorrieron los controles; la salida de la página queda sin verificar. Axe también dejó para revisión dos hallazgos moderados (`landmark-banner-is-top-level` y `region`).
- El reporte usa las comprobaciones de `tools/audit-ui.mjs` sobre esta pieza. La ejecución completa del script abre pestañas adicionales y no se ejecutó.
- Móviles físicos, otros navegadores, lectura con tecnología asistiva real y rendimiento en dispositivo.
- Defectos 3, 7, 8 y 9.
