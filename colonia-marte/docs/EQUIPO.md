# Equipo: reglas, roles y flujo de trabajo

Actualizado: 2026-11-28. Canal de coordinación: issue #471.
Qué existe para construir el juego: `CATALOGO.md`.
Misión de diseño de Jose: `DATOS-Y-VARIEDAD.md`.

## 1. Las reglas

Son obligatorias. Un PR que no las cumple se devuelve sin revisar.

| # | Regla |
| --- | --- |
| R1 | **Una sola base: `feat/colonia-base-actual`.** Todo trabajo sale de ahí y vuelve ahí por PR. No se prueba ni se basa trabajo en `feat/ui-conectar-colonia`, `feat/ui-colonia-marte`, `feat/integracion-colonia-marte` ni `develop`: están atrasadas. |
| R2 | **Antes de probar, actualizar.** `git fetch origin && git rebase origin/feat/colonia-base-actual`. Cada PR anota el hash de la base sobre la que se probó. |
| R3 | **Cada parte tiene un dueño** (sección 2). Nadie cambia la parte de otro sin pasar por su dueño en #471. |
| R4 | **Primero se usa lo que existe.** Antes de pedir una sala, un objeto, una pantalla o un sonido nuevo, se busca en `CATALOGO.md`. Muchas salas existen sin historia: esas van primero. |
| R5 | **La interfaz es la UI v2.** Ninguna mecánica se diseña ni se integra con la UI vieja. Si falta una pantalla, se pide a Paula. |
| R6 | **Nada entra sin ficha aprobada.** Toda mecánica o escena nueva empieza con una ficha (sección 4) aprobada por Paula en #471. |
| R7 | **Pedir algo nuevo lleva referencia real.** Una sala, un objeto o una pantalla nueva se piden con una imagen del objeto real (NASA u otra fuente con licencia), guardada en el PR, con su fuente. |
| R8 | **Evidencia en cada PR:** capturas en `/play` en EN y ES, tomadas sobre la base actual, y `npm test`, `npx tsc --noEmit` y `npm run build` en verde. Si algo no pasa, se dice en el PR. |
| R9 | **Nadie hace force-push sobre la base.** Solo Paula la actualiza, con commits `wip(base): ...` o por merge de PR aprobados. |
| R10 | **Datos de ciencia con fuente.** Todo dato que aprende el niño cita su fuente (NASA, JPL, ESA). Sin fuente, no entra. |

## 2. Roles y dueños

| Persona | Es dueña de | Entrega | No hace |
| --- | --- | --- | --- |
| **Jose**: historia y diseño de juego | **Qué pasa y por qué.** Historia, capítulos, mecánicas, qué aprende el niño, qué sala y qué modelo se usa en cada momento, los textos y las voces que hacen falta | Fichas (sección 4), textos en `data/story/`, lógica pura con tests en `src/game/` cuando ayude a probar la idea | No conecta en `main.ts`, ni en la UI, ni en el 3D. No cambia el aspecto visual |
| **Jaime**: integración y audio | **Cómo entra al juego.** Conectar las fichas aprobadas en `main.ts`, en la UI v2 y en las salas. Mantener las pruebas en verde. Inventario de audio y pedidos para ElevenLabs | PR de integración, uno por ficha, con evidencia (R8) | No inventa mecánicas ni textos. Si una ficha no se puede hacer, lo dice en #471 y propone alternativa |
| **Paula**: dirección | **Cómo se ve y qué entra.** UI v2, estilo, modelos y salas, aprobación de fichas, revisión final | Diseño, aprobación en #471, actualización de la base | — |
| **Santiago** | Revisor cuando esté disponible | — | Mientras no esté, revisa Jaime |

## 3. El flujo

```text
1. Jose investiga y escribe una ficha  ->  la publica en #471
2. Paula aprueba, pide cambios o rechaza  ->  en #471
3. Jaime integra la ficha aprobada        ->  PR contra feat/colonia-base-actual
4. Paula verifica en /play                ->  merge a la base
```

- Jose puede adelantar varias fichas mientras Jaime integra otras.
- Si Jaime encuentra que algo no funciona en el juego real, se lo devuelve a
  Jose en #471 con una captura. Jose ajusta la ficha.
- Una ficha que cambia una decisión anterior lo dice explícitamente y cita la
  fuente que la justifica.

## 4. La ficha de mecánica

Es el contrato entre Jose y Jaime. Si a Jaime le falta un dato para
integrarla, la ficha está incompleta.

```text
id: c2-espera-tierra
capítulo y momento: C2, después de aterrizar, antes de salir al exterior
sala: id de src/game/salas.ts (ver CATALOGO.md §2)
modelos y objetos: personajes y piezas del kit que aparecen (CATALOGO.md §3 y §4)
pantallas de UI: cuáles de la UI v2 usa (CATALOGO.md §1)
qué hace el niño: verbos concretos (mirar, elegir, arrastrar, esperar...)
qué pasa si acierta / si se equivoca: consecuencia visible en el juego
qué aprende: una frase, con su fuente (R10)
textos: claves y texto en ES y EN
voces y sonidos: líneas nuevas y efectos que hacen falta
algo nuevo que no existe: sala, objeto o pantalla, con referencia real (R7)
cómo se verifica: qué debe verse en /play para darla por integrada
```

## 5. Tareas actuales

### Jose

**Misión principal: `DATOS-Y-VARIEDAD.md`.** El juego no debe sentirse repetitivo, cada agente debe tener sentido y todo se basa en el dataset real (`data/`), que hoy el juego casi no usa. Las tareas siguientes se hacen con ese objetivo.

1. **Recorrer el catálogo** y proponer en #471 qué capítulo usa cada sala
   registrada sin capítulo (9 salas) y si alguna de las 4 sin registrar tiene
   lugar en la historia.
2. **Pasar a fichas** las piezas de #473 (costo visible, Iris se equivoca,
   espera de la Tierra, tripulación) para que Jaime las conecte con la UI v2.
3. **Piezas 4 y 5 y la segunda ola de la tripulación**, como fichas.
4. **C4, C5 y el final**: de esbozo (`docs/HISTORIA-C3-C5.md`) a escenas,
   usando salas que hoy no tienen capítulo.
5. Mantener 4 a 20 minutos como retraso de señal (fuente NASA).

Libertad: puede cambiar el rumbo de mecánicas y textos si la investigación lo
justifica, citando la fuente. Lo que el juego no puede hacer por ser web y por
el stack está en `docs/ESPECIFICACION-TECNICA.md`.

### Jaime

1. **Arrancar la base:** `cd colonia-marte && npm install && npm run dev`,
   abrir `/play` y recorrer intro, C1, C2 y C3. Reportar en #471 lo que no
   funcione.
2. **Integrar #473:** rebase sobre la base nueva, conectar en `main.ts` el
   costo visible y `src/game/tripulacion.ts`, y mostrarlos con las piezas de la
   UI v2. Conflictos esperados: `flujo.ts`, `historia.ts`, `main.ts`,
   `c1.json`, `c2.json`, `i18n/en.json`, `i18n/es.json`, `game-flow.test.ts`,
   `game-recordings.test.ts`. En conflictos de UI gana la base; en contenido
   de historia gana #473.
3. **Revisar los PR** de Jose en lugar de Santiago.
4. **Audio:** escuchar todo en el juego y escribir
   `docs/audio/PEDIDO-ELEVENLABS.md` con lo que falta: las 13 líneas nuevas de
   #473, los sonidos de la UI v2 (hover, clic, avisos, llegada, parche ganado,
   carga, resultado) y lo que pidan las fichas. Una ficha por sonido:

```text
id: ui-parche-ganado
archivo: public/audio/efectos/parcheGanado.m4a
tipo: efecto | música | voz
dónde suena: momento exacto del juego
duración: 0,6 s
carácter: suave, celebratorio, sin estridencia (niños de 7 a 10 años)
prompt: texto en inglés listo para pegar en ElevenLabs
voz (solo voces): personaje, idioma, texto exacto
volumen relativo: bajo | medio
```

Paula genera el audio. No se agregan sonidos sin licencia ni sin anotarlos en
`CREDITS.md`.

## 6. Estado de la base

La base se subió con trabajo en curso a propósito, para integrar sobre lo real.

| Parte | Estado |
| --- | --- |
| Juego integrado (idioma, intro, audio, rendimiento) | 30 commits por delante de `feat/ui-conectar-colonia` |
| UI v2 en el juego | HUD, diálogo, decisiones y mapa hechos; pausa, ajustes, salida y carga en curso |
| Salas | Cambios recientes sin revisión final |
| Pruebas | `tsc --noEmit` sin errores al subir. Tests y build no se corrieron sobre esta foto |

## 7. Decisiones abiertas

- Pieza de UI para el costo visible y para "Ask the crew": la define Paula.
- Qué capítulos usan las salas sin historia: lo propone Jose (tarea 1).
