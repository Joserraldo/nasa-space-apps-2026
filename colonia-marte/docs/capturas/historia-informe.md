# Informe de historia · Fase 2 · C3

**Alcance:** continuidad entre C2 y C3 y capítulo «Comida para todos». Pausa de revisión al terminar C3.

## VERIFIED

- **Continuidad:** C3 mantiene el sitio, los módulos de C2 en orden, la decisión de la tormenta y la decisión y el estado de salida de Iris. Las partidas v1 sin esos campos recuperan de las trazas lo que quedó registrado; una victoria ya guardada de C2 vuelve a su tarjeta y permite continuar. Iris da pistas en C3. Las bandejas y la cosecha sobreviven a la recarga; reintentar C3 conserva los datos de C2 y restaura el cultivo inicial.
- **Mecánica:** el reciclador devuelve reservas a cambio de energía; el riego gasta reservas. La luz intensa consume 14 de energía en un turno; la suave consume 7 de energía y 6 de reservas en dos turnos. Las dos rutas guardan una cosecha y dejan una segunda bandeja con brotes. Los controles permiten agotar energía o reservas tras un aviso cancelable, y cada derrota tiene su propia tarjeta y reintento.
- **Texto y audio:** el guion, los botones, los objetivos y las tarjetas tienen claves EN/ES; las frases comprobadas tienen hasta 12 palabras. La ficha enlaza [NASA OSDR, Plant Habitat-04](https://osdr.nasa.gov/osdr/data/osd/meta/772): 137 días y 26 chiles. Las entradas de `archivos.json` apuntan a grabaciones por generar; mientras tanto se recurre a la voz disponible del navegador.
- **Chromium visible, español, `/play` en el puerto 5196:** se abrió desde el menú una victoria de C2 generada con el motor real, se pasó a C3 y se recorrió el capítulo por la interfaz. Se vieron las dos líneas de NASA y su enlace, la pista de la bandeja seca, la cosecha tras elegir luz suave y la tarjeta de victoria tras recargar antes de guardar. El guardado final tenía una cosecha y un segundo brote. Sin errores de página; Three.js avisó de la sustitución de `PCFSoftShadowMap`. Se cerraron el navegador de la prueba y Vite; el puerto quedó libre.

| Directorio | Comando | Resultado |
|---|---|---|
| `colonia-marte/` | `npx tsc --noEmit` | Pasó. |
| `colonia-marte/` | `npx vitest run` | 299 pasaron; la prueba de variantes 3D MB-10 en `mars-vehicles.test.ts` superó el límite de 5 s. Con `npx vitest run --maxWorkers=2`, pasaron las 300 pruebas en 49 archivos. |
| `colonia-marte/` | `npm run build` | Pasó; Vite avisó de un bloque mayor de 500 kB. |
| Raíz | `npm run typecheck` | Pasó. |
| Raíz | `npm test` | Pasaron las 1228 pruebas en 170 archivos. |

## NOT VERIFIED

- Faltan los escenarios definitivos de NW-12 y NW-08. C3 usa un mapa exterior y el taller NW-01 como reemplazos. El mapa nombra el sitio guardado, pero la composición 3D exterior de C3 todavía es fija y no reproduce la colocación individual de los módulos. La bandeja seca avisa con texto; no tiene animación de hojas inclinadas.
- No se escucharon grabaciones nuevas de C3, que aún no existen, ni se verificó la disponibilidad de una voz del sistema en español. Las dos derrotas y la ruta de luz intensa se comprobaron en pruebas automatizadas, y la de luz suave se jugó en Chromium.
- Si una partida antigua no dejó rastro de «aguantar», la migración no puede recuperar esa decisión. El recorrido de navegador partió de una victoria de C2; la intro y C1 no se comprobaron allí.
