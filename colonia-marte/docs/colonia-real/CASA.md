# La casa por dentro

El lugar 3 de `COLONIA-REAL.md`: el cuerpo de tela que se infla en Jezero, visto desde adentro. Están solo los elementos marcados **A**; dormir y los cajones (**B**) no.

- **Verla:** `npm run dev` y abrir `/spikes/mundos/index.html?mundo=casa`. Se camina con las teclas o arrastrando; **E** o un toque usa lo que está a mano.
- **Código:** `src/scenes/colonia/casa/`. `crearCasa(contenedor, reducir, ocurre)` tiene la misma forma que `crearEntrada`, de la que reusa las formas, el exterior y la cuenta de aire de la cámara. No se tocó `entrada/` ni `src/scenes/personas/`.
- **Todavía no está conectada al capítulo 2:** solo se abre en la página de prueba.

[Video de la niña usando seis cosas](casa.mp4) (49 s, grabado cuadro a cuadro).

Capturas a 1 y 2 m (las dos de abajo a la derecha, con la luz cálida, que después se subió un poco):

![Nueve vistas](casa-1m.jpg)

Con la cámara del juego, mientras usa cada cosa. En las literas la mira desde el pasillo:

![Usando cortinas, lámpara y luz](casa-usos.jpg)

## Qué se hace
1. Corre la cortina de cualquiera de las cinco literas; la tela se pliega en acordeón sin estirarse. La suya (abajo, naranja) tiene su dibujo, el conejo de tela, las piedras en una red, un libro y estrellas.
2. Gira la llave de la luz: de luz de día a luz cálida cambia toda la escena.
3. Prende su lámpara de lectura.
4. Cierra y abre la tapa de la ventana redonda; por ella se ve Jezero.
5. Mueve la palanca de la rejilla: con aire las cintas se levantan, sin aire caen a 3,71 m/s².

Cada tubo y cable sale de algo y llega a algo: del ventilador sale el conducto a la rejilla; del tablero, los cables a las dos lámparas, al ventilador, a la llave y a la lámpara de lectura.

## Medidas y correspondencia con la casa de afuera
| Cosa | Adentro | De dónde sale |
|---|---|---|
| Radio y largo | 1,72 m; 4,2 m rectos y 1,45 m de cúpula | `jezero/tela.ts` |
| Piso | 1,2 m sobre el suelo de afuera; 3,0 m de ancho; 2,3 m hasta el techo | [D] |
| Ventana | centro a 1,39 m, abertura de 0,46 m | mismo lugar que en `tela.ts` |
| Literas | 1,64 a 1,74 m de largo, unos 0,7 a 0,8 m de fondo | [D] |

No coincide: la ventana de afuera es un rectángulo muy redondeado de 0,52 × 0,30 m y adentro es un círculo. La cámara de la cápsula (`casa.ts`) queda 25 cm más abajo que este piso, y la escotilla de adentro no se abre.

## Contra fotos reales
Los enlaces existen (consultados en la API de imágenes de NASA); la comparación es de una sola pasada.

| Pieza | Foto | Parecido | Diferencia |
|---|---|---|---|
| Casa inflable | [S99-00157](https://images.nasa.gov/details/S99-00157) (maqueta TransHab) | tela blanca con correas, volumen redondo | TransHab es vertical y de varios pisos |
| Dormitorio | [iss042e023422](https://images.nasa.gov/details/iss042e023422) | cosas propias en la pared, luz propia | allá es una cabina sin gravedad, sin cama |
| Ventana con tapa | [s130e009694](https://images.nasa.gov/details/s130e009694) y [iss031e112292](https://images.nasa.gov/details/iss031e112292) | tapa por ventana que se abre y se cierra | las de la cúpula se cierran por fuera, con perillas |

## Medidas de rendimiento
Gráfica integrada AMD, 1280 × 720, una sola ronda. Piso: 26,3 ms.

| Lugar | ms |
|---|---|
| Al empezar | 19,1 |
| Entre las literas | 19,9 |
| Hacia la cúpula | 21,2 |
| Ante la ventana | 18,8 |
| Ante su litera | 22,1 |

Con otros procesos usando la gráfica se vieron corridas de 55 a 65 ms; la tabla es sin eso. Escenario: 96 mil triángulos, sin archivos que descargar. Con la niña y las sombras, unos 736 mil.

## Pruebas
- `npx vitest run tests/unit/casa-interior`: correspondencia con la tela, sitios libres y al alcance, largo de la tela de cortina, cinta con y sin aire.
- Cada uso desde 20 posiciones al azar: las nueve cosas, ninguna se queda. Mediana de 6 a 11 s, incluido caminar hasta allá; la mano queda a 6 cm o menos.
- La mano no salta: mientras usa cualquiera de las cosas, la palma se mueve menos de 8 cm entre dos cuadros, vista desde su cuerpo (`tests/visual/saltos-mano.mjs`). Quedan saltos sueltos de hasta 15,6 cm al arrancar a caminar, con las dos manos libres: son del cuerpo (`andar.ts`), no de lo que agarra.
- Tres minutos caminando al azar: ni la niña ni la cámara entran en un mueble.
- En la página con reloj real: caminar, tocar **E** y correr una cortina, sin errores.
- Suite completa: en Windows solo fallan tres de `audio-carpetas`, que ya vienen en la base y en el CI pasan.

**Sin probar:** celular y tableta de verdad (solo una ventana angosta), el portátil de Jose, sonido, y dentro del capítulo 2.

## Provisional o flojo
- La niña lleva adentro el mismo traje con mochila: es el modelo de `personas/`, que no se tocó.
- Para usar algo tarda: camina despacio los últimos centímetros.
- Las literas son cortas para un adulto alto, y las de arriba tienen unos 65 cm de alto libre.
- La segunda ventana (lado izquierdo) está siempre tapada.
- La vista por la ventana es una lámina con el horizonte subido [D] para que se vea desde abajo.
- Calcetines, saco de dormir y piedras son formas simples; las facetas se ven en aros y tubos de cerca.
- La velocidad del aire de la rejilla (1,6 m/s) es supuesta [S].

## Para que Paula decida
- **Ventana:** redonda, como dice `COLONIA-REAL.md`, o la forma de la de afuera.
- **Piso a 1,2 m:** así la ventana queda a la altura de la niña. Si el piso debe seguir a la cápsula (0,95 m), la ventana queda a 1,65 m y hace falta un banquito.
- **Cinco literas para quién:** el documento no dice cuáles son de adultos.
