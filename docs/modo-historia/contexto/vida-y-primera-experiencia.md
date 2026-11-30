# Vida del juego y primera experiencia

> **Vigencia:** los estados de la interfaz y de las salas citados aquí son del 2026-11-28 y no son aprobaciones; `ESTADO-PARA-JOSE.md` manda sobre ellos.
>
> Copia del repo visual de María Paula, 2026-11-28. Solo texto: las imágenes de referencia no se versionan (derechos de terceros) y viven en su equipo. Rutas citadas dentro de este documento que no existan en esta rama están en su rama local `feat/integracion-ninos`, pendiente de aprobación.


Fecha: 2026-11-28. Propuesta de diseño, **nada construido**. Complementa `estudio-referencias-ui.md` y el contrato `colonia-marte/docs/DESIGN.md` (sección 5, movimiento).

Marcas: **Código** = comprobado leyendo el código. **Criterio mío** = propuesta de diseño, no medición. **Sin verificar** = hay que probarlo.

## 0. Punto de partida (Código)

| Hecho | Detalle |
| --- | --- |
| No existe tutorial | Solo hay `iaBase: "tutorial"` en el capítulo 1: pone a Iris con el anillo completo y la etiqueta «Guía». |
| No existe personaje del jugador | La primera escena es `c1-despertar`, en el puente de la nave, con Iris hablando. |
| Ya hay un reproductor de cámara | `src/game/intro-reproductor.ts` usa `SequencePlayer` y acepta «sin movimiento». Se puede reutilizar para la llegada. |
| Ya hay sonidos de interfaz sintetizados | `src/audio/efectos.ts`: `boton`, `clic`, `aceptada`, `rechazada`, `gasto`, `beneficio`, `dano`, `recursoBajo`, `alerta`, `iris`, `mapa`, `confirmar`, `paso`, entre otros. **No verifiqué qué eventos dispara cada uno hoy.** |
| No hay vibración | Ningún uso de `vibrate`. |
| Hay ajuste de lectura en voz alta | `readAloud` en `settings.ts`. |
| Animaciones actuales | Presión `scale(.97)`, hover solo con puntero fino, un halo en el marcador, un pulso en la carga, una deriva lenta en la introducción. Nada más «vivo». |

## 1. Principio: la vida va por frecuencia

Regla de Emil aplicada. Cuanto más se repite algo, menos se anima.

| Con qué frecuencia | Qué hacer |
| --- | --- |
| Cientos de veces (pasar el cursor, pulsar un botón) | Respuesta inmediata y mínima: color o brillo, y la presión. Sin recorrido largo. |
| Decenas (cambiar un vital, completar un paso) | Una animación corta que **explica** el cambio. |
| Pocas (abrir mapa, popup, pausa) | Entrada de 240 ms y salida de 160 ms, ya definidas. |
| Una vez por partida (llegada, tutorial, misión cumplida) | Aquí sí hay lugar para el gusto y la sorpresa. |

Límites duros (criterio mío): solo `transform` y `opacity`; **como máximo 2 animaciones infinitas a la vez**; se pausan con la pestaña oculta y mientras hay un popup abierto; bajo movimiento reducido solo hay fundidos. El juego ya va justo de fotogramas (p95 de 62 a 99 ms con CPU 4 veces más lenta, según OpenCode), así que cada animación se mide antes de aceptarla.

## 2. Capa 1: pasar el cursor (solo PC, `hover: hover` y puntero fino)

| Elemento | Respuesta | Tiempo |
| --- | --- | --- |
| Botón redondo (mapa, pausa) | El borde sube de `--c3` a `--c4` y el fondo se aclara un paso | 150 ms, `ease` |
| Tarjeta de respuesta | Fondo un paso más claro y la flecha del botón se corre 2 px | 150 ms |
| Marcador del mundo | La etiqueta sube 2 px y el halo se acelera una vuelta | 200 ms |
| Retrato de tripulante | El anillo de acento se completa | 150 ms |

En táctil no existe el cursor: el equivalente es el **foco visible** con teclado y el estado de presión. Regla: nada importante depende del hover.

## 3. Capa 2: pulsar y soltar (todos los dispositivos)

| Momento | Visual | Sonido | Háptica (opcional) |
| --- | --- | --- | --- |
| Al presionar | `scale(.97)` en 100 a 160 ms (ya existe) | `boton`, 80 ms | Ninguna |
| Al soltar sobre una acción válida | Rebote de retorno de 1 a 1.04 a 1 en el ícono, 180 ms | `clic` o `confirmar` | 10 ms (Android) |
| Acción no disponible | Sacudida horizontal de 4 px, 2 ciclos, 200 ms, y una frase corta | `rechazada` | 2 pulsos de 10 ms |
| Elegir una respuesta | La tarjeta se «sella» (borde de acento) y las demás se apagan al 60 % solo durante 160 ms | `aceptada` | 10 ms |

La vibración es soporte parcial: no la da iOS Safari. **Sin verificar** en los dispositivos reales; por eso es opcional y no es parte de la guía.

## 4. Capa 3: mostrar la consecuencia (lo más importante para aprender)

El juego enseña que cada acción mueve dos recursos. La animación tiene que **mostrarlo**.

| Evento | Animación | Sonido |
| --- | --- | --- |
| Un vital baja | Los puntos se apagan de derecha a izquierda, 60 ms entre cada uno, con un destello ámbar breve en el ícono | `gasto` |
| Un vital sube | Los puntos se encienden de izquierda a derecha, 60 ms entre cada uno, con un brillo azul claro | `beneficio` |
| Un vital queda en el último punto | Pulso lento del ícono (2 s), **solo mientras siga bajo** | `recursoBajo` una sola vez |
| Se cumple un paso de la misión | El punto de la cabecera se llena con un barrido y la cabecera da un pequeño empujón | `aceptada` |
| Cambia la misión | La cabecera sale por la izquierda y entra la nueva, 160 ms y 240 ms | `mapa` suave |

Esto resuelve en parte la decisión abierta de «dónde se ve el costo de cada respuesta»: el costo se ve en el instante en que ocurre, junto a lo que se movió. Qué hay que enseñar antes de elegir sigue siendo decisión de María Paula.

## 5. Capa 4: vida de fondo (sutil, máximo 2 a la vez)

| Elemento | Movimiento | Cuándo |
| --- | --- | --- |
| Anillo de Iris | «Respira»: opacidad de .7 a 1 cada 2.4 s (ya existe en la carga) | Solo cuando Iris puede ayudar |
| Marcador del mundo | Halo que se expande y se apaga (ya existe) | Mientras es el objetivo activo |
| Cursor de la consola | Parpadeo de 1 s | Solo dentro de la consola (sección 7) |
| Cabecera de misión | Un destello que cruza una vez cada 20 s cuando el niño no actúa | Ayuda a mirar la guía; se detiene al primer toque |

Nada de lo anterior se mueve mientras haya un popup, un mapa o una pausa abierta.

## 6. Capa 5: llegada al juego (una sola vez, nueva partida)

**Qué personaje llega: no existe un personaje del jugador en el código. Ver pregunta al final.**

Propuesta con la llegada del niño y de Iris al puente (criterio mío):

| Tiempo | Qué pasa |
| --- | --- |
| 0.0 a 0.6 s | Pantalla en negro; entra el sonido ambiente del puente. Sin interfaz. |
| 0.6 a 2.4 s | La cámara «despierta»: sube un poco y se enfoca (reutiliza `SequencePlayer`). Sin sacudidas ni giros (no marear). |
| 2.4 s | Iris enciende su anillo (un halo) y saluda con voz. |
| 3.0 a 3.4 s | La interfaz llega en escalón de 0, 60 y 120 ms: cabecera, botones, vitales. |
| 4 s | Empieza el tutorial (sección 7). |

Reglas: **se puede saltar** con un toque, Enter o Esc, y salta de inmediato. Al continuar una partida guardada no se repite: solo un fundido de 300 ms. Con movimiento reducido: fundido de 300 ms y listo. Duración total menor a 4 s.

## 7. Capa 6: tutorial como consola de la nave («Primer encendido»)

Idea: **usar la misión «Despierta la nave» como tutorial**, sin un modal de ayuda aparte. La cabecera ya muestra 5 puntos de progreso.

**Ojo, sin verificar:** en el código esos puntos corresponden a escenas de la historia (`c1-despertar`, `c1-rumbo`, ...), no a verbos del juego. Hacer que cada punto sea un verbo exige o bien una capa de tutorial independiente de la historia, o tocar el guion del capítulo 1. Lo segundo queda fuera del alcance de la interfaz y se decide con María Paula. Esta tabla describe el objetivo, no algo ya cableado.

| Paso | El niño hace | Qué resalta (anillo, sin atenuar nada) | Cómo se confirma |
| --- | --- | --- | --- |
| 1 | Tocar el marcador de Iris | El marcador, con su halo | Se abre el popup; punto 1 se llena |
| 2 | Elegir una respuesta | Las tarjetas de respuesta | Se mueven dos vitales (sección 4); punto 2 |
| 3 | Abrir el mapa | El botón de mapa | Se abre el mapa; punto 3 |
| 4 | Cerrar el mapa | El botón de cerrar | Punto 4 |
| 5 | Conocer la pausa | El botón de pausa | Punto 5 y «Nave despierta» |

La **consola** es el elemento diegético: un panel integrado en el puente donde Iris proyecta el siguiente verbo con una frase de una línea y un ícono grande (por ejemplo «Toca aquí»). Cuando el niño completa un paso, la consola enciende una luz y pasa al siguiente.

Reglas (criterio mío):
1. Un verbo a la vez, aprendido **haciéndolo**, nunca leyendo.
2. Nunca bloquea: si el niño toca otra cosa, el juego sigue y la consola espera.
3. Lectura en voz alta con el ajuste `readAloud` que ya existe.
4. Si se traba, aparece «Una pista» de Iris (la pista actual).
5. Se puede repetir desde la pausa con «Cómo se juega» (mini consola de 5 íconos).
6. Al final, una celebración breve (un solo `keyframe`, 600 ms) y `aceptada`.

## 8. Capa 7: celebrar lo grande (raro)

| Momento | Animación |
| --- | --- |
| Misión cumplida | La palabra grande («Listo») entra con un rebote pequeño; la cabecera completa sus puntos con un barrido; un solo `keyframe` festivo, 600 ms |
| Capítulo completo | Tarjeta de resultado con cadencia de 0, 60 y 120 ms; un solo botón «Continuar» |
| Error o fracaso | Sin sacudida fuerte ni rojo agresivo: la palabra baja con calma y el texto dice qué probar |

## 9. Cómo se prueba

Pruebas automáticas (Playwright, en el mismo conjunto de fases cortas):
1. La llegada se salta con una sola pulsación de Enter y la interfaz queda completa.
2. Con movimiento reducido solo hay fundidos.
3. No hay más de 2 animaciones infinitas visibles (`document.getAnimations()`).
4. Los 5 pasos del tutorial se completan solo con teclado.
5. Mientras haya un popup abierto, no corre ninguna animación de fondo.
6. Se mide el costo de fotogramas con la animación en curso, en tres casos.
7. axe sin violaciones en la consola del tutorial.

**REQUIERE INTERVENCIÓN:** si se entiende sin ayuda y si se siente bien solo se sabe con niños de 7 a 10 años y con iPad y celular reales. Sin eso, todo lo anterior es hipótesis.

## 10. Piezas nuevas para el inventario

| # | Pieza | Estado |
| --- | --- | --- |
| 34 | Micro-interacciones de hover, presión y soltar | Parcial (solo presión) |
| 35 | Animación de los puntos de los vitales al cambiar | Falta |
| 36 | Animación de paso de misión cumplido | Falta |
| 37 | Llegada al juego, con cámara y Iris | Falta; la cámara se reutiliza |
| 38 | Consola «Primer encendido» (tutorial) | Falta |
| 39 | Repetir el tutorial desde la pausa | Falta |
| 40 | Mapa de sonidos por evento | Parcial: existen los efectos, no verifiqué sus disparadores |
| 41 | Vida de fondo (respiración de Iris, destello de la cabecera) | Parcial (halo existente) |
| 42 | Celebración de misión y de capítulo | Falta |
| 43 | Háptica opcional | Falta; sin verificar en dispositivos |

## 11. Qué se construye primero (una pieza, como pide el flujo)

Una sola pieza representativa: **la llegada más los primeros 2 pasos de la consola**, con captura y video corto, en PC y en celular horizontal. Antes de seguir con el resto hay que esperar el visto bueno de María Paula.

## 12. Pregunta abierta

¿Quién «llega» al entrar al juego: el propio niño, que despierta en el puente (cámara en primera persona), o Iris, que se enciende y viene hacia él?
