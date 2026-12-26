# La entrada de la colonia

Primera pieza de `COLONIA-REAL.md`: el cilindro de 4,4 × 2,6 m, mitad esclusa y mitad taller. Están solo los elementos marcados **A**. Los datos y sus fuentes están en [ENTRADA-FUENTES.md](ENTRADA-FUENTES.md).

- **Verla:** `npm run dev` y abrir `/spikes/mundos/index.html?mundo=entrada`. Se camina con las teclas o arrastrando; **E** o un toque usa lo que está a mano.
- **Código:** `src/scenes/colonia/entrada/`. `crearEntrada(contenedor, reducir, ocurre)` tiene la misma forma que `crearJezero`. No se tocó `src/scenes/personas/`.
- **Todavía no está conectada al capítulo 2:** solo se abre en la página de prueba.

[Video de la partida completa](entrada.mp4) (76 s, grabado cuadro a cuadro, antes del último pulido de paredes, puertas, vidrio y manguera). Capturas a 1 m:

![Nueve vistas a 1 m](entrada-1m.jpg)

## Qué se hace
1. Entra de Marte con el traje sucio y cierra la puerta de afuera.
2. Abre la válvula; la aguja sube. La segunda puerta no cede hasta que llega arriba.
3. Se cepilla y aspira lo que cayó. El polvo pasa del traje a la bandeja bajo la rejilla.
4. Pasa al taller, cierra y cuelga el casco en su aro.

Las dos puertas nunca están sueltas a la vez, y la de afuera no abre con aire adentro.

## Contra fotos reales
| Pieza | Foto | Parecido | Diferencia |
|---|---|---|---|
| Escotilla | [s104e5206](https://images.nasa.gov/details/s104e5206) | ventanilla en aro atornillado, seguros unidos al centro | la real es cuadrada y usa manivela |
| Puerta a escala de una persona | [s116e05863](https://images.nasa.gov/details/s116e05863) | bisagras a un lado, flechas de giro | sin carteles de texto |
| Casco en la mano | [iss014e13499](https://images.nasa.gov/details/iss014e13499) | burbuja y aro | el nuestro es el de la niña |
| Traje con polvo | [AS17-145-22224](https://images.nasa.gov/details/AS17-145-22224) | más sucio abajo y en los brazos | polvo rojo, no gris |

## Medidas
Gráfica integrada AMD, 1280 × 720. Piso: 26,3 ms (38 por segundo).

| Lugar | ms |
|---|---|
| Al empezar | 24,3 |
| Ante la segunda puerta | 25,2 |
| Ante la pared del cepillo | 23,9 |
| Hacia la salida | 24,5 |
| Con la puerta abierta | 24,2 |
| **Taller** | **28,0, por encima del piso** |

Con el último pulido, medido con otros trabajos corriendo: 23,5 a 26 ms, y el taller entre 26,9 y 28,6. No hay diferencia clara con la tabla.

Escenario: unos 95.000 triángulos, sin archivos que descargar. La niña suma 280.000 y unos 5 ms.

## Pruebas
- `npx vitest run tests/unit/entrada`: 39 de 39.
- Cada acción desde posiciones al azar: 232 intentos, ninguno se queda. Antes fallaban 6 de 80: una zancada quedaba a medias con un pie en el aire.
- Suite completa: fallan `escenario3d-coverage`, `mars-greenhouse` y `validate-pieces`. Las tres fallan igual sin esta rama.

**Sin probar:** celular, tableta, el portátil de Jose, y dentro del capítulo 2.

## Provisional o flojo
- El taller pasa el piso por 1 a 2 ms.
- Los bollos y remaches de los paneles son pintados: no cambian la silueta.
- El vidrio de las ventanillas es simulado: no deja ver a la niña ni los objetos del otro lado.
- Los pernos chicos todavía tienen facetas, y la cara con barras de las puertas no tiene desgaste.
- La manguera, con la niña lejos, va casi recta por el piso.
- La mochila queda sucia: la niña no la alcanza.
- Desde adentro no se puede volver a salir a Marte.
- Las bocas redondas de los lados están tapadas, para las piezas que siguen.
- Los colores de las franjas de los tubos no tienen fuente.

## Para que Paula decida
- **Volante:** no hay fuente de NASA de una escotilla con volante; Quest usa manivela. Se dejó porque el encargo lo pide.
- **Tamaño de puerta:** `COLONIA-REAL.md` dice 0,8 × 1,1 m, menos que el metro que NASA pide para pasar con traje. La nuestra mide 1,44 m.
- **Fuerza del aire:** con esta abertura son unos 105 kN, no los 50 del documento.
- **4,4 × 2,6 m:** viene de `COLONIA-REAL.md`; no se pudo ver la figura del PDF original.
