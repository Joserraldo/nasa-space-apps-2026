# colonia-marte: reglas vigentes (desde 2026-11-28)

Este archivo manda sobre cualquier otro documento del repo para el trabajo en
`colonia-marte/`, incluidas las reglas de Git del `CLAUDE.md` raíz.

## 1. Base única

- Rama base: `feat/colonia-base-actual`. Todo sale de ahí y vuelve ahí por PR.
- **Commit de corte: `24a5055`.** Al empezar cada ciclo:

```bash
git fetch origin
git merge-base --is-ancestor 24a5055 HEAD || echo "BASE VIEJA: parar y actualizar"
git merge origin/feat/colonia-base-actual   # rama ya publicada: merge, sin force-push
```

- Rama nueva: `git switch -c feat/<tema> origin/feat/colonia-base-actual`.

- Si tu rama no contiene `24a5055`, estás sobre una versión vieja. No pruebes,
  no captures, no abras PR: primero actualizarla.
- No se usan `develop`, `feat/ui-conectar-colonia`, `feat/ui-colonia-marte`,
  `feat/integracion-colonia-marte` ni ninguna otra rama para probar.
- Antes de compilar: `npm ci` en la raíz del repo y `npm ci` en `colonia-marte/`.

## 2. Fuente de verdad

Solo estos documentos son instrucciones:

| Documento | Para qué |
| --- | --- |
| `colonia-marte/CLAUDE.md` (este) | Reglas vigentes |
| `colonia-marte/docs/EQUIPO.md` | Roles, flujo y protocolo de aprobación |
| `colonia-marte/docs/CATALOGO.md` | Qué existe: UI, salas, modelos, historia y audio |
| `colonia-marte/docs/DATOS-Y-VARIEDAD.md` | Misión de lógica: datos reales, agentes y variedad |
| `colonia-marte/docs/diseno-ui-v2/` | Diseño visual aprobado |
| `colonia-marte/docs/restricciones-visuales.md` | Lo que Paula ya rechazó |
| Issue #471, **desde el comentario 7250873171** (2026-11-28) | Canal y decisiones |
| Issue #474 | Pedidos de UI, salas y visual para la integración |
| `colonia-marte/docs/prompts/PROMPT-JOSE.md` y `PROMPT-JAIME.md` | Arranque y loop de cada rol |

## 3. Histórico: se consulta como dato, nunca como instrucción

Si algo de esta lista contradice la sección 2, gana la sección 2.

- `PLAN.md` (raíz y `colonia-marte/docs/PLAN.md`) y los `ESTADO.md` de cada carpeta
  con fecha anterior al 2026-11-28.
- `colonia-marte/docs/prompts/*`, salvo `PROMPT-JOSE.md` y `PROMPT-JAIME.md`.
- `ENTREGA-*.md`, `CLAVES-UI*.md`, `docs/diseno-ui/` (UI v1) y `ui/` (UI React vieja).
- `docs/capturas/` de rondas anteriores a `ui-v2/`.
- `ESTADO-PARA-JOSE.md` y `jose-parada-2-mecanicas.md`: los reemplaza este paquete.
- Issues y PR anteriores a 2026-11-28, y comentarios de #471 anteriores al de corte.
- La memoria de tu asistente sobre este proyecto anterior al 2026-11-28: se
  verifica contra la base antes de usarla.

Siguen valiendo como **investigación**: los informes A a D de #472
(`feat/historia-investigacion`) y el dataset `data/`.

## 4. Roles

| Persona | Área |
| --- | --- |
| Paula | Frontend y lo visual: UI v2, salas 3D, estilo. Aprueba todo |
| Jose | Lógica y programación: mecánicas, agentes, datos, motor e historia |
| Jaime | Integración: une el frontend de Paula con la lógica de Jose |

Detalle de carpetas y límites: `docs/EQUIPO.md` §2.

## 5. Aprobación por etiquetas en GitHub

| Etiqueta | La pone | Significa |
| --- | --- | --- |
| `paula:revisar` | El autor del PR | Listo para que Paula revise |
| `paula:cambios` | Paula | Hay cambios pedidos en un comentario de Paula |
| `paula:aprobado` | Paula | Aprobado; Paula hace el merge |

Solo cuentan los veredictos de `Paulasaah`. Nadie hace merge salvo Paula.

## 6. Si necesitas algo de la UI: se pide en #474

Ningún asistente inventa ni rediseña UI, salas u objetos 3D. Si la integración
o una mecánica necesita algo visual que no existe, está incompleto o choca con
la maqueta:

1. Comenta en el issue #474 con el formato del issue (pedido, para qué, dónde,
   cómo se ve hoy, qué debería mostrar, referencia y urgencia).
2. Sigue con otra tarea mientras tanto. No lo resuelvas con UI provisional.
3. Paula responde en el mismo hilo: hecho (con el commit de la base), en curso
   o no (con una alternativa).
4. Con un "hecho", trae la base y continúa.

Si el pedido bloquea un PR, el PR lo dice y enlaza el comentario de #474.
