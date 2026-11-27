# Idioma al inicio de Colonia Marte

Rama: `feat/ui-audio-ninos`. Base: `e62b753`. Estado visual: pendiente de revisión por María Paula.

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

Las cuatro capturas se revisaron contra la UI v3: el selector usa un panel oscuro de esquinas cortadas y borde cian; el menú conserva su panel diagonal claro. En vertical los controles y la tarjeta del capítulo quedan visibles. Los botones del selector midieron 222×76 px en escritorio y 143×76 px en móvil; las dos opciones del menú miden 44×44 px en móvil y se probaron con toque emulado. Los nuevos controles no tienen estilos inline; el análisis de Impeccable en los cuatro archivos del selector y el menú devolvió `[]`.

### Comprobaciones

| Directorio | Comando | Resultado |
| --- | --- | --- |
| `colonia-marte/` | `npx tsc --noEmit` | Código de salida 0. |
| `colonia-marte/` | `npx vitest run` | 48 archivos, 298 pruebas aprobadas. Incluye detección regional y en orden, fallback, persistencia, prioridad de la URL, repintado y restauración de la página de diálogo. |
| `colonia-marte/` | `npm run build` | Código de salida 0; Vite compiló 430 módulos. Aviso de chunks de más de 500 kB. |
| Raíz | `npm run typecheck` | Código de salida 0. |
| Raíz | `npm test` | 170 archivos, 1228 pruebas aprobadas. Avisos de Vite CJS, SQLite experimental y `THREE.Object3D.add` en pruebas ajenas al cambio. |

Se probó el build de producción en `/play` con Vite Preview en `127.0.0.1:5197` y una sola página visible de Chromium 159.0.8154.6. La prueba terminó sin excepciones de página; se cerraron Chromium y Preview y se comprobaron cero procesos de la prueba y cero listeners en el puerto 5197.

Los cambios están preparados en el índice. El entorno rechazó `git commit` en modo no interactivo (`permission.rejected`); el mensaje previsto es `feat(ui): añade la elección de idioma al iniciar`. No se hizo push.

## NOT VERIFIED

- La reproducción se comprobó mediante el inicio de las pistas reales en Web Audio con el subtítulo activo. No se realizó escucha por altavoces.
- No se probaron lectores de pantalla reales, otros navegadores ni un teléfono físico. La prueba táctil fue emulada en Chromium.
- El visto bueno visual de María Paula queda pendiente.
