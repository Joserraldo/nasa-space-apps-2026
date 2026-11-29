# Misiones extra (después del Final)

Las tres misiones extra (`MISIONES_EXTRA` en `src/game/final-familias.ts`) son jugables y se desbloquean al ganar el Final
(Paula, #471, comentario 7251478947). **No son capítulos**: C1 a C6 y el guardado no cambian.

| Extra | Estado | Misión del motor | Guion |
| --- | --- | --- | --- |
| `luna-polo-sur` | jugable | `MISION_LUNA_POLO_SUR` | `data/story/extra-luna-sur.json` |
| `luna-lado-visible` | jugable | `MISION_LUNA_VISIBLE` | `data/story/extra-luna-visible.json` |
| `outpost-sorpresa` | jugable | `MISION_OUTPOST_SORPRESA` | `data/story/extra-outpost.json` |

## Cómo está armado

- `src/game/extras.ts`: `listaDeExtras(guardado)` (menú), `empezarExtra(guardado, id, ajustes)` (la puerta: devuelve
  `null` si el Final no está completo o la extra aún no tiene historia) y `tarjetaDeEscenaExtra(escenaId)`.
- `src/game/historia.ts`: `CAPITULOS_EXTRA` (fuera de `CAPITULOS`), `capituloEn(indice)` y `esIndiceExtra(indice)`.
  Una extra usa el índice `CAPITULOS.length + posición` en `Juego.capitulo` y el número de capítulo 7, 8, 9.
- `src/game/extras-reglas.ts`: reglas que el motor no modela (hoja pura).
- Al ganar una extra, `continuar` termina el juego (`terminado`); al perderla, la repite con el intento siguiente.
  El guardado conserva `colonia` (con `final.completo`), `viaje` y `semilla`, así que las otras extras siguen abiertas.

## Cómo sumar la siguiente extra (patrón)

1. Misión completa del motor en `missions/` con sus textos en `missions/src/textos.ts` (ya cargados en `i18n.ts`).
2. `data/story/extra-<id>.json` con `capitulo: 8` (o 9), `mision: "<id de la misión>"` y escenas en salas existentes.
3. `historia.ts`: registrar la misión en `MISIONES`, importar el JSON y añadirlo a `CAPITULOS_EXTRA`.
4. `extras.ts`: añadir `"<id>": MISION_X.id` a `MISION_DE_EXTRA`.
5. Claves nuevas en `data/story/i18n/extra-<id>-en.json` y `-es.json` (incluye `juego.capitulo.c8`, `.inicio`, `.exito`, `.fallo`),
   cargadas en `i18n.ts`. Máximo 12 palabras por línea y por respuesta.
6. Test como `tests/unit/game-extra-luna.test.ts`: puerta, dos rutas, variedad, datos, claves y guardado.

- Variedad por semilla: `lineaPorSemilla(escenaId, semilla)` en `extras-reglas.ts` cambia la línea de la escena `luna-ruta` / `vis-ruta`.

Dos recursos del flujo ya sirven para cualquier extra: `Escena.antes` (`"micrometeorito"` avería el panel si está
colocado) y `Escena.si` (`con-panel`, `sin-panel`); y el `Hecho` `{ tipo: "extra", accion }` para reglas propias.

## Polo sur de la Luna

Pasos de la misión → escenas (todas en salas existentes: `colonia-exterior`, `colonia-refugio`, `colonia-comunicaciones`).

| Paso | Escenas | Qué decide el niño |
| --- | --- | --- |
| 1 Llegar | `luna-satelite` | soltar el satélite |
| 2 Sombras | `luna-ruta` | ver los sitios; la línea cambia con la semilla |
| 3 Sitio | `luna-zona`, `luna-sitio-sol` o `luna-sitio-sombra` | tierras altas con sol o cráteres oscuros; luego uno de los 4 sitios |
| 4 Base | `luna-modulo1`, `luna-modulo2`, `luna-micro-panel` o `luna-micro-lejos` | dos módulos; si hay panel, el micrometeorito lo avería: reparar o dejarlo a la mitad |
| 5 Tormenta | `luna-aviso` | aviso con fuente DONKI (X8.2, 2650 km/s, 2017-09-10) |
| 6 Dilema | `luna-nia`, `luna-tess`, `luna-vera`, `luna-iris`, `luna-dilema` | refugio, terminar la expedición o subir el escudo |
| 7 Tierra | `luna-telemetria`, `luna-respuesta` | enviar el informe (la Tierra está a ≈1 s) |
| 8 Qué pasó | tarjeta de resultado | |

Decisiones y límites:

- **Micrometeorito**: la misión dice que el panel pasa a dar la mitad (`rendimientoPanel` 0,5) pero el motor no tiene
  producción continua de módulos. La pérdida es única: ⚡ −7 = aporte del panel (14, `MODULOS`) × (1 − 0,5).
  Reparar usa la acción `reparar` del motor (⚡ −10, 🫁 −4, 🛡 +8 con retraso). Valores de juego, no de NASA.
- **Variedad**: el sitio resaltado por el satélite sale de la semilla (`sitioSugeridoLuna`); la tormenta es siempre la
  `2017-09-10-x82` porque es la de CRaTER más alta. El sitio y los módulos cambian el estado final (ver tests).
- **Datos reales**: tarjeta Luna y Marte (`tarjetaLunaMarte`): CRaTER 722,2 → 19 481,6 µGy/h (×27; el fondo no era
  tranquilo, así que el salto real fue mayor) y Curiosity ×2,3. Cifras de `data/ciencia/luna.json` y
  `data/curated/2017-09-10-x82.json`.
- **Salas**: la Luna no tiene salas propias. El rótulo de área dice «Jezero, Mars»; se pidió en #474 un rótulo y un exterior lunar.
- **Pendiente**: registrar qué extras ya se jugaron (haría falta un campo nuevo en `Colonia`).

## Base lunar: la noche larga

Misión `MISION_LUNA_VISIBLE` (capítulo 8, índice `CAPITULOS.length + 1`). Tormenta real de mayo de 2024 (Gannon), 3 sitios Apolo
(`data/terreno/luna-visible`), antena que se avería y dilema de cuatro salidas. Salas existentes: `colonia-exterior`, `colonia-refugio`,
`colonia-comunicaciones` (el rótulo de área dice «Jezero, Mars»; pedido en #474).

| Paso | Escenas | Qué decide el niño |
| --- | --- | --- |
| 1 Llegar | `vis-tierra` | soltar el satélite |
| 2 Ruta | `vis-ruta` | ver los sitios; la línea cambia con la semilla (Moon Trek) |
| 3 Sitio | `vis-sitio` | Tranquilidad, Descartes o el borde de la Rima Hadley |
| 4 Base | `vis-modulo1`, `vis-modulo2`, `vis-antena` | 2 módulos; si hay antena, se avería: reparar, salida al exterior o dejarla |
| 5 Tormenta | `vis-aviso` | aviso con fuente DONKI (X2.2, 1330 km/s, 9 may 2024) |
| 6 Dilema | `vis-nia`, `vis-vera`, `vis-control`, `vis-iris`, `vis-consulta`, `vis-dilema` | llamar a la Tierra ya, o refugio, subir el escudo o ahorrar la batería |
| 7 Tierra | `vis-telemetria`, `vis-respuesta` | enviar el informe (la Tierra está a ≈1 s) |
| 8 Qué pasó | tarjeta de resultado (y `tarjetaTresLugares` en `vis-respuesta`) | |

Decisiones y límites:

- **Antena averiada** (`AVERIA_ANTENA_LUNA_VISIBLE`): la misión dice que bloquea `enviar_telemetria`, pero el motor no lo hace. Aquí
  `antenaBloquea` rechaza el informe y «llamar a la Tierra» mientras la antena esté averiada; el informe ofrece repararla y vuelve a la misma
  escena. Arreglos: `reparar` (⚡ −10, 🫁 −4, 🛡 +8) o la acción extra `antena-salida` (la `salida_exterior` del motor: 🛡 −12, 🫁 −5, ⚡ +15 con
  retraso; el motor no pone el equipo en «ok» con la salida, así que se hace aquí). Valores de juego. Solo cae si la antena está colocada.
- **Dilema de cuatro salidas con máximo 3 respuestas por escena** (`validarCapitulo`): `preguntar_tierra` va en `vis-consulta`; las otras tres en `vis-dilema`.
- **Atajo conocido**: `preguntar_tierra` envía el informe y la respuesta llega en 1 tick, así que el motor da la misión por ganada
  (`exitoCuando: "telemetria_llega"`, el bloqueo que anota #196 en `luna-lado-visible.ts`). Es la salida más barata en ⚡; la decisión de diseño sigue pendiente.
- **La noche no está modelada**: no hay `amanecerTick` ni producción solar que dependa de la noche. La escena `vis-control` lo dice así: «¿Cuánto dura esta
  noche? Todavía no lo sabemos». No se cita ninguna duración. `fuente.svs` sigue en `FUENTES_PENDIENTES_LUNA_VISIBLE`: ninguna escena la usa y `luz` es `null` en el terreno.
- **Texto de la misión acortado**: `mision.lunaVisible.paso7` en español tenía 16 palabras; `extra-luna-visible-es.json` lo reemplaza por una versión de 11 (el diccionario de la extra va después de `TEXTOS_LUNA_VISIBLE`).
- **Datos reales**: CRaTER en órbita lunar 5,2 → 1082,5 µGy/h (×206,3, fondo tranquilo) de `data/ciencia/luna.json`; Kp 9 en la Tierra (fase GST) y Curiosity ×1 de
  `data/curated/2024-05-10-gannon.json`. La tarjeta `tarjetaTresLugares` los junta (no entra en `MOMENTOS` ni en el catálogo); el Kp 9 se cita en `vis-vera` con su fuente DONKI.
- **Variedad**: el sitio que resalta el satélite sale de la semilla (`sitioSugeridoVisible`; cada línea se comprueba con `cieloTapado` y `relieveM` del terreno); la tormenta es siempre Gannon.

## Puesto sorpresa: la nave del espacio profundo

Misión `MISION_OUTPOST_SORPRESA` (capítulo 9, índice `CAPITULOS.length + 2`). No hay suelo: el puesto es una nave camino a la Luna.
Zonas de la nave (cabina, centro, fondo), micrometeorito, dilema del refugio con provisiones y retraso de 3 turnos con la Tierra
(`RETRASO_COMUNICACIONES.outpost_sorpresa`). Salas de la nave existentes: `nave-puente`, `nave-comun`, `nave-refugio` (rótulo de área «Spaceship», `juego.area.nave`).

| Paso | Escenas | Qué decide el niño |
| --- | --- | --- |
| 1 Sorpresa | `out-sorpresa` | enterarse de que es una nave; tarjeta de Artemis I (Orion midió la radiación camino a la Luna) |
| 2 Rumbo | `out-rumbo` | fijar el rumbo |
| 3 Zona | `out-zona` | cabina, centro o fondo |
| 4 Módulos | `out-modulo1`, `out-modulo2`, `out-micro-panel` o `out-micro-lejos` | 2 módulos; con panel, el micrometeorito lo avería: reparar, salida al exterior o dejarlo a la mitad |
| 5 Tormenta | `out-aviso` | aviso con fuente DONKI de la tormenta de la partida |
| 6 Dilema | `out-vera`, `out-nia`, `out-iris`, `out-dilema` | refugio tras las provisiones, subir el escudo o aguantar; Iris falla y se revisa o repara |
| 7 Tierra | `out-telemetria`, `out-respuesta` | enviar el informe (llega en 3 turnos) |
| 8 Qué pasó | tarjeta de resultado | |

Decisiones y límites:

- **La tormenta no repite la de C1** (`tormentaDeOutpost` en `variedad.ts`, sin tocar `missions/`): sale del grupo SEP de C1 (el de las naves) excluyendo la que C1 contó
  en esa semilla; `misionDeSemilla` la aplica al capítulo 9 con `misionConTormenta`. Con la semilla dorada C1 cuenta Gannon, así que el puesto cuenta otra
  (2017-09-06-x93). La misión del motor no se muta (`tormentaId` sigue siendo Gannon); la tormenta real de la partida es `partida.tormenta.id`.
- **Fuente por tormenta**: `fuenteDeEscenaOutpost` cambia la fuente y el enlace de `out-aviso` (llamarada y nube de ese evento, `extra.outpost.fuente.<id>`, las cinco del grupo SEP)
  y de `out-vera` (la fase SEP: satélites cerca de la Tierra, `observadoEn: "Tierra"`). Las cifras salen de `data/curated` y un test las compara.
- **Cifra de CRaTER solo si es honesta**: `opinionesOutpost` la pasa a la Doctora únicamente si la tormenta tiene medida con fondo tranquilo (solo Gannon, ×206) y la línea dice que se midió en órbita lunar, no en la nave.
- **Tarjeta de Artemis I** (`tarjetaDeEscenaExtra("out-sorpresa", coleccion)`): usa la colección sin repetir de `tarjetas.ts`; si C1 ya la mostró (`artemis-i` en `vistas`), devuelve null. Hoy el juego no guarda la colección: Jaime pasa la que tenga.
- **Salida al exterior para el panel** (`panel-salida`): la misión dice que el micrometeorito se limpia con una `salida_exterior` (🛡 −12, 🫁 −5, ⚡ +15 con retraso); el motor no pone el panel en «ok» con la salida, así que se hace en `extras-reglas.ts`. Reparar (⚡ −10, 🫁 −4, 🛡 +8) y dejarlo a la mitad (⚡ −7) siguen como en la Luna. Valores de juego.
- **Economía justa**: de 218 combinaciones probadas (zona × módulos × arreglo del panel × Iris × dilema), 66 ganan; reparar a Iris o subir el escudo sin energía suelen perder. Son los costos de la misión, no se tocaron.
- **Zonas sin cifras**: cabina, centro y fondo son valores de juego (la misión lo dice); la idea del refugio con provisiones se cita con la página de NASA sobre el plan de radiación de Orion (`fuente.nasa.orionRefugio`, en `data/`).

## Cómo probarlo

```bash
cd colonia-marte
npx vitest run tests/unit/game-extra-luna.test.ts tests/unit/game-extra-visible.test.ts tests/unit/game-extra-outpost.test.ts
```

En `/play` (Jaime): ganar el Final, abrir la lista de extras (`listaDeExtras`) y llamar `empezarExtra` con el juego guardado.
