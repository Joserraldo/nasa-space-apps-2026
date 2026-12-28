# UI v2 «Solar Shield»: qué se implementó en el juego

Fecha: 2026-11-29. Diseño aprobado por María Paula. Las maquetas están en `docs/diseno-ui-v2/` del repo visual (galería: `index.html`). La ronda anterior quedó respaldada en la rama local `respaldo/ui-ronda1-2026-11-28`.

## Piezas reemplazadas

| Pieza | Archivos | Qué cambió |
| --- | --- | --- |
| HUD | `src/ui/organisms/hud-round-one.css`, `game-hud.ts`, `src/game/adaptador.ts` | Instrumentos de línea en un solo celeste, con sello del capítulo (parche, «Misión N» y área), franja de misión con muesca y pasos en puntos (el actual en mostaza), lugar en cursiva, vitales con nombre y segmentos inclinados, marcador mostaza con tallo y onda, Iris en holograma, tecla M bajo el botón del mapa (oculta en pantallas táctiles) |
| Diálogo | `hud-round-one.css` | Sin caja: franja oscura, personaje en holograma de su color, «/NOMBRE» grande, texto de 24 px, avance en segmentos, botón «Seguir» de anillo |
| Decidir | `hud-round-one.css` | Pregunta con retrato redondo; opciones como tarjetas impresas en papel crema con tres franjas |
| Mapa | `src/ui/organisms/game-map.ts`, `hud-round-one.css` | Foto de NASA entintada en un disco (Marte en C1, Jezero desde C2), nodos con ruta mostaza, «TÚ», «/MAPA» con parche, nombre del lugar impreso grande, panel con imagen y misión |
| Título e idioma | `src/ui/organisms/ui-v2-menus.css`, `language-screen.ts`, `strings.extra.ts` | Fondo del amanecer, logo Solar Shield, píldoras grandes y tarjeta del capítulo guardado. El nombre pasa a «SOLAR SHIELD» |
| Pausa y ajustes | `ui-v2-menus.css` | Una hoja de papel con franjas, «/» en el título, píldoras («Seguir» como principal), resumen de la misión en tarjeta azul noche. El desenfoque sigue solo en la pausa |
| Carga | `src/game/carga.ts`, `src/game/juego.css`, `main.ts` | Presentación de etapa: 14 escenas impresas de Codex (de 1 a 4 por capítulo, 1,7 MB) que rotan cada 5 s, píldora mostaza «Misión N», nombre del lugar enorme, segmentos y un dato de `ui/content/mars-facts.ts` que también rota |
| Tarjetas de capítulo | `main.ts`, `juego.css` | Inicio con póster; éxito con parche que cae sobre rayos impresos; todo en papel |
| Avisos | `src/game/avisos.ts`, `juego.css`, `main.ts`, `data/story/i18n` | «¡Bien hecho!» al cumplir un objetivo (sonido `confirmar`) y alerta mostaza cuando un vital baja al nivel bajo. Claves nuevas: `juego.aviso.bien` y `juego.aviso.bajo` |

## Optimización

- **Imágenes**:
  - 26 WebP en `public/ui/v2/`, 1,16 MB en total y ninguna de más de 300 KB. Se generan con `tools/build-ui-v2-assets.py`.
  - Los PNG originales de Codex, de varios MB, no entran al juego.
- **Retratos**: pasan de PNG (de 37 a 56 KB) a WebP (de 10 a 14 KB).
- **Build de producción**: 20 MB en total (tope 25 MB).
- **Fuente**: solo Unbounded 900 latin (`@fontsource/unbounded` 5.3.0, OFL).
- **Animaciones**:
  - solo se animan `transform`, `opacity` y `clip-path`;
  - el brillo es un `drop-shadow` fijo, nunca animado;
  - como máximo hay dos animaciones infinitas a la vez (la onda del marcador y el vital bajo);
  - con movimiento reducido solo quedan fundidos.
- **Carga de imágenes**: `decoding="async"` en todas y `loading="lazy"` en las del mapa.

## Verificación

- `npx tsc --noEmit` sin errores.
- `npx vitest run`: 351 de 352. La que falla es `mars-exterior-pilot` («decal stickers»), por el trabajo en curso de otro agente en `src/materials/decal-stickers.ts` posterior al respaldo, no por la UI.
- Capturas en el juego real, en 1280×720 y 812×375 (`docs/capturas/ui-v2/`): `npx playwright test v2-capturas v2-menus`. Para que no las interrumpan las ediciones de otros agentes en la misma copia, usar el servidor `npx vite --config tools/vite.capturas.config.ts` (puerto 5193) con `PLAYWRIGHT_BASE_URL=http://127.0.0.1:5193`.

## Pendiente

- Probar en iPad y en un celular reales (requiere a María Paula).
- El perfil del explorador y el acceso (invitado o cuenta) siguen como maquetas. El juego nuevo no tiene cuentas: hay que traer `Acceso.tsx` y `cuentas.ts` de `develop` o decidir que solo haya invitado.
- Calcomanías y monitores en las salas 3D: las piezas están recortadas en el repo visual, pero las salas son de Santiago y de Antigravity.
- Parches del C1 y del final: esperan una versión aprobada.
- La alerta de recurso bajo dice qué pasa, pero no qué hacer: el consejo depende de la historia (José).
