# La antena

Un plato que la niña gira con las manos y apunta de oído (`COLONIA-REAL.md` §5). Se ve en la misma página que los [paneles](PANELES.md).

[Video con sonido](antena.mp4) (19 s): el ruido, los tics que se apuran y el tono limpio. Son las grabaciones de Santiago, con su misma mezcla.

![Los lados y las manos](antena.jpg)

## Qué hace la niña
Agarra la barra de atrás del plato con las dos manos y camina alrededor. Izquierda y derecha lo giran; arriba y abajo lo inclinan. Cuando la señal llega clara y se queda quieta un segundo, queda enlazada.

Para quien no puede oír, el altavoz tiene cuatro luces de pista y una verde.

## De dónde salen los números
La escena pregunta a `recibir` (`src/game/antena.ts`) con el plato dibujado, de 0,88 m. El haz mide 2,4° de ancho y la pista empieza a 15°, como quedó en ese archivo.

- **Gira más lento cuanto más cerca [D]:** con un haz tan angosto, a velocidad fija se pasaría de largo.
- **Empieza 8° por debajo de la señal [D]:** así, una vuelta entera siempre pasa por la pista.
- **Se enlaza con 60 % de claridad [D].**
- **La dirección de la señal es inventada [D]:** no es la de un satélite de verdad.

## Contra una foto real
| Foto | Parecido | Diferencia |
|---|---|---|
| [Antena de 34 m en Goldstone](https://images.nasa.gov/details/PIA26719) | plato con gajos, receptor sobre patas, giro e inclinación separados | la nuestra es 39 veces más chica y se mueve a mano |

## Medidas
- **Las dos manos** quedan a 0,1 cm de la barra durante todo el uso, medido cada tercio de segundo.
- **La mano no salta:** entre dos cuadros la palma se mueve 5,8 cm como mucho, vista desde su cuerpo, en tres usos (`tests/visual/saltos-mano.mjs`).
- **Encontrar la señal** tardó 15 y 17 s jugando con una regla simple: seguir hacia donde mejora. Falta ver cuánto tarda un niño.
- **Desde 20 sitios al azar:** nunca se queda atascada.
- **Fluidez** (gráfica integrada AMD, 1280 × 720, una ronda; el máximo es 26,3 ms), con paneles, cables y antena:

| Lugar | Sin #505 | Con #505 |
|---|---|---|
| Al empezar | 23,3 | 21,2 |
| Entre los paneles | 21,8 | 19,7 |
| Ante la antena | 21,5 | 19,9 |
| Mirando a la casa | **29,1** | 23,5 |

  **Hace falta unir antes #505:** sin él, mirando a la casa se pasa del máximo.
- `npx vitest run tests/unit/afuera`: 17 de 17.

**Sin probar:** celular, iPad, la laptop de Jose y dentro del capítulo 2. El sonido se generó y se midió, pero nadie lo escuchó todavía con audífonos.

## Provisorio
- Enlazarla no cambia nada más en el juego: la escena avisa `enlace`.
- El sonido está puesto en la página de prueba. En el juego lo conecta quien lleve el audio, con el aviso `senal`.
