# Piedras de Jezero

Rama `feat/jezero-piedras-entrega`, sobre `feat/c2-primera-casa` (`f1e25dc0`).

![A la izquierda antes, a la derecha ahora](piedras-antes-y-ahora.jpg)

De cerca, a 1 m (la última, a 2 m): [captura](piedras-cerca.jpg). Las ocho formas: [captura](piedras-formas.jpg). Caminando: [video](piedras.mp4).

Referencia: [selfie de Perseverance, PIA24542](https://science.nasa.gov/photojournal/perseverances-selfie-with-ingenuity/). Comparada lado a lado: allá las losas claras van a ras del suelo, con caras lisas, pocas grietas, grava oscura chica alrededor y sin montículos de arena. Se siguió eso en caras y arena. El color del suelo y la luz rasante del juego son distintos a la foto.

## Qué hace
- **Ocho formas** (`src/scenes/jezero/piedras.ts`): losa, redondeada, partida, bloque, vesiculada, ventifacto, cuña y capas. Caras de pocos planos; los vértices se corren hasta las aristas, grietas y escalones para que no salgan dentados. Las capas se arman anillo por anillo; rugosidad solo en parches.
- **Familias** (`rocas()` en `terreno.ts`): un bloque, lo que se le partió y su grava. Lejos de los caminos, hitos de 0,6 a 1,05 m de radio. Pocas sueltas.
- **Enterradas** entre 28 y 45 %; las que chocan, 9 % más (hasta 54 %). La arena trepa por partes del pie y oscurece el contacto. La arena usa la misma pintura del suelo, sube 13 a 17 % del alto visible (más donde trepa, hasta 9 cm de base), es corta a barlovento, con cola a sotavento y contorno irregular.
- **De lejos** las chicas toman el tono y la luz del suelo.

## Decisiones
- El viento sopla como el de las ondas de arena; los ventifactos miran contra él.
- No hay montículos sobre las losas de la llanura.
- No hay piedras sueltas en pendientes que no las sostendrían (más de 33° las grandes) ni arena amontonada donde el suelo está inclinado.
- **La casa:** al emparejar el suelo se quitan las piedras chicas que quedaban ahí y la arena que llegaba hasta ese lugar (`Pedregal.despejar`). La casa encuentra sitio sin piedras en los tres lugares ([captura](piedras-casa.jpg)).
- Entre dos piedras que chocan hay sitio para pasar, así la niña no queda atrapada.
- La niña y Iris caminan sobre lo dibujado: `Pedregal.encima` (piedras chicas y arena) y `Chinas.sobre`.

## Fluidez
Milisegundos por cuadro a 1280 × 720, con la simulación en marcha, en la gráfica integrada AMD de un Ryzen 5 7600X. Mediana de tres rondas, alternando versiones y con una sola abierta a la vez.

| Punto | Antes | Ahora |
|---|---|---|
| Inicio | 22,5 | 20,8 |
| Llanura | 20,4 | 18,0 |
| Junto al rover | 23,1 | 19,6 |
| Pared | 22,0 | 20,1 |
| Piedras | 19,9 | 20,5 |
| Con la casa puesta | 38,9 | 33,8 |

- Las piedras van en tres llamadas de dibujo.
- El suelo y el cielo se pintan al final, solo donde se ven (`escena.ts`).
- Lo que da la espalda al Sol, o está en plena sombra, no hace más consultas al mapa (`sombra.ts`).
- **Con la casa puesta no llega a 38 cuadros por segundo (26,3 ms), y antes tampoco.** Las rondas variaron bastante: de 31 a 44 antes, de 30 a 37 ahora.

## Comprobado
- Tipos y compilación bien. En la suite fallan las tres de siempre; `nave.test.ts` a veces pasa de su límite de 5 s con el equipo ocupado, y sola pasa.
- La niña llega en los cinco recorridos entre inicio, llanura, pared y rover.
- Sin errores en la página, con la casa en cada uno de los tres lugares.

## Sin probar
Teléfono, iPad, la laptop con AMD 610M y el capítulo 2 jugado de principio a fin.

## Cómo verlo
`spikes/mundos/index.html?mundo=jezero`, caminar hacia la pared sur o el borde de la llanura. Con `&paso`: `jezero.poner(12, 6, 3.77)` y `jezero.poner(5.5, 40, Math.PI)`.

## Provisorio
- La vesiculada todavía se ve modelada a mano: los poros parecen abolladuras. La de capas ya se rehízo ([captura](piedras-capas.jpg)).
- Donde el suelo está inclinado o hay losas, no hay arena contra la piedra y se ve la línea de tinta en la base.
- La losa a ras casi no recibe arena.
