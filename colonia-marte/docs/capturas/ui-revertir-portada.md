# Colonia Marte — Menú de fase 1 y pantalla de idioma

Capturas de `/play` en Chromium. La columna de fase 1 enlaza a la captura aprobada; para 1024×768 se usa la referencia de escritorio.

| Tamaño | Idioma | Referencia fase 1 | Selección de idioma | Menú |
| --- | --- | --- | --- | --- |
| 1280×800 | EN | [Escritorio](idioma-menu.png) | [Idioma](ui-revertir-portada/en-1280x800-idioma.png) | [Menú](ui-revertir-portada/en-1280x800-menu.png) |
| 1280×800 | ES | [Escritorio](idioma-menu.png) | [Idioma](ui-revertir-portada/es-1280x800-idioma.png) | [Menú](ui-revertir-portada/es-1280x800-menu.png) |
| 1024×768 | EN | [Escritorio](idioma-menu.png) | [Idioma](ui-revertir-portada/en-1024x768-idioma.png) | [Menú](ui-revertir-portada/en-1024x768-menu.png) |
| 1024×768 | ES | [Escritorio](idioma-menu.png) | [Idioma](ui-revertir-portada/es-1024x768-idioma.png) | [Menú](ui-revertir-portada/es-1024x768-menu.png) |
| 375×812 | EN | [Móvil](idioma-menu-movil.png) | [Idioma](ui-revertir-portada/en-375x812-idioma.png) | [Menú](ui-revertir-portada/en-375x812-menu.png) |
| 375×812 | ES | [Móvil](idioma-menu-movil.png) | [Idioma](ui-revertir-portada/es-375x812-idioma.png) | [Menú](ui-revertir-portada/es-375x812-menu.png) |

## Comparación

| Menú aprobado — fase 1 | Menú restaurado | Selección de idioma |
| --- | --- | --- |
| ![Escritorio fase 1](idioma-menu.png) | ![Escritorio, menú restaurado](ui-revertir-portada/en-1280x800-menu.png) | ![Escritorio, selector de idioma](ui-revertir-portada/en-1280x800-idioma.png) |
| ![Móvil fase 1](idioma-menu-movil.png) | ![Móvil, menú restaurado](ui-revertir-portada/en-375x812-menu.png) | ![Móvil, selector de idioma](ui-revertir-portada/en-375x812-idioma.png) |

## Verificado

- En las seis combinaciones: panel diagonal claro, fondo oscuro sin portada ni escena 3D, foco visible, objetivos táctiles y ausencia de recortes. Contraste mínimo medido: 17,94:1 en idioma y 12,79:1 en menú.
- El control EN | ES cambia el idioma y conserva el foco. Chromium comprobó la entrada escalonada, la presión al pulsar, la salida más corta y el fundido de 300 ms con desenfoque de 2 px en la intro. Con movimiento reducido, solo hay fundidos breves.
- Se recorrieron ambas decisiones de la intro, con las voces grabadas y el primer cuadro de C1. La auditoría `node tools/audit-ui.mjs http://127.0.0.1:5198 docs/capturas/ui-revertir-portada phase2` terminó con **174 comprobaciones aprobadas y 0 fallidas**.

## Pendiente

- Visto bueno visual de María Paula. Las tres medidas corresponden a vistas de Chromium; no se probaron dispositivos físicos. Axe dejó un resultado por pantalla para revisión manual.
