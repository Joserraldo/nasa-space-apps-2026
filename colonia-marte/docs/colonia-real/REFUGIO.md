# El refugio de tormentas

Un cuarto redondo de 4,4 m que la niña cierra con bolsas de agua (lugar 5 de [`COLONIA-REAL.md`](../COLONIA-REAL.md)). Todavía no está conectado a ningún capítulo.

Para verlo: `npm run dev` y abrir `/spikes/mundos/index.html?mundo=refugio`. **E** o un toque usa lo que está a mano: una bolsa, el banco, la linterna, el cajón o el retrete plegable.

[Video con sonido del banco, el cajón, el retrete y la linterna, 40 s](refugio-usos.mp4)

[Video con sonido del cajón, 34 s](cajon.mp4): saca y guarda una bolsa de comida y el juego de mesa.

[Video, 26 s](refugio.mp4): cierra dos columnas.

![Las manos y los lados](refugio.jpg)

## Qué hace la niña
1. Agarra con las dos manos la barra de una bolsa enrollada y la baja.
2. La engancha y abre la llave roja con la derecha. La izquierda sigue en la barra.
3. Se da vuelta y mira el medidor. La columna se llena de abajo hacia arriba, el agua sube en el vidrio y el medidor baja.

No carga las bolsas llenas: una columna lleva unos 140 litros [C]. Por eso se cuelgan vacías y se llenan en su sitio.

Hay diez columnas. Encuentra cuatro llenas y le quedan seis [D].

## Lo demás que hace

![Sentada, con la linterna y ante el cajón](refugio-usos.jpg)

| Cosa | Qué hace | Cómo se deja |
|---|---|---|
| Banco | Camina hasta él, se da vuelta, da un paso atrás y se sienta de espaldas al medidor, con las manos en los muslos | Otra vez E, o caminar |
| Linterna | La descuelga de su brazo, junto a la última columna. La lleva en la mano derecha y alumbra | E: va al gancho y la cuelga |
| Cajón | Se agacha, lo abre con la mano y mira dentro: comida en bolsitas y un juego de mesa | Queda abierto. Otra vez E lo cierra |
| Comida o juego | Con el cajón abierto, tecla **1** (comida) o **2** (juego), o un toque sobre la cosa. La levanta de sus asas, la mira y la devuelve | Vuelve sola a los 2 s, o antes con E o al caminar |
| Retrete de emergencia [D] | Bajo la séptima columna, tira del asa roja y baja el asiento con su bolsa | E lo recoge. Puede soltarlo a mitad de camino |

- Con la linterna en la mano solo puede colgarla: las bolsas, el banco, el cajón y el retrete piden las manos.
- La linterna se carga en su brazo: el cable sube hasta la lámpara del techo [D].
- Solo abre un cajón, el que está bajo la cuarta columna.
- Para sentarse no hizo falta cambiar `personas/`: después de su postura, `usos.ts` corre la cadera 21,5 cm atrás y 11 cm abajo y vuelve a doblar las piernas con los pies donde estaban.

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
| Al entrar | 23,8 |
| Mientras se llena una bolsa | 20,8 |
| Detrás del medidor | 24,7 |
| Ante la pared | 24,0 |

Con el cajón nuevo y el equipo libre, dos rondas: 22,2 al entrar, 19,6 mirando el medidor, 23,5 junto a él y 22,3 ante la pared.

Con otro juego abierto, el máximo de las dos rondas bajó de 26,9 a 24,7 ms. La tubería tiene 3360 triángulos menos. Se mantienen el suavizado de cuatro muestras de la sala y los mapas de sombras de 1024. Se desactivó el suavizado del lienzo final, por lo que el borde del traje puede verse algo más dentado.

- `npx vitest run tests/unit/refugio`: 23 de 23.
- En la suite completa hay 1002 pruebas. Fallan tres de `audio-carpetas`, solo en Windows, que ya venían en la base; con la máquina ocupada, alguna de `nave` o de la estación se pasa del tiempo y sola pasa.

### Banco, linterna, cajón y retrete
Medido con su esqueleto, cuadro por cuadro (1/60 s), en `tests/unit/refugio-usos.test.ts`:

| Medida | Peor caso | Límite |
|---|---|---|
| Salto de una palma entre dos cuadros, vista desde su cuerpo | 6,4 cm (7,3 cm en las bolsas) | 8 cm |
| Mano lejos de lo que agarra | 5,6 cm (al tomar el tirador del cajón) | 7 cm |
| Codo, lo menos doblado al agarrar | 30° | |
| Del hombro a la muñeca | 26 cm | 30 cm |

- En el navegador, `tests/visual/saltos-mano.mjs` con las diez columnas, `banco`, `linterna` y `cajon`: ningún salto de más de 8 cm; el peor, 7,4 cm. El guion devuelve la linterna al gancho antes de probar el cajón y comprueba que cada uso empiece.
- **Comida y juego:** la mano queda a menos de 7 cm del asa en todo el recorrido, no atraviesan el frente del cajón y vuelven a su sitio aunque se suelten a la mitad (`tests/unit/refugio-usos.test.ts`). El mayor salto de la palma es 4,1 cm.
- **10 usos al azar de cada cosa**: nunca se atasca. El peor tarda 7,6 s (banco), 7,9 s (linterna) y 11,1 s (cajón).
- **30 usos cortados a la mitad** y 20 de bolsas cortadas: tampoco se atasca ni salta la mano.
- **Sentada:** cadera a 42 cm de alto sobre el asiento de 35,5 cm, rodillas dobladas más de 40° y pies en el piso.

**Sin probar:** celular, iPad y la laptop de Jose.

## Provisorio
- Del retrete solo se ensaya el despliegue y la recogida.
- Hay una sola linterna. Su luz da un reflejo cálido al traje, pero no proyecta sombras propias.
- La comida se saca, se mira y se guarda, pero no se come. El juego de mesa tampoco se juega.
- Sentada queda hacia el borde del asiento, porque la mochila ocupa el fondo.
- El visor reproduce pasos, bolsas, banco, cajón, linterna y retrete con las grabaciones existentes. El audio se activa con una tecla o un toque y se detiene al cerrar la sala. Falta conectarlo al mezclador del juego.
- La tubería entra por el lado del soporte vital, pero todavía no gasta el agua de sus tanques.
- La escotilla está cerrada y no se usa.
- La tierra de encima no se ve desde adentro.
