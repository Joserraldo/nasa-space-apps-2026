# Pulido infantil

## Ronda 1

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

## Ronda 2

María Paula aprobó la ronda 1 en PC e iPad el 27 de noviembre de 2026. La [galería de la ronda 2](ronda-2/README.md) reúne las capturas de `/play` en ambos idiomas junto a sus referencias.

| Defecto | Antes | Después | Estado |
| --- | --- | --- | --- |
| A · Fichas crípticas de efectos | [Tess, ronda 1](ronda-1/despues-es-1280x800.png) | [PC](ronda-2/c1-es-1280x800.png) · [iPad](ronda-2/c1-es-1024x768.png) · [celular](ronda-2/c1-es-375x812.png) | Hecho: iconos de 18 px, palabras con signo, ámbar para pérdidas, cian para ganancias y una fila «Después:» sin reloj. |
| B · HUD vertical saturado | [Tess, ronda 1](ronda-1/despues-es-375x812.png) | [Tess](ronda-2/c1-es-375x812.png) · [Pausa → Mapa](ronda-2/pausa-mapa-es-375x812.png) | Hecho: Iris con cuatro barras, objetivo compacto con altavoz, escena visible y diálogo limitado a 55% de la altura. |
| 3 · Enlace NASA sobre la escena | Enlace flotante previo; sin captura equivalente archivada. | [PC](ronda-2b/c2-en-1280x800.png) · [celular](ronda-2b/c2-es-375x812.png) (ronda 2b) | Hecho: tarjeta sin enlace en el diálogo de C2; Mars Trek y RadLab están en Créditos. |
| 7 · Intro lenta y poco clara al tocar | [Intro anterior](../ui-fase2/en-1280x800-intro.png) | [PC](ronda-2/intro-en-1280x800.png) · [celular](ronda-2/intro-es-375x812.png) | Hecho: texto inmediato, avance al tocar y avance automático después de la voz. Fundido con desenfoque de 300 ms y zoom suave. |
| 8 · Selector de idioma sin integrar | [Menú anterior](../ui-revertir-portada/en-1280x800-menu.png) | Capturas reemplazadas en ronda 2b. | Devuelto a ronda 2b: requería integrar mejor el ancho y eliminar el subrayado. |
| 9 · Mapa de Jezero poco legible | [Esquema previo documentado](../historia-informe.md); sin captura equivalente archivada. | Capturas reemplazadas en ronda 2b. | Devuelto a ronda 2b: faltaban cuadrícula, tarjetas de sitio y punto central ámbar. |

### VERIFIED

- **Visual:** 26 capturas en una sola página de Chromium, con inglés y español a 1280×800, 1024×768 y 375×812. Las fichas de C1 midieron 18 px de icono y 18 px de texto en PC e iPad, 14 px de texto en celular. El panel de Iris y el diálogo quedaron separados también en español a 1024×768.
- **Celular vertical:** en C1 el diálogo midió 432 de 812 px (53,2%); sus tres respuestas quedaron visibles y hubo 261 px de escena entre Iris y el diálogo. Iris y sus cuatro medidores ocuparon una franja de 35 px. No hubo desplazamiento de página. En ambos idiomas, Pausa → Mapa abrió el radar y devolvió el foco a Mapa al cerrar.
- **Interacciones:** el cambio EN ↔ ES actualizó el idioma de la página y el segmento seleccionado en los tres tamaños. La intro mostró la primera línea al entrar, avanzó al tocar la ilustración y permitió saltar a la decisión. A 1280×800, con audio grabado, la segunda línea apareció 805 ms después del final en EN y 801 ms en ES; tocar durante la línea siguiente detuvo su audio y avanzó.
- **C2:** las seis vistas de la ruta de Jezero mostraron tres destinos y la tarjeta de NASA sin enlaces en el HUD. La prueba de Créditos confirma las dos URL originales (Mars Trek y RadLab).
- **Auditoría:** 117 de 126 comprobaciones de `tools/audit-ui.mjs` pasaron en la misma pestaña, con movimiento reducido, para menú, C1 y C2. Pasaron centrado, recortes, colocación y tamaños de los controles en las 18 vistas. La ejecución completa del script abre páginas adicionales y no se ejecutó.
- **Suite:** `npx tsc --noEmit`, `npx vitest run` (344 pruebas) y `npm run build` en `colonia-marte/`; `npm run typecheck` y `npm test` (1233 pruebas) en la raíz. Impeccable no reportó hallazgos en los estilos modificados. Vite mantiene el aviso del paquete compartido de 678 kB.

### NOT VERIFIED

- Visto bueno visual de María Paula para la ronda 2, comprensión de la interfaz con niñas y niños, móviles físicos, otros navegadores, tecnología asistiva real y rendimiento en dispositivo.
- **Accesibilidad:** Axe reportó `label-content-name-mismatch` en las seis vistas de C1. Después de cerrar Chromium se quitó el `aria-label` redundante de las tarjetas con fichas, conservando el título visible y la descripción accesible; la regresión pasó en Vitest. Falta repetir Axe sobre esa versión. La auditoría también registró `focus does not exit the page` en C1 EN a 375×812 y contraste de 4,04:1 en el nombre de Control de Misión (mínimo 4,5:1) en ambos idiomas a 375×812. Quedaron hallazgos moderados de regiones semánticas (`landmark-banner-is-top-level`, `region`).
- La temporización de la voz se midió en PC. En iPad y celular se verificó el avance al tocar, sin medir el intervalo desde el final de la grabación.

## Ronda 2b

La [galería](ronda-2b/README.md) compara las 18 vistas de `/play` con sus referencias. Las 12 capturas de C2 y del menú de la ronda 2 se reemplazaron; las originales siguen en el commit `8be089f`.

| Defecto | Antes | Después | Estado |
| --- | --- | --- | --- |
| C · Mapa de Jezero | Ronda 2: destinos como texto suelto, sin cuadrícula ni punto central etiquetado. | [PC](ronda-2b/c2-es-1280x800.png) · [iPad](ronda-2b/c2-es-1024x768.png) · [celular](ronda-2b/c2-es-375x812.png) | Panel de doble línea, título con icono, subtítulo, cuadrícula y tres tarjetas conectadas al punto ámbar. «Candidato» corresponde al estado de los tres sitios en el mapa. |
| D · Forma de pausa inconsistente | [Pausa de C1](ronda-2/c1-es-375x812.png); C2 usaba un hexágono distinto. | [C1](ronda-2b/c1-es-375x812.png) · [C2](ronda-2b/c2-es-375x812.png) | Cara achaflanada compartida, con superficie táctil rectangular. |
| E · Selector EN \| ES desintegrado | Ronda 2: grupo estrecho con subrayado al pasar el puntero. | [PC](ronda-2b/menu-es-1280x800.png) · [celular](ronda-2b/menu-en-375x812.png) | Segmentos a la anchura del menú, selección rellena y sin subrayado. |
| F · Contraste, Axe y salida con Tab | Nombre de Control de Misión a 4,04:1 en celular; Axe y Tab pendientes de repetir. | [C2](ronda-2b/c2-es-375x812.png) · [C1](ronda-2b/c1-en-375x812.png) | Mediciones y recorrido en las seis combinaciones de idioma y tamaño. |

### VERIFIED

- **Visual:** 18 capturas en una sola pestaña de Chromium, en EN y ES a 1280×800, 1024×768 y 375×812. El mapa de la ruta no tapa el HUD ni el diálogo; el hueco entre mapa y diálogo es de 18 a 157 px según la vista. Los tres nombres de sitio y el subtítulo miden al menos 16 px; el subtítulo ocupa una línea.
- **Controles:** en C1 y C2, Pausa usa el mismo contorno a cada tamaño. EN y ES cambiaron el idioma de `/play`, con segmentos del mismo ancho total que la primera opción del menú y de al menos 139×54 px, sin subrayado ni al pasar el puntero. En la ruta de C2 a 375×667, Enter abrió el mapa, Escape lo cerró y el foco volvió al botón que lo abrió; la escena 3D siguió visible alrededor del panel.
- **Accesibilidad:** el mínimo entre las seis mediciones del nombre de Control de Misión fue **8,53:1**, con la comprobación de contraste de `tools/audit-ui.mjs` y umbral de 4,5:1. Axe en C1 registró **0 hallazgos graves o críticos**; persistieron `region` y, en escritorio, `landmark-banner-is-top-level` de nivel moderado. Tab salió de la última respuesta de C1, pasó por el navegador y volvió a los controles de la página en las seis vistas.
- **Suite:** en `colonia-marte/`, `npx tsc --noEmit`, `npm run build` y `npx vitest run --maxWorkers 2` (344 pruebas); el primer `npx vitest run` agotó los 5000 ms en `catalog-layout.test.ts` y `station-architecture.test.ts` con las comprobaciones en paralelo. En la raíz, `npm run typecheck` y `npm test` (1233 pruebas). Vite mantiene el aviso del paquete compartido de 678 kB. Impeccable señaló la cuadrícula, que aquí pertenece al mapa y está pedida por la referencia.

### NOT VERIFIED

- **Paso de elección de sitio en C2:** la prueba adicional en español a 375×812 detectó que el mapa en línea ocupaba 50 px del diálogo con las tres opciones. Se activó en ese paso el mismo panel a demanda ya verificado en la ruta compacta. Falta comprobar ese paso con la corrección aplicada en Chromium; el proceso de la única pestaña terminó tras las capturas.
- Visto bueno visual de María Paula, navegadores distintos de Chromium, móviles físicos y tecnología asistiva real. La auditoría completa abre otras páginas; se ejecutaron Axe, contraste y recorrido Tab en la pestaña única.
