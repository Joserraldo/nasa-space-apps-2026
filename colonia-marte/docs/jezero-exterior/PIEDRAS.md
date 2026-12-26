# Piedras de Jezero

![Antes y ahora](piedras-antes-y-ahora.jpg)

Referencia: [selfie de Perseverance, PIA24542](https://science.nasa.gov/photojournal/perseverances-selfie-with-ingenuity/). Las formas se hicieron con la guía escrita; falta ponerlas al lado de la foto y ajustar.

## Qué hace
- **Ocho formas** (`src/scenes/jezero/piedras.ts`): losa, redondeada, partida, bloque, vesiculada, ventifacto, cuña y capas. Cada una es una bola cortada por planos con semilla, con aristas gastadas y ruido fino encima.
- **Familias** (`rocas()` en `terreno.ts`): un bloque, lo que se le partió y su grava (más a sotavento). Aparte hay piedras sueltas. Las chinas (`chinas.ts`) usan las mismas formas.
- **Enterradas** entre 34 y 45 %, con arena contra la base (menos de 33°, cola a sotavento) y sombra en el contacto.
- **Cinco tonos**, con polvo claro arriba, bordes gastados, huecos oscuros y relieve fino.

## Decisiones
- El viento sopla como el de las ondas de arena; los ventifactos miran contra él.
- No hay piedras sueltas en pendientes que no las sostendrían (más de 33° las grandes) ni arena amontonada donde el suelo está inclinado.
- Entre dos piedras que chocan hay sitio para pasar, así la niña no queda atrapada.
- La niña y Iris caminan sobre lo dibujado: `Pedregal.encima` (piedras chicas y arena) y `Chinas.sobre`.

## Medidas (1280 × 720, `renderer.info` de un cuadro completo)
| Vista | Triángulos antes / ahora | Dibujos antes / ahora |
|---|---|---|
| Piedras (12, 6) | 1,70 M / 2,07 M | 123 / 171 |
| Pared (5.5, 40) | 1,66 M / 2,13 M | 122 / 165 |
| Inicio | 1,98 M / 2,30 M | 165 / 217 |
| Llanura | 1,68 M / 1,90 M | 123 / 164 |

1613 piedras de `rocas()`, 329 chocan, 78 miden más de 40 cm de radio. Armarlas tarda unos 0,2 s al cargar (equipo de desarrollo). **No se midieron milisegundos por cuadro.**

## Cómo verlo
`spikes/mundos/index.html?mundo=jezero`, caminar hacia la pared sur o el borde de la llanura. Con `&paso`: `jezero.poner(12, 6, 3.77)` y `jezero.poner(5.5, 40, Math.PI)`.

## Provisorio
- Los montones de arena se ven más claros que el suelo de alrededor y algo redondos.
- Las capas y las estrías del ventifacto se reconocen poco desde la cámara del juego.
- La arena junto a las losas de la llanura se cruza con ellas.
- La altura para caminar ignora la inclinación de cada piedra chica (error de pocos centímetros).
