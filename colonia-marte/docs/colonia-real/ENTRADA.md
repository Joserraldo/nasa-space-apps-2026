# La entrada de la colonia

Primera pieza de `COLONIA-REAL.md`: el cilindro de 4,4 × 2,6 m, mitad esclusa y mitad taller. Están solo los elementos marcados **A**. Los datos y sus fuentes están en [ENTRADA-FUENTES.md](ENTRADA-FUENTES.md).

- **Verla:** `npm run dev` y abrir `/spikes/mundos/index.html?mundo=entrada`. Se camina con las teclas o arrastrando; **E** o un toque usa lo que está a mano.
- **Código:** `src/scenes/colonia/entrada/`. `crearEntrada(contenedor, reducir, ocurre)` tiene la misma forma que `crearJezero`. No se tocó `src/scenes/personas/`.
- **Todavía no está conectada al capítulo 2:** solo se abre en la página de prueba.

[Video de la partida completa](entrada.mp4) (82 s, grabado cuadro a cuadro). Capturas a 1 m:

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
| Al empezar | 22,5 |
| Ante la segunda puerta | 23,4 |
| Ante la pared del cepillo | 22,2 |
| Hacia la salida | 22,5 |
| Con la puerta abierta | 22,4 |
| Taller | 25,0 |

El taller bajó de 28,0: las mallas que solo dan la sombra de la niña ya no se procesan también en el cuadro. La imagen es la misma (diferencia máxima, 1 nivel de 255).

Escenario: unos 95.000 triángulos, sin archivos que descargar. La niña suma 280.000 y unos 5 ms.

## Las manos y las puertas
La puerta avanza solo si una mano la lleva: si ninguna llega, espera. La niña suelta una mano cuando la otra ya agarró, y pasa del volante al borde de la hoja. El sitio donde se para en cada apertura (`CAMINO`, en `acciones.ts`) se buscó probando con su propio cuerpo dónde llegan las dos manos. La puerta de adentro la empuja caminando con ella hasta el final; antes se abría sola después de un empujón.

Distancia de la palma y los dedos a la hoja, cada tercio de segundo mientras se mueve, desde 5 posiciones al azar. Se cuenta la mano más cercana, en el peor momento:

| Uso | Peor distancia | Duración |
|---|---|---|
| Cerrar la de afuera | 4,4 cm (antes 19) | 11 s |
| Abrir la de afuera | 2,3 cm | 12 s |
| Empujar la de adentro | 0,5 cm | 7,5 s |
| Cerrar la de adentro | 4,0 cm | 11 s |
| Abrir la de adentro desde el taller | 3,7 cm | 9 s |

Se mide desde el centro de la palma y los huesos de los dedos, no desde la piel: con la mano cerrada en el borde, que tiene 6 cm de grueso, da de 0 a 4 cm.

### La mano no salta
Palma entre dos cuadros (1/60 s), vista desde su cuerpo. Se mide con `tests/visual/saltos-mano.mjs`, tres usos de cada cosa (dos de la aspiradora):

| Uso | Antes | Ahora |
|---|---|---|
| Cepillar el traje | 57 saltos, el peor de 41,8 cm | 0; lo más, 6,6 cm |
| Aspirar | 9 saltos, el peor de 50,8 cm | 0; lo más, 6,6 cm |
| Casco y válvula | sin saltos | 0; lo más, 6,6 cm |

Eran dos causas. El peso de la mano pasaba de 0 a 1 en un cuadro: ahora `src/scenes/colonia/manos.ts` hace que una mano llegue, cambie de sitio y suelte de a poco, aunque la escena se lo pida de golpe. Y el cepillo colgaba con el pulgar hacia atrás, más de lo que gira un antebrazo, así que el cálculo saltaba entre dos soluciones: ahora cuelga con el pulgar arriba y las cerdas abajo.

## Pruebas
- `npx vitest run tests/unit/entrada`: 39 de 39.
- Cepillo, aspiradora, válvula y casco, 20 veces cada uno desde posiciones al azar, y las cinco maneras de mover una puerta, 5 veces cada una: ninguna se queda.
- Suite completa: 967 de 970. Las tres que faltan son de `audio-carpetas` y solo fallan en Windows, porque comparan rutas con `/`; en el CI pasan.

**Sin probar:** celular, tableta, el portátil de Jose, y dentro del capítulo 2.

## Provisional o flojo
- El taller cumple el piso con poco margen: 1,3 ms.
- Mover una puerta tarda de 7,5 a 12 s.
- Los bollos y remaches de los paneles son pintados: no cambian la silueta.
- El vidrio de las ventanillas es simulado: no deja ver a la niña ni los objetos del otro lado.
- Los pernos chicos todavía tienen facetas, y la cara con barras de las puertas no tiene desgaste.
- La manguera, con la niña lejos, va casi recta por el piso.
- La mochila queda sucia: la niña no la alcanza.
- Desde adentro no se puede volver a salir a Marte.
- Las bocas redondas de los lados están tapadas, para las piezas que siguen.
- Los colores de las franjas de los tubos no tienen fuente.

## Decidido con Paula
- **Volante:** no hay fuente de NASA de una escotilla con volante; Quest usa manivela. Se queda, por decisión de Paula: se entiende mejor que una manivela.
- **Tamaño de puerta:** se queda en 1,44 m, por decisión de Paula. `COLONIA-REAL.md` decía 0,8 × 1,1 m, menos que el metro que NASA pide para pasar con traje.
- **Fuerza del aire:** con esta abertura son unos 106 kN. Paula corrige el dato del documento.
- **4,4 × 2,6 m:** viene de `COLONIA-REAL.md`; no se pudo ver la figura del PDF original.
