# Referencias de UI externas (solo consulta)

> Copia del repo visual de María Paula, 2026-11-28. Solo texto: las imágenes de referencia no se versionan (derechos de terceros) y viven en su equipo. Rutas citadas dentro de este documento que no existan en esta rama están en su rama local `feat/integracion-ninos`, pendiente de aprobación.


Las imágenes **no se versionan**: son capturas con derechos de terceros y `.gitignore` ya excluye `_descargas/`. Este archivo guarda de dónde salen, dónde están en disco y qué enseñan. Para recuperarlas: las URL están en los `indice.json`.

## Dónde están en disco (local, ignorado por git)

| Carpeta | Contenido | Cantidad |
| --- | --- | --- |
| `_descargas/referencias-ui/starwars-galactic-racer/usuario/` | Las 7 imágenes de Star Wars que pasó María Paula (`sw-05` a `sw-11`) | 7 |
| `_descargas/referencias-ui/starwars-galactic-racer/galeria/` | Galería completa de la ficha del juego, por sección, más `indice.json` | 103 |
| `_descargas/referencias-ui/figma-codex-usuario/` | Las 4 imágenes de la UI anterior hecha por Codex en Figma (HUD, paleta, íconos, configuración) | 4 |
| `_descargas/referencias-ui/otros-juegos/` | Pantallas útiles de 5 juegos, más `indice.json` | 66 |

## Fuentes

- Star Wars: Galactic Racer (2026): https://www.gameuidatabase.com/gameData.php?id=2583
- Astro Bot (id 1973), Ratchet & Clank: Rift Apart (1021), LEGO Star Wars: The Skywalker Saga (1399), Pikmin 4 (1837), Kirby and the Forgotten Land (1390): `https://www.gameuidatabase.com/gameData.php?id=<id>`
- Todas vienen de Game UI Database. Las capturas son de sus autores. Uso interno de referencia.
- Nota de buen uso: tras unas 170 descargas seguidas, el sitio devolvió 403 en una página de listados con filtros (`index.php?scrn=...`). No se intentó saltar. Las fichas de juego siguieron respondiendo. Para ampliar, pedir pocas fichas, con pausas.

## Qué se revisó de verdad y qué no

| Material | Estado |
| --- | --- |
| 7 imágenes de Star Wars de María Paula | Vistas |
| Galería de Star Wars: Galactic Racer (103) | Solo títulos de las pantallas; **no vistas una por una** |
| Pikmin 4, Astro Bot, LEGO Star Wars (42) | Vistas en hoja de contacto |
| Ratchet & Clank: Rift Apart, Kirby (28) | Descargadas, **no vistas** |

## Lo que enseñan (solo de lo visto)

- **Pikmin 4, diálogo.** Caja baja y ancha, nombre pequeño arriba, dos líneas de texto, una flecha para seguir y el aviso «Message Log». Las respuestas salen como una lista corta a la derecha de la caja, con la elegida marcada. Es lo más parecido al popup de tripulación que queremos. Pocas piezas y ninguna barra de desplazamiento.
- **Pikmin 4, confirmar.** Pregunta en una línea y solo dos botones («End» y «Keep Exploring»), con el principal resaltado.
- **Astro Bot, pausa.** Tres botones grandes en píldora, el principal («Resume») resaltado y con el glifo del botón. Sin textos largos. El mapa del mundo usa nodos grandes y pocas cifras.
- **Astro Bot, accesibilidad.** Una opción «Visual Aid» hace aparecer más grandes los elementos importantes de la interfaz. Idea útil para nuestro «texto mayor».
- **Star Wars: Galactic Racer** (las de María Paula): marcos con muescas y esquinas cortadas, barras de acento de color, títulos con barra «/», tarjetas de modo en carrusel horizontal, cuadros de confirmar con dos botones, HUD de carrera con pocas cifras grandes.
- **LEGO Star Wars, como contraejemplo.** Pausa con muchos íconos pequeños, texto de ajustes diminuto y listas largas. Para niños de 7 a 10 es justo lo que no hay que copiar.

## Búsquedas pendientes (no descargadas)

- Pause: https://www.gameuidatabase.com/index.php?scrn=44 (página de listado; es la que devolvió 403)
- Otros candidatos por probar: Astro's Playroom (id 368), Sackboy: A Big Adventure (510), Super Mario Odyssey (36), Kirby's Epic Yarn (773).
- Kits de UI libres (licencia por verificar antes de usar): Kenney UI Pack (CC0 según una guía), game-icons.net (CC BY 3.0 según la misma guía).
