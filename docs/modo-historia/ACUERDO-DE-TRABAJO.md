# Acuerdo de trabajo: modo historia e integración

**Propuesta de María Paula del 2026-11-28.** José y Santiago la confirman o la corrigen en el issue #471. Los roles base del equipo están en `docs/COMO-TRABAJAMOS.md`; esto solo reparte **este** trabajo.

## 1. Quién hace qué

| Parte | Responsable | Qué entrega | Quién aprueba |
| --- | --- | --- | --- |
| Interfaz del juego (HUD, diálogo, respuestas, mapa, pausa, ajustes, carga) y sus reglas visuales y de movimiento | María Paula (con OpenCode) | Pantallas y tokens de color, tipo y movimiento | María Paula |
| Salas y objetos 3D (lo visual) | María Paula (con Carbon / Antigravity) | Layouts de salas y piezas del kit | María Paula |
| Investigación, público, perfiles y análisis de aprendizaje | **José** (con su Claude) | E1 a E4 del `PROMPT.md` | María Paula |
| **Reescritura del modo historia**: biblia, campaña, misiones secundarias, cinemáticas | **José** | E5 a E8 y `historia/CAMBIOS.md` | María Paula (historia); Camilo y Santiago (diseño); Daniel (hechos de NASA) |
| Interacciones, inventario de objetos y salas | **José** | E9 a E11 | María Paula |
| **Reglas de integración y guía de micro-interacciones** | **José** | E12 y E13 | María Paula y Santiago |
| Integración en el juego: conectar salas aprobadas, interacciones, interfaz y guion con el motor | Santiago (con Jaime para el motor) | Código en su rama, siguiendo E12 | María Paula (lo visual) y Santiago (lo técnico) |
| Revisión de cada entrega | María Paula y su Claude | `revisiones/`, con la plantilla `REVISION.md` | — |
| Fusión a `develop` | Una persona, cuando María Paula y Santiago lo decidan | — | — |

**La libertad de José** (detalle en `PROMPT.md` §1):
- **Puede reescribir** la historia, las escenas, las interacciones, las misiones secundarias y las cinemáticas, con referencias y registrando cada cambio en `historia/CAMBIOS.md`.
- **Propone por issue `decisión`** lo que toca la premisa, la estructura de la campaña, los nombres, los recursos, el stack, la interfaz o el arte nuevo.
- **No toca** código, salas ni interfaz.

## 2. La cadena (una sola fuente de verdad por eslabón)

```
Público y aprendizaje -> Historia -> Interacción -> Objeto y sala -> Interfaz -> Integración -> Revisión -> develop
      (José)             (José)      (José)       (inventario José;  (María     (Santiago)   (María Paula
                                                   construye M.P.)    Paula)                   y Claude)
```

**Nada pasa al siguiente eslabón si el anterior no está aprobado.** No se integra una interacción sin su fila aprobada en E9, ni una sala sin aprobación visual.

## 3. Reglas mínimas (rigen hasta que se apruebe E12)

1. **Un id por cosa, para siempre.** Salas `NW-xx`; objetos con el id de `INVENTARIO.md` (`ST-`, `MV-`, `MI-`, `CH-`...). No se renombra un id existente. Los ids de interacciones, escenas y misiones secundarias los fija E12.
2. **Textos:** inglés primero y español neutro después; todo por i18n; 12 palabras o menos por línea; todo texto con voz.
3. **Interfaz que no se cambia sin issue `decisión`:**
   - como máximo 4 piezas fijas (misión, mapa, pausa, vitales);
   - el HUD nunca se atenúa ni se oculta;
   - sin porcentajes (ícono, forma y color);
   - 20 px de texto en celular para misión, nombre, mensaje y botones;
   - objetivos táctiles de 44 px o más (56 en acciones principales);
   - paleta de 5 azules (`#141c33`, `#2f456f`, `#5474ac`, `#8db0d0`, `#eef4fa`);
   - sin barras de desplazamiento ni botones muertos.
4. **Movimiento que no se cambia sin issue `decisión`:**
   - entrada de 240 ms y salida de 160 ms con `cubic-bezier(0.23, 1, 0.32, 1)`;
   - presión `scale(0.97)`;
   - solo `transform` y `opacity`;
   - como máximo 2 animaciones infinitas a la vez;
   - el mapa abierto con la tecla M no se anima;
   - con movimiento reducido, solo fundidos.

   Detalle en `contexto/vida-y-primera-experiencia.md`.
5. **Rendimiento:** 40 draw calls por sala y 50 por zona; 150 por fotograma (máximo 300); descarga inicial de 25 MB (máximo 40); sin video. Detalle en `PANORAMA.md` §5.
6. **Datos de NASA:** con fuente citada; si son estáticos, no se presentan como «en vivo».
7. **Aprobación visual:** nada visible se integra sin el OK de María Paula. Sus aprobaciones y rechazos viven en `restricciones-visuales.md`, que solo ella edita.
8. **Pruebas mínimas antes de integrar:** Playwright y axe sin violaciones, en horizontal a 1280×720, 1024×768, 812×375 y 667×375 (piso de soporte propuesto), en inglés y español, con teclado y con movimiento reducido.
9. **Ramas:** hoy no se modifica `develop`. El trabajo de José va por PR hacia `docs/modo-historia-investigacion`.

## 4. Canal

- **Hilo único:** issue #471. Avisos, entregas y dudas van como comentarios.
- **Decisiones:** plantilla `decisión`, título `[D<n>] ...`. Al decidir se crea `docs/decisiones/D<n>-<tema>.md`.
- **Bloqueos:** plantilla `bloqueo`, con `bloquea:<rol>`.
- **Encargos:** plantilla `tarea`, con `rol:<rol>`.
- **Etiqueta:** todo lleva `historia`, así se lista con `gh issue list --label historia`.
- **Ritmo:**
  - José actualiza `ESTADO.md` en cada loop.
  - María Paula deja cada revisión en `revisiones/`.
  - Santiago anuncia cada integración en el #471 con su commit.
