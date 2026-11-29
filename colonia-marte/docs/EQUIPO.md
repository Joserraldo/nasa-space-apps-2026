# Equipo: reglas, roles y flujo de trabajo

Actualizado: 2026-11-28. Canal de coordinación: issue #471. Pedidos de UI: issue #474.
Reglas vigentes y fuente de verdad: `colonia-marte/CLAUDE.md`.
Qué existe para construir el juego: `CATALOGO.md`.
Misión de lógica de Jose: `DATOS-Y-VARIEDAD.md`.
Prompts de arranque y loop: `docs/prompts/PROMPT-JOSE.md` y `PROMPT-JAIME.md`.

## 1. Las reglas

Son obligatorias. Un PR que no las cumple se devuelve sin revisar.

| # | Regla |
| --- | --- |
| R1 | **Una sola base: `feat/colonia-base-actual`.** Todo trabajo sale de ahí y vuelve ahí por PR. |
| R2 | **Nada viejo.** Toda rama contiene el commit de corte `24a5055`. Cada PR anota el hash de la base sobre la que se probó. Lo histórico se consulta como dato, nunca como instrucción (`CLAUDE.md` §3). |
| R3 | **Cada parte tiene un dueño** (sección 2). Nadie cambia la parte de otro: se le pide en el PR o en #471. |
| R4 | **Primero se usa lo que existe** (`CATALOGO.md`, `DATOS-Y-VARIEDAD.md` §2). |
| R5 | **La interfaz es la UI v2.** Nada se conecta a la UI vieja. |
| R6 | **Nada entra sin `paula:aprobado`.** Solo Paula hace merge a la base. |
| R7 | **Pedir algo nuevo lleva referencia real**: una imagen del objeto real con su fuente, guardada en el PR. |
| R8 | **Evidencia en cada PR**: las comprobaciones del rol (sección 5) en verde, o la falla explicada. |
| R9 | **Nadie hace force-push sobre la base.** |
| R10 | **Datos de ciencia con fuente.** Ningún número inventado. Los mocks de `data/mock/` no son datos reales. |

## 2. Roles y dueños

| Persona | Es dueña de | Carpetas | No toca |
| --- | --- | --- | --- |
| **Paula**: frontend y dirección | Cómo se ve: UI v2, salas 3D, estilo. Aprueba todo | `src/ui/**`, CSS, `src/kit/**`, `data/layouts/**`, `public/ui/**`, `docs/diseno-ui-v2/` | — |
| **Jose**: lógica y programación | Qué pasa y por qué, en código, y la **coherencia de todo el juego**: mecánicas, agentes de la tripulación, eventos curados, `retoDelDia`, tarjetas de ciencia, misiones sin usar, variedad entre partidas, historia y textos (`DATOS-Y-VARIEDAD.md`) | `src/game/**` salvo `main.ts` y `adaptador.ts`; `data/story/**`; `agents/`, `engine/`, `missions/` y `data/` de la raíz (avisando en #471, porque tienen tests y otros dependen de ellos); sus tests | `main.ts`, `adaptador.ts`, la UI, el CSS y el 3D |
| **Jaime**: integración | Que la lógica de Jose se vea con el frontend de Paula: conectar, adaptar estado a vista, evidencia en `/play`, audio | `src/game/main.ts`, `src/game/adaptador.ts`, conexión de componentes de `src/ui/` ya hechos, `tests/visual/`, `public/audio/`, `docs/audio/` | No cambia reglas de juego ni textos (se los pide a Jose). No rediseña la UI (se lo pide a Paula) |

Santiago revisa cuando esté disponible.

## 3. El contrato entre Jose y Jaime

Cada PR de lógica de Jose trae en su descripción una sección
**"Para integrar"** que Jaime pueda seguir sin preguntar:

```text
qué se exporta: función o tipo, y archivo
cuándo se llama: en qué momento del juego
qué recibe y qué devuelve: con un ejemplo real
qué debe verse: pieza de la UI v2 (CATALOGO.md §1), sala y modelos (§2 a §4)
textos: claves i18n nuevas en ES y EN
sonidos: los que hacen falta (para el pedido de audio)
qué cambia entre dos partidas: la variedad que aporta
dato real: archivo del dataset y fuente
cómo se verifica en /play: qué debe ver Paula
```

Si a Jaime le falta algo, lo pide en el PR de Jose y no adivina.

## 4. El flujo

```text
1. Jose: PR de lógica contra la base, con "Para integrar"      -> paula:revisar
2. Paula: paula:aprobado o paula:cambios con comentario          -> merge de Paula
3. Jaime: PR "integra: ..." que conecta la lógica con la UI v2   -> paula:revisar
4. Paula: verifica las capturas o /play                          -> merge de Paula
```

- Jose puede adelantar varios PR de lógica mientras Jaime integra otros.
- Paula también sube a la base sus avances de UI con commits `wip(base): ...`.
- Si Jaime encuentra un fallo de lógica, comenta en el PR de Jose con captura.
- **Cualquier pedido de UI, salas o visual va al issue #474**, con su formato.
  Lo puede hacer Jaime o Jose. Nadie inventa UI provisional: se pide y se sigue
  con otra tarea hasta que Paula responda.
- Una propuesta que cambia una decisión anterior lo dice y cita su fuente.

## 5. Comprobaciones por rol

**Jose**, antes de pedir revisión:

```bash
npm ci && npm run typecheck && npm test                # raíz: agents, engine, missions, data
cd colonia-marte && npm ci && npx tsc --noEmit && npm test && npm run build
```

Y además:

- variedad: un test o script que juegue dos partidas con semillas distintas y
  muestre qué cambió;
- datos: cada número nuevo cita el archivo del dataset del que sale.

**Jaime**, antes de pedir revisión:

```bash
cd colonia-marte && npx tsc --noEmit && npm test && npm run build
npx vite --config tools/vite.capturas.config.ts        # servidor propio, puerto 5191
PLAYWRIGHT_BASE_URL=http://127.0.0.1:5191 npx playwright test v2-capturas
```

Y además:

- capturas en EN y ES, a 1280x720 y a 812x375, puestas en el PR junto a la
  maqueta de `docs/diseno-ui-v2/` que corresponde;
- revisión contra `docs/restricciones-visuales.md`;
- solo cierra procesos que lanzó él: no mata puertos ajenos.

## 6. Tareas de arranque

### Jose

1. **#473:** cambiar su base a `feat/colonia-base-actual`, traer la base con `git merge`, comprobaciones de la sección 5 y
   sección "Para integrar" en la descripción. Las 3 líneas de `main.ts` se
   quitan del PR y van en "Para integrar", para Jaime.
2. **Misión `DATOS-Y-VARIEDAD.md`:** las cinco piezas sin usar (eventos
   curados, `retoDelDia`, tarjetas de ciencia, 4 misiones y los agentes).
   Primero tres tablas en #471: dato → mecánica, un trabajo por agente y el
   mapa de coherencia por capítulo. Después, los PR de lógica.
3. Usar las salas sin capítulo (`CATALOGO.md` §2) en C4, C5 y el final.
4. Retraso de señal: 4 a 20 minutos (fuente NASA).

### Jaime

1. Arrancar la base y recorrer `/play` (intro, C1, C2 y C3). Reportar en #471
   lo que falle.
2. Integrar #473 cuando tenga `paula:aprobado`: el costo visible, la
   tripulación y las líneas de `main.ts`, con las piezas de la UI v2.
3. Revisar los PR de Jose en lo mecánico: que salgan de la base y que pasen
   las comprobaciones. El veredicto es de Paula.
4. Audio: `docs/audio/PEDIDO-ELEVENLABS.md`, una ficha por sonido faltante
   (formato en `PROMPT-JAIME.md`).

## 7. Decisiones abiertas

- Pieza de UI para el costo visible y para "Ask the crew": la define Paula.
- Qué capítulos usan las salas sin historia: lo propone Jose.
