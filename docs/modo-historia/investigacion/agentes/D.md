# Agente D: auditoría de monotonía (mapa minuto a minuto de intro, C1 a C5)

**Autor:** Agente D (Claude Sonnet) para José · **Fecha:** 2026-11-28

## Fuentes (lo leído)

| Fuente | Commit | Marca |
| --- | --- | --- |
| `colonia-marte/data/story/intro.json`, `c1.json`, `c2.json`, `i18n/en.json`, `src/game/historia.ts`, `src/game/flujo.ts` en `origin/feat/ui-conectar-colonia` | `82a5db8c11f7eae21273a7fb3eb49e55ca36e3bb` | VERIFICADO (leídos con `git show`) |
| `docs/modo-historia/contexto/HISTORIA-C3-C5.md` y `PARADA-2.md` (sección 3) en `origin/docs/modo-historia-investigacion` | `4efa238edac4948e82cfea5f3c9f845c098d46f1` | VERIFICADO |
| `docs/modo-historia/publico/recorridos.md` (rama actual `feat/historia-investigacion`) | `54363c908ebe54e554195265dbd0cacde047cda7` | VERIFICADO |
| Código de interfaz, animaciones, voz, salas 3D de `colonia-marte` | no leído | NO VERIFICADO |

## Leyenda de marcas

- **VERIFICADO:** leído en el archivo citado (estructura de escenas, respuestas, `hace`, textos en inglés, reglas de flujo).
- **NO VERIFICADO:** inferencia mía (duración de animaciones, si las tomas de la intro avanzan solas o con toque, tiempos de voz reales).
- **REQUIERE INTERVENCIÓN:** hay que medir con niños y con el juego corriendo (prueba E15). **Todos los tiempos de este informe son ESTIMACIÓN, no medición.**

## Método de estimación (explícito y reproducible)

Tiempo de una escena = entrada + voz + interacción + animación (+ traslado, solo C3 a C5).

| Componente | Valor | Marca |
| --- | --- | --- |
| Entrada de escena (transición) | 1,0 s en C1 y C2; 2,0 s en C3 a C5 (hay objetos y salas) | NO VERIFICADO |
| Voz del hablante | palabras de la línea en inglés / 2,3 palabras por segundo (el niño oye o lee; las líneas miden 6 a 8 palabras, o sea 2,6 a 3,5 s) | supuesto del encargo |
| Tocar «seguir» o botón único | 1,5 s | NO VERIFICADO |
| Tarjeta con 2 opciones | 6 s de decisión (rango 4 a 8) | supuesto del encargo |
| Tarjeta con 3 opciones (zona, módulo, dilema) | 8 s | NO VERIFICADO |
| Animación de turno (módulo, dilema, aterrizaje, envío) | 2 s | NO VERIFICADO |
| Avance a la tormenta (`antes: "tormenta"`) | 4 s (en código es un bucle de ticks, `esperar` en `flujo.ts`, tope 60; su duración visual no se leyó) | bucle VERIFICADO; duración NO VERIFICADO |
| `esperar-final` | 1,5 s de toque + 8 s de espera visible (bucle hasta 60 ticks) | bucle VERIFICADO; duración NO VERIFICADO |
| Dato de fuente («dato real, no en vivo») | +2 s de lectura | NO VERIFICADO |
| Tarjeta de inicio de capítulo / resultado | 4 s / 5 s | NO VERIFICADO |
| Intro: cada toma dura lo que tarda su última línea (`en` + palabras/2,3) + 0,8 s | si avanzan solas o con toque: no se leyó la interfaz | NO VERIFICADO |
| C3 a C5 (solo texto del esquema): traslado de sala 5 s, tocar objeto 3 s, animación 2 a 8 s según el paso | el código de C3 a C5 aún no existe | NO VERIFICADO |

**Hecho de código que cambia el mapa (VERIFICADO en `flujo.ts`):** `c1-plan` (`si: "sin-plan"`) se salta siempre que el niño eligió plan en la intro; como la intro obliga a elegir, **C1 tiene en la práctica 11 escenas**. Además, `escenaActual` filtra las respuestas que el motor rechaza; si ninguna cabe, queda un único botón «Not enough left. Keep going» (`juego.sinRecursos`). Y `continuar` crea una partida nueva con `plan: null` en cada capítulo: **nada del capítulo anterior se arrastra en el código actual**.

## Taxonomía de interacciones (corta)

| Código | Qué hace el niño |
| --- | --- |
| ESCUCHAR | Oye o lee sin tocar (toma de la intro, línea de voz) |
| SEGUIR | Toca un único botón sin elegir (`hace: seguir`) |
| ACCIÓN | Toca un único botón que ejecuta una acción del motor (enviar datos, aplicar el plan, liberar el satélite, conectar) |
| TARJETA-COSTO | Elige entre 2 o 3 tarjetas, con costo o consecuencia (`aterrizar`, `modulo`, `dilema`, `elegir-plan`) |
| TARJETA-LIBRE | Elige entre opciones sin costo o con una gratuita (revisar, preguntar a Tess) |
| ESPERA | El tiempo avanza sin que el niño decida (tormenta, `esperar-final`, salto de soles) |
| OBJETO | Toca un objeto o sala en la escena para hacer algo (C3 a C5, esquema «hacer en el lugar») |
| TRASLADO | Se mueve entre salas o por el mapa |
| DATO | Tarjeta opcional de dato real con botón Cerrar |

## Mapa minuto a minuto

Acumulado en `m:ss` desde el primer segundo de la intro (la portada, ~5 s según E4, no se cuenta). **ESTIMACIÓN.** Palabras = línea en inglés.

### Intro (`intro.json`) · 7 tomas + decisión + cierre

| Escena | Hablante | Línea EN (palabras) | Respuestas (`hace`) | Qué hace el niño | Tipo | Dur. (s) | Acum. |
| --- | --- | --- | --- | --- | --- | --- | --- |
| espacio | (ninguno) | «Some families are getting ready for a long trip…» (9) | ninguna | mira y escucha | ESCUCHAR | 5,3 | 0:05 |
| puente | (ninguno) | «…and you go first. That red dot is Mars!» (9) | ninguna | mira y escucha | ESCUCHAR | 5,1 | 0:10 |
| iris | Iris | «Hi! I'm Iris. I'll help you get the colony ready.» (10) | ninguna | escucha | ESCUCHAR | 6,0 | 0:16 |
| tripulacion | Tess, Nia, Vera | «Tess, the engineer.» / «Nia, the doctor.» / «Vera, the solar expert.» (4+4+5, a los 0,4, 3,6 y 6,8 s) | ninguna | escucha tres presentaciones | ESCUCHAR | 9,8 | 0:26 |
| mapa | Iris | «The families land in 100 sols.» / «A sol is one day on Mars.» (6+6) | ninguna | escucha | ESCUCHAR | 6,6 | 0:33 |
| alarma | Vera | «Wait… the Sun is acting up!» (6) + fuente «A real storm from May 2024. Not live.» | ninguna | escucha, lee el aviso | ESCUCHAR + DATO | 5,2 | 0:38 |
| decision | Vera | `mision.viaje.plan.pregunta` (texto no está en `en.json`; supongo 7 palabras, NO VERIFICADO) | «Use the shelter» (`elegir-plan` refugio) / «Stronger shield» (`elegir-plan` escudo) | elige 1 de 2 | TARJETA-COSTO | 9,4 | 0:47 |
| despues + cierre | Nia o Tess, luego Iris | respuesta de Nia o Tess al plan (~7) + «Every choice costs something. Let's begin!» (6) | ninguna | escucha | ESCUCHAR | 7,6 | 0:55 |

Total de la intro: **~55 s, de los cuales ~45 s son ESCUCHAR sin tocar nada** y una sola decisión (marcas: tomas VERIFICADAS; que no pidan toque NO VERIFICADO). Hay botón «Skip» (`intro.saltar`, clave VERIFICADA en `en.json`).

### Tarjeta de inicio C1 (4 s) → 0:59

### C1 · The Trip (`c1.json`, 12 escenas, 11 efectivas)

| Escena | Hablante | Línea EN (palabras) | Respuestas (`hace`) | Qué hace el niño | Tipo | Dur. (s) | Acum. |
| --- | --- | --- | --- | --- | --- | --- | --- |
| c1-despertar | Iris | «Good morning! The ship is awake.» (6) | «Let's go» (`seguir`) | escucha, toca | SEGUIR | 5,1 | 1:04 |
| c1-rumbo | Control | «Course set. Mars is a long way ahead.» (8) | «Got it» (`seguir`) | escucha, toca | SEGUIR | 6,0 | 1:10 |
| c1-plan | Vera | «Storms can come. What is our plan?» (7) | refugio / escudo (`elegir-plan`) | **se salta** si ya eligió plan en la intro (`si: sin-plan`) | (omitida) | 0 | 1:10 |
| c1-zona | Tess | «Where should the crew sleep and work?» (7) | The cabin / The middle / The back (`aterrizar` cabina, centro, fondo) | elige 1 de 3 con consecuencia | TARJETA-COSTO | 14,0 | 1:24 |
| c1-modulo1 | Tess | «We can build two things. Pick the first.» (8) | Solar panel / Battery / Water recycler (`modulo`) | elige 1 de 3 con costo | TARJETA-COSTO | 14,5 | 1:39 |
| c1-modulo2 | Tess | «Nice! Now pick the second one.» (6) | Shield / Antenna / Solar panel (`modulo`) | elige 1 de 3 con costo | TARJETA-COSTO | 13,6 | 1:52 |
| c1-aviso | Vera | «The real May 2024 storm is here!» (7) + fuente DONKI | «Do our plan» (`aplicar-plan`); antes: avanza el tiempo hasta la tormenta | mira cómo llega la tormenta, toca para aplicar el plan | ESPERA + ACCIÓN + DATO | 14,5 | 2:07 |
| c1-nia | Nia | «Fresh air keeps the crew healthy.» (6) | «Got it» (`seguir`) | escucha, toca | SEGUIR | 5,1 | 2:12 |
| c1-iris | Iris | «My numbers look strange. Please check them.» (7) | «Check the meter» (`seguir`) / «Repair Iris» (`reparar` ia_base) | elige: mirar gratis o reparar con costo | TARJETA-LIBRE (la opción «revisar» no hace nada) | 9,0 | 2:21 |
| c1-dilema | Tess | «Little power left. Where should it go?» (7) | Clean the air / Strengthen walls / Save power (`dilema`) | elige 1 de 3 con consecuencia | TARJETA-COSTO | 14,0 | 2:35 |
| c1-telemetria | Control | «Send us your data. We are listening.» (7) | «Send the data» (`telemetria`) | toca un botón | ACCIÓN | 7,5 | 2:43 |
| c1-espera | Iris | «The message travels slowly. We wait.» (6) | «Wait for Earth» (`esperar-final`) | toca y espera | ESPERA | 13,1 | 2:56 |
| resultado | (pantalla) | «You made it! Mars is right ahead.» / «Earth came to help…» | Seguir | lee | ESCUCHAR | 5,0 | 3:01 |

Tiempo de C1 solo: **~2 min 05 s** (125 s con tarjeta y resultado). Esto es muy inferior al «de 1 a 15 min» de `recorridos.md` M4; esa horquilla incluye lo que yo no leí (salas, voz real, movimiento). **REQUIERE INTERVENCIÓN** para medir.

### Tarjeta de inicio C2 (4 s) → 3:05

### C2 · Landing at Jezero (`c2.json`, 12 escenas)

| Escena | Hablante | Línea EN (palabras) | Respuestas (`hace`) | Qué hace el niño | Tipo | Dur. (s) | Acum. |
| --- | --- | --- | --- | --- | --- | --- | --- |
| c2-satelite | Iris | «First we look. Release the satellite!» (6) | «Release it» (`seguir`, icono «tap») | toca | SEGUIR (con animación supuesta de 2 s) | 7,1 | 3:12 |
| c2-ruta | Control | «The satellite is mapping Jezero crater.» (6) + fuente Mars Trek | «Got it» (`seguir`) | escucha, toca | SEGUIR + DATO | 7,1 | 3:19 |
| c2-sitio | Tess | «Pick where our colony will stand.» (6) | Flat plain / Near the rover / By the wall (`aterrizar`) | elige 1 de 3 | TARJETA-COSTO | 13,6 | 3:33 |
| c2-modulo1 | Tess | «Two modules fit today. Pick the first.» (7) | Solar panel / Water recycler / Shield (`modulo`) | elige 1 de 3 | TARJETA-COSTO | 14,0 | 3:47 |
| c2-modulo2 | Nia | «Think about air and food. Pick another.» (7) | Greenhouse / Antenna / Solar panel (`modulo`) | elige 1 de 3 | TARJETA-COSTO | 14,0 | 4:01 |
| c2-aviso | Vera | «A real storm! Curiosity measured it on Mars.» (8) + fuente RAD | «Got it» (`seguir`); antes: avanza a la tormenta | mira, toca | ESPERA + SEGUIR + DATO | 12,0 | 4:13 |
| c2-nia | Nia | «I say shelter. Safety comes first.» (6) | «Got it» (`seguir`) | escucha, toca | SEGUIR | 5,1 | 4:18 |
| c2-tess | Tess | «I say shield. We keep working inside.» (7) | «Got it» (`seguir`) | escucha, toca | SEGUIR | 5,5 | 4:24 |
| c2-iris | Iris | «The shield looks perfect… or does it?» (7) | «Check the meter» (`seguir`) / «Repair Iris» (`reparar` ia_base) | elige | TARJETA-LIBRE | 9,0 | 4:33 |
| c2-dilema | Vera | «The storm is strong. What do we do?» (8) | Go to shelter / Raise the shield / Wait it out (`dilema`) | elige 1 de 3 | TARJETA-COSTO | 14,5 | 4:48 |
| c2-telemetria | Control | «Send your data so Earth can help.» (7) | «Send the data» (`telemetria`) | toca | ACCIÓN | 7,5 | 4:55 |
| c2-espera | Iris | «Light needs minutes to reach Earth.» (6) + fuente NSSDC | «Wait for Earth» (`esperar-final`) | toca y espera | ESPERA + DATO | 15,1 | 5:10 |
| resultado | (pantalla) | «The colony is awake. Great work!» | Seguir | lee | ESCUCHAR | 5,0 | 5:15 |

Tiempo de C2 solo: **~2 min 10 s**. Nota de código: en C2 no hay escena `aplicar-plan`; el plan de C1 no vuelve (`continuar` pone `plan: null`).

### C3 · Food for everyone (estimado desde `HISTORIA-C3-C5.md`; código aún en curso; NO VERIFICADO)

Tarjeta de inicio 4 s → 5:19.

| Escena (paso, sala) | Hablante | Línea EN (palabras) | Botones | Qué hace el niño | Tipo | Dur. (s) | Acum. |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 · NW-12, mapa | Tess, Teo | «Your first modules are right where you left them.» / «I'm Teo, the mathematician…» (17) | Open the map | toca el mapa | OBJETO + TRASLADO | 17,4 | 5:36 |
| Dato · Teo | Teo | «Space station plants grew for 137 days.» | Close | lee (opcional) | DATO | 4,0 | 5:40 |
| 2 · NW-08, reciclador | Tess | «Your recycler is ready to use.» (6) | Run / Connect the recycler | toca el reciclador | OBJETO | 15,8 | 5:56 |
| 3 · NW-02, bandeja | Iris | «Your repair helped. What's missing from this tray?» (8) | Sow seeds | siembra | OBJETO | 15,5 | 6:11 |
| 4 · NW-02, controles | Nia | «Tiny leaves get thirsty, too. Check the water drop.» (9) | Water the tray | riega | OBJETO | 11,9 | 6:23 |
| 5 · NW-02, lámparas | Tess | «More light costs power. Longer waits use more supplies.» (9) | Use brighter / dimmer lamps | elige luz con costo (E contra V) | TARJETA-COSTO | 15,9 | 6:39 |
| 6 · NW-02, bandeja | Iris | «Look, new leaves! Is this tray ready to pick?» (9) | Pick the ripe leaves / Check water and light | cosecha o revisa (gratis) | OBJETO + TARJETA-LIBRE | 13,9 | 6:53 |
| 7 · DN-04, despensa | Nia | «Fresh lettuce for the crew! Save some for later.» (9) | Store the harvest | guarda | OBJETO + TRASLADO | 15,9 | 7:09 |
| resultado | | «The first harvest is stored…» | Keep going | lee | ESCUCHAR | 5,0 | 7:14 |

C3: **~2 min** (119 s).

### C4 · The great dust storm (estimado; NO VERIFICADO)

Tarjeta de inicio 4 s → 7:18.

| Escena (paso, sala) | Hablante | Línea EN (palabras) | Botones | Qué hace el niño | Tipo | Dur. (s) | Acum. |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 · NW-12 y `c4`, mapa | Vera | «Look! Dust is dimming the Sun. The rover stopped moving.» (10) | Find the rover | toca el mapa | OBJETO + TRASLADO | 16,3 | 7:34 |
| Dato · Vera | Vera | «Dust blocked sunlight from Opportunity's panels.» | Close | lee (opcional) | DATO | 4,0 | 7:38 |
| 2 · NW-09, batería | Vera, Nia | «Little power now. No solar power after dark.» / «The air and water pumps need power through the night.» (23) | Power one / both grow racks | elige reparto con costo (E contra V) | TARJETA-COSTO | 28,0 | 8:06 |
| 3 · NW-03, medidor | Iris, Tess | «I think the battery is full. Is it?» / «See that low bar? Trust the meter.» (19) | Check the meter / Ask Tess | verifica y corrige a Iris | TARJETA-LIBRE (el niño enseña a Iris) | 21,3 | 8:27 |
| 4 · NW-06 y NW-05, traje | Nia | «Check your suit. Follow the lit markers back.» (9) | Check the suit | toca el traje | OBJETO + TRASLADO | 15,9 | 8:43 |
| 5 · NX-03, ruta | Tess | «The short route needs lights. The marked route takes longer.» (10) | Take the shortcut / Follow the markers | elige ruta con costo; mira el remolque | TARJETA-COSTO + animación de ruta | 25,3 | 9:08 |
| 6 · NW-03 → NW-14, puerta | Nia | «Rover inside. Come in while the dust settles.» (8) | Close the garage / Enter the shelter | dos toques en secuencia, corte de espera | OBJETO + ESPERA | 20,5 | 9:29 |
| 7 · NW-02, bandeja | Nia | «That tray rested. Let's turn its light back on.» (12) | Check the tray | revisa | OBJETO + TRASLADO | 17,2 | 9:46 |
| resultado | | «The rover is home. The plants made it, too.» | Keep going | lee | ESCUCHAR | 5,0 | 9:51 |

C4: **~2 min 40 s** (157 s).

### C5 · Silence with Earth (estimado; NO VERIFICADO)

Tarjeta de inicio 4 s → 9:55.

| Escena (paso, sala) | Hablante | Línea EN (palabras) | Botones | Qué hace el niño | Tipo | Dur. (s) | Acum. |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 · NW-13, antena | Control, Tess | «Signals take minutes to cross the space between our planets.» / «Your antenna is ready to send.» (17) | Send the report | envía (el mensaje empieza a viajar) | OBJETO + ACCIÓN | 20,4 | 10:15 |
| Dato · conjunción | Vera | «In 2023, NASA paused commands to Mars for two weeks.» | Close | lee (opcional) | DATO | 4,0 | 10:19 |
| 2 · NW-12, plan | Vera, Tess | «The Sun will get between us. Keep the plan here.» (17) | Save the plan | guarda el plan | OBJETO + TRASLADO | 19,4 | 10:39 |
| 3 · NW-06 y NX-02, pista | Nia | «Your suit is sealed. The base has your plan.» (11) | Check the suit / Fly north | dos acciones en secuencia, vuelo con corte de mapa | OBJETO + TRASLADO | 21,8 | 11:01 |
| 4a · NW-19, batería | (Plan) | «Charging here saves power. Waiting uses more supplies.» (9) | Charge at the station / Use stored power | elige con costo | TARJETA-COSTO | 14,9 | 11:16 |
| 4b · NW-19, mapa de hielo | (Plan) | «Nearby ice takes less power. Farther ice fills the tank.» (10) | Collect ice nearby / farther | elige con costo | TARJETA-COSTO | 17,3 | 11:33 |
| Dato · hielo | Teo | «Mars's north polar cap is mostly water ice.» | Close | lee (opcional) | DATO | 4,0 | 11:37 |
| 5 · NW-19 y NX-02, regreso | (Plan) | «Strap down the ice. Keep the return battery connected.» (10) | Load the ice / Return to Jezero | dos acciones, ruta | OBJETO + TRASLADO | 23,3 | 12:01 |
| 6 · NW-10 → NW-08, muestra y tanque | Teo, Nia | «Water ice. Check it before filling the tank.» / «The water is ready for our plants and crew.» (18) | Check the sample / Fill the tank | dos acciones | OBJETO + TRASLADO | 23,8 | 12:25 |
| 7 · NW-13, radio | Control | «Jezero, we got your report. It's good to hear you.» (10) | Open the reply | toca, salto de soles | OBJETO + ESPERA | 18,3 | 12:43 |
| 8 · NW-01, banco | Tess, Iris | «The new part fits. Connect it here.» / «I'm back! You made all those choices?» (17) | Connect the new part | repara a Iris | OBJETO + TRASLADO | 20,4 | 13:04 |
| resultado | | «The tank is ready. Earth and Iris are back.» | Keep going | lee | ESCUCHAR | 5,0 | 13:09 |

C5: **~3 min 15 s** (197 s). Total intro a C5: **~13 min** (el Final de 5 pasos, ~1,5 min, queda fuera). Estimación de contenido guionado; no incluye caminar libre por las salas, reintentos ni la voz real.

## Hallazgos

### (1) Tramos de más de 3 minutos sin tipo de interacción nuevo

- **Tramo C1 + C2, de 2:21 a 5:36 (3 min 15 s).** C1 estrena todos sus tipos antes de 2:21 (el último, TARJETA-LIBRE en `c1-iris`); C2 repite el mismo repertorio (SEGUIR, TARJETA-COSTO, ESPERA, ACCIÓN, TARJETA-LIBRE) sin tipo nuevo hasta que C3 introduce OBJETO en 5:36. Si se cuenta «liberar el satélite» (`c2-satelite`, 3:12) como novedad, el tramo baja a 2 min 24 s y no se marca. Es el único tramo sobre el umbral; depende de ese criterio y de los tiempos reales (**REQUIERE INTERVENCIÓN**).
- Intro: 45 s seguidos de ESCUCHAR sin tocar. No pasa de 3 min, pero es el tramo más pasivo por unidad de tiempo.
- C3 a C5: no hay tramo de más de 3 minutos sin novedad (peor caso, de 6:53 a 8:27, 1 min 34 s), por esquema.

### (2) Rachas de más de 2 decisiones de tarjeta seguidas

| Dónde | Racha | Estado |
| --- | --- | --- |
| C1: `c1-zona`, `c1-modulo1`, `c1-modulo2` | 3 tarjetas con costo seguidas (~42 s) | **Incumple** |
| C2: `c2-sitio`, `c2-modulo1`, `c2-modulo2` | 3 tarjetas con costo seguidas (~42 s) | **Incumple** |
| C1: `c1-iris` y `c1-dilema` | 2 | Cumple (en el límite) |
| C2: `c2-iris` y `c2-dilema` | 2 | Cumple (en el límite) |
| Intro: decisión de plan, luego dos SEGUIR de C1 | 1 | Cumple |
| C4: pasos 2 (costo) y 3 (verificar, gratis) | 2 tarjetas + el paso 4 es un objeto, luego el paso 5 | Cumple, pero 2 y 3 son 2 decisiones pegadas |
| C5: 4a y 4b | 2 | Cumple (en el límite) |
| C3 | una sola (paso 5) | Cumple |

### (3) Patrón repetido entre capítulos

1. **Esqueleto idéntico C1 y C2** (VERIFICADO): seguir, seguir, sitio, módulo, módulo, aviso con fuente, Nia, (Tess), Iris revisar o reparar, dilema de 3, telemetría, esperar. Casi todas las escenas de C2 son las de C1 con otro texto.
2. **Tres tarjetas de 3 opciones seguidas** (sitio, módulo, módulo) en C1 y C2.
3. **«Check the meter / Repair Iris»** con el mismo `equipo: "ia_base"` en C1 y C2; la rama «revisar» es `seguir` y no hace nada visible.
4. **Cierre telemetría + «Wait for Earth»** idéntico en C1 y C2, ambos pasivos; C5 vuelve al tema (enviar, esperar la Tierra), por esquema.
5. **Tormenta + refugio:** C1, C2 y C4 (polvo); la espera y el refugio se cuentan igual.
6. **Conflicto de energía contra soporte vital:** C1 y C2 (dilema de 3), C3 (luz), C4 (dos decisiones), C5 (4a y 4b), Final (luces). Siete a ocho decisiones con la misma forma «gasto A contra gasto B».
7. **Paso 1 con «abre el mapa» en NW-12:** C3, C4, C5 (paso 2) y Final.
8. **Cada capítulo termina con tarjeta de resultado y «Keep going».**

### (4) Cuenta por capítulo

| Capítulo | Escenas | SEGUIR puros | Decisiones con consecuencia | Verbos distintos |
| --- | --- | --- | --- | --- |
| Intro | 7 tomas + decisión + cierre | 0 (6 tomas pasivas) | 1 (plan) | 1 (elegir) |
| C1 | 12 (11 efectivas) | 3 (`despertar`, `rumbo`, `nia`); más la rama «revisar» de `c1-iris` | 4 (zona, módulo, módulo, dilema) + la reparación opcional; el plan de la intro suma 1 | 8 tipos de `hace` usados (sin `elegir-plan`): seguir, aterrizar, módulo, aplicar-plan, reparar, dilema, telemetría, esperar |
| C2 | 12 | 5 (`satelite`, `ruta`, `aviso`, `nia`, `tess`); más la rama «revisar» | 4 (sitio, módulo, módulo, dilema) + reparación opcional | los mismos que C1: 0 nuevos reales (liberar el satélite es un `seguir`) |
| C3 | 7 pasos | 0 (hay 5 pasos de botón único con acción real) | 1 (luz) | 1 nuevo: cultivar (reciclar, sembrar, regar, iluminar, cosechar) |
| C4 | 7 pasos | 0 (3 de botón único) | 2 (estantes, ruta) | 2 nuevos: racionar y remolcar |
| C5 | 8 pasos (9 escenas con 4a y 4b) | 0 (4 de botón único) | 2 (4a, 4b) | 2 o 3 nuevos: dejar un plan, volar, recoger hielo |

### (5) Reglas de la sección 3 de `PARADA-2.md` que incumple cada capítulo hoy

| Regla | C1 | C2 | C3 | C4 | C5 |
| --- | --- | --- | --- | --- | --- |
| 1 · Un verbo nuevo por capítulo | cumple (primero) | **incumple**: sin verbo nuevo | cumple (cultivar) | cumple (racionar, remolcar) | cumple (plan, vuelo, hielo) |
| 2a · Máximo 2 tarjetas seguidas | **incumple** (3) | **incumple** (3) | cumple | cumple (límite) | cumple (límite) |
| 2b · Cada 3 a 5 min un tipo distinto | **incumple** el tramo C1 + C2 (3:15) | **incumple** (mismo tramo) | cumple | cumple | cumple |
| 3 · Esperas son juego | **incumple** (tormenta automática y «Wait for Earth» sin tarea) | **incumple** (igual) | parcial (el crecimiento es animación) | **incumple** (el refugio se resuelve con un corte) | parcial (el mensaje viaja mientras actúa; el salto de soles es un corte) |
| 4 · El niño enseña a Iris | **incumple** (revisar no cambia nada; Iris no se equivoca de forma comprobable) | **incumple** (igual) | parcial (Iris pregunta, no se equivoca) | **cumple** (Iris cree la batería llena, el medidor dice baja) | **incumple** (Iris está desconectada) |
| 5 · Consecuencias que vuelven | **incumple** (`plan: null` en cada capítulo; el plan solo vuelve en el Final) | **incumple** (el sitio no cambia nada hasta el Final) | cumple por esquema (módulos de C2, reparación de Iris) | parcial (el sitio de C2 no aparece en el esquema de C4) | cumple por esquema (antena de C2, plan guardado) |
| 6 · Fallar sin castigo | cumple (resultado «Earth came to help»; sin muertes) | cumple | cumple | cumple | cumple |

Regla 5 a nivel de campaña: hay más de 3 consecuencias que vuelven **solo por esquema** (C3 a C5 y Final); en el código actual (C1 y C2) ninguna vuelve. Regla 6: la dificultad difícil activa el reloj, es opt-in (`componente.ajustes.dificil.voz`).

### (6) Los 5 puntos más aburridos para el perfil P4 («se aburre rápido»)

| # | Punto | Por qué aburre (ESTIMACIÓN) | Qué meter ahí |
| --- | --- | --- | --- |
| 1 | Portada, intro y `c1-despertar` + `c1-rumbo` (0:00 a 1:10) | ~70 s con un solo decisión y dos SEGUIR de un botón; la primera tarjeta con peso llega en 1:10 (RC-6, RC-8) | Un primer toque con resultado visible antes de 0:30: p. ej., Iris pide tocar el punto rojo de Marte o encender el puente y algo responde. |
| 2 | Racha `c1-zona`, `c1-modulo1`, `c1-modulo2` (1:10 a 1:52) | Tres tarjetas de tres opciones, mismo ritmo: elegir, esperar la animación, elegir | Cortar la racha con una acción distinta entre medias (colocar el módulo en el sitio, o mirar una consecuencia) en vez de otra tarjeta. |
| 3 | `c1-telemetria` + `c1-espera` (2:35 a 2:56) y el mismo cierre en C2 (4:55 a 5:10) | Un botón y esperar sin hacer nada, dos veces; RC-9 ya lo recoge | Tarea corta mientras viaja el mensaje (alinear la antena, ordenar datos), sin cuenta regresiva. |
| 4 | C2 `c2-aviso`, `c2-nia`, `c2-tess` (4:01 a 4:24) | Tres SEGUIR seguidos: tormenta, opinión de Nia, opinión de Tess, y luego otra tarjeta | Que el niño elija a quién escuchar o toque quién tiene razón (tarjeta sin costo), en vez de dos «Got it». |
| 5 | Arranque entero de C2 (3:05 a 5:15) | Es la misma pantalla de C1 con otro texto (patrón repetido 1 y 2); sensación de «otra vez lo mismo» justo cuando el niño ya domina el ritmo | Un verbo nuevo en C2 (regla 1): p. ej. que el niño explore con el satélite tocando el mapa para descubrir el sitio, en vez de elegir en una tarjeta. |

Mención aparte: C4 paso 6 (cerrar el garaje y esperar con un corte) repite la espera pasiva fuera de C1 y C2.

## Resumen de hallazgos

1. **C1 y C2 son casi el mismo capítulo** (esqueleto idéntico, 3 tarjetas de 3 opciones seguidas en cada uno): incumplen la regla 2 de ritmo y C2 no aporta verbo nuevo. Es el principal riesgo de monotonía, y está ya en el código.
2. **Ritmo estimado total, intro a C5, ~13 min; C1 y C2 ~2 min cada uno** (ESTIMACIÓN; contradice «1 a 15 min» de `recorridos.md` M4, que incluye lo no leído). Hay un único tramo sobre 3 min sin tipo nuevo (de 2:21 a 5:36), que desaparece al llegar OBJETO en C3.
3. **Las esperas no son juego en C1, C2 y C4** (regla 3): `esperar-final`, avance a la tormenta y refugio con corte son pasivos; solo C5 lo resuelve por diseño.
4. **El niño no enseña a Iris en C1, C2 ni C5**; solo C4 lo cumple. En el código actual ninguna decisión de un capítulo vuelve en el siguiente (`continuar` reinicia el plan a `null`).
5. **La mitad de las decisiones tienen la misma forma** (energía contra soporte vital); conviene variar el tipo de decisión además del ritmo. Todo tiempo aquí es estimado: **REQUIERE INTERVENCIÓN** (prueba con niños) para medir de verdad.
