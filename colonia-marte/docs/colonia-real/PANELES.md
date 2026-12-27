# Paneles solares

Tres paneles junto a la casa de Jezero, de `COLONIA-REAL.md` §5: se despliegan, se giran al Sol y se barren.

- **Verlos:** `npm run dev` y abrir `/spikes/mundos/index.html?mundo=afuera`. Se camina con las teclas o arrastrando. **E** o un toque usa lo que está a mano; otra vez lo suelta.
- **Código:** `src/scenes/colonia/afuera/`. No se tocó `jezero/`, `personas/` ni `game/`.
- **Todavía no están conectados al capítulo 2.**

[Video: despliega, gira y barre](paneles.mp4) (30 s, grabado cuadro a cuadro).

![Los cuatro lados y las manos](paneles.jpg)

## Qué hace la niña
1. **Desplegar:** da vueltas al volante con la derecha y se sujeta de la baranda con la izquierda. El panel se abre como un tríptico.
2. **Girar al Sol:** el mismo volante mueve la pata.
3. **Barrer:** toma el cepillo con las dos manos y limpia por tramos. El polvo sale solo por donde pasa.

La aguja sube por las tres causas, y hay una prueba para cada una.

## De dónde salen los números
La escena no calcula energía. Lo que hacen las manos entra en `desplegarPanel`, `girarPanel` y `barrerPanel`, y la aguja es la de `vistaEnergia` (`src/game/energia-solar.ts`). `energia.ts` solo une las dos cosas.

- **La hora:** el Sol de nuestro Jezero está pintado a 10° de altura. `momentoDe` busca la hora y la estación en que el Sol estaría ahí de verdad: son cerca de las 17:00.
- **Pocos vatios:** con el Sol tan bajo, un panel de 1,2 m² da unos 12 W. La aguja compara con lo máximo posible a esa hora, así que igual llega arriba.
- **El polvo cae más rápido que en la realidad [D]:** 0,18 soles por segundo, para que haya algo que barrer.
- **Tamaño de los paneles y postes [D]:** hechos para una niña de 1,12 m.

## Contra fotos reales
| Foto | Parecido | Diferencia |
|---|---|---|
| [InSight con polvo](https://images.nasa.gov/details/PIA25286) | el polvo tapa las celdas y se nota de lejos | sus paneles son redondos y están acostados |
| [Última foto de InSight](https://images.nasa.gov/details/PIA25287) | color del polvo sobre las celdas | allá nadie los pudo barrer |

## Medidas
- **Manos, cada tercio de segundo:** girando, a 2,4 cm o menos de lo que agarran. Barriendo, la mano más cercana queda casi siempre a menos de 1 cm y en el peor momento a 5,2 cm, al cambiar de tramo.
- **La mano no salta** (palma entre dos cuadros, vista desde su cuerpo; `tests/visual/saltos-mano.mjs`): barriendo dos veces había 70 saltos de más de 8 cm, el peor de 62,3 cm; ahora 0, y lo más que se mueve son 7,0 cm. `src/scenes/colonia/manos.ts` hace que una mano llegue, cambie de sitio y suelte de a poco, aunque la escena se lo pida de golpe. Además, el mango sale de la cadera y no del hombro, para que las muñecas no se doblen de más.
- **Desde sitios al azar:** desplegar y girar, 20 veces cada una; barrer, 10. Ninguna se queda atascada. Barrer tarda 26 s de mediana y 43 s en el peor caso.
- **Fluidez** (gráfica integrada AMD, 1280 × 720, una ronda; el máximo es 26,3 ms): entre 18,8 y 25,6 ms sin el arreglo de sombra de #505.
- `npx vitest run tests/unit/afuera`: 10 de 10.

**Sin probar:** celular, iPad, la laptop de Jose y dentro del capítulo 2.

## Provisorio
- No suenan todavía: la escena avisa `manivela`, `abierto`, `gira`, `escobilla` y `barrido`.
- La energía no llega a nada más del juego.
- Los cables vienen en el PR siguiente. Aquí cada poste está suelto.
