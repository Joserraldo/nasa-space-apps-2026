# Idioma al inicio de Colonia Marte

Rama: `feat/ui-audio-ninos`. Implementación inicial: `4cd2c7a` (base `e62b753`). El visto bueno visual de María Paula está pendiente.

## VERIFIED

| Punto | Archivos en `colonia-marte/` | Evidencia |
| --- | --- | --- |
| Primera visita | `src/ui/state/settings.ts`, `src/ui/organisms/language-screen.ts`, `src/ui/organisms/language-screen.css`, `src/game/main.ts` | Con el almacenamiento vacío y `navigator.languages = ['es-CO', 'en']`, el foco inicial quedó en **Español**. Solo se mostraron **English** y **Español**, sin banderas, con `lang="en"`/`lang="es"` respectivamente. Las flechas movieron el foco, el anillo fue visible y Enter confirmó. Antes de confirmar no apareció el menú y se registraron cero inicios de buffers u osciladores de Web Audio y cero llamadas a síntesis de voz. |
| Preferencia recordada | `src/ui/state/settings.ts`, `src/game/main.ts` | La elección quedó en `colonia.settings.v1`. Al recargar apareció directamente el menú en español; un objeto guardado por una versión anterior con `language: "es"` también omitió el selector. |
| Cambio desde el menú | `src/ui/organisms/main-menu.ts`, `src/ui/organisms/phase1.css`, `src/game/main.ts` | **EN \| ES** repintó el menú en ambos sentidos, actualizó `aria-pressed` y mantuvo el foco en la opción activada. |
| Texto, voz y subtítulos | `src/game/main.ts` | En la intro completa en español, los diez inicios de grabaciones correspondieron al subtítulo activo y a su pista en español en el manifiesto. |
| Enlace compartido | `src/ui/state/settings.ts`, `src/game/main.ts` | `?lang=en` y `?lang=es` prevalecieron sobre el idioma guardado y actualizaron esa preferencia. Los valores ajenos a `en`/`es` se ignoran; la detección no escribe una preferencia provisional. |
| Cambio durante una partida | `src/game/main.ts`, `src/ui/organisms/crew-dialogue.ts` | En C1, con un diálogo abierto, se cambió a English desde Pausa → Ajustes → Jugar. Ajustes cambió a inglés en el acto y conservó la pestaña. Al salir, la misma página de diálogo mostró «Good morning! The ship is awake.» con `voz/en/iris-04.m4a`, en lugar de «¡Buenos días! La nave ya despertó.» con `voz/es/iris-04.m4a`. El objetivo pasó de «Despierta la nave» a «Wake up the ship» y `colonia.progress.partida` conservó exactamente su contenido. La conservación y el ajuste del índice al cambiar de paginación tienen cobertura unitaria. |
| Idioma del documento | `src/game/main.ts` | `html[lang]` reflejó la sugerencia inicial y se actualizó en los cambios desde el menú, la URL y Ajustes. |

### Capturas

| Vista | 1280×800 | 375×812 |
| --- | --- | --- |
| Selector inicial | [Escritorio](idioma-pantalla.png) | [Móvil](idioma-pantalla-movil.png) |
| Menú en español | [Escritorio](idioma-menu.png) | [Móvil](idioma-menu-movil.png) |

Las capturas del menú corresponden a `4cd2c7a`. En vertical los controles y la tarjeta del capítulo quedan visibles. Las dos opciones del menú miden 44×44 px en móvil y se probaron con toque emulado. Las capturas del selector se actualizaron para el pulido descrito más abajo.

### Comprobaciones

| Directorio | Comando | Resultado |
| --- | --- | --- |
| `colonia-marte/` | `npx tsc --noEmit` | Código de salida 0. |
| `colonia-marte/` | `npx vitest run` | 48 archivos, 298 pruebas aprobadas. Incluye detección regional y en orden, fallback, persistencia, prioridad de la URL, repintado y restauración de la página de diálogo. |
| `colonia-marte/` | `npm run build` | Código de salida 0; Vite compiló 430 módulos. Aviso de chunks de más de 500 kB. |
| Raíz | `npm run typecheck` | Código de salida 0. |
| Raíz | `npm test` | 170 archivos, 1228 pruebas aprobadas. Avisos de Vite CJS, SQLite experimental y `THREE.Object3D.add` en pruebas ajenas al cambio. |

Se probó el build de producción en `/play` con Vite Preview en `127.0.0.1:5197` y una sola página visible de Chromium 159.0.8154.6. La prueba terminó sin excepciones de página; se cerraron Chromium y Preview y se comprobaron cero procesos de la prueba y cero listeners en el puerto 5197.

La implementación inicial quedó en el commit `4cd2c7a`.

## NOT VERIFIED

- La reproducción se comprobó mediante el inicio de las pistas reales en Web Audio con el subtítulo activo. No se realizó escucha por altavoces.
- La primera ronda solo usó Chromium. La matriz de la segunda ronda figura más abajo.
- El visto bueno visual de María Paula queda pendiente.

## Visual polish

### VERIFIED

El selector reutiliza la nave y el fondo espacial del menú, el patrón hexagonal, la tipografía de portada y la silueta diagonal de los botones. El título de marca es **COLONIA MARTE** en ambos idiomas; el glifo decorativo combina un globo y un bocadillo, sin banderas. La entrada del fondo dura 440 ms; `prefers-reduced-motion` la desactiva. El indicador de foco externo se distingue de la losa iluminada. El cambio visual no introduce estilos inline.

En las capturas actualizadas se distingue la silueta de la nave detrás del título y los controles. Cada botón mide 276×76 px en [escritorio](idioma-pantalla.png) y aproximadamente 315×76 px en [móvil](idioma-pantalla-movil.png), donde ocupan todo el ancho de su grupo y se apilan sin recortes. En Chrome se verificaron el subrayado al pasar el puntero, la escala `0.98` al presionar y el anillo al navegar con teclado.

| Contraste WCAG, a partir de colores computados | English | Español | Mínimo |
| --- | ---: | ---: | ---: |
| Texto `#eef7f9` sobre losa normal `#070d13` | 17,94:1 | 17,94:1 | 4,5:1 |
| Texto `#070d13` sobre losa enfocada `#eef7f9` | 17,94:1 | 17,94:1 | 4,5:1 |
| Anillo `#3fd8ff` sobre panel sólido `#070d13` | 11,60:1 | 11,60:1 | 3:1 |

| Archivos en `colonia-marte/` | Cambio |
| --- | --- |
| `src/game/main.ts` | Comparte la cámara y escena de portada entre el selector y el menú, sin arrancar audio antes de elegir. |
| `src/ui/organisms/language-screen.{ts,css}` | Marca, glifo, hexágonos, losas, estados de interacción y apilado móvil. |
| `src/ui/atoms/hud-atoms.ts`, `src/ui/foundation/tokens.css`, `src/ui/organisms/pause-menu.css` | Glifo y forma de losa compartida; el menú conserva la misma forma. |
| `tests/unit/ui-phase1.test.ts` | Comprueba el título y el glifo decorativo en las dos variantes del selector. |

## Verification by browser

### VERIFIED

Pruebas contra el build de producción servido con Vite Preview en `127.0.0.1:5197/play`. Se usaron navegadores visibles de forma secuencial y una sola página a la vez, con almacenamiento nuevo y locale `es-CO` en cada navegador. El silencio se comprobó instrumentando inicios de Web Audio, medios HTML y llamadas a síntesis disponibles; no se registró ninguno antes de confirmar.

Las instantáneas de accesibilidad de Playwright mostraron en los cuatro navegadores la misma estructura:

```yaml
- dialog "Idioma":
  - heading "COLONIA MARTE" [level=1]
  - button "English"
  - button "Español"
```

Los atributos DOM `lang="en"` y `lang="es"` y el foco inicial en **Español** se comprobaron aparte: las instantáneas no exponen esos datos. El interruptor se inspeccionó mediante la marca `[pressed]` de la instantánea y `aria-pressed` en el DOM.

| Emulación táctil en Chrome | Viewport CSS | Disposición | Toque en Español y después en EN |
| --- | --- | --- | --- |
| iPhone 12 | 390×844 | Apilado, sin desbordamiento | Pasa |
| Pixel 7 | 412×839 | Apilado, sin desbordamiento | Pasa |
| Tablet (iPad Mini) | 768×1024 | En fila, sin desbordamiento | Pasa |
| Ancho de la captura móvil | 375×812 | Apilado, sin desbordamiento | Pasa |

El entorno emulado informó puntero grueso y soporte táctil. La selección y el interruptor se accionaron con `page.tap()`, no con clic de ratón.

| Comprobación | Chrome 157.0.8103.79 | Edge 158.0.4370.45 | Firefox 148.0.2 | WebKit 26.4 |
| --- | --- | --- | --- | --- |
| Selector antes del menú y sin audio del juego | Pasa | Pasa | Pasa | Pasa |
| Tab, flechas, foco visible y Enter | Pasa | Pasa | Pasa | Pasa |
| Español abre el menú en ES; recargar lo recuerda | Pasa | Pasa | Pasa | Pasa |
| Interruptor ES ↔ EN; nombre y estado seleccionado | Pasa por clic | Pasa por clic | Pasa por teclado | Pasa por clic |
| Interruptor ES ↔ EN por clic, en ambos sentidos | Pasa | Pasa | Falla la prueba automatizada | Pasa |
| `?lang=en` prevalece sobre el ES guardado | Pasa | Pasa | Pasa | Pasa |
| Árbol: diálogo, título, botones y estados del interruptor | Pasa | Pasa | Pasa | Pasa |
| Foco inicial y atributo `lang` de cada botón | Pasa | Pasa | Pasa | Pasa |
| Narrador de Windows: anuncios reales | No probado | No verificado | No probado | No probado |

Firefox y WebKit fueron las revisiones de Playwright `firefox-1511`/`webkit-2272`, con el controlador 1.59.1 correspondiente. En Firefox, `locator.click` agotó el tiempo a los 5 s y, tras aumentar el límite a 20 s, se verificó el cambio ES → EN por clic, pero no el regreso. La misma ruta pasó en ambos sentidos con Enter, incluido el cambio de menú y `aria-pressed`. No se atribuyó el timeout al juego ni se dio por aprobado el clic en ambos sentidos.

| Comprobación de la segunda ronda | Resultado |
| --- | --- |
| `colonia-marte/`: `npx tsc --noEmit` y `npm run build` | Éxito; persiste el aviso de chunks de más de 500 kB. |
| `colonia-marte/`: `npx vitest run` | 48 archivos, 300 pruebas aprobadas. |
| Raíz: `npm run typecheck` y `npm test` | Éxito; 170 archivos, 1228 pruebas aprobadas. |
| Impeccable `detect --json` sobre el selector y `git diff --check` | Sin hallazgos. |

Al terminar, se comprobaron cero listeners en el puerto 5197 y cero procesos de prueba de los navegadores, de Preview o del Narrador.

El entorno rechazó el commit local en modo no interactivo (`permission.rejected`). El pulido quedó preparado en el índice para `style(ui): pule la pantalla inicial de idioma`. No se hizo push.

### NOT VERIFIED

- **Narrador en Edge:** se abrió el selector en Edge real y se comprobó el foco inicial en **Español** desde el DOM. Windows devolvió otra aplicación como ventana en primer plano en los dos intentos, incluso pidiendo activar la ventana de Edge identificada por su PID. Para no enviar pulsaciones a la aplicación equivocada, no se disparó `Ctrl+Win+Enter`. No se verificó ningún anuncio del Narrador; el árbol de Playwright no lo sustituye.
- VoiceOver, TalkBack y teléfonos físicos: pendientes. La emulación de Chrome solo verificó el viewport, la disposición y los toques.
- El visto bueno visual de María Paula y la escucha con altavoces quedan pendientes.

### Checklist para María Paula

1. En la PC, desde `colonia-marte/`, ejecuta `npm run build` y luego `npx vite preview --host 0.0.0.0 --port 5197 --strictPort`. Anota la IP local de la PC en la salida de `ipconfig`.
2. Conecta el teléfono a la misma red Wi-Fi. Abre `http://<IP-de-la-PC>:5197/play` en Safari (iPhone) o Chrome (Android), sin `?lang`. Usa una sesión privada nueva si ya elegiste idioma.
3. Activa VoiceOver o TalkBack. Recorre la pantalla con deslizamientos a la derecha. Comprueba que se puede identificar el selector y que el título se lee como «COLONIA MARTE». El juego debe permanecer en silencio antes de confirmar.
4. Recorre **English** y **Español**. Comprueba que se anuncian como botones y con la pronunciación de su propio idioma si el lector tiene ambas voces instaladas. El glifo no debe anunciarse como un control.
5. Con el foco en **Español**, haz doble toque. Comprueba que el menú aparece en español y que el interruptor indica que **ES** está seleccionado. Cambia a **EN** con doble toque y comprueba que el menú pasa a inglés.
6. Recarga la página: debe abrir el menú en inglés sin volver a preguntar. Anota el modelo, la versión del sistema y lo que anunció el lector. Cierra el servidor de la PC con `Ctrl+C` al terminar.
