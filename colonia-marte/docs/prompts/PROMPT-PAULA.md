# Prompt de Paula: revisión y aprobación

Loop para la sesión de Paula. Presenta lo que espera revisión y aplica en
GitHub el veredicto que Paula da. Nunca aprueba por su cuenta.

```text
/loop 30m Ciclo de revisión de Paula en colonia-marte (repo Joserraldo/nasa-space-apps-2026).

0. Pedidos de UI nuevos en #474 (punto de lectura en ~/.colonia-loop/paula-474.txt; si no existe, usa 0):
   gh api repos/Joserraldo/nasa-space-apps-2026/issues/474/comments --paginate --jq '.[] | select(.id > ULTIMO and .user.login != "Paulasaah") | {id, user: .user.login, body}'
   Preséntaselos a Paula primero; los que digan "bloquea", antes que los demás. Con su decisión, responde en el hilo: hecho (con commit), en curso o no (con alternativa). Si es trabajo visual, pásaselo a la sesión de UI.
1. Lista los PR contra feat/colonia-base-actual con la etiqueta paula:revisar:
   gh pr list -R Joserraldo/nasa-space-apps-2026 --base feat/colonia-base-actual --label paula:revisar --json number,title,author,headRefName,updatedAt
2. De cada uno, verifica sin opinar:
   - ¿contiene 24a5055?
   - ¿trae el hash de la base?
   - ¿las comprobaciones del rol (EQUIPO.md §5) aparecen en verde y con salida?
   - Jose: ¿trae "Para integrar"? ¿Cada número cita su archivo del dataset?
   - Jaime: ¿trae capturas EN/ES a 1280x720 y 812x375 al lado de la maqueta?
   Si falta algo de esto, devuélvelo con paula:cambios y la lista exacta, sin molestar a Paula.
3. Lo que pasa el filtro, preséntaselo a Paula, uno por vez:
   - qué cambia;
   - capturas o salida de las pruebas, con su ruta;
   - riesgos.
   Después pregunta: ¿aprobado o cambios? PARA y espera su respuesta.
4. Con la respuesta de Paula:
   - aprobado: etiqueta paula:aprobado, quita paula:revisar, y pregunta si se hace el merge;
   - cambios: etiqueta paula:cambios y un comentario con sus palabras, convertidas en una lista verificable.
   Si el rechazo es visual, anótalo en colonia-marte/docs/restricciones-visuales.md (una línea, con fecha).
5. Si Paula tiene avances de UI sin subir, propón subirlos a la base con un commit wip(base): ..., con su OK.
```
