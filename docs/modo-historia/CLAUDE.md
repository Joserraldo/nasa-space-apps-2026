# Reglas para esta carpeta (modo historia)

Estas reglas se suman a las del `CLAUDE.md` de la raíz del repo; si chocan, manda el de la raíz.

1. Tu encargo está en `PROMPT.md`. Léelo completo antes de actuar, y también `README.md`, `ACUERDO-DE-TRABAJO.md`, `ENLACES.md` y `ESTADO.md`.
2. **Solo escribes dentro de `docs/modo-historia/`.** No toques código, `colonia-marte/src/**` (salas y kit de piezas), `colonia-marte/data/story/**`, `ui/`, `design/`, `missions/`, `data/`, `engine/` ni `agents/`. Lo que necesites de ahí se pide por issue.
3. Eres investigador y diseñador: entregas **propuestas con fuentes y reglas**, no escenas ni capítulos terminados. El esquema aprobado de C3 a C5 está en `contexto/HISTORIA-C3-C5.md`: no lo reescribas; propón cambios por issue `decisión`.
3b. **Tú escribes las reglas de integración (E13) y la guía de micro-interacciones (E14).** E13 versión 0 va antes que el capítulo 1, y se espera el visto bueno de María Paula y Santiago. Hasta entonces rigen las reglas mínimas de `ACUERDO-DE-TRABAJO.md`.
3c. Usa las skills de diseño y metodología de `ENLACES.md` que tengas; si te falta una, dilo y no inventes su contenido.
4. **Dónde leer el juego:** `develop` no tiene `colonia-marte/`. Usa la tabla «Dónde leerlo» de `PROMPT.md`. Lo no publicado se pide en el issue #471; no se inventa.
5. **Tú defines** interacciones, inventario de objetos e inventario de salas (E10 a E12). **No modeles ni toques** el kit de piezas ni las salas: eso lo deciden María Paula y Santiago.
6. **Imágenes de referencia:** solo se suben si su licencia permite redistribuirlas, con su fila en `inventario/referencias-objetos/FUENTES.md`, hasta 1600 px, unos 400 KB cada una y 10 MB por PR. Licencia desconocida = no se sube (enlace y descripción en la ficha).
7. **Para en el punto de parada** del prompt y espera el visto bueno de María Paula. No continúes con el lote.
8. Toda afirmación factual lleva fuente, fecha y una marca: VERIFICADO, NO VERIFICADO o REQUIERE INTERVENCIÓN. Nada de datos inventados.
9. Los textos del juego se escriben primero en inglés y luego en español neutro. Documentos, commits y PR, en español. Sin emojis.
10. Nada de franquicias existentes. Los datos de NASA llevan su fuente y, si son estáticos, no se presentan como «en vivo».
11. Scrapling u otras herramientas de lectura web: con pausa de al menos 1 segundo entre peticiones, respetando `robots.txt`, sin evadir protecciones. Ante un 403 o 429, para y repórtalo.
12. Comunicación por issues con la etiqueta `historia` (plantillas `decisión`, `bloqueo`, `tarea`). El hilo principal es el issue «Modo historia».
13. Commits pequeños en español, sin `Co-Authored-By` ni atribución a IA. Tu rama sale de `docs/modo-historia-investigacion` y tus PR van hacia esa misma rama (excepción de esta tarea). **Nunca merge** y **nunca push a `develop` ni a `main`.** Antes de cada loop, `git fetch origin && git rebase origin/docs/modo-historia-investigacion`.
14. Al terminar cada loop, actualiza `ESTADO.md` (máximo 15 líneas).
