# Sonidos del juego

Todos los sonidos del juego son **grabaciones generadas con ElevenLabs** (`eleven_text_to_sound_v3`). Ya no se sintetiza ninguno por código: si una grabación falta o aún no cargó, ese sonido no suena (el juego no se cae).

Los archivos están ordenados por área en `public/audio/efectos/<área>/`. Una prueba (`tests/unit/audio-carpetas.test.ts`) avisa si sobra un archivo, si falta uno o si está fuera de su carpeta.

```
public/audio/
  voz/en, voz/es      voces de los personajes (ElevenLabs)
  musica/             apertura, calma, curiosa, tensión, final
  efectos/
    interfaz/         botones, avisos y respuestas
    nave/             la nave y la llegada al hangar
    pasos/            arena y metal
    jezero/           respiración, viento y ráfagas
    entrada/          esclusa y taller
    casa/             casa inflable
    invernadero/      cultivo hidropónico
    antena/           comunicaciones
```

## Paquetes: los efectos no se publican sueltos

Al construir (`npm run build`), `tools/empaquetar-audio.ts` junta los efectos de cada área en un solo archivo `dist/audio/efectos/<área>.pak` (con su índice) y borra los sueltos de `dist/`. El juego baja un paquete por área y saca cada sonido de ahí (`src/audio/paquetes.ts`). Voces y música siguen sueltas. En desarrollo (`npm run dev`) no hay paquetes: el juego abre cada archivo suelto de `public/`, así que agregar un sonido sigue siendo igual que antes. La prueba `paquetes-audio.test.ts` construye el juego y comprueba que en `dist/` solo queden los `.pak`.

## Cómo agregar un sonido

1. Generarlo en ElevenLabs (SFX) y bajarlo.
2. Dejarlo en la carpeta de su área como `.m4a` mono, sin silencio al inicio ni al final, con el pico en −3 dB (los lazos, sin recortar).
   Los golpes (todo lo que no es lazo ni crece a propósito) deben sonar en 30 ms: `node tools/inicio-sonidos.mjs --recortar` los recorta y anota la medida en `data/inicio-sonidos.json`.
3. Un efecto de la interfaz o la nave: agregar su nombre a `Efecto` y `EFECTOS` en `src/audio/efectos.ts` y su ruta en `src/audio/archivos.json`. Los de entrada, casa, invernadero, antena y Jezero: agregar su ruta al `MUESTRAS_*` de su módulo.
4. Agregar su fila a este documento y correr `npm test`.

Licencia: los efectos de ElevenLabs se pueden usar dentro del juego, pero no repartir como archivos sueltos (ver `CREDITS.md`).

## Catálogo

### `efectos/interfaz/`
Botones, avisos y respuestas de la interfaz (efectos con nombre en `archivos.json`)

| Archivo | Qué es | Se usa en | Texto con que se generó |
| --- | --- | --- | --- |
| `boton.m4a` | Toque de botón | `boton` | — |
| `clic.m4a` | Clic suave (también la prueba de volumen de Ajustes) | `clic` | Tiny soft button click, gentle rounded plastic tap, clean and friendly game interface sound, no voice, no music |
| `aceptada.m4a` | Respuesta aceptada | `aceptada` | — |
| `rechazada.m4a` | Respuesta rechazada | `rechazada` | — |
| `confirmar.m4a` | Confirmación de dos notas | `confirmar` | Soft friendly two-note confirmation chime, warm and bright, short, game interface sound for kids, no voice, no music |
| `gasto.m4a` | Se gasta un recurso | `gasto` | — |
| `beneficio.m4a` | Se gana un recurso | `beneficio` | — |
| `dano.m4a` | Daño | `dano` | — |
| `recursoBajo.m4a` | Recurso bajo | `recursoBajo` | — |
| `alerta.m4a` | Alerta | `alerta` | — |
| `iris.m4a` | Iris habla | `iris` | — |
| `irisDanada.m4a` | Iris dañada | `irisDanada` | — |
| `mapa.m4a` | Se abre el mapa | `mapa` | — |
| `moduloInstalado.m4a` | Módulo instalado | `moduloInstalado` | — |
| `moduloOperativo.m4a` | Módulo operativo | `moduloOperativo` | — |
| `telemetriaEnviada.m4a` | Telemetría enviada | `telemetriaEnviada` | — |
| `telemetriaRecibida.m4a` | Telemetría recibida | `telemetriaRecibida` | — |

### `efectos/nave/`
La nave y la llegada al hangar (avisos de la escena de Paula con `ocurre(suceso)`)

| Archivo | Qué es | Se usa en | Texto con que se generó |
| --- | --- | --- | --- |
| `motor.m4a` | Motor de la nave | `motor` | — |
| `pulso.m4a` | Dos pings suaves de sonar | `pulso` | Two gentle soft sonar pings, calm and spacey, one after the other, fading out, no voice, no music |
| `toca.m4a` | Toque redondo y suave | `toca` | Very soft rounded tap like a fingertip touching glass, tiny, gentle, no voice, no music |
| `vuelta.m4a` | Giro suave de la nave | `vuelta` | Short gentle airy whoosh swirling upward, a small spaceship doing a soft barrel roll, playful, no voice, no music |
| `atrapa.m4a` | Se atrapa una estrella | `atrapa` | Cheerful quick rising three-note sparkle, like collecting a star in a kids game, bright and soft, no voice, no music |
| `gota.m4a` | Una gota de agua | `gota` | A single small clear water drop falling into a puddle, plip, soft, no voice, no music |
| `junta.m4a` | Dos piezas se juntan | `junta` | Two soft magnetic clicks snapping together, then a gentle two-note chime, pieces joining, friendly, no voice, no music |
| `faros.m4a` | Se encienden los faros | `faros` | Spaceship floodlights switching on: a relay clunk then a short rising electrical hum, not scary, no voice, no music |
| `tambores.m4a` | Dos tambores graves | `tambores` | Two deep soft low drum hits, big tom drum, one after the other, adventurous and not scary, no voice, no music |
| `grua.m4a` | Grúa pequeña | `grua` | Small crane motor whirring while a chain moves and a load lowers on a spaceship, soft mechanical, no voice, no music |
| `compuerta.m4a` | Compuerta de carga | `compuerta` | Heavy spaceship cargo hatch opening, hydraulic hiss then a deep metal thunk, no voice, no music |
| `suelta.m4a` | Seguro que se suelta | `suelta` | Metal latch release, a crisp click-clack followed by a small thump, no voice, no music |
| `tierra.m4a` | Arena de Marte que cae | `tierra` | A small pile of dry Martian sand dropped on the ground, soft thud with scattering grains, no voice, no music |
| `llave.m4a` | Llave en la cerradura | `llave` | A small metal key turning in a lock, two bright crisp clicks, no voice, no music |

### `efectos/pasos/`
Pisadas: arena de Jezero y metal de la nave (4 de cada una, rotan para no repetirse).
Las 8 están igualadas a −26 LUFS (diferencia de 0,3 o menos entre ellas y picos bajo −3 dBFS): antes la arena salía unos 15 dB más baja que el metal y disparejas entre sí. Si agregas una pisada, iguálala igual (`ffmpeg -af ebur128` para medir).

| Archivo | Qué es | Se usa en | Texto con que se generó |
| --- | --- | --- | --- |
| `arena-1.m4a` | Pisada en arena (variante 1 de 4; la 1 también es el efecto `paso`) | `pasoArena1`, `paso` | — |
| `arena-2.m4a` | Pisada en arena | `pasoArena2` | — |
| `arena-3.m4a` | Pisada en arena | `pasoArena3` | — |
| `arena-4.m4a` | Pisada en arena | `pasoArena4` | — |
| `metal-1.m4a` | Pisada en el suelo de metal (también la esclusa) | `pasoMetal1` | — |
| `metal-2.m4a` | Pisada en metal | `pasoMetal2` | — |
| `metal-3.m4a` | Pisada en metal | `pasoMetal3` | — |
| `metal-4.m4a` | Pisada en metal | `pasoMetal4` | — |

### `efectos/jezero/`
Ambiente de Jezero (`src/audio/jezero.ts`)

| Archivo | Qué es | Se usa en | Texto con que se generó |
| --- | --- | --- | --- |
| `respiracion.m4a` | Una respiración dentro del casco; se acelera al trotar | `crearAmbienteJezero` | One single slow breath inside a space helmet, one soft inhale then one longer exhale, close and muffled, clearly audible, no voice, no music |
| `viento-lazo.m4a` | Viento fino de Marte (lazo) | `crearAmbienteJezero` | Very low thin wind on a quiet desert planet, soft deep whoosh with gentle gusts, no whistle, no voice, no music, seamless ambience |
| `rafaga.m4a` | Una ráfaga fuerte de un remolino | `crearAmbienteJezero` | A single strong gust of wind from a small dust devil passing by, deep low whoosh rising and fading, soft dusty, no whistle, no voice, no music |

### `efectos/entrada/`
Esclusa y taller de la entrada (`src/audio/entrada.ts`; el volumen sigue la presión del aire)

| Archivo | Qué es | Se usa en | Texto con que se generó |
| --- | --- | --- | --- |
| `puerta-cierra.m4a` | La puerta termina de cerrar | `cierra` | — |
| `seguros-suelta.m4a` | Los seguros se sueltan | `suelta` | — |
| `iguala-presion.m4a` | Se iguala la presión | `iguala` | — |
| `quita-casco.m4a` | Se quita el casco | `quitaCasco` | — |
| `silbido-valvula-lazo.m4a` | Silbido de la válvula (lazo) | `silba` / `calla` | — |
| `cede.m4a` | La puerta cede de su junta | `cede` | Heavy airlock door seal popping loose from its rubber gasket, a crack then a small hiss of air, no voice, no music |
| `tope.m4a` | La puerta llega al tope | `tope` | Heavy steel airlock door reaching its stop, one dry deep metal thud, no voice, no music |
| `traba.m4a` | Los seguros se traban | `traba` | Airlock door locks engaging, a low metal clunk followed by a sharper click, no voice, no music |
| `abre.m4a` | La puerta termina de abrir | `abre` | Heavy steel airlock door swinging fully open and settling softly, slow metal movement with a little air moving, no voice, no music |
| `toma.m4a` | Se toma una herramienta | `toma` | Picking up a metal hand tool from a workbench, small click and a light metallic scrape, no voice, no music |
| `deja.m4a` | Se deja una herramienta | `deja` | Putting a metal hand tool down on a workbench, a soft metallic clack, no voice, no music |
| `cepilla.m4a` | Un tramo de cepillo | `cepilla` | A stiff brush sweeping dust off a spacesuit, one short quick scrubbing stroke, no voice, no music |
| `aspira.m4a` | La aspiradora | `aspira` | Small handheld vacuum cleaner turning on, running briefly and sucking up dust, no voice, no music |
| `pone-casco.m4a` | Se pone el casco | `poneCasco` | Space helmet being put on and locked, a soft thunk, two metal clicks as the seals lock, no voice, no music |
| `entra.m4a` | Entró a la colonia | `entra` | Warm gentle two-note welcome chime, soft and cozy, like arriving home, no voice, no music |

### `efectos/casa/`
Casa inflable (`src/audio/casa.ts`)

| Archivo | Qué es | Se usa en | Texto con que se generó |
| --- | --- | --- | --- |
| `aire-entra-lazo.m4a` | El aire entra a la tela (lazo) | `abreAire` / `cierraAire` | — |
| `tela-cruje.m4a` | La tela cruje | `cruje` | — |
| `llena.m4a` | La casa se llena | `llena` | — |
| `sopla.m4a` | Un resoplido de la válvula | `sopla` | A quick puff of air from a valve, one short soft whoosh, no voice, no music |
| `tendida.m4a` | La tela queda tensa | `tendida` | A big inflatable fabric tube pulling taut end to end, a deep soft muffled thump with fabric tightening, no voice, no music |
| `gira.m4a` | El volante de la puerta gira | `gira` | A heavy door handwheel turning with a ratchet, six slow metal clicks getting a little slower, no voice, no music |
| `vacia.m4a` | La cámara se vacía | `vacia` | An air chamber emptying, a long soft sigh of air fading out with a low note falling, no voice, no music |
| `puerta.m4a` | La puerta se suelta | `puerta` | A hatch door unlatching and swinging open, a dry bolt thunk, a metal hinge creak and a little air rushing, no voice, no music |
| `entra.m4a` | Entró a la casa | `entra` | Three warm gentle rising notes, soft bell tones, cozy and welcoming, like entering a home, no voice, no music |

### `efectos/invernadero/`
Invernadero hidropónico (`src/audio/invernadero.ts`)

| Archivo | Qué es | Se usa en | Texto con que se generó |
| --- | --- | --- | --- |
| `bomba-lazo.m4a` | Bomba con el filtro limpio (lazo) | bomba normal | — |
| `bomba-filtro-tapado-lazo.m4a` | Bomba esforzándose con el filtro tapado (lazo) | bomba forzada | — |
| `agua-canal-lazo.m4a` | Agua que corre por el canal (lazo) | agua | — |
| `ventilador-lazo.m4a` | Ventilador (lazo) | ventilador | — |
| `gota.m4a` | Gota del serpentín | goteo | — |

### `efectos/antena/`
Antena de comunicaciones (`src/audio/antena.ts`)

| Archivo | Qué es | Se usa en | Texto con que se generó |
| --- | --- | --- | --- |
| `ruido-lazo.m4a` | Ruido de radio (lazo); baja y se oscurece al acercarse la señal | `claridad` | Radio static hiss, bright white noise like an untuned radio, steady and seamless, no voice, no music |
| `tono-lazo.m4a` | Tono limpio de la señal (lazo); sube al enfocar | `claridad` | A pure clean steady electronic sine tone, like a clear radio signal from far away, constant pitch, seamless, no static, no voice, no music |
| `tic.m4a` | Tic de la pista; más rápido cuanto más cerca | `guia` | A single short electronic tick, like a Geiger counter or sonar blip, crisp and soft, no voice, no music |

Las filas con «—» se generaron antes de este catálogo; su texto está en el flow de ElevenLabs del proyecto.
