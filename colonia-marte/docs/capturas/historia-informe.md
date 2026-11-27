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

## C1/C2 fixes from the QA

### VERIFIED

| # | Caso del informe original | Resultado tras el cambio |
|---|---|---|
| 1 | La tripulación recibía dosis sin que el HUD lo mostrara. | El medidor de dosis acumulada cambia con el valor del motor: segura, cuidado o peligro. Fácil muestra la zona; Media y Difícil también muestran mSv. |
| 2 | C1 Difícil, intento 18: «No alcanza» llevaba a esperar una respuesta a un informe sin enviar. | En el mismo intento quedaban cinco turnos y faltaba aire. Se muestra el motivo y se puede avanzar un turno; la espera de respuesta exige un envío registrado. El motor también distingue el caso en que falta energía. |
| 3 | Comprobar el medidor solo avanzaba la escena. | En la ruta de C2 con escudo real de 39, el medidor indica «bajo» en Fácil y contradice a Iris. La comprobación no cobra turno ni recursos. |
| 4 | Iris empezaba averiada antes de la tormenta. | C1 empieza con Iris como guía; C2 empieza con pistas. La avería ocurre en la tormenta y cambia el rótulo del HUD. |
| 5 | C2 ya mostraba el refugio antes de elegirlo. | La decisión se toma afuera. Si hay invernadero, el botón avisa que se apagará; el registro confirma el costo de 10 de soporte vital. Solo esa elección lleva al refugio. |
| 6 | Sitios y módulos no eran comparables antes de elegir. | Las respuestas muestran los efectos propios de la acción con iconos, distinguiendo el costo inmediato del beneficio posterior. Por ejemplo, aterrizar en la llanura cuesta 3 de energía y 8 de escudo. Las barras quedan visibles durante la decisión. |
| 7 | La derrota solo nombraba la causa. | La tarjeta añade una acción para el próximo intento. En la ruta de C1 que pierde por aire, recomienda instalar primero el reciclador de aire. |
| 8 | Con lectura de botones activada, «Vamos» / «Let's go» no iniciaba la locución. | C1 espera a que la lectura de la respuesta termine antes de cambiar de diálogo; la grabación existente `opciones-02.m4a` se solicita al responder. |
| 9 | Enter aceptaba la respuesta, pero dejaba el foco fuera del flujo. | La siguiente interacción recibe el foco; si la escena termina el capítulo, lo recibe el título de la tarjeta. |
| 10 | Una etiqueta podía confundir los dos eventos de mayo. | El aviso de C1 identifica el registro DONKI del 10 de mayo de 2024 cerca de la Tierra. C2 identifica la medición de Curiosity RAD del 20 de mayo en el cráter Gale. Ambos avisos enlazan la fuente correspondiente. |
| 11 | «Radiación» aparecía sin explicación. | La primera alerta de la intro y la tarjeta de C1 muestran una definición breve. |
| 12 | Soltar el satélite acababa en una confirmación genérica. | Soltarlo revela un mapa esquemático de Jezero con un barrido; «Ver los sitios de aterrizaje» abre la elección entre tres sitios. |

**Chromium visible, puerto 5196:** los 12 casos pasaron en español e inglés en la misma página, a 1360 × 820. Se recorrió C2 desde la liberación del satélite hasta elegir el refugio; para C1 se cargaron puntos de control generados con el motor real. Se comprobó la definición en la tarjeta, la solicitud del audio grabado y el foco tras pulsar Enter, sin errores de página. Three.js mantuvo su aviso de `PCFSoftShadowMap`. Chromium y Vite se cerraron; se comprobó que el puerto quedó libre.

| Directorio | Comando | Resultado |
|---|---|---|
| `colonia-marte/` | `npx tsc --noEmit` | Pasó. |
| `colonia-marte/` | `npx vitest run` | 314 pruebas, 49 archivos. El primer pase detectó un rótulo demasiado largo y un componente que superaba 300 líneas; se corrigieron ambos. |
| `colonia-marte/` | `npm run build` | Pasó; mantiene el aviso de un bloque mayor de 500 kB. |
| Raíz | `npm run typecheck` | Pasó. |
| Raíz | `npm test` | 1233 pruebas, 172 archivos. Incluye tres pruebas nuevas del motor de cultivo y dos de la misión. |

### NOT VERIFIED

- No se repitieron las 76 derrotas del informe original ni todas las combinaciones de idioma, dificultad y semilla. Se comprobó la tarjeta de aire en la interfaz y se reprodujo específicamente el bloqueo de envío del intento 18.
- No se verificaron la calidad acústica de todas las respuestas ni el lector de pantalla. La línea nueva del mapa usa la voz disponible del navegador hasta que se grabe.
- Sigue usándose un medidor del HUD para la dosis. Sustituirlo por `UI-MOLECULE-DOSIMETER` cuando esté disponible; los niveles del juego no son límites médicos.
- No se verificó esta tanda en teléfonos. En pantallas apaisadas de hasta 460 px de alto, el estilo existente oculta el contador del HUD; el aviso previo sigue en el diálogo. Caminar queda fuera del alcance del arreglo.
