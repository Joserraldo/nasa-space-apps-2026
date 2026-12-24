# Lenguaje visual v2: «Holograma de misión»

> **EN REVISIÓN (2026-11-28).** Esta versión leyó Star Wars como neón holográfico, y eso no es correcto. Lo que hace Star Wars:
> - **menús y mapa**: póster impreso retro de los años 70, con papel crema, grano, franjas de color, fotos en duotono y órbitas en línea discontinua;
> - **HUD**: instrumentos de línea fina de un solo color, con brillo leve.
>
> Ver `restricciones-visuales.md` (2026-11-28) y `PROMPTS-CODEX.md` §A0. Este documento se reescribe cuando María Paula apruebe la lectura corregida.

Fecha: 2026-11-28. Propuesta para la aprobación de María Paula. Referencias aprobadas: **Star Wars: Galactic Racer**, **Ratchet & Clank** y **Astro Bot** (ver `docs/estudio-referencias-ui.md`). Primera pieza: `estilo/index.html` (lámina con HUD, comunicación, decidir, mapa, pausa y confirmar sobre escenas reales).

## 1. Idea

El niño no mira una pantalla con cajas: **opera una consola de misión**. La interfaz se siente como instrumentos de luz montados sobre el mundo:

- líneas finas y lecturas grandes, de Star Wars;
- hologramas con objetivos, de Ratchet;
- botones grandes que dan ganas de tocar, de Astro Bot.

Todo con nuestra paleta de 5 azules y legible para 7 a 10 años.

## 2. Pilares

1. **Instrumento, no caja.** El HUD usa líneas, segmentos y marcas; los paneles rellenos se reservan para lo que hay que leer (comunicación, mapa, pausa).
2. **La luz significa algo.** El brillo fuerte solo en lo **nuevo, lo activo o lo que hay que tocar ahora**. Lo permanente brilla poco. Si todo brilla, nada destaca.
3. **Grande y tocable.** Botones principales en píldora de 56 px o más, con contorno luminoso (Astro Bot). Nada importante por debajo de 44 px.
4. **Un motivo propio**: el **anillo de Iris** (círculo con marcas) repetido en el botón de mapa, el marcador del mundo, el «Tú» del mapa y la carga. Une todo sin decorar de más.
5. **Profundidad**: tres planos (mundo, instrumentos, hologramas), con sombra bajo los paneles, filo de luz arriba y una textura de líneas muy sutil.
6. **Las reglas aprobadas siguen**: 4 piezas fijas, el HUD no se atenúa, sin porcentajes, 20 px en celular, sin barras de desplazamiento ni botones muertos, y el ámbar solo para alertas y Tess.

## 3. Color

| Token | Hex | Uso | Contraste sobre Noche |
| --- | --- | --- | --- |
| Noche | `#141c33` | Fondo de paneles, texto sobre claro | — |
| Casco | `#2f456f` | Rellenos y botones secundarios | — |
| Acero | `#5474ac` | Bordes en reposo, segmentos apagados | 3,59:1 (solo líneas o texto de 18 px en negrita) |
| Bruma | `#8db0d0` | Texto secundario | 7,44:1 |
| Nube | `#eef4fa` | Texto principal, etiquetas claras | 15,24:1 |
| **Holo** (propuesto) | `#7fe3ff` | Luz: contornos activos, segmentos llenos, rótulos | 11,53:1 |
| **Holo 2** (propuesto) | `#4cc4ff` | Rellenos luminosos, acento de Control de Misión | 8,56:1 |
| Ámbar (pendiente de OK) | `#f2b544` | Solo alerta y Tess | 9,22:1 |

Los colores de acento de Nia, Vera y Teo **siguen sin decidir**.

## 4. Tipografía (fuentes ya instaladas, licencia OFL)

| Uso | Fuente | Tamaño PC / celular |
| --- | --- | --- |
| Títulos grandes (pausa, resultado, carga) | Exo 2 900 itálica, mayúsculas | 38 a 64 px |
| Nombres, cabeceras de panel, «/ MAPA» | Chakra Petch 700 itálica, mayúsculas | 22 a 28 px |
| Títulos de misión y botones | Exo 2 800 | 24 px / 20 px |
| Texto de lectura | Exo 2 700 | 20 a 23 px / 20 px |
| Rótulos pequeños | Chakra Petch 700, espaciado de 0,22 em | 13 a 14 px (mínimo) |

## 5. Superficies

| Nivel | Qué es | Cómo se dibuja |
| --- | --- | --- |
| Instrumento | Misión, vitales, botones redondos, marcador | Contorno de 1,5 a 2 px y vidrio oscuro translúcido; luz baja en reposo y luz alta solo al activarse |
| Panel | Comunicación, decidir, confirmar, resumen | Marco de chaflán con doble trazo, filo de luz arriba, sombra debajo, líneas de escaneo al 6 % |
| Holograma | Mapa, consola del tutorial | Rejilla de 32 px, resplandor central, barrido de escaneo lento y formas luminosas |

## 6. Piezas

- **Misión**: la cabecera es una franja con rótulo («MISIÓN 2 · JEZERO»), un título de 24 px y 5 segmentos inclinados (hechos, actual parpadeando y pendientes). Objetivo para v2.1: cambiar la caja por líneas y corchetes de Star Wars.
- **Vitales**: anillo con ícono y 5 segmentos inclinados luminosos. Con nivel bajo, ícono y segmentos en ámbar con un pulso lento.
- **Botones de mapa y pausa**: anillo de 66 px con doble aro, el motivo de Iris.
- **Marcador del mundo**: etiqueta blanca con contorno holo, tallo de luz y onda en el suelo.
- **Pista de Iris**: píldora con su retrato y una respiración lenta.
- **Comunicación**:
  - retrato limpio en marco de chaflán, del color del hablante;
  - **onda de voz** mientras habla;
  - nombre en Chakra Petch itálica, del color del hablante, junto a su rol;
  - el audio en un aro aparte, junto al nombre, nunca sobre la cara;
  - una o dos líneas de 23 px y el sello de datos de NASA;
  - botón de seguir de 72 px.
- **Decidir**: la pregunta en un panel con el retrato de quien pregunta, y 2 o 3 píldoras grandes con disco de ícono, título y una línea. La elegida se ilumina y sube 3 px.
- **Mapa** (ver §8): cabecera tipo franja holo, leyenda de 4 elementos, holograma central y la columna de objetivos con marcas de hecho, actual y pendiente.
- **Pausa**: título en píldora, 3 píldoras grandes («Seguir» como principal) y el resumen de la misión. Es el único lugar con desenfoque.
- **Confirmar**: título con «/», una frase y dos botones. La opción segura es la principal.
- **Pendientes del lote**: ajustes, carga («SCRAP SPIRAL» de Star Wars: nombre del lugar enorme sobre la escena), resultado y fracaso (una palabra grande), tarjetas de capítulo (carrusel de Star Wars con ilustración), avisos breves, intro y llegada.

## 7. Movimiento

Tokens aprobados: entrada de 240 ms, salida de 160 ms, `cubic-bezier(0.23, 1, 0.32, 1)` y presión `scale(0.97)`. Solo `transform`, `opacity` y `clip-path` en entradas.

| Firma | Qué hace | Dónde |
| --- | --- | --- |
| **Arranque holográfico** | El panel aparece de arriba abajo con `clip-path`, más una línea de luz | Al abrir comunicación, mapa y pausa (una vez) |
| Segmento que se llena | Barrido de izquierda a derecha con un destello | Paso de misión cumplido; vital que sube |
| Onda de voz | Barras que suben y bajan | Mientras habla un personaje |
| Ruta que avanza | Trazo discontinuo en movimiento | Mapa |
| Pulso del «Tú» y del marcador | Onda que crece y se apaga | Mapa y mundo (máximo 2 infinitas a la vez) |
| Respiración | Brillo que sube y baja | Pista de Iris |

Con movimiento reducido: solo fundidos y nada infinito. El mapa abierto con la tecla M no se anima.

## 8. El mapa, bien hecho

Un mapa «correcto» tiene que coincidir con el mundo. Se construye en tres capas:

1. **Base ilustrada** (Codex): un plano holográfico de la colonia y otro regional de Jezero, sin texto. Para la colonia se usa como referencia una captura cenital de nuestra propia escena 3D, para que la base respete la distribución real.
2. **Geometría real** (código): las salas, los módulos y las rutas salen de las posiciones de `data/layouts/colonies/*.json` y de las salas registradas. Nada se dibuja a ojo.
3. **Capa interactiva** (SVG y HTML): el «Tú», el objetivo, la ruta animada, las etiquetas legibles (texto real con i18n, nunca dentro de la imagen) y la columna de objetivos.

## 9. Qué hace el código y qué hace Codex

| Código (CSS, SVG, Three.js) | Codex (imágenes, prompts en `PROMPTS-CODEX.md`) |
| --- | --- |
| Marcos, instrumentos, botones, íconos, brillo, rejilla, escaneo y todas las animaciones | Base ilustrada del mapa de la colonia y del mapa de Jezero |
| Capa interactiva del mapa con las posiciones reales | Ilustraciones de las tarjetas de capítulo (carrusel) |
| Textos (siempre con i18n) | Fondos de carga por lugar y la portada |
| Retratos ya existentes, recortados en marcos | Estudio de dirección de arte para ajustar la paleta, si hace falta |

## 10. Rendimiento

- **El brillo cuesta**: `box-shadow` y `filter` en muchos elementos animados afectan los fotogramas. El brillo fuerte va solo en 2 o 3 piezas activas, y nunca se animan sombras: se anima la `opacity` de una capa de brillo.
- **Desenfoque solo en la pausa.**
- **Imágenes de Codex** en WebP o AVIF: 300 KB o menos cada una, con versiones de 960 y 1600 px, dentro del presupuesto de 25 MB.
- **Se mide antes de aceptar**: costo de fotogramas con la escena real, en PC y en celular.

## 11. Celular (812×375 y 667×375)

- Mismos componentes y más compactos: anillos de 52 px y comunicación del ancho disponible entre los vitales y el borde.
- Texto de 20 px; el mapa a pantalla casi completa, con la leyenda plegada en íconos.
- Se valida con el barrido de tamaños existente: cero fallos desde 667×375.

## 12. Decisiones abiertas para María Paula

1. Los acentos **Holo** `#7fe3ff` y **Holo 2** `#4cc4ff` (amplían la paleta de 5 azules).
2. El ámbar `#f2b544` (sigue pendiente).
3. Los colores de Nia, Vera y Teo.
4. Si la misión pasa de caja a líneas y corchetes (v2.1).
