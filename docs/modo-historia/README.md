# Modo historia: kit de investigación y diseño

Preparado por María Paula el 2026-11-28 para José y su sesión de Claude Code. **Es solo documentación**: no toca código, ni las salas, ni el guion actual. Vive en la rama `docs/modo-historia-investigacion`, desde `develop`.

## Qué se busca

Un modo historia tipo campaña principal que atrape, con trasfondo y una cinemática buena; misiones secundarias que el niño encuentra en partes del mapa como micro-interacciones que le enseñan algo de la misión a Marte que necesitará después; y todo apoyado en cómo trabaja NASA, con fuentes. El detalle está en `PROMPT.md`.

## Cómo empezar (3 pasos)

1. Trae la rama y crea la tuya a partir de ella. **Tus PR van hacia `docs/modo-historia-investigacion`, no hacia `develop`** (hoy no se modifica `develop`):
   ```
   git fetch origin
   git switch -c feat/historia-investigacion origin/docs/modo-historia-investigacion
   ```
2. Abre Claude Code en la raíz del repo y dile:
   > Lee `docs/modo-historia/README.md`, `docs/modo-historia/CLAUDE.md` y `docs/modo-historia/PROMPT.md`. Sigue el prompt hasta el primer punto de parada y no avances sin el visto bueno de María Paula.
3. Lee el hilo, el issue **#471** «Modo historia» (etiqueta `historia`), antes de empezar: `gh issue view 471 --comments`. Deja ahí tus avisos.

## Qué hay en esta carpeta

| Archivo | Para qué |
| --- | --- |
| `PROMPT.md` | El encargo completo: qué producir, cómo investigar, fuentes, orden, criterios. |
| `ACUERDO-DE-TRABAJO.md` | Quién hace qué, la cadena de aprobación, las reglas mínimas y el canal. **Léelo antes de empezar.** |
| `ENLACES.md` | Herramientas y fuentes verificadas: Scrapling, Modern Web Guidance, movimiento, NASA y skills. |
| `contexto/HISTORIA-C3-C5.md` | Esquema aprobado de C3, C4, C5 y el final. |
| `CLAUDE.md` | Reglas cortas que lee tu Claude al trabajar en esta carpeta. |
| `ESTADO.md` | Estado del trabajo (máximo 15 líneas, como pide el repo). |
| `contexto/estudio-referencias-ui.md` | Estudio de referencias de interfaz e inventario de 33 piezas. |
| `contexto/vida-y-primera-experiencia.md` | Animaciones, llegada y tutorial («consola»). |
| `contexto/referencias-ui-externas.md` | Índice de fuentes de las referencias. Las imágenes no están: son de terceros y viven en el equipo de María Paula. |
| `REVISION.md` | Plantilla con la que María Paula y su Claude revisan cada entrega. |
| `investigacion/`, `historia/`, `inventario/`, `integracion/` | Aquí van los entregables (vacías por ahora). |
| `revisiones/` | Resultado de cada revisión. |

## Dónde leer el juego (importante)

`develop` **no** tiene la carpeta `colonia-marte/`. La tabla completa está en `PROMPT.md`; el resumen:

- **Empieza por `ESTADO-PARA-JOSE.md`**, el estado oficial del 28 de noviembre: `git show origin/feat/ui-colonia-marte:colonia-marte/docs/ESTADO-PARA-JOSE.md`. Dice qué se puede compartir, qué está en curso o sin aprobar y qué falta.
- Documentos de diseño e `INVENTARIO.md` (201 elementos): en esa misma rama, carpeta `colonia-marte/docs/`.
- El guion de `origin/feat/ui-conectar-colonia` es una **versión anterior**: la historia cambió. Sirve de referencia de formato, no de guion vigente.
- **Esquema aprobado de C3 a C5:** `contexto/HISTORIA-C3-C5.md` (publicado el 28 de noviembre).
- **No publicado** (en curso, copias locales de María Paula): `c3.json`, correcciones de QA y las salas de segunda pasada. Pídelo en el #471; no lo inventes.
- Lo que ese documento marca como «en curso» o «no aprobado» no es definitivo y no se copia a este repo.

## Qué entregas, además de la investigación

Tú defines las **interacciones**, el **inventario de objetos** y el **inventario de salas** (E10 a E12), y además **las reglas con las que Santiago integra** (E13) y **la guía de micro-interacciones** (E14). E13 va primero, en versión 0, antes que el capítulo 1. Para cada objeto nuevo buscas la referencia real y, **si la licencia permite redistribuirla**, subes la imagen en el PR con su fila en `inventario/referencias-objetos/FUENTES.md`. Si no, solo el enlace. Construir objetos y salas no es tuyo: lo deciden María Paula y Santiago.

## No toques (hay trabajo en curso)

- `colonia-marte/src/**`, en especial el kit de piezas y las salas.
- `colonia-marte/data/story/**` (guion actual) y `ui/`.
- `design/`, `missions/`, `data/`, `engine/`, `agents/`.

Si hace falta cambiar algo de ahí, se pide por issue.

## Trabajo que ya existe (para no duplicar)

- **Estado oficial del proyecto:** `colonia-marte/docs/ESTADO-PARA-JOSE.md` en `origin/feat/ui-colonia-marte`.
- **Diseño de campaña:** `DISENO-JUEGO.md` (5 capítulos más final, personajes, intro de 7 tomas), `DECISIONES.md` e `INVENTARIO.md` (201 elementos), en `colonia-marte/docs/` de `origin/feat/ui-colonia-marte`.
- **Esquema aprobado de C3, C4, C5 y el final:** `contexto/HISTORIA-C3-C5.md` (esta carpeta).
- **Formato del guion** (versión anterior; la historia cambió): `colonia-marte/data/story/intro.json`, `c1.json`, `c2.json` en `origin/feat/ui-conectar-colonia`.
- **Misiones de la versión anterior:** ramas `feat/frente-e-misiones-*` y `docs/referenciapau/estado/frente-e.md`.
- **En curso, sin publicar:** el código del capítulo 3, las correcciones de QA y las salas de segunda pasada. No escribas capítulos ni escenas; propón por issue `decisión`.

## Canal de comunicación (GitHub)

Se usa el sistema que el repo ya tiene: issues con plantillas y etiquetas. Todo lo de este trabajo lleva la etiqueta `historia`.

| Qué quieres decir | Dónde | Cómo |
| --- | --- | --- |
| Avance, entrega, duda corta | Comentario en el issue #471 «Modo historia» | `gh issue comment 471 -b "..."` |
| Algo que hay que decidir | Issue, plantilla `decisión`, `[D<n>] ...` | `gh issue create -t "[D<n>] ..." -l decisión -l historia` |
| Algo te frena de otra carpeta | Issue, plantilla `bloqueo` | etiqueta `bloquea:<rol>` y `historia` |
| Trabajo concreto para alguien | Issue, plantilla `tarea` | `rol:<rol>`, prioridad y `historia` |
| Entregar un documento para revisión | PR pequeño hacia `docs/modo-historia-investigacion` | plantilla del repo; lo revisan María Paula y su Claude y lo fusiona ella |
| Ver todo lo del tema | Lista filtrada | `gh issue list --label historia` |

Quién revisa qué: María Paula y su Claude revisan **cada entrega verificando por su cuenta** (fuentes, citas, fechas, licencias, imágenes e inventarios), con la plantilla `REVISION.md`. Después, lo narrativo y de diseño lo ven Camilo y Santiago, y los hechos de NASA, Daniel (antes de pasar a `docs/science/`).

## Seguridad y derechos

- El repo es **público**: no pongas claves, correos ni datos de menores en documentos, issues ni commits.
- Imágenes: solo si su licencia permite redistribuirlas y con su fila en `FUENTES.md`. Licencia desconocida significa que no se sube. Sin videos ni textos largos de terceros; cita con enlace y fragmentos cortos.
- Commits en español, sin atribución a IA. Nunca merge ni push a `develop` o `main`.

## Contacto

María Paula (dueña de la historia y de la interfaz) decide lo narrativo. Lo no resuelto va como issue `decisión`.
