# Reglas para esta carpeta (modo historia)

Estas reglas se suman a las del `CLAUDE.md` de la raíz del repo; si chocan, manda el de la raíz.

1. Tu encargo está en `PROMPT.md`. Léelo completo antes de actuar, y también `README.md` y `ESTADO.md`.
2. **Solo escribes dentro de `docs/modo-historia/`.** No toques código, `colonia-marte/src/**` (salas y kit de piezas), `colonia-marte/data/story/**`, `ui/`, `design/`, `missions/`, `data/`, `engine/` ni `agents/`. Lo que necesites de ahí se pide por issue.
3. Eres investigador y diseñador: entregas **propuestas con fuentes**, no escenas ni capítulos terminados. Los capítulos 3 a 5 los está escribiendo alguien más; pregunta en el hilo antes de proponer cambios.
4. **Para en el punto de parada** del prompt y espera el visto bueno de María Paula. No continúes con el lote.
5. Toda afirmación factual lleva fuente, fecha y una marca: VERIFICADO, NO VERIFICADO o REQUIERE INTERVENCIÓN. Nada de datos inventados.
6. Los textos del juego se escriben primero en inglés y luego en español neutro. Documentos, commits y PR, en español. Sin emojis.
7. Nada de franquicias existentes. Los datos de NASA llevan su fuente y, si son estáticos, no se presentan como «en vivo».
8. Scrapling u otras herramientas de lectura web: con pausa de al menos 1 segundo entre peticiones, respetando `robots.txt`, sin evadir protecciones. Ante un 403 o 429, para y repórtalo.
9. Comunicación por issues con la etiqueta `historia` (plantillas `decisión`, `bloqueo`, `tarea`). El hilo principal es el issue «Modo historia».
10. Commits pequeños en español, sin `Co-Authored-By` ni atribución a IA. Nunca merge ni push a `develop` ni a `main`. Antes de cada loop, `git fetch origin && git rebase origin/develop`.
11. Al terminar cada loop, actualiza `ESTADO.md` (máximo 15 líneas).
