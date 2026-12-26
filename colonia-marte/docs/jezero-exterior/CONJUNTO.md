# Jezero con las cuatro piezas

Rama `feat/jezero-junto`: [rover](ROVER.md), [piedras](PIEDRAS.md), [pared](PARED.md) y [vida](VIDA.md) sobre `feat/c2-primera-casa` (`2aef7f2`). Es una prueba de cómo quedan juntas: cada pieza se entrega aparte, cuando Paula apruebe la anterior.

![Conjunto](conjunto.jpg)

## Fluidez
Milisegundos por cuadro a 1280 × 720, con la simulación en marcha, en la gráfica integrada AMD de un Ryzen 5 7600X. Mediana de tres rondas, alternando versiones y con una sola abierta a la vez.

| Punto | Antes | Solo rover | Todo junto |
|---|---|---|---|
| Inicio | 20,8 | 21,9 | 25,1 (40 cuadros por segundo) |
| Llanura | 18,9 | 19,8 | 19,1 |
| Junto al rover | 18,2 | 22,4 | 19,7 |
| Pared | 20,9 | 21,4 | 24,4 |
| Piedras | 18,0 | 19,6 | 22,9 |

Para que entrara hubo que cambiar dos cosas, sin diferencia visible en las capturas:
- El suelo y el cielo se pintan al final, solo donde se ven (`escena.ts`).
- Lo que da la espalda al Sol, o está en plena sombra, no hace más consultas al mapa (`sombra.ts`).

## Decisiones al unir
- Se quitan las piedras sueltas que caían dentro de la pared o sobre sus bloques.
- La piedra en capas se rehízo: sus lechos se rompen hacia lados distintos ([captura](piedras-capas.jpg)).
- **El Sol y la pared:** desde el centro del sitio la pared no lo tapa, porque el Sol queda al costado. Pegado a la roca, sí. No se cambió el relieve para forzarlo.

## Comprobado
Tipos y compilación bien; 759 pruebas pasan y fallan solo las tres de siempre. La niña llega en los cinco recorridos entre inicio, llanura, pared y rover, sin errores en la página.

## Sin probar
Teléfono, iPad, la laptop con AMD 610M y el capítulo 2 dentro del juego.
