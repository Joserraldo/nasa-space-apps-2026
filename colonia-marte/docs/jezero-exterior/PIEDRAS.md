# Piedras de Jezero

![Antes y ahora](piedras-antes-y-ahora.jpg)

Referencia: [selfie de Perseverance, PIA24542](https://science.nasa.gov/photojournal/perseverances-selfie-with-ingenuity/). Comparada lado a lado: allá las losas claras van a ras del suelo, con caras lisas, pocas grietas, grava oscura chica alrededor y sin montículos de arena. Se siguió eso en caras y arena. El color del suelo y la luz rasante del juego son distintos a la foto.

## Qué hace
- **Ocho formas** (`src/scenes/jezero/piedras.ts`): losa, redondeada, partida, bloque, vesiculada, ventifacto, cuña y capas. Caras de pocos planos con aristas, grietas y escalones; rugosidad solo en parches.
- **Familias** (`rocas()` en `terreno.ts`): un bloque, lo que se le partió y su grava. Lejos de los caminos, hitos de 0,6 a 1,05 m de radio. Pocas sueltas.
- **Enterradas** entre 28 y 45 %. La arena usa la misma pintura del suelo, sube como mucho 15 % del alto visible, es corta a barlovento, con cola a sotavento y contorno irregular.
- **De lejos** las chicas toman el tono y la luz del suelo.

## Decisiones
- El viento sopla como el de las ondas de arena; los ventifactos miran contra él.
- No hay montículos sobre las losas de la llanura.
- No hay piedras sueltas en pendientes que no las sostendrían (más de 33° las grandes) ni arena amontonada donde el suelo está inclinado.
- Entre dos piedras que chocan hay sitio para pasar, así la niña no queda atrapada.
- La niña y Iris caminan sobre lo dibujado: `Pedregal.encima` (piedras chicas y arena) y `Chinas.sobre`.

## Medidas (1280 × 720, `renderer.info` de un cuadro completo)
| Vista | Triángulos antes / ahora | Dibujos antes / ahora |
|---|---|---|
| Piedras (12, 6) | 1,70 M / 1,47 M | 123 / 96 |
| Pared (5.5, 40) | 1,66 M / 1,49 M | 122 / 92 |
| Inicio | 1,98 M / 1,79 M | 165 / 142 |
| Llanura | 1,68 M / 1,47 M | 123 / 97 |

Bajan porque las piedras van en tres `BatchedMesh` (las que chocan, las que se pisan y las chinas) en vez de una malla por forma. 1351 piedras de `rocas()`, 339 chocan. Armarlas tarda unos 0,25 s al cargar (equipo de desarrollo). **No se midieron milisegundos por cuadro**; `BatchedMesh` recorta por piedra en la CPU y eso hay que medirlo.

## Cómo verlo
`spikes/mundos/index.html?mundo=jezero`, caminar hacia la pared sur o el borde de la llanura. Con `&paso`: `jezero.poner(12, 6, 3.77)` y `jezero.poner(5.5, 40, Math.PI)`.

## Provisorio
- Desde el inicio se mira hacia el Sol y las piedras lejanas enseñan su lado en sombra: siguen leyéndose oscuras.
- Las aristas de grietas y escalones salen algo dentadas a 1 m.
- En la vesiculada los poros se ven como abolladuras con caras.
- La losa a ras casi no recibe arena.
- La altura para caminar ignora la inclinación de cada piedra chica (error de pocos centímetros).
