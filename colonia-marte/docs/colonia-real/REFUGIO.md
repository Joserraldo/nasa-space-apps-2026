# El refugio de tormentas

Un cuarto redondo de 4,4 m que la niña cierra con bolsas de agua (lugar 5 de [`COLONIA-REAL.md`](../COLONIA-REAL.md)). Todavía no está conectado a ningún capítulo.

Para verlo: `npm run dev` y abrir `/spikes/mundos/index.html?mundo=refugio`. **E** o un toque usa la bolsa que está a mano.

[Video, 26 s](refugio.mp4): cierra dos columnas.

![Las manos y los lados](refugio.jpg)

## Qué hace la niña
1. Agarra con las dos manos la barra de una bolsa enrollada y la baja.
2. La engancha y abre la llave roja con la derecha. La izquierda sigue en la barra.
3. Se da vuelta y mira el medidor. La columna se llena de abajo hacia arriba, el agua sube en el vidrio y el medidor baja.

No carga las bolsas llenas: una columna lleva unos 140 litros [C]. Por eso se cuelgan vacías y se llenan en su sitio.

Hay diez columnas. Encuentra cuatro llenas y le quedan seis [D].

## De dónde sale el medidor
Marca qué parte de una tormenta solar pasa por la pared. Arriba del todo es una pared sin bolsas.

La fuente es [NASA TP-3079, de 1991](https://ntrs.nasa.gov/api/citations/19910008686/downloads/19910008686.pdf), la [F9] de la ficha. Leímos el texto del informe, no solo el resumen:
- **Página 19:** en Marte, 20 g/cm² de tierra bajan la dosis de una tormenta de 9,9 a 6,3 rem (febrero de 1956, órganos que forman sangre).
- **Página 9:** la tierra protege casi igual que el aluminio.
- **Página 11:** con agua hace falta de 15 a 30 % menos masa que con aluminio.

Juntando las tres, 16 cm de agua dejan pasar cerca del 64 % [C]. Es una cuenta nuestra: el informe no da la dosis detrás de agua en Marte.

- **Nunca llega a cero.** Con todas las bolsas queda en 82 %. Las bolsas tapan el 49 % de la pared: la entrada no lleva, y cada columna deja 8 cm entre bolsas y pared libre arriba y abajo [C]. Antes decía 70 % porque contaba cada columna como si tapara su parte entera; lo encontró una revisión independiente. Una pared de agua ayuda, pero no lo tapa todo.
- **Más allá de 16 cm no suponemos nada:** la curva se queda quieta.
- Cada parte de la pared cuenta igual [D]. La tierra de arriba no entra en la cuenta.
- La columna se llena en 6 s; de verdad tardaría minutos [D].

## Contra una foto real
| Foto | Parecido | Diferencia |
|---|---|---|
| [Astronauta llenando una bolsa de agua en la estación](https://images.nasa.gov/details/iss021e010366) | plástico brillante con borde soldado, etiqueta, manguera y llave | la real es del tamaño de un cuaderno; la nuestra cubre una pared |

No encontramos una foto de un refugio así ya construido. El cuarto es un concepto y el juego debe decirlo.

## Medidas
- **Manos:** a 0,5 cm o menos de la barra y de la llave, medido cada tercio de segundo.
- **La mano no salta:** entre dos cuadros la palma se mueve 7,4 cm como mucho, vista desde su cuerpo, en seis usos (`tests/visual/saltos-mano.mjs`; antes 10,1 cm).
- **Soltar a la mitad:** una llave a medio abrir se cierra sola, y el aviso de que una bolsa se llenó llega aunque la niña ya se haya ido.
- **40 usos desde sitios al azar:** nunca se atasca ni cruza el banco. Mediana 13,7 s, peor 17,2 s, contando la caminata.
- **Fluidez** (gráfica integrada AMD, 1280 × 720, dos rondas; el máximo es 26,3 ms):

| Lugar | ms |
|---|---|
| Al entrar | 23,1 |
| Mientras se llena una bolsa | 19,8 |
| Detrás del medidor | 24,4 |
| Ante la pared | 23,2 |

- `npx vitest run tests/unit/refugio.test.ts`: 8 de 8.
- En la suite completa pasan 985 de 988. Las tres que fallan son de `audio-carpetas`, solo en Windows, y ya venían en la base.

**Sin probar:** celular, iPad y la laptop de Jose.

## Provisorio
- **Falta de la ficha:** linternas, juegos, comida y retrete de emergencia. Los cajones de abajo están cerrados. El banco está, pero todavía no se sienta.
- No suena. La escena avisa `toma`, `engancha`, `abre` y `llena` para quien lleve el audio.
- La tubería entra por el lado del soporte vital, pero todavía no gasta el agua de sus tanques.
- La escotilla está cerrada y no se usa.
- La tierra de encima no se ve desde adentro.
