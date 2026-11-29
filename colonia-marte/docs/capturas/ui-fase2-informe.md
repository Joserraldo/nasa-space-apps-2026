# Colonia Marte — Intro 2D y portada en `/play`

Rama `feat/ui-fase2`. Esta entrega cubre los pasos 1 y 2 de `ui-fase2-intro2d.md`.

## VERIFIED

- La intro muestra los siete paneles de Codex. En EN y ES, se avanzó por las diez líneas originales y se comprobó el panel, el hablante y la reproducción de la voz grabada. Las dos decisiones de tormenta se probaron, una por idioma, con su respuesta y el cierre de Iris sobre el panel 07. Todas las líneas tienen panel.
- Funcionaron Continuar, el clic en la ilustración y Saltar. Saltar lleva a la decisión obligatoria. Al abrir el primer panel solo se solicitó el panel 02 por anticipado. Chromium seleccionó AVIF; WebP está declarado en `picture` con variantes de 960 y 1600 px.
- Se comprobaron el parallax y Ken Burns en modo normal y el encuadre estático con fundido en movimiento reducido. La portada de idioma y menú usa las dos capas de Codex; no se montó el canvas 3D antes de C1.
- La sala de C1 se preparó durante la intro. Medición local, una vez por idioma, desde Continuar en el cierre hasta el primer cuadro de C1: **584 ms EN / 196 ms ES**. No es una estimación para otros dispositivos.
- Auditoría con `node tools/audit-ui.mjs http://127.0.0.1:5198 docs/capturas/ui-fase2 phase2`: **168 aprobaciones y 6 fallos**. Pasaron las comprobaciones de foco, tamaño de controles y contraste por muestreo (mínimo ≥ 4,5:1). Se usó una sola página visible de Chromium y se cerró el servidor del puerto 5198.
- En `colonia-marte/`: `npx tsc --noEmit` y `npm run build` pasaron (Vite advirtió sobre un chunk mayor de 500 kB). `npx vitest run --maxWorkers=2`: **303/303**; con el número de workers por defecto hubo tres timeouts en pruebas 3D. En la raíz: `npm run typecheck` y `npm test` (**1228/1228**) pasaron.

### Capturas

Tamaños de ventana emulados en Chromium, con movimiento reducido:

| Tamaño | Idioma | Selección | Menú | Intro (Iris) | Decisión |
| --- | --- | --- | --- | --- | --- |
| 1280×800 | EN | [Selección](ui-fase2/en-1280x800-idioma.png) | [Menú](ui-fase2/en-1280x800-menu.png) | [Intro](ui-fase2/en-1280x800-intro.png) | [Decisión](ui-fase2/en-1280x800-decision.png) |
| 1280×800 | ES | [Selección](ui-fase2/es-1280x800-idioma.png) | [Menú](ui-fase2/es-1280x800-menu.png) | [Intro](ui-fase2/es-1280x800-intro.png) | [Decisión](ui-fase2/es-1280x800-decision.png) |
| 1024×768 | EN | [Selección](ui-fase2/en-1024x768-idioma.png) | [Menú](ui-fase2/en-1024x768-menu.png) | [Intro](ui-fase2/en-1024x768-intro.png) | [Decisión](ui-fase2/en-1024x768-decision.png) |
| 1024×768 | ES | [Selección](ui-fase2/es-1024x768-idioma.png) | [Menú](ui-fase2/es-1024x768-menu.png) | [Intro](ui-fase2/es-1024x768-intro.png) | [Decisión](ui-fase2/es-1024x768-decision.png) |
| 375×812 | EN | [Selección](ui-fase2/en-375x812-idioma.png) | [Menú](ui-fase2/en-375x812-menu.png) | [Intro](ui-fase2/en-375x812-intro.png) | [Decisión](ui-fase2/en-375x812-decision.png) |
| 375×812 | ES | [Selección](ui-fase2/es-375x812-idioma.png) | [Menú](ui-fase2/es-375x812-menu.png) | [Intro](ui-fase2/es-375x812-intro.png) | [Decisión](ui-fase2/es-375x812-decision.png) |

## NOT VERIFIED

- **Auditoría al 100 %.** Los seis fallos corresponden a 1 px de diferencia entre `scrollHeight` y `clientHeight` en el título de la pantalla de idioma. No se aprecia recorte del texto en las capturas. La siguiente comprobación útil es medir la caja real del texto respecto al límite de recorte.
- En 1024×768, el título y la segunda opción de idioma se superponen a parte de la ilustración bajo el degradado. El contraste muestreado pasó; queda pendiente la aprobación de la composición visual.
- Lectores de pantalla y resultados `incomplete` de axe, iPad/celulares físicos, Safari, descarga efectiva del respaldo WebP y reproducción íntegra sin intervención. Los tiempos de las líneas sí se comprobaron en las pruebas unitarias.
