# Voces pendientes de grabar

**Por qué existe:** la voz grabada se busca por el **texto exacto** (`colonia-marte/src/audio/archivos.json`), no por la clave. Toda línea nueva o cambiada queda sin grabación y suena con la voz del navegador hasta que se regrabe (hallazgo H7 de la Parada 1).

**Rama:** `feat/historia-mecanicas`. **Autor:** José. **Actualizado:** 2026-11-28.

## Claves nuevas (no se cambió ninguna existente)

| Clave | Inglés | Español | Pieza | Commit |
| --- | --- | --- | --- | --- |
| `juego.costo.sube.energia` | Power up | Sube la energía | 1, costo visible | 65c2c94 |
| `juego.costo.baja.energia` | Power down | Baja la energía | 1 | 65c2c94 |
| `juego.costo.sube.aire` | Air up | Sube el aire | 1 | 65c2c94 |
| `juego.costo.baja.aire` | Air down | Baja el aire | 1 | 65c2c94 |
| `juego.costo.sube.escudo` | Shield up | Sube el escudo | 1 | 65c2c94 |
| `juego.costo.baja.escudo` | Shield down | Baja el escudo | 1 | 65c2c94 |

### Piezas 2 y 3 (escenas nuevas; listadas también en `VOCES_PENDIENTES` de `tests/unit/game-recordings.test.ts`)

| Clave | Inglés | Español | Pieza | Commit |
| --- | --- | --- | --- | --- |
| `c1.irisError` | I checked again. The safest spot is far from the water. | Revisé de nuevo. El lugar más seguro está lejos del agua. | 2, Iris se equivoca | 650ebfc |
| `historia.iris.agua` | Tell her: water blocks rays | Dile: el agua frena los rayos | 2 | 650ebfc |
| `historia.iris.lejos` | Agree: stay far from water | Dile: sí, lejos del agua | 2 | 650ebfc |
| `c1.irisPista` | Let's look again. Water and supplies block the Sun's rays. | Miremos otra vez. El agua y los víveres frenan los rayos. | 2 | 650ebfc |
| `c1.irisGracias` | Thanks! NASA's Orion shelter plan uses dense supplies too. | ¡Gracias! El refugio de Orion de la NASA también usa víveres densos. | 2 | 650ebfc |
| `historia.iris.seguir` | Keep going | Seguir adelante | 2 | 650ebfc |
| `c2.viaje` | Our message needs 4 to 20 minutes to reach Earth. | Nuestro mensaje tarda de 4 a 20 minutos hasta la Tierra. | 3, espera como juego | 650ebfc (texto), eba313c (uso) |
| `historia.mientras` | Work while we wait | Trabajar mientras esperamos | 3 | ídem |
| `c2.tarea` | While it travels, check the module seals. | Mientras viaja, revisa los sellos de los módulos. | 3 | ídem |
| `historia.sellos.puerta` | Check the air door | Revisar la puerta de aire | 3 | ídem |
| `historia.sellos.tubos` | Check the water pipes | Revisar las tuberías de agua | 3 | ídem |
| `c2.respuesta` | The seals are tight! And Earth answered: well done, crew. | ¡Los sellos están firmes! Y la Tierra respondió: bien hecho, tripulación. | 3 | ídem |
| `historia.leer` | Read the reply | Leer la respuesta | 3 | ídem |

`fuente.nasa.orionRefugio` y `fuente.nasa.retrasoSenal` son etiquetas de fuente (se leen en pantalla, sin voz). `c2.espera` quedó sin uso: su grabación sobra.

## Líneas compuestas

Con la pieza 1, la voz de cada tarjeta pasa a ser «texto de la respuesta + costo» (por ejemplo, «Use the shelter. Power down, Air down, Shield up.»). Ese texto completo no coincide con ninguna grabación existente. Dos caminos, a decidir con Santiago:

1. Grabar solo las 6 frases de costo y que el reproductor encadene «respuesta» + «costo» (requiere cambio en el audio, fuera de mi carpeta).
2. Grabar cada combinación (unas 20 por capítulo): caro y frágil.

Recomendado: el 1.

## Claves que faltan en `agents/i18n` (para la tripulación viva)

Detectadas al conectar `tripulacion.ts`; no se crearon todavía:
- una línea de Tess o Nia para **escudo bajo** y para **aire bajo** (hoy solo existe la de energía baja);
- una línea de recuerdo para **el sitio elegido** (`agentes.recuerdo.*`);
- una línea de Control de Misión ligada al estado del juego.
