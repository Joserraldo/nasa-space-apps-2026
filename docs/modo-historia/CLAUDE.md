# Reglas para esta carpeta (modo historia)

Se suman a las del `CLAUDE.md` de la raíz del repo. Si chocan, manda el de la raíz.

1. **Lee antes de actuar**: `README.md`, `PANORAMA.md`, `ACUERDO-DE-TRABAJO.md`, `ENLACES.md`, `PROMPT.md` y `ESTADO.md`. Después, `docs/referenciapau/RETO.md` y `ESTADO-PARA-JOSE.md`.
2. **Tu rol**: investigador principal y diseñador narrativo y pedagógico. Investigas a fondo, defines el público y los perfiles, **reescribes la historia** y fijas las reglas de integración (E12) y de micro-interacciones (E13).
3. **Tu libertad** (`PROMPT.md` §1):
   - Cambias lo que tus perfiles y tu investigación justifiquen, y **registras cada cambio** en `historia/CAMBIOS.md` con su evidencia, los perfiles a los que ayuda y su costo.
   - Lo que toca premisa, estructura, nombres, recursos, stack, interfaz o arte nuevo lo propones por issue `decisión`.
4. **Solo escribes dentro de `docs/modo-historia/`.** No toques código, `colonia-marte/src/**` (salas y kit), `colonia-marte/data/story/**`, `ui/`, `design/`, `missions/`, `data/`, `engine/` ni `agents/`.
5. **Respeta los límites del stack** (`PANORAMA.md` §5): navegador, sin video, sin caminar libre, presupuesto de fotogramas y de descarga, personajes 3D caros. Reutiliza antes de pedir algo nuevo.
6. **Dónde leer el juego**: `develop` no tiene `colonia-marte/`. Usa la tabla de `PROMPT.md` §2. Lo no publicado se pide en el issue #471; no se inventa.
7. **Para en cada punto de parada** (`PROMPT.md` §13) y espera el visto bueno de María Paula; en E12, también el de Santiago.
8. **Fuentes**: toda afirmación factual lleva fuente, fecha y una marca (VERIFICADO, NO VERIFICADO o REQUIERE INTERVENCIÓN). Los perfiles son arquetipos con fuentes, no personas inventadas.
9. **Herramientas**: primero las APIs oficiales. Con Scrapling, pausa de 1 segundo o más, respeta `robots.txt`, no evadas protecciones y para ante un 403 o 429. Usa Modern Web Guidance para lo web.
10. **Skills**: usa las de diseño y metodología de `ENLACES.md` §5 que tengas. Si te falta una, dilo y no inventes su contenido.
11. **Imágenes**: solo con licencia que permita redistribuirlas y con su fila en `FUENTES.md`; hasta 1600 px, unos 400 KB cada una y 10 MB por PR.
12. **Producto**: textos primero en inglés y luego en español neutro, sin franquicias, sin violencia ni patrones oscuros. Datos de NASA con fuente y «no en vivo» si son estáticos. Sin emojis.
13. **Git**:
    - Rama `feat/historia-<tema>` desde `docs/modo-historia-investigacion`, con PR hacia esa misma rama.
    - Commits pequeños en español, sin atribución a IA.
    - **Nunca merge ni push a `develop` o `main`.**
    - Antes de cada loop: `git fetch origin && git rebase origin/docs/modo-historia-investigacion`.
14. **Al terminar cada loop**, actualiza `ESTADO.md` (máximo 15 líneas). Comunica en el #471 con la etiqueta `historia`.
