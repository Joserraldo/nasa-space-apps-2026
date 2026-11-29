# Auditoría de rendimiento de `/play`

Base: `86c0a32` · Rama: `feat/ui-audio-ninos` · 27 de noviembre de 2026

## VERIFIED

### Cómo se midió

- Build de producción con `npm run build`; servido con `vite preview --host 127.0.0.1 --port 5197 --strictPort`. Chromium 159.0.8154.6 visible, una sola página al frente, viewport de 1280 × 800, Intel/D3D11. Por build: tres pares frío/caliente de la partida y otros tres pares de menú con Fast 4G emulado (1,6 Mbps de bajada, 0,75 de subida, 60 ms de latencia y CPU 4× más lenta).
- Cada par empezó con `Network.clearBrowserCache`. La corrida caliente conservó la caché HTTP, pero navegó de nuevo a `/play`, con una partida nueva. La emulación se aplicó solo a las corridas de menú. Preview local no reproduce una CDN ni un teléfono real.
- Menú: primer `requestAnimationFrame` con el botón **New game** visible, habilitado y detectable bajo su centro. Mide disponibilidad visual e interacción por hit-test; un evento todavía puede quedar en cola si el hilo principal está ocupado. Intro: del clic hasta el primer frame con draw calls WebGL, botón de salto visible y el velo comenzando a descubrir la escena. C2: desde el clic del resultado de C1 hasta el primer frame con draw calls del exterior y encabezado de C2. Son marcas en el navegador, no tiempos de presentación de píxeles medidos fuera de Chromium.
- Red: CDP `encodedDataLength`, con cabeceras, por fase de inicio de la solicitud. Caché caliente incluye revalidaciones de Preview. Long tasks: `PerformanceObserver`, duración estrictamente mayor que 50 ms. Draw calls: llamadas WebGL2 del canvas del juego por frame, incluidos pases; FPS: frames dibujados en ventanas al frente de ~1 s, sin afirmar FPS sostenidos. El perfil de CPU se hizo en otra corrida con sourcemaps ocultos y los mismos chunks JS ejecutables; queda fuera de la comparación de latencias.

### Latencias antes y después

Cada celda: **mejor / mediana / peor** en ms, redondeado, tres corridas por estado de caché. Delta de la mediana en ms; negativo significa menor espera.

| Medición | Caché | Base | Con el cambio | Δ mediana |
|---|---|---:|---:|---:|
| Navegación → menú, local | Fría | 180 / 203 / 261 | 174 / 231 / 298 | +28 |
| Navegación → menú, local | Caliente | 149 / 200 / 202 | 110 / 181 / 208 | −19 |
| Navegación → menú, Fast 4G/4× | Fría | 4057 / 4084 / 4100 | 3974 / 4001 / 4008 | −83 |
| Navegación → menú, Fast 4G/4× | Caliente | 991 / 1028 / 1120 | 927 / 930 / 950 | −98 |
| New game → primer plano 3D | Fría | 13 522 / 16 861 / 17 053 | 13 274 / 15 918 / 16 655 | −943 |
| New game → primer plano 3D | Caliente | 13 464 / 16 368 / 16 649 | 13 444 / 13 543 / 16 669 | −2825 |
| Resultado C1 → primer frame de C2 | Fría | 229 / 238 / 842 | 186 / 729 / 1059 | +491 |
| Resultado C1 → primer frame de C2 | Caliente | 215 / 273 / 308 | 163 / 169 / 267 | −104 |

Con el cambio, en las tres corridas frías 4G/4× el chunk de juego se empezó a pedir a los **282–302 ms**, antes de terminar el CSS común (889–912 ms). Antes, esperaba a que ese CSS terminara: **641–653 ms** de inicio del juego frente a 603–614 ms de fin del CSS. `loop`, el JS más pesado por red, terminó a los 3767–3778 ms, frente a 3826–3848 ms. La mejora demostrada es de 83 ms en la mediana fría y 98 ms en la caliente bajo el perfil emulado (2 % y 10 %, respectivamente); en local, el resultado fue mixto.

El bloqueo inmediato de ~2,4 s sigue presente. La marca del primer draw call de fondo en 4G/4× pasó de 6504–6645 a 6365–6524 ms en frío, y de 3517–3644 a 3285–3510 ms en caliente. No se atribuyen las diferencias de intro ni de C2 al cambio de imports: C2 frío salió peor en la muestra, el comportamiento fue mixto por estado de caché y el código de preparación y render es el mismo. La intro aún tarda 13,27–16,67 s en local.

### Diagnóstico

1. **Menú: descarga y evaluación del JavaScript del juego.** En frío, 28 solicitudes JS sumaron 649 499 B de 696 380 B de red (93 %); no se solicitó audio. En la primera corrida 4G/4×, el CSS común terminó a los 603 ms, el chunk del juego recién se solicitó a los 641 ms y `loop` terminó a los 3826 ms. El menú alcanzó la marca visual a los 4057 ms. `src/main.ts` esperaba UI y estilos antes de solicitar el juego. La inicialización del renderizador y la preparación de `space` también consumen CPU (`src/game/main.ts`, `src/game/escenario3d.ts`). En las seis corridas base emuladas hubo un bloqueo de 2396–2517 ms junto a la aparición del menú, antes del primer draw call de fondo. El menú puede verse antes de responder al clic.
2. **Intro: oclusión por vértice en el hilo principal.** `src/game/main.ts` espera las tres salas `nw-15`, `nw-16` y `nw-17` antes de iniciar el reproductor, aunque el primer plano usa `space`, ya preparado. `src/game/escenario3d.ts` genera las piezas y llama a `tools/bake-room-ao.ts`, que hornea AO por material con 16 rayos por vértice (`src/core/bake-vertex-ao.ts`). El perfil separado atribuyó aproximadamente 14 s de muestras a AO/BVH, frente a 85 ms a generación de piezas y 54 ms a fusiones en su ventana de intro. La ventana del perfil incluye el arranque de render y no es un cronómetro exacto del primer cuadro. La espera base fue de 13,46–17,05 s, entre caché fría y caliente.
3. **C1 → C2: preparación y primer uso de WebGL.** Cada recorrido descargó o revalidó una sola vez el DEM Jezero: 156 800 B de cuerpo. El perfil atribuyó cerca de 643 ms a `getProgramInfoLog` en el primer render del exterior, frente a 33 ms a piezas, 28 ms a AO/BVH, 21 ms a terreno/DEM/rocas, 19 ms a fusiones y 10 ms a armado de lotes/LOD. Son muestras de CPU y espera en llamadas de WebGL, con categorías excluyentes; no equivalen a tiempo de GPU ni predicen otro controlador.
4. **Trabajo repetido.** Las recargas vuelven a hornear las tres salas aunque HTTP esté caliente. En una partida, `listos` conserva un escenario por ID y `PieceRegistry` comparte plantillas por ID y parámetros. El AO de sala usa un oclusor que depende de la disposición; los vértices coloreados de dos salas no son intercambiables solo porque usen la misma pieza. No aparecieron descargas repetidas del DEM en el recorrido medido.
5. **Audio: catálogo de disco y red son distintos.** Hay 199 archivos grabados (178 de voz, 16 efectos, 5 de música; 4 137 507 B totales). Antes del menú: 0 peticiones de audio. Al hacer el primer gesto: 21 peticiones y 956 974 B transferidos en frío, correspondientes a los efectos y la música. La primera corrida local los terminó de descargar unos 232 ms después del clic, varios segundos antes de la intro. `src/audio/grabados.ts` solicita y reutiliza la grabación de cada frase al reproducirla; no precarga las voces de todos los capítulos.

### Propuestas, por impacto estimado

Rutas relativas a `colonia-marte/`. UI, 3D y layouts: María Paula. Juego, guion y audio: Santiago. La entrada `src/main.ts` es compartida entre el juego y las rutas de revisión.

| # | Problema y evidencia | Propuesta | Beneficio esperado | Riesgo | Archivos y dueño |
|---:|---|---|---|---|---|
| 1 | El AO de tres salas domina la espera: ~14 s de muestras. | Hornear los mismos atributos de vértice offline, con invalidación por layout, geometría y parámetros. Alternativa: worker con buffers transferibles. | Quitar la mayor parte de la espera de CPU, a cambio de bytes/almacenamiento; el worker libera el hilo principal, pero no garantiza menos cómputo. | Alto; validar sombras, orden de vértices y memoria. | Santiago: `src/game/escenario3d.ts`. María Paula (3D): `tools/bake-room-ao.ts`, `src/core/bake-vertex-ao.ts`, `data/layouts/rooms/`. |
| 2 | El menú espera 649 kB de JS, gran parte de render, piezas y niveles. | Conservar la separación por ruta y separar del arranque los módulos específicos de salas y del exterior. Evaluar carga progresiva de las tomas una vez resuelto el AO. | Menos JS en la ruta crítica y menos evaluación inicial. | Medio/alto; puede trasladar la pausa a una toma o escena. | Santiago: `src/game/{main,escenario3d}.ts`. María Paula: dependencias de `src/scenes/`, `src/kit/` y `src/ui/`. |
| 3 | La primera escena exterior pasa ~643 ms dentro de `getProgramInfoLog` en Intel/D3D11. | Probar compilación asíncrona de shaders y precarga acotada de C2 durante C1; comparar el primer cuadro y el FPS de C1. | Reducir el salto a C2 si se amortiza el trabajo sin introducir pausas en C1. | Medio/alto; varía por GPU y memoria; no medir solo el tiempo de `fetch`. | Santiago: `src/game/escenario3d.ts`. María Paula (3D): `src/core/rendering.ts`, `src/scenes/{exterior-pilot,colony-layout,colony-batches}.ts`, `data/layouts/colonies/c2-inicio.json`. |
| 4 | El juego no se solicita hasta que se resuelven UI y estilos. | Iniciar ambas cargas en paralelo en `/play`; montar después de que las dos terminen. | Eliminar un paso de la cascada de red sin mover trabajo a una interacción. | Bajo; verificar orden de estilos, dependencias y las tres transiciones. | Entrada compartida: `src/main.ts` (Santiago para `/play`, María Paula para rutas de revisión). |
| 5 | Los 21 clips anticipados ocupan ~0,96 MB; 15 de los 16 efectos grabados no se usan en los caminos de reproducción actuales. | Evaluar una política explícita de precarga de efectos del juego. No dividir las voces por capítulo: ya se solicitan por frase. No posponer música sin comprobar su entrada y el fallback sintético. | Hasta 143 351 B de cuerpo y 15 peticiones evitables; no resuelve la espera de AO. | Bajo si el inventario se deriva de usos; una lista manual puede quedar desactualizada. | Santiago: `src/audio/{mezclador,grabados}.ts`, `src/game/{main,flujo}.ts`, `public/audio/`. |
| 6 | La caché HTTP caliente no evita recomputar el AO; ya hay caché de escenarios y de piezas. | Medir aciertos de caché y persistir AO por sala/layout; compartir datos de terreno solo si se demuestra un segundo uso con la misma configuración. | Evitar trabajo entre navegaciones; no hay evidencia de duplicación del terreno en el flujo medido. | Medio; invalidación, memoria y orden de disposición de geometrías. | Santiago: `src/game/escenario3d.ts`. María Paula (3D): `src/kit/registry.ts`, `tools/bake-room-ao.ts`, `src/core/bake-vertex-ao.ts`. |
| 7 | C1 transfirió ~233 kB de imágenes; los retratos más grandes son PNG. | Probar WebP sin pérdida primero; evaluar AVIF con control de transparencia, calidad y decodificación. | Menos bytes durante C1; no afecta el cuello de la intro. | Medio; cambios de imagen requieren revisión visual. | María Paula: `public/ui/portraits/`, `src/ui/`. Santiago: referencias en `data/story/` si cambian URLs. |
| 8 | El menú ya usa `font-display: swap`. El texto de espera no indica cuánto resta. | Mantener el intercambio de fuente. Evaluar barra de progreso después de elegir la estrategia del AO, basada en hitos medibles. | No reduce milisegundos; puede orientar durante la espera. | Visible: requiere revisión. | María Paula: `src/ui/`; Santiago: `src/game/main.ts` y `data/story/`. |

### Red por etapa (base)

Cada celda indica **solicitudes / bytes transferidos**. `—` equivale a 0 / 0. La fila C1 comienza al terminar la medición del primer plano e incluye los últimos pasos de la intro; la fila C2 se corta en el primer frame del exterior. Las corridas emuladas del menú tuvieron las mismas cifras de red que las locales para cada estado de caché.

| Etapa | Caché | Total | JS | Audio | Imágenes | Datos | Fuentes | HTML/CSS/otros |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Menú | Fría | 35 / 696 380 | 28 / 649 499 | — | 1 / 525 | — | 1 / 17 584 | 5 / 28 772 |
| Menú | Caliente | 35 / 6 161 | 28 / 5 012 | — | 1 / 127 | — | 1 / 179 | 5 / 843 |
| Intro | Fría | 22 / 957 101 | — | 21 / 956 974 | 1 / 127 | — | — | — |
| Intro | Caliente | 22 / 2 794 | — | 21 / 2 667 | 1 / 127 | — | — | — |
| C1 | Fría | 23–28 / 579 798–580 433 | — | 17 / 336 411 | 5–10 / 233 101–233 736 | — | 1 / 10 286 | — |
| C1 | Caliente | 23 / 2 973 | — | 17 / 2 159 | 5 / 635 | — | 1 / 179 | — |
| C2 | Fría | 2 / 188 809 | — | 1 / 31 725 | — | 1 / 157 084 | — | — |
| C2 | Caliente | 2 / 254 | — | 1 / 127 | — | 1 / 127 | — | — |

La diferencia de hasta cinco solicitudes en C1 corresponde a revalidaciones de imágenes repetidas (127 B por respuesta), sin otra descarga de sus cuerpos.

Después: menú frío 35 / 696 377 (28 JS / 649 498 B; 5 HTML/CSS / 28 770 B); menú caliente 35 / 6 161. Intro y C2 conservaron sus cifras. C1 con el cambio tuvo 23 / 579 798 en frío y 23 / 2 973 en caliente, sin las revalidaciones variables de imágenes. No se reclama una reducción de bytes.

### Hilo principal y render (base)

Cada intervalo abarca las tres repeticiones. «Máx.» es la duración de la tarea más larga de cada repetición; se incluyen las tareas que cruzaron un límite de fase. Los bloqueos posteriores a la marca de menú se detallan en el diagnóstico y no siempre intersectan la medición de menú.

| Etapa | Tareas >50 ms, fría / caliente | Máx. en frío (ms) | Máx. en caliente (ms) |
|---|---:|---:|---:|
| Menú local | 1–2 / 1–2 | 75–587 | 108–535 |
| Menú 4G/4× | 1–2 / 2 | 197–2396 | 167–298 |
| Intro | 3–4 / 3 | 4882–6101 | 4854–6036 |
| C1 | 2–3 / 2 | 230–948 | 83–223 |
| C2 | 2 / 2 | 121–711 | 119–211 |

| Escena, Chromium al frente | FPS, caché fría | FPS, caché caliente | Draw calls/frame, frío y caliente |
|---|---:|---:|---:|
| Intro, espacio | 15,7–142,4 | 50,2–150,2 | 90 |
| C1, primera sala jugable | 13,7–73,0 | 26,0–73,0 | 36 |
| C2, `c2-inicio` | 26,4–36,0 | 23,5–67,5 | 69 |

La variación de FPS es demasiado amplia para extrapolarla a una sesión sostenida o a otro equipo. El tiempo de generar piezas, AO, LOD y fusiones se atribuyó con el perfil separado indicado en el diagnóstico, no con el intervalo de frame.

Con el cambio se mantuvieron 90 / 36 / 69 draw calls por frame en las mismas escenas. La tarea más larga en intro siguió durando 4559–6288 ms en frío y 4905–6025 ms en caliente; en C2, 106–849 ms y 86–151 ms, respectivamente.

### Los 15 archivos más pesados del recorrido base

Tamaño del cuerpo transferido en frío, sin cabeceras. Los tamaños JS son los que observó Chromium con Vite Preview, no los archivos descomprimidos en disco.

| Archivo | Fase | Bytes |
|---|---|---:|
| `/audio/musica/tension.m4a` | Intro | 221 466 |
| `/audio/musica/calma.m4a` | Intro | 217 154 |
| `/audio/musica/curiosa.m4a` | Intro | 214 195 |
| `/assets/loop-BJZttx6S.js` | Menú | 187 998 |
| `/assets/shared-D5BCTTO0.js` | Menú | 171 727 |
| `/assets/jezero-elevation-DTkj280L.bin` | C2 | 156 800 |
| `/assets/main-DpQkZY1q.js` | Menú | 108 386 |
| `/audio/musica/final.m4a` | Intro | 86 125 |
| `/assets/pieces-CtzTFqcr.js` | Menú | 60 675 |
| `/audio/musica/apertura.m4a` | Intro | 58 148 |
| `/ui/portraits/control.png` | C1 | 56 150 |
| `/ui/portraits/nia.png` | C1 | 46 769 |
| `/ui/portraits/vera.png` | C1 | 46 034 |
| `/ui/portraits/tess.png` | C1 | 45 273 |
| `/ui/portraits/iris.png` | C1 | 37 540 |

### Chunks del build base

Vite 8.3.8 transformó 425 módulos. El aviso de chunk mayor de 500 kB corresponde a `shared`. Inventario JS de `dist/assets`: bytes sin compresión y bytes gzip (`node:zlib` sobre el build). Preview y el informe de build pueden producir tamaños gzip ligeramente distintos.

<details>
<summary>62 chunks JavaScript del build base</summary>

```text
Chunk                                      Bytes    Gzip
ao-review-Cx45I571.js                        1569     858
apply-B7N1rZ08.js                            4909    1681
bake-room-ao-B9kKKsy0.js                     1420     757
bake-vertex-ao-BhySKvE5.js                  48219   15796
base-district-jxEKzFTW.js                    5799    2733
c2-inicio-BfPMEatB.js                         856     485
c2-inicio-VFjcBFYg.js                         140     130
c3-CZ6YkNcq.js                               1068     577
c4-le6TJtIZ.js                               1747     780
c5-DF7A2WYA.js                               1986     845
c5-polar-BmjHGklz.js                          679     377
canteen-EvN7jQ_5.js                          5574    1090
canteen-room-B9DSZBEV.js                      173     156
colony-batches-CdOwSXWI.js                   4889    1979
colony-chapters-E9pb8KUX.js                   772     442
crew-dialogue.samples-YhkT4Y3k.js            2170     788
crew-review-WP8bXsWx.js                     74947   21990
exterior-pilot-BRz8UX-E.js                  36152   13128
exterior-pilot-BtwKwyVw.js                    149     139
final-DBDpnIJr.js                            6217    1833
foundation-pO7KeQ6G.js                       9013    4022
geometry-inspection-Je2KGuFs.js               226     196
hud-preview-ZImhIFeE.js                      3804    2030
index-Ch6GqCK5.js                            9847    2894
k1-review-DSSdWRzY.js                        1723     983
landmarks-review-eISL1qvl.js                 4730    2385
layout-CAx2KGpq.js                           6204    2435
loop-BJZttx6S.js                           399407  187998
main-DpQkZY1q.js                           417773  108386
menu-preview-C0-xQ1i_.js                     2846    1466
mobile-optimizer-BoggMrVt.js                24190    5901
nw-14-C6fBt6xi.js                            3491    1044
nw-15-8_30DoIp.js                            4069    1073
nw-16-CWpB24HT.js                            4337    1172
nw-17-BD2F0SF1.js                            3444     981
nw01-room-BhoFArWv.js                        4710    1180
nw02-room-BMWRzyY8.js                        6725    1514
nw05-room-DUHo9LhG.js                        3601    1083
nw13-room-I0Kxj8Mw.js                        4331    1288
nw14-room-nA43FiHf.js                         169     154
nw15-room-BMyvVp0y.js                         167     155
nw16-room-CuUBLGdM.js                         169     156
nw17-room-DAzg555N.js                         171     158
palette-probe-UYlmdD8N.js                    1180     685
pieces-CtzTFqcr.js                         193067   60675
player-idB9JsLg.js                           4059    1641
preload-helper-7y9sWmk5.js                   1615     828
review-2z07dvVF.js                           2735    1474
review-C3Q7UFwD.js                           5295    2289
review-gSUsDSkH.js                             60      76
review-shell-DeHezkyy.js                      683     348
room-viewer-DwkvkgSu.js                      4831    2310
screens-CpR6uUfX.js                         44044   16635
settings-CBT9Fy5I.js                        21069    7171
shared-D5BCTTO0.js                         676962  171727
shell-ChWvJTOu.js                            3874    1642
showcase-BXpXJHiL.js                         4695    1919
space-B3ZdDjHv.js                            2588    1402
space-shot-B2saPMsP.js                       1669     911
ui-BOrlRc7-.js                              88881   26946
ui-Tsqr8BaT.js                               2917    1239
vehicles-review-C3pATCww.js                  6627    3061
```

</details>

### Cambio y comprobaciones

- `src/main.ts`: inicia las tres importaciones en paralelo solo en `/play`. Sigue esperando a que UI y estilos estén listos antes de montar el juego. El build solo cambió el nombre y tamaño del chunk de entrada (`index-Ch6GqCK5.js`, 9847 B → `index-Ds0onQ93.js`, 9782 B); el resto de los JS y los CSS conservaron sus nombres con hash.
- La comprobación de red del build base falló con `The /play import must start before the shared UI CSS finishes` (`3 !== 0`); con el cambio pasó en las tres corridas frías 4G/4×. Los recorridos locales antes y después llegaron a C2 sin errores de página.
- Con las fuentes y transiciones ya asentadas, coincidieron el orden de las hojas de estilo y los estilos computados y las cajas de 34 nodos del menú. El clic real en **New game** abrió el estado de carga en ambos builds. Se mantuvo una sola página de Chromium; al terminar se verificaron 0 procesos propios y 0 listeners en 5197.

| Directorio | Comando | Resultado con el cambio |
|---|---|---|
| `colonia-marte/` | `npx tsc --noEmit` | Salida 0 |
| `colonia-marte/` | `npx vitest run` | 288 pruebas, 48 archivos |
| `colonia-marte/` | `npm run build` | Salida 0, 425 módulos; persiste el aviso de `shared` >500 kB |
| Raíz | `npm run typecheck` | Salida 0 |
| Raíz | `npm test` | 1228 pruebas, 170 archivos, incluida la semilla dorada; avisos de Vite CJS, SQLite experimental y Three.js |

Git: `git commit` fue rechazado por el entorno no interactivo (`permission.rejected`); HEAD sigue en `86c0a32`. Cambio e informe preparados en el índice. Commits propuestos, en ese orden: `perf(play): paraleliza la carga inicial` para `src/main.ts` y `docs(perf): documenta la auditoría de play` para este informe. Sin push.

## NOT VERIFIED

- Rendimiento en teléfonos o equipos escolares reales, perfiles sostenidos de FPS y tiempo de GPU. El clic se verificó en Chromium; la tabla de arranque emulada mide visibilidad y hit-test, no el tiempo hasta despachar un clic durante el bloqueo del hilo principal.
- La corrida de perfil es diagnóstica, no una comparación de tiempos antes/después por pieza, material o shader. No se probaron el horneado offline, el worker, la precarga de C2 ni las conversiones de imágenes.
- Una repetición posterior no alcanzó la condición de estabilización de FPS de la sonda (`page.waitForFunction: Timeout 60000ms exceeded`), después de haber pasado la marca del primer plano. Se conservó lo completado y se repitieron el par faltante y las corridas emuladas con un límite temporal para el muestreo. Los criterios de latencia no cambiaron.
- No se comparó cobertura instrumentada: `@vitest/coverage-v8` no está instalado. La suite funcional sí pasó.

## Intro without waiting

Base: `e323196` · Rama: `feat/ui-audio-ninos`.

### VERIFIED

La intro solo espera la escena de la primera toma, `space`, que la portada ya tiene preparada. La cola prepara `nw-15 → nw-16 → nw-17` una por vez y comparte el trabajo pendiente con la reproducción y C1. Si falta una sala, el reloj de la intro se detiene y la toma anterior sigue visible; al estar lista, se aplican cámara, subtítulo y voz en el orden habitual. **Saltar** conserva la toma visible y muestra el aviso de carga existente cuando la sala de la decisión todavía no está disponible.

**Cómo se midió.** Build de producción servido por `vite preview` en `127.0.0.1:5197`, una página visible de Chromium 159.0.8154.6 (ANGLE/Intel/D3D11), locale `es-ES`, viewport 1280 × 800, red y CPU locales. Tres pares por build: navegación nueva con caché HTTP vaciada por CDP (fría), seguida por otra navegación sin vaciarla (caliente). La caché de escenas en memoria se reconstruyó en cada navegación. La latencia va desde el clic real hasta el primer cuadro WebGL de la intro con **Saltar** visible y el velo por debajo del 96 % de opacidad. Los FPS se estiman con los cuadros con draw calls en los cinco segundos posteriores; no son una medición del tiempo de GPU. Se cuentan tareas largas de Chromium (≥50 ms) desde el clic hasta la decisión, incluida la carga inicial. Las esperas por toma se miden por separado de la preparación de la sala.

| Métrica | Caché | Base `e323196` — corridas 1 / 2 / 3 | Cambio — corridas 1 / 2 / 3 |
|---|---|---:|---:|
| Nueva partida → primer cuadro, ms | Fría | 12 442 / 16 484 / 15 799 | 318 / 56 / 38 |
| Nueva partida → primer cuadro, ms | Caliente | 15 977 / 16 012 / 15 825 | 29 / 38 / 39 |
| FPS de `space`, primeros 5 s | Fría | 239,6 / 239,7 / 240,1 | 204,0 / 179,2 / 212,7 |
| FPS de `space`, primeros 5 s | Caliente | 239,8 / 240,0 / 239,6 | 135,4 / 215,0 / 214,0 |
| Tareas largas desde el clic hasta la decisión | Fría | 6 / 4 / 4 | 20 / 19 / 18 |
| Tareas largas desde el clic hasta la decisión | Caliente | 4 / 4 / 4 | 18 / 18 / 17 |
| Mayor tarea larga, ms | Fría | 4 292 / 5 976 / 5 507 | 315 / 148 / 105 |
| Mayor tarea larga, ms | Caliente | 5 769 / 5 864 / 5 657 | 114 / 118 / 129 |

La mediana bajó de **15 799 a 56 ms** en frío (rango 12 442–16 484 → 38–318 ms) y de **15 977 a 38 ms** en caliente (15 825–16 012 → 29–39 ms). Las seis corridas quedaron por debajo de 1,5 s. El trabajo ahora coincide con la reproducción: bajan los FPS del espacio y sube el número de tareas largas, pero desaparecen las tareas de varios segundos. Después del primer cuadro, la mayor tarea fue de 194 ms (184 ms en la base). La mayor separación observada entre dos cuadros WebGL pasó de 123 a 559 ms.

| Espera de una toma tras aparecer la intro, ms | Fría — corridas 1 / 2 / 3 | Caliente — corridas 1 / 2 / 3 |
|---|---:|---:|
| `nw-15` (puente) | 0 / 1 649 / 243 | 0 / 492 / 678 |
| `nw-16` (Iris) | 0 / 0 / 177 | 0 / 43 / 322 |
| `nw-17` (decisión) | 0 / 0 / 0 | 0 / 0 / 0 |

En la base no hubo esperas entre tomas porque las tres salas bloqueaban el arranque. Con el cambio, en cuatro de seis corridas alguna toma esperó. En todas las esperas registradas se siguió dibujando la toma anterior con el velo transparente y sin publicar el subtítulo de la siguiente. Los intervalos de preparación confirmaron el orden sin solapamiento en las seis corridas (`nw-15`: 4,92–7,65 s; `nw-16`: 4,84–6,39 s; `nw-17`: 3,65–6,02 s).

- **Saltar temprano:** una corrida adicional esperó **18,10 s** por la decisión con «Preparando la nave…» sobre la escena de espacio. Se registraron 3 738 cuadros WebGL con contenido y sin velo durante la espera; al terminar apareció solo la línea de la decisión. Se pudo elegir el refugio y entrar a C1.
- **Narración en español:** en los seis recorridos de cada build, las diez grabaciones coincidieron con el subtítulo activo, en orden. El inicio de la fuente Web Audio ocurrió 5–15 ms después del subtítulo en la base y 6–60 ms con el cambio. En ningún recorrido hubo errores de página.
- **Cambio de capítulo:** un recorrido adicional frío y uno caliente, desde la intro hasta el primer cuadro de C2, pasaron en el build final con una sola página visible y sin errores de página.

**Por qué la prioridad importa.** En un build intermedio, `scheduler.yield()` permitió dibujar cuadros pero sus continuaciones con prioridad por defecto postergaron la entrega de las respuestas de voz hasta el fin de los tres horneados. El primer archivo llegó 11,7 s después de su subtítulo y ya se había cancelado; el segundo empezó 5,3 s tarde. El build final usa `scheduler.postTask` con prioridad `background` para que los tramos que ceden el hilo hereden esa prioridad.

| Archivos en `colonia-marte/` | Qué cambió |
|---|---|
| `src/game/main.ts`, `src/game/intro-reproductor.ts` | Arranque, espera por toma y salto a la decisión. |
| `src/game/escenario3d.ts`, `src/game/preparacion.ts` | Cola serial, reutilización de escenas listas y pendientes; cámara y contenido se actualizan antes de dibujar. |
| `src/catalog/layout.ts`, `src/core/work-slices.ts` | Preparación por tramos de trabajo; `scheduler.yield()` en una tarea con prioridad de segundo plano, o un temporizador cuando esas API no están disponibles. |
| `src/core/bake-vertex-ao.ts`, `tools/bake-room-ao.ts` | Mismos pasos de horneado en las rutas síncrona y cooperativa; puntos de cesión entre piezas, materiales y grupos de vértices. |
| `tests/unit/game-intro.test.ts`, `tests/unit/vertex-ao.test.ts` | Arranque con `space`, orden y deduplicación, espera/reanudación, salto y paridad exacta de geometría, índices y colores en la sala de prueba. |

| Directorio | Comando | Resultado |
|---|---|---|
| `colonia-marte/` | `npx tsc --noEmit` | Salida 0 |
| `colonia-marte/` | `npx vitest run` | 292 pruebas, 48 archivos (288 en la base) |
| `colonia-marte/` | `npm run build` | Salida 0, 428 módulos; se mantiene el aviso de un chunk >500 kB |
| Raíz | `npm run typecheck` | Salida 0 |
| Raíz | `npm test` | 1228 pruebas, 170 archivos, incluida la semilla dorada; avisos de Vite CJS, SQLite experimental y Three.js |

Se cerraron las páginas y los procesos propios de Chromium y Vite. El puerto 5197 quedó sin listeners.

**Git:** el entorno no interactivo rechazó `git commit` (`permission.rejected`); HEAD sigue en `e323196`. El cambio, las pruebas y este informe quedaron preparados en el índice para `perf(intro): prepara las salas en segundo plano`. Sin push.

### NOT VERIFIED

- No se midieron dispositivos escolares, móviles ni un navegador sin `scheduler.yield()`. El temporizador alternativo permite ceder el hilo, pero su rendimiento no se comparó con Chromium.
- No se validó el sonido por escucha física ni se comparó píxel a píxel cada toma. La comprobación de sincronía usa el subtítulo activo y el inicio real de la fuente Web Audio asociada a la grabación.
- No se comparó cobertura instrumentada: `@vitest/coverage-v8` no está instalado.
