# Modo historia: kit de investigación, público y reescritura

Preparado por María Paula el 2026-11-28 para José y su sesión de Claude Code. **Es solo documentación**: no toca código, salas, interfaz ni el guion actual. Vive en la rama `docs/modo-historia-investigacion`, creada desde `develop`.

## Qué se busca

Un **modo historia** tipo campaña principal que atrape, con trasfondo y buenas cinemáticas. Además, **misiones secundarias** que el niño descubre en el mapa como micro-interacciones, y que le enseñan algo de la misión a Marte que necesitará después. Todo apoyado en cómo trabaja NASA y en **cómo aprenden de verdad los niños de 7 a 10 años**.

José parte de una **investigación amplia**. Define el público y crea perfiles de jugador, y con eso **reescribe la historia**: capítulos, interacciones, objetos importantes, experiencia, intro y cinemáticas. Fija también **las reglas con las que Santiago integra** todo en el juego.

## Cómo empezar (3 pasos)

1. Crea tu rama a partir de la del kit. **Tus PR van hacia `docs/modo-historia-investigacion`, no hacia `develop`** (hoy no se modifica `develop`):
   ```
   git fetch origin
   git switch -c feat/historia-investigacion origin/docs/modo-historia-investigacion
   ```
2. Abre Claude Code en la raíz del repo y dile:
   > Lee `docs/modo-historia/README.md`, `PANORAMA.md`, `ACUERDO-DE-TRABAJO.md`, `ENLACES.md`, `CLAUDE.md` y `PROMPT.md` de esa carpeta. Sigue el prompt hasta la primera parada y no avances sin el visto bueno de María Paula.
3. Lee el hilo, el issue **#471**, antes de empezar: `gh issue view 471 --comments`. Deja ahí tus avisos.

## Mapa de documentos (en orden de lectura)

| Archivo | Para qué |
| --- | --- |
| `README.md` | Esta página |
| `PANORAMA.md` | **Lo más actual**: el reto, el público, qué existe y en qué estado, el stack, **lo que no podemos incluir** y lo que es barato. Cada dato lleva su fuente |
| `ACUERDO-DE-TRABAJO.md` | Quién hace qué, tu libertad, la cadena de aprobación, las reglas mínimas y el canal |
| `ENLACES.md` | Fuentes y herramientas verificadas: Scrapling, Modern Web Guidance, aprendizaje infantil, NASA y ESA para niños, movimiento y skills |
| `PROMPT.md` | El encargo: tu rol y tu libertad, cómo hacerlo y cómo no, investigación, perfiles, reescritura, interacciones, integración, entregables y paradas |
| `CLAUDE.md` | Reglas cortas que lee tu Claude en esta carpeta |
| `ESTADO.md` | Estado del trabajo (máximo 15 líneas) |
| `REVISION.md` | Plantilla con la que María Paula y su Claude revisan cada entrega |
| `contexto/HISTORIA-C3-C5.md` | Esquema aprobado de C3, C4, C5 y el final |
| `contexto/estudio-referencias-ui.md` | Estudio de referencias de interfaz e inventario de piezas de UI |
| `contexto/vida-y-primera-experiencia.md` | Animaciones, llegada al juego y tutorial en consola |
| `contexto/referencias-ui-externas.md` | Índice de fuentes de las referencias de interfaz (las imágenes no se versionan) |
| `investigacion/`, `publico/`, `historia/`, `inventario/`, `integracion/` | Aquí van tus entregables |
| `revisiones/` | Resultado de cada revisión |

## Dónde leer el juego (importante)

`develop` **no** tiene la carpeta `colonia-marte/`. La tabla completa está en `PROMPT.md` §2. En resumen:

- **El reto**: `docs/referenciapau/RETO.md` y `PLAN.md`, en esta rama.
- **Estado oficial**: `git show origin/feat/ui-colonia-marte:colonia-marte/docs/ESTADO-PARA-JOSE.md`.
- **Diseño e inventario** (`DISENO-JUEGO.md`, `DECISIONES.md`, `INVENTARIO.md`, `ESPECIFICACION-TECNICA.md`): en esa misma rama, carpeta `colonia-marte/docs/`.
- **Formato del guion y de las salas**: worktree de solo lectura de `origin/feat/ui-conectar-colonia`. Es una versión anterior y la historia cambió.
- **No publicado** (en curso): el código de C3, las correcciones de QA y las salas de segunda pasada. Pídelo en el #471 y no lo inventes.

## No toques (hay trabajo en curso)

`colonia-marte/src/**` (salas y kit de piezas), `colonia-marte/data/story/**`, `ui/`, `design/`, `missions/`, `data/`, `engine/` y `agents/`. Lo que haga falta cambiar ahí se pide por issue.

## Canal de comunicación (GitHub)

Se usa el sistema que el repo ya tiene: issues con plantillas y etiquetas. Todo lo de este trabajo lleva la etiqueta `historia`.

| Qué quieres decir | Dónde | Cómo |
| --- | --- | --- |
| Avance, entrega, duda corta | Comentario en el #471 | `gh issue comment 471 -b "..."` |
| Algo que hay que decidir | Issue con la plantilla `decisión`, título `[D<n>] ...` | `gh issue create -t "[D<n>] ..." -l decisión -l historia` |
| Algo que te frena de otra carpeta | Issue con la plantilla `bloqueo` | etiquetas `bloquea:<rol>` y `historia` |
| Trabajo concreto para alguien | Issue con la plantilla `tarea` | etiquetas `rol:<rol>`, prioridad e `historia` |
| Entregar para revisión | PR pequeño hacia `docs/modo-historia-investigacion` | plantilla del repo; lo revisan María Paula y su Claude y lo fusiona ella |
| Ver todo lo del tema | Lista filtrada | `gh issue list --label historia` |

## Seguridad y derechos

- El repo es **público**: no pongas claves, correos ni datos de menores en documentos, issues ni commits.
- **Imágenes**: solo si su licencia permite redistribuirlas, y con su fila en `inventario/referencias-objetos/FUENTES.md`. Licencia desconocida = no se sube.
- Sin videos ni textos largos de terceros. Cita con enlace y fragmentos cortos.
- Commits en español, sin atribución a IA. Nunca merge ni push a `develop` o `main`.
