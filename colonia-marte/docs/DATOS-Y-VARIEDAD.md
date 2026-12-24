# Misión de Jose: datos reales, agentes con sentido y un juego que no se repita

Actualizado: 2026-11-28. Dueño: Jose (ver `EQUIPO.md`).

## 1. El objetivo

El juego tiene que sentirse **distinto cada vez**, enseñar **con datos reales**
y darle a cada miembro de la tripulación **una razón para existir**. Hoy no
pasa eso, y no porque falten piezas: el dataset y los agentes ya están
construidos y probados, pero el juego casi no los usa.

La tarea es **transformar el dataset en jugabilidad**: que cada dato real
cambie algo que el niño ve, decide o siente.

Jose es también **dueño de la coherencia**: que historia, mecánicas, agentes,
salas, misiones y lo que muestra la UI v2 cuenten una sola historia con
sentido. La primera entrega es un mapa de coherencia por capítulo
(`PROMPT-JOSE.md`, paso 3).

## 2. Lo que existe y el juego no usa

Revisado sobre `feat/colonia-base-actual`. El juego (`colonia-marte/`) solo
importa los textos traducidos de `data/` y `agents/`, más el motor y tres
misiones.

### 2.1 Dataset normalizado (`data/`)

| Qué | Dónde | Uso en el juego |
| --- | --- | --- |
| 8 eventos solares reales curados de DONKI: septiembre de 2017 (X9.3, X8.2), mayo de 2024 (Gannon, X5.8, X8.7 y la tormenta medida en Marte el 20 de mayo) y octubre de 2024 (X9.0, G4) | `data/curated/*.json`, índice en `data/curated/index.json` | Ninguno directo. Cada uno trae fases reales, medición en Marte y fuente |
| Medición de radiación en Marte (RAD de Curiosity) y referencias de dosis | `data/ciencia/radiacion.json`, `engine/src/radiacion.ts` | Solo la dosis del HUD |
| Mediciones de Artemis | `data/ciencia/artemis.json` | Ninguno |
| Tarjetas de comida de la Agencia Espacial Canadiense (con crédito obligatorio) | `data/ciencia/csa.json` | Ninguno |
| Tarjetas de biología espacial (NASA OSDR) | `data/ciencia/osdr.json` | Ninguno |
| Datos de la Luna | `data/ciencia/luna.json` | Ninguno |
| Datos crudos de origen: DONKI, NASA Open APIs, OSDR, RadLab, Mars Trek, CSA | `data/raw/` | Fuente de lo anterior |
| Funciones listas para la UI: tarjetas de ciencia y tarjeta de fuente de cada tormenta | `data/src/pantallas.ts` (`tarjetasCienciaFinal`, `tarjetaTormentaPorEvento`) | Solo en la UI vieja (`ui/`) |

Reglas del dataset: `data/README.md` y `data/CLAUDE.md`. Los mocks
(`data/mock/`, ids `MOCK-`) son **inventados** y no se usan como dato real.

### 2.2 Motor con variedad ya hecha (`engine/`)

| Capacidad | Dónde | Uso en el juego |
| --- | --- | --- |
| Reto del día: misma fecha, mismo escenario para toda la clase; sortea una tormenta real del catálogo curado | `engine/src/reto.ts` (`retoDelDia`, `semillaDelDia`) | No se usa |
| Sitio de aterrizaje sorteado: cada partida aterriza en otro punto | `engine/src/reto.ts` | No se usa |
| Ruta dorada: la partida demo con la tormenta del 20 de mayo de 2024 | `engine/src/dorada.ts` | Es la base de la demo |

### 2.3 Misiones construidas sin usar (`missions/`)

El juego usa `MISION_VIAJE_MARTE`, `MISION_JEZERO` y `MISION_CULTIVO`.
Existen además, con tests: `marte-polo-norte`, `luna-lado-visible`,
`luna-polo-sur` y `outpost-sorpresa`.

### 2.4 Agentes de la tripulación (`agents/`)

Hay más de 25 módulos con tests. #473 conecta una parte en
`src/game/tripulacion.ts`. Sin uso todavía:

| Módulo | Qué hace |
| --- | --- |
| `que-pasa-si` | Compara opciones con números ("¿qué pasa si...?") |
| `recuerdos`, `conversacion` | La tripulación recuerda decisiones anteriores y las comenta |
| `expertos`, `director` | Cada experto aconseja desde su área; el director decide quién habla |
| `curiosidades-marte` | Curiosidades según el momento |
| `iris-pregunta`, `iris-guia`, `iris-acompana` | Iris pregunta, guía y acompaña |
| `aterrizaje`, `polvo`, `aviso-modulos`, `fases` | Escenas con datos: elegir sitio, polvo, módulos, consejos del satélite |
| `voces-polo-norte`, `voces-luna-*`, `voces-outpost` | Escenas y voces de las misiones sin usar |
| `globo` | Globos de diálogo cortos medidos para la pantalla |

## 3. Qué hace que un juego no sea monótono

Son criterios de diseño. Jose decide cómo cumplirlos.

| Criterio | Qué significa aquí |
| --- | --- |
| **Las consecuencias se ven** | Cada decisión cambia algo visible: un recurso, una sala, lo que dice la tripulación después |
| **Lo real sorprende** | La tormenta, el sitio y los datos cambian entre partidas, sacados del dataset real y no de números inventados |
| **Cada agente tiene un trabajo** | Ningún miembro de la tripulación habla solo para decorar. Cada uno aporta su especialidad, se equivoca a veces, recuerda y opina distinto que los demás |
| **Varía el verbo** | No todo es "leer y elegir". Hay que alternar: observar, medir, comparar, esperar, reparar, explorar |
| **El niño descubre** | Rincones del mapa y de las salas con datos para encontrar, que después sirven en una misión |
| **El ritmo sube y baja** | Calma, curiosidad, tensión y alivio, en línea con la música que ya existe |
| **Equivocarse enseña** | El error tiene consecuencia y explicación, nunca castigo |

## 4. Cómo trabajarlo

1. **Recorrer el juego** en `/play` sobre la base actual y anotar dónde se
   siente repetitivo y por qué.
2. **Mapear dato → mecánica:** por cada fuente de la sección 2, una o más
   ideas de cómo el niño lo vive. Por ejemplo, la medición real de RAD como
   dosis que sube en el HUD, o una tormenta distinta en cada partida, contada
   por Vera con su fecha real.
3. **Darle un trabajo a cada agente:** una tabla con personaje, especialidad,
   módulo de `agents/` que usa, cuándo habla y qué sabe que los demás no.
4. **Programar la lógica** en PR con la sección "Para integrar"
   (`EQUIPO.md` §3). Cada PR indica qué dato real usa y de qué archivo sale.
5. **Variedad medible:** cada PR dice qué cambia entre dos partidas. Si
   nada cambia, el PR lo justifica.

Jose puede escribir lógica pura con tests en `src/game/` para probar ideas.
La conexión con `main.ts`, la UI y el 3D es de Jaime.

## 5. Lo que no se hace

- No se inventan números. Si un dato no está en el dataset ni en una fuente
  citada, no entra. Los mocks no cuentan como dato.
- No se reescribe `engine/`, `missions/`, `agents/` ni `data/` sin avisar en
  #471: tienen tests y otros los usan. Se extienden; si hay que romper algo,
  se pide.
- No se tocan los contratos (`contracts/`) sin aprobación.
- No se muestra un dato de la CSA sin su crédito.
- No se agrega texto largo: frases de 1 o 2 líneas para niños de 7 a 10 años.

## 6. Cómo se sabe que funcionó

- En dos partidas seguidas cambian al menos la tormenta, el sitio y lo que
  dice la tripulación.
- Cada capítulo enseña con al menos un dato real, con su fuente visible.
- Cada miembro de la tripulación tiene al menos una decisión en la que su
  consejo importa.
- Ninguna línea de la tripulación se repite en la misma partida, salvo que
  sea a propósito.
