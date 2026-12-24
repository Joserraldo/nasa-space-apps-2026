# Little Giant Leap: reparto para trabajar en paralelo (Santiago)

Actualizado: 23 dic 2026. Pedido de María Paula: dividir el trabajo para que Santiago conecte la UI y el juego mientras seguimos con las escenas.

**Antes de empezar:** el código de estos cambios está en la rama `feat/little-giant-leap`, que **ya está subida** (María Paula aprobó a la niña el 23 dic 2026). Ya se puede empezar con lo que la esperaba.

**Nuevo:** Paula quiere que los escenarios se reformen con el acabado de la nave, el hangar y el invernadero. La guía, con láminas y pasos, está en [`guia-escenarios/GUIA-ESCENARIOS.md`](guia-escenarios/GUIA-ESCENARIOS.md). Los pasos 1 a 5 se pueden empezar ya, con un solo escenario de muestra.

**Dos avisos al unir la rama:**
- La voz de "Commander, a signal from Mars!" (`jezero-call`) no se subió: es de ElevenLabs y espera el issue #488. Mientras tanto esa línea no tiene grabación.
- Tres pruebas fallan desde antes de estos cambios: `escenario3d-coverage`, `mars-greenhouse` y `validate-pieces`.

| Tarea | ¿Se puede empezar? |
|---|---|
| S0. Unir nuestra rama con `feat/colonia-base-actual` | **Sí** |
| S1. Iris recuerda dónde se plantó el brote | **Sí** |
| S2. Sonido de la nave y de la llegada | Sí: elegir y preparar los efectos. Conectarlos: **sí** |
| S3. Seguir una partida ya empezada | **Sí** |
| S4. Pruebas en aparatos reales | **Sí** |
| S5. Invernadero nuevo en el capítulo 3 | **En pausa: no empezar** |
| S6. Diálogos y tarjetas con la UI nueva | **En pausa: no empezar** |
| S7. Unir los capítulos de José | Sí: los PR #482, #483 y #484 salen de `feat/colonia-base-actual` |
| S8. Teléfono en vertical | **Sí** |
| S9. Reformar los escenarios viejos | **Sí**: pasos 1 a 5 de la guía, un escenario de muestra primero |

> **Cambio importante (23 dic 2026).** María Paula descartó avanzar eligiendo tarjetas. Las misiones se van a resolver haciendo: caminar, cargar, armar, plantar. El inicio va a contar que la niña sueña con ser astronauta. Hasta que ese diseño esté aprobado, no trabajes en tarjetas de decisión (S6) ni en llevar las escenas viejas al invernadero (S5).

## 1. Qué cambió

**Orden de la historia ahora:** portada, nave (día 1, sin peso), alarma solar y primera decisión, capítulo 1 dentro de la nave, capítulo 2 (elegir el sitio), llegada al hangar y siembra del brote, capítulo 3 (la cosecha).

El hangar va antes del capítulo 3 y no antes del 2, porque en el 2 todavía se elige dónde construir la colonia.

- **Título:** *Little Giant Leap*, con la letra dibujada por María Paula. "Solar Shield" ya no aparece en pantalla. Queda en la clave de guardado `solar-shield.datos.v1`; cambiarla borraría los datos aprendidos de quien ya jugó.
- **Nave** (`src/scenes/nave/`, `src/ui/organisms/nave.ts`): flotar, voltereta, atrapar el brote, gotas que se juntan, ventana con la Tierra y Marte, alarma y decisión. Es también el fondo de las 12 escenas del capítulo 1 (`src/game/fondo-nave.ts`).
- **Protagonista** (`src/scenes/personas/`): ahora es una niña, `exploradora.glb`. Camina, salta, flota, agarra, mira y parpadea. Reemplaza al niño. Es "Space Adventure", de LowPolyBoy (CC BY 4.0): el crédito ya está en Ajustes, en Créditos. Tiene acabado dibujado propio, más suave que el de los escenarios: no hay que quitárselo.
- **Mando** (`src/ui/organisms/mando.ts`): teclas o arrastrar el dedo. Espacio salta o da la voltereta.
- **Pausa** (`src/ui/organisms/pausa.ts`): Esc o el botón, en la nave y en la llegada. Incluye cómo se juega, ajustes y salir.
- **Aspecto de todos los menús:** `src/ui/foundation/piel.css` y los colores de `tokens.css`.
- **Ya no se usan en el recorrido:** `prologo-jezero.ts`, `illustrated-intro.ts` e `intro-ilustrada.ts`. No se borraron.

## 2. Quién toca qué

Sigue valiendo la tabla de `ENTREGA-SANTIAGO.md`, sección 7.

| | Santiago | María Paula |
|---|---|---|
| Carpetas | `src/game/`, `src/audio/`, `data/story/`, `public/audio/` | `src/scenes/`, `src/ui/`, `public/models/`, `public/ui/` |
| Trabajo | Conectar escenas y UI con la historia, el guardado y el sonido | Modelar escenas, personaje y componentes de UI |
| Compartido, con aviso | `src/main.ts`, `package.json`, claves `llegada.*` de `data/story/i18n/` | Lo mismo |

Si a Santiago le falta algo de una escena o de un componente, lo pide con la etiqueta `bloquea:ui`. Así nadie edita la carpeta del otro.

## 3. Tareas de Santiago

### S0. Unir nuestra rama con la base del equipo
- **Qué pasa:** `feat/colonia-base-actual` tiene 25 commits que nuestra rama no tiene (costo visible, tormenta por partida, color del traje, tarjetas de ciencia, entre otros).
- **Conflictos ya vistos:** `src/game/main.ts`, `adaptador.ts`, `escenario3d.ts`, `carga.ts`, `i18n.ts`, `juego.css`, `data/story/i18n/es.json` y `en.json`, seis salas de `data/layouts/rooms/` e imágenes de `public/ui/v2/`.
- **Criterio:** en imágenes, pantallas y estilos vale nuestra rama; en reglas, textos de historia y datos, la base del equipo.
- **Listo cuando:** se juegan los capítulos 1, 2 y 3 seguidos y las pruebas dan lo mismo que antes de unir.

### S1. Capítulo 3: Iris recuerda dónde se plantó el brote
- **Qué hay:** `guardarBrote` y `leerBrote` en `src/scenes/llegada/recorrido.ts`. Guardan `agua`, `puerta` o `luz` en `colonia.progress.brote`.
- **Qué falta:** nadie lee ese dato todavía. Usarlo en el capítulo 3, que transcurre en el invernadero: Iris nombra el lugar elegido.
- **Listo cuando:** se planta en cada uno de los tres lugares y el capítulo 3 dice el correcto, en español y en inglés. Borrar el avance también borra la elección.

### S2. Sonido de la nave y de la llegada
- **Nave:** avisa `toca`, `vuelta`, `atrapa`, `gota` y `junta`. Solo `atrapa` suena hoy.
- **Llegada:** la escena ya avisa cada evento con `ocurre(suceso)`: `paso`, `faros`, `tambores`, `grua`, `compuerta`, `suelta`, `tierra`, `llave` y `gota`. Nadie lo escucha todavía.
- **Qué falta:** pasar `ocurre` en `verLlegada` (`src/game/main.ts`) y elegir un efecto para cada evento. Las gotas llegan varias por segundo: conviene limitar cuántas suenan.
- **Voz:** las frases de Iris suenan solo si existe la grabación; nunca con la voz del navegador.
- **Bloqueo:** las voces nuevas no se pueden generar todavía; el estado está en el PR #488.

### S3. Seguir una partida ya empezada
- **Qué hay:** la nave se guarda recién con la primera decisión. La llegada se repite desde el balcón si se cierra antes de plantar.
- **Qué falta:** guardar el punto (nave: atrapar, ventana; llegada: hangar, invernadero) y volver ahí.
- **Listo cuando:** al recargar en cada punto, el juego sigue desde ese lugar.

### S4. Pruebas en aparatos reales
- **Qué falta:** un iPad y un celular. Medir tiempo de carga, fluidez y memoria. Hasta ahora solo se probó en tamaños simulados, en una PC.
- **Atención:** las texturas grandes miden 4096 px. En pantallas de menos de 700 px de lado corto se cargan versiones de 2048 px; un iPad recibe las grandes.

### S5. Conectar el invernadero nuevo al capítulo 3
- **Qué hay:** 11 escenas de `data/story/c3.json` usan `colonia-invernadero`, que hoy abre la sala vieja `nw-02`. El capítulo 1 ya resolvió el mismo problema: `fondo-nave.ts` pone una escena ilustrada detrás de los diálogos.
- **Qué falta:** un `fondo-invernadero.ts` con la misma forma (`poner`, `cargar`, `quitar`) sobre `crearLlegada`, y mostrar ahí la bandeja del cultivo (semilla, brote, creciendo, madura).
- **Nosotros damos:** las cuatro etapas de la bandeja modeladas y una vista fija por escena.

### S6. Diálogos, tarjetas y medidores con la UI nueva (en pausa)
- **Qué hay:** la banda, las opciones y los aros ya son un componente aparte: `src/ui/organisms/mundo-ui.ts`. Los capítulos siguen usando `crew-dialogue.ts` y las tarjetas crema.
- **Qué falta:** usar la banda en los tres capítulos, sin perder los efectos de cada decisión (qué cuesta y qué se gana). También las tarjetas de dato aprendido y los medidores de energía, aire y escudo.
- **Por qué sube:** María Paula marcó que hay estéticas mezcladas en los capítulos 2 y 3. La escena, el diálogo, la tarjeta y los medidores tienen que cambiar juntos.
- **Además:** en el capítulo 3, en "Siembra lechuga", hay que caminar por la sala hasta la bandeja y nada en pantalla lo indica. Falta una señal o una flecha.

### S7. Unir los capítulos de José
- Los capítulos 4, 5 y Final están en PR abiertos (#482, #483 y #484). Hay que integrarlos sobre esta rama y revisar que sus salas y textos sigan el orden nuevo.

### S8. Teléfono en vertical
- Capítulos y credencial quedan chicos con el teléfono parado. Ajustes, pausa, nave y llegada ya se adaptan.

## 4. Lo que hacemos nosotros

| Orden | Escenario | Dónde se usa | Estado |
|---|---|---|---|
| 1 | Nave: puente, zona común y refugio | Apertura y 12 escenas del capítulo 1 | En el juego. Los tres lugares son la misma nave con otra cámara y otra luz; común y refugio merecen objetos propios (mesa, literas, paredes de agua) |
| 2 | Hangar | Llegada, antes del capítulo 3 | En el juego |
| 3 | Invernadero | Llegada; faltan 11 escenas del capítulo 3 | A medias (S5) |
| 4 | Exterior de Jezero, con módulos y satélite | 12 escenas del capítulo 2 | Falta. Es el hueco más grande |
| 5 | Sala del mapa | Capítulo 3 | Falta |
| 6 | Reciclador de agua | Capítulo 3 | Falta |
| 7 | Despensa o comedor | Capítulo 3 | Falta |
| 8 | Tormenta de polvo, comunicaciones y pista final | Capítulos 4, 5 y Final | Falta, después de unir los PR de José |

Además faltan: retratos de la tripulación en el estilo nuevo (hoy son hologramas de un color), ilustraciones de carga, carteles de los capítulos 2, 4, 5 y Final, y nombre para la niña.

Las demás salas (enfermería, laboratorio, energía y otras) no aparecen en ningún capítulo. No se rehacen hasta que la historia las necesite.

**Física de la nave:** viaja sin anillo giratorio, así que adentro no hay peso. En las tres salas de la nave se flota. El recorrido a pie de `src/game/paseo.ts` no sirve ahí: Santiago no debería invertir tiempo en ese recorrido.

### Qué se puede jugar hoy (23 dic 2026)

| Parte | Estado | Aspecto |
|---|---|---|
| Portada, menú, pausa y ajustes | Funciona | Nuevo |
| Nave: flotar, atrapar el brote, alarma y decisión | Funciona | Nuevo |
| Capítulo 1, dentro de la nave | Funciona | Escena nueva, diálogos viejos |
| Capítulo 2, Jezero | Probado hasta el último paso, "Envía datos a la Tierra" | Viejo |
| Llegada: hangar e invernadero | Funciona | Nuevo |
| Capítulo 3 | Probado hasta "Siembra lechuga"; falta comprobar el final | Viejo |
| Capítulos 4, 5 y Final | En los PR de José | Viejo |

## 5. Cómo correrlo y comprobarlo

```powershell
npm run dev
```

```powershell
npx tsc --noEmit
```

```powershell
npx vitest run
```

Abrir `/play?lang=es` y elegir Jugar. Para ver una sola escena sin pasar por el juego: `/spikes/mundos/index.html?mundo=llegada`. Hay tres pruebas que ya fallaban antes de estos cambios: `escenario3d-coverage`, `mars-greenhouse` y `validate-pieces`.

## Acabado ilustrado de los escenarios (2026-12-22)
Está en `src/scenes/llegada/ilustracion.ts`. Para usarlo en otra escena: incluir `DECLARA` y `PINTA` en el material del escenario, marcar sus objetos con `alLugar`, darle su entrada en `CLIMAS` y dibujar con `Tinta.pintar`. Los personajes quedan en la capa 0 y no se tocan. En desarrollo, `?acabado=3d` muestra la escena sin el acabado. Falta probarlo en teléfonos reales.
