# Reglas de integración del modo historia (E12, versión 0)

**Autor:** José · **Fecha:** 2026-11-28 · **Estado:** v0 para revisión de María Paula y Santiago. Hasta que se apruebe, rigen las reglas mínimas de `ACUERDO-DE-TRABAJO.md` §3. Esta versión las **confirma** y añade lo que falta para convertir la historia en guion sin adivinar.

**Base leída (VERIFICADO, 2026-11-28):** el formato del guion está en `origin/feat/ui-conectar-colonia`:
- `colonia-marte/src/game/historia.ts`: tipos `Escena`, `Respuesta` y `Hecho`, y la validación `validarCapitulo`;
- `colonia-marte/data/story/c1.json` y `c2.json`;
- `colonia-marte/src/game/salas.ts`, `hablantes.ts`, `intro.ts` y `src/audio/efectos.ts`.

Es una **versión anterior** (la historia cambió). Lo que hoy existe en la copia local de María Paula **no se vio**: si difiere, manda su versión y esta regla se ajusta (NO VERIFICADO).

## 1. Cadena y dueños

Se confirma el reparto de `ACUERDO-DE-TRABAJO.md` §1 y §2 sin cambios: Público → Historia → Interacción → Objeto y sala → Interfaz → Integración → Revisión. **Nada pasa al eslabón siguiente sin la aprobación del anterior.**

Se añade una aclaración: el **contrato de una interacción** (§3) es de José hasta que se aprueba en E9; desde ahí, cambiarlo exige un issue `contrato` entre José y Santiago. Si toca `engine/`, `missions/` o `contracts/`, se suma Jaime.

## 2. Ids y nombres

| Cosa | Formato | Ejemplo | Estado |
| --- | --- | --- | --- |
| Sala del inventario | `NW-xx`, `DN-xx`, `AP-xx` (de `INVENTARIO.md`) | `NW-02` | Existe. **No se renombra** |
| Objeto del inventario | prefijo y número de `INVENTARIO.md` (`MV-`, `MI-`, `MB-`, `NX-`, `CH-`...) | `MV-12` | Existe. **No se renombra** |
| Sala del juego (`SalaId`) | `kebab-case`, lugar y no capítulo | `nave-puente` | Existe en `salas.ts`. Cada una apunta a su escenario (`nw-15`) |
| Capítulo | `c<n>`; el final es `final` | `c3` | `c1` y `c2` existen; `final` es **nuevo** |
| Escena de campaña | `c<n>-<verbo-o-momento>` | `c1-despertar` | Existe |
| Misión secundaria | `s<n>-<tema>`, con `n` = capítulo donde se descubre | `s1-ventana-marte` | **Nuevo** |
| Interacción | `i-<sala>-<verbo>-<objeto>`, con la sala del inventario en minúsculas | `i-nw02-regar-bandeja` | **Nuevo** |
| Respuesta | `kebab-case` corto, único dentro de la escena | `refugio` | Existe |
| Clave de texto | `<capítulo o ámbito>.<tema>[.<detalle>]`, en minúsculas y sin acentos | `c1.despertar`, `s1.ventana.linea` | Existe (`c1.`, `historia.`, `juego.`, `intro.`). `s<n>.` es **nuevo** |
| Línea de voz | hoy la grabación se busca **por el texto exacto**, no por la clave (`src/audio/archivos.json`: `"Some families are getting ready…": "voz/en/narrador-00.m4a"`) | — | Existe. Consecuencia: **cambiar una coma de un texto deja su grabación sin usar** y suena la voz del navegador. Propuesta: buscar por clave (issue `contrato`) |

Reglas: un id por cosa, para siempre. Un id retirado no se reutiliza. Hablantes válidos: `tess`, `nia`, `vera`, `teo`, `iris` y `control` (`hablantes.ts`). En el guion de capítulos no hay narrador: la voz sin hablante solo existe en la intro (`hablante: null` en `intro.json`).

## 3. Contrato de una interacción

| Campo | Qué es | ¿Existe hoy? |
| --- | --- | --- |
| `id` | Según §2 | Escenas: sí. Interacciones: **nuevo** |
| `paso` | Paso de la misión (`mision.pasos`) | Sí |
| `sala` | `SalaId` que existe en `salas.ts` | Sí (lo valida `validarCapitulo`) |
| `hablante`, `linea` | Quién habla y clave de su línea | Sí |
| `respuestas[]` | De 1 a 3, cada una con `id`, `texto`, `icono` y `hace` | Sí (la validación exige de 1 a 3) |
| `hace.tipo` | Uno de: `seguir`, `elegir-plan`, `aplicar-plan`, `aterrizar`, `modulo`, `reparar`, `dilema`, `telemetria`, `esperar-final` | Sí. **Otro verbo exige issue `contrato`** |
| `antes`, `si`, `fuente` | Esperar la tormenta, condición de plan y fuente del dato | Sí |
| `objeto` | Id del inventario del objeto que se toca | **Nuevo** (hoy el objeto sale de la sala, `SALAS[...].objeto`) |
| `verbo` | `tocar`, `arrastrar`, `mantener`, `ordenar`, `comparar` o `apuntar` | **Nuevo** |
| `efecto` | Recursos que mueve, de al menos dos | **Nuevo** como dato del guion: hoy lo calcula el motor desde `hace` |
| `sonido` | Uno de los efectos de `efectos.ts` | **Nuevo** en el guion: hoy lo elige `flujo.ts` según `hace` |
| `reducido` | Qué cambia con movimiento reducido | **Nuevo** |
| `pruebas` | Ids de los casos de prueba que la cubren | **Nuevo** |

Ejemplo (los campos marcados como nuevos van con el prefijo `_nuevo` solo en este documento, para que nadie los confunda con el formato actual):

```json
{
  "id": "c3-regar",
  "paso": 4,
  "sala": "colonia-invernadero",
  "hablante": "nia",
  "linea": "c3.regar",
  "respuestas": [
    { "id": "regar", "texto": "c3.regar.boton", "icono": "next", "hace": { "tipo": "seguir" } }
  ],
  "_nuevo": {
    "objeto": "NX-05",
    "verbo": "tocar",
    "efecto": ["soporte_vital", "energia"],
    "sonido": "beneficio",
    "reducido": "fundido de la bandeja seca a la regada, sin crecimiento animado",
    "pruebas": ["e2e-c3-regar"]
  }
}
```

`colonia-invernadero` y `c3.regar` **no existen**: son ilustrativos. Para que `regar` mueva recursos de verdad hace falta un `hace.tipo` nuevo o reutilizar uno: eso se decide con Santiago y Jaime en un issue `contrato`, no en este documento.

## 4. Definición de hecho

| Tipo | Está hecho cuando |
| --- | --- |
| Interacción | Tiene su fila aprobada en E9; textos en inglés y español de 12 palabras o menos y con voz; mueve al menos dos recursos (o se declara gratis y por qué, como "revisar"); se puede completar con toque, ratón y teclado; tiene versión con movimiento reducido; pasa sus pruebas (§6) |
| Objeto | Tiene id en `INVENTARIO.md`, está registrado en el kit, tiene su ficha (si es nuevo) y el OK visual de María Paula |
| Sala | Layout aprobado por María Paula en `restricciones-visuales.md`, presupuesto dentro de §7, al menos una escena que la usa |
| Escena | Pasa `validarCapitulo`; su `sala`, `hablante` y `paso` existen; sus claves están en los dos idiomas; si cita un dato, lleva `fuente` y el rótulo «Datos reales de NASA. No son en vivo.» |

## 5. Control de cambios

| Cambio | Qué exige | Quién aprueba | Aviso |
| --- | --- | --- | --- |
| Texto, orden de escenas, humor, misión secundaria | Fila en `historia/CAMBIOS.md` | María Paula | Comentario en #471 |
| Premisa, 5 capítulos, nombres, recursos, regla de dos recursos | Issue `decisión` `[D<n>]` con etiqueta `historia` | Según `PROMPT.md` §1 | Enlace en #471 |
| Verbo nuevo de `hace`, campo nuevo del guion, cambio en `contracts/` | Issue `contrato` | Santiago y Jaime, más José | Enlace en #471 |
| Sala, objeto o personaje 3D nuevo | Issue `decisión` con ficha y costo | María Paula | Enlace en #471 |
| Regla de interfaz o de movimiento (`ACUERDO-DE-TRABAJO.md` §3) | Issue `decisión` | María Paula | Enlace en #471 |

## 6. Pruebas obligatorias antes de integrar

Las de `ACUERDO-DE-TRABAJO.md` §3.8, sin cambios: Playwright y axe sin violaciones; 1280×720, 1024×768, 812×375 y 667×375 en horizontal; inglés y español; solo teclado; movimiento reducido. Se añaden tres:

1. **Validación del guion:** `validarCapitulo` pasa para cada capítulo nuevo (hoy se ejecuta al cargar `CAPITULOS`).
2. **Rutas:** cada capítulo se termina con cada combinación de decisiones, varias ganan y alguna pierde. Hoy `tests/unit/game-flow.test.ts` lo comprueba para C1 («todas las rutas terminan y varias ganan») y C2 («hay forma de ganar y aguantar pierde»).
3. **Textos:** cada clave existe en `en.json` y en `es.json`, y ninguna línea pasa de 12 palabras.

## 7. Rendimiento

Presupuestos de `PANORAMA.md` §5: 40 draw calls por sala, 50 por zona, 150 por fotograma (máximo 300), descarga inicial de 25 MB (máximo 40) y sin video. Cada interacción se mide **antes y después** en la misma sala y con el mismo dispositivo, y se anotan draw calls y p95 del fotograma en el PR. Si sube más de 5 draw calls o empeora el p95, necesita el OK de María Paula. Cómo se mide en la práctica lo define Santiago (NO VERIFICADO: no vi su método).

## 8. Orden de integración (sin tocar `develop`)

1. **Capítulo 1 completo** con la intro y el tutorial en consola (`contexto/vida-y-primera-experiencia.md`), porque es la pieza representativa de la Parada 2.
2. Misiones secundarias de C1, porque prueban el formato `s<n>`.
3. C2 con los cambios de `CAMBIOS.md`.
4. C3, cuando su código se separe de la interfaz (`ESTADO-PARA-JOSE.md` §3).
5. C4, C5 y el final.

## 9. Qué haría cambiar el rumbo

Se reabre una decisión tomada si pasa cualquiera de estas cosas:

- En la prueba con niños (E15), más de la mitad de un perfil no sabe qué hacer en 5 segundos, o no puede decir qué sacrificó y por qué (criterio de `RETO.md` §6).
- Una interacción no cabe en el presupuesto de §7 ni con su versión reducida.
- Una fuente de NASA se corrige o se contradice.
- El motor no puede representar una decisión con dos recursos sin cambiar `contracts/`.

## Preguntas para Santiago (una a la vez, en el #471)

1. ¿Prefieres que los campos nuevos (`objeto`, `verbo`, `efecto`, `sonido`, `reducido`) vivan en el guion JSON, o en un archivo aparte de interacciones que el guion referencia por id?
