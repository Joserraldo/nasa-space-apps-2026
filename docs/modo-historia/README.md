# Modo historia: kit de investigación y diseño

Preparado por María Paula el 2026-11-28 para José y su sesión de Claude Code. **Es solo documentación**: no toca código, ni las salas, ni el guion actual. Vive en la rama `docs/modo-historia-investigacion`, desde `develop`.

## Qué se busca

Un modo historia tipo campaña principal que atrape, con trasfondo y una cinemática buena; misiones secundarias que el niño encuentra en partes del mapa como micro-interacciones que le enseñan algo de la misión a Marte que necesitará después; y todo apoyado en cómo trabaja NASA, con fuentes. El detalle está en `PROMPT.md`.

## Cómo empezar (3 pasos)

1. Trae la rama y trabaja desde ella, o crea la tuya a partir de ella:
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
| `CLAUDE.md` | Reglas cortas que lee tu Claude al trabajar en esta carpeta. |
| `ESTADO.md` | Estado del trabajo (máximo 15 líneas, como pide el repo). |
| `contexto/estudio-referencias-ui.md` | Estudio de referencias de interfaz e inventario de 33 piezas. |
| `contexto/vida-y-primera-experiencia.md` | Animaciones, llegada y tutorial («consola»). |
| `contexto/referencias-ui-externas.md` | Índice de fuentes de las referencias. Las imágenes no están: son de terceros y viven en el equipo de María Paula. |
| `investigacion/` y `historia/` | Aquí van los entregables (vacías por ahora). |

## No toques (hay trabajo en curso)

- `colonia-marte/src/**`, en especial el kit de piezas y las salas.
- `colonia-marte/data/story/**` (guion actual) y `ui/`.
- `design/`, `missions/`, `data/`, `engine/`, `agents/`.

Si hace falta cambiar algo de ahí, se pide por issue.

## Trabajo que ya existe (para no duplicar)

- **Diseño de campaña:** `colonia-marte/docs/DISENO-JUEGO.md` (5 capítulos más final, personajes, intro de 7 tomas) y `colonia-marte/docs/DECISIONES.md`.
- **Guion actual:** `colonia-marte/data/story/intro.json`, `c1.json`, `c2.json`, `c3.json`.
- **Misiones de la versión anterior:** ramas `feat/frente-e-misiones-*` y `docs/referenciapau/estado/frente-e.md`.
- **En curso fuera del repo:** hay una copia de trabajo sobre los capítulos 3 a 5 (`feat/historia-c3-c5`, no publicada). No escribas capítulos; pregunta en el hilo quién está en cuál.

## Canal de comunicación (GitHub)

Se usa el sistema que el repo ya tiene: issues con plantillas y etiquetas. Todo lo de este trabajo lleva la etiqueta `historia`.

| Qué quieres decir | Dónde | Cómo |
| --- | --- | --- |
| Avance, entrega, duda corta | Comentario en el issue #471 «Modo historia» | `gh issue comment 471 -b "..."` |
| Algo que hay que decidir | Issue, plantilla `decisión`, `[D<n>] ...` | `gh issue create -t "[D<n>] ..." -l decisión -l historia` |
| Algo te frena de otra carpeta | Issue, plantilla `bloqueo` | etiqueta `bloquea:<rol>` y `historia` |
| Trabajo concreto para alguien | Issue, plantilla `tarea` | `rol:<rol>`, prioridad y `historia` |
| Entregar un documento para revisión | PR pequeño hacia `develop` | plantilla del repo; lo fusiona una persona |
| Ver todo lo del tema | Lista filtrada | `gh issue list --label historia` |

Quién revisa qué: lo narrativo y de diseño, Camilo y Santiago; los hechos de NASA, Daniel (antes de pasar a `docs/science/`); la interfaz, María Paula.

## Seguridad y derechos

- El repo es **público**: no pongas claves, correos ni datos de menores en documentos, issues ni commits.
- No subas imágenes, videos ni textos largos de terceros; cita con enlace y fragmentos cortos. Antes de usar un medio de NASA, lee su política de uso.
- Commits en español, sin atribución a IA. Nunca merge ni push a `develop` o `main`.

## Contacto

María Paula (dueña de la historia y de la interfaz) decide lo narrativo. Lo no resuelto va como issue `decisión`.
