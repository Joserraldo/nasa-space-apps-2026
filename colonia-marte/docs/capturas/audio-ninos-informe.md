# Informe de audio — Colonia Marte

Rama: `feat/ui-audio-ninos`. Base: `82a5db8` (`feat/ui-conectar-colonia`, PR #470).

## VERIFIED

Rutas relativas a `colonia-marte/`.

| Punto del encargo | Cambio y archivos |
| --- | --- |
| 1. Narración | `src/audio/voz.ts`, `src/game/main.ts`: la historia se narra automáticamente. La lectura al tocar depende de la preferencia vigente. |
| 2. Preferencia | `src/ui/state/settings.ts`, `src/ui/organisms/settings-menu.{ts,css}`, `src/ui/i18n/strings.extra.ts`: **Leer botones en voz alta** empieza apagado, tiene traducción EN/ES y se guarda en `colonia.settings.v1`. |
| 3. Repetición | `src/ui/atoms/hud-atoms.{ts,css}`, `src/ui/molecules/hud-molecules.{ts,css}`, `src/ui/organisms/crew-dialogue.{ts,css}`, `src/ui/organisms/game-hud.ts`, `src/ui/i18n/strings.extra.ts`, `src/game/main.ts`: el altavoz repite el diálogo visible o el objetivo vigente por el mismo canal de voz. Se usa la grabación cuando existe para ese texto y puede decodificarse. |
| 4. Ajustes | `src/ui/organisms/settings-menu.ts`, `src/game/main.ts`, `src/audio/mezclador.ts`: las acciones no disparan efectos. Música y efectos tienen una muestra breve al confirmar el cambio; los controles existentes son botones `−`/`+`, que confirman al soltar o activar con teclado. En Pausa, la muestra no reanuda la mezcla de la partida. La música ambiental de la portada sigue al abrir Ajustes desde el menú principal. |
| 5. Efectos | `src/game/main.ts`, `src/game/flujo.ts`: clic corto al avanzar diálogo, campanilla al cumplir un objetivo y alerta al llegar la tormenta. Si coinciden, se prioriza la alerta. No hay sonido de error. |
| 6. Valores iniciales | `src/ui/state/settings.ts`: música 2, voz 4 y efectos 2. Se conservan los valores válidos guardados. |
| 7. Corte de voz | `src/game/main.ts`, `src/ui/organisms/crew-dialogue.ts`: al avanzar se cancela la voz anterior antes de mostrar y narrar la siguiente línea. |
| 8. Mezcla independiente | `src/audio/mezclador.ts`, `src/ui/organisms/settings-menu.ts`: siguen los tres controles independientes; la lectura de botones usa el volumen de voz. |

### Comprobaciones de código

| Carpeta | Comando en Windows | Resultado |
| --- | --- | --- |
| `colonia-marte/` | `npx.cmd tsc --noEmit` | Salida 0. |
| `colonia-marte/` | `npx.cmd vitest run` | 48 archivos, **288 pruebas aprobadas**; antes del cambio: 281. |
| `colonia-marte/` | `npm.cmd run build` | Salida 0, 425 módulos; aviso de Vite por un chunk por encima de 500 kB. |
| Raíz | `npm.cmd run typecheck` | Salida 0. |
| Raíz | `npm.cmd test` | 170 archivos, **1228 pruebas aprobadas**, incluidas semilla dorada y paridad de textos de misiones. Avisos de Vite CJS, SQLite experimental y Three en pruebas de la UI anterior. |
| Raíz | `git diff --check` | Salida 0. |

Las regresiones quedaron cubiertas en `tests/unit/game-audio.test.ts`, `ui-settings.test.ts`, `game-flow.test.ts` y `ui-hud.test.ts`: lectura opcional y automática, valores guardados, muestras de Ajustes, efectos por evento y repetición del texto vigente.

### Recorrido en Chromium

Una sola página visible en `http://127.0.0.1:5197/play`, a 1280 × 800. Se recorrieron la intro sin saltarla y C1 completo en español, con el plan Refugio. La prueba registró el inicio y el corte de fuentes Web Audio y las solicitudes de síntesis; no sustituyó las grabaciones ni la voz del navegador.

| Dónde | Resultado observado |
| --- | --- |
| Menú principal y Pausa | Sin voz de botones ni efectos con la opción apagada. |
| Ajustes | Pestañas, selección, cambio de volumen de voz y cierre: sin voz ni efectos con la opción apagada. Al pasar música o efectos de 2 a 3, comenzó una muestra en el nivel nuevo (ganancia `0.6`); mantener presionado `+` no la inició. En Ajustes desde Pausa, la mezcla principal siguió suspendida y los contextos de muestra se cerraron. |
| Lectura opcional | Encendida, tocar «Jugar» solicitó la frase en español. Después de C1, en la misma página en inglés, tocar «Settings» inició la voz `en-US` con volumen 3 (ganancia `0.6`), sin efectos. |
| Intro y tarjeta de C1 | Diez grabaciones en español antes de elegir el plan; en las tomas automáticas solo se activó el efecto de alerta. Al avanzar se registró el corte de la grabación anterior, el clic corto y la siguiente línea. La tarjeta de C1 se narró automáticamente. |
| Diálogo de C1 | Once líneas arrancaron automáticamente desde sus archivos en español. El altavoz de Iris volvió a iniciar el mismo `iris-04.m4a`. Durante C1 se registraron el clic, la campanilla de objetivo y la alerta de tormenta. |
| Objetivo | No se leyó automáticamente. `Enter` en el altavoz solicitó «Tu meta: Despierta la nave», el texto del objetivo vigente. No hay una grabación para esa frase; la salida de voz en español depende de la síntesis del sistema. |
| Accesibilidad | Ambos altavoces midieron `44 × 44` px, tuvieron contorno sólido con foco por teclado y nombre accesible en español. No usaron estilos inline. |
| Cierre | Chromium y Vite cerrados. Sin puertos escuchando en `5197` ni procesos de las corridas detectados tras el cierre. |

## NOT VERIFIED

- El entorno solo ofreció voz `en-US`: no se verificó la salida hablada en español para el objetivo ni para los botones optativos. Se comprobó la solicitud de ambas frases y el respaldo de síntesis con una voz nativa disponible en inglés.
- No hubo escucha humana en altavoces; el resultado de audio del navegador se verificó mediante sus APIs.
- No se midió cobertura: `npx.cmd vitest run --coverage` no encontró `@vitest/coverage-v8` en el entorno.

Tokens: 🟡
