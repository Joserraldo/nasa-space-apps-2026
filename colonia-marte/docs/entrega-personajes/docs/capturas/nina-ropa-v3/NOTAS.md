# El pantalón de Luna, tercera versión: diseñado y soltado

Revisión del 2 de enero de 2027.

**Estado:** solo el pantalón. Pasa quieto. El paso todavía presenta tres caras dobladas. Espera su visto bueno. No está en el juego. Lámina: `pantalon-lamina.jpg`.

## Qué tenía la malla vieja
| Qué | Luna hoy | Tess v2 |
|---|---|---|
| Triángulos en total | 242.878 | 56.889 |
| Pantalón | 25.272 | 4.352 |
| Rodilleras, bolsillo y otros refuerzos | 12.140 triángulos, red en espiral | |
| Cruces del pantalón | 305 | 0 |

El pantalón copiaba la red del cuerpo. Las rodilleras eran piezas sueltas con otra red. La franja era color que no seguía ninguna línea.

Tess tampoco está terminada: las correas del muslo están torcidas (28 % de caras alargadas en sus piezas chicas) y las mangas hacen zigzag.

## Cómo se hace ahora
1. `molde.py`: saca su cuerpo y sus botas.
2. `corta.py`: diseña el pantalón liso y espejado, 3 cm más largo. Base de 688 cuadrados, dividida una vez para el juego (2.752) y dos para la caída.
3. `suelta.py`: tela de Blender, gravedad 3,71, choque con cuerpo, botas y consigo misma. La cintura queda fija, el elástico del tobillo sube y la bota se calza después.
4. `control.py`: triángulos, puntos repetidos, caras dobladas y cruces.
5. `mira.sh`, `lamina.py`: imágenes desde los cuadrados originales.

Resultado quieto: 2.752 cuadrados, 0 triángulos, 0 puntos repetidos, 0 caras dobladas, 0 cruces.

**Un archivo de juego (.glb) siempre guarda triángulos:** parte cada cuadrado en dos al exportar. La malla se revisa en Blender, no en el .glb.

## Lo que falló
- Poner la red nueva sobre los pliegues viejos: no es diseñar la prenda.
- Rigidez al doblado de 3 a 40: la tela se arruga como papel, en cada línea. Con 3000 hace pliegues grandes.
- Boca ancha para pasar la bota: al cerrarse se frunce. Se corta angosta.
- Cambiar la malla mientras corre la tela: Blender la empieza de nuevo en cada cuadro. Se anima con cuadros clave.
- Choque 15 y distancia 1 mm con 11.000 puntos: no pasó del primer tramo en más de seis minutos. Se usa 3 y 1,8 mm.

## De los videos que mandó
- [Create stylish clothes in Blender](https://www.youtube.com/watch?v=7Ek3c2oRBQc): base simple y espejada, detalle por niveles de subdivisión, sin triángulos. Ella hace los pliegues con pinceles; acá, con física.
- [How to Attach Clothes to a Character](https://www.youtube.com/watch?v=6s-CXmHMAVs): los pesos se transfieren del cuerpo a la ropa.

## Doblado: la causa era el transfer (2 ene 2027)
Primero no se hacía; después se usó una aproximación propia y casi suelta. Con el *Transfer Weights* de Blender (`transfiere.py`, cara más cercana interpolada):

| Pose | Antes, tela casi suelta: caras con el cuerpo / consigo misma | Transfer solo | Transfer y física encima |
|---|---|---|---|
| Dando un paso | 131 a 230 / 49 a 53 | 21 / 22 | **0 / 0**, con 3 caras dobladas |
| Subiendo | 52 a 253 / 2 a 129 | 82 / 59 | 349 / 925, explota |
| Agachada | 277 a 334 / 42 a 116 | 216 / 233 | 703 / 3.353, explota |

Lámina: `transfer-lamina.jpg`. Los choques del transfer solo son casi los mismos que el cuerpo tiene consigo mismo al doblarse (76 subiendo, 228 agachada): están en la ingle y detrás de la rodilla. Ahí el lado de la tela se estira hasta 2 a 2,5 veces.
La física explota en esas dos porque parte de tela ya cruzada en el pliegue.
Cortado a medio sentar (65 y 85 grados) y sin transfer, subiendo dio 0 / 0, pero parada dio 236 / 1.078.

**Orden que queda:** diseñar, soltar parada, transferir pesos, y corregir solo ingle y rodilla.

## Qué falta
- Ingle y rodilla, subiendo y agachada.
- Rodilleras, bolsillo y franja atados a la red (`cosidas.py`, escrito y sin revisar). `arma.py` y `rehace.sh` son de la prueba anterior y hay que adaptarlos.
- Campera con el mismo método; después pelo, botas y mochila.
- En el juego: sin probar.

## Huesos de torsión, pedidos por Animaciones (2 ene 2027)
Prueba, sin aprobar. `arma-torsion.py` suma `musloGiroI/D` y `brazoGiroI/D` al armador de la v2: `prueba-torsion.glb`, 68 huesos. `cuerpo.ts` los mueve (rama local `local/ropa-de-la-nina`). Cara, pelo, ojos y manos, iguales que en el juego.

| Estiramiento, 99 % de los lados | Sin el hueso | Con el hueso |
|---|---|---|
| Cuerpo solo, muslo girado 42 grados (`torsion.py`) | 2,74 | 1,23 |
| Cuerpo solo, brazo girado 90 grados | 2,83 | 1,12 |
| Pantalón v3, muslo girado 42 grados | 1,45 | 1,08 |
| En el juego, girar A / D / S (`personaje-pruebas/tela.mjs`) | 2,18 / 2,19 / 2,62 | 1,87 / 1,90 / 2,60 |
| En el juego, manga al cepillarse | 2,48 | 2,31 |

En el juego ayuda poco: no reemplaza rehacer el gesto. Girando a la izquierda apareció un pliegue oscuro junto al bolsillo, sin explicar.
El hombro no perdió peso: el 1,0 de `cuerpo_nina.npz` es un punto interno, no de la piel. La piel tiene 0,48 desde el origen.
