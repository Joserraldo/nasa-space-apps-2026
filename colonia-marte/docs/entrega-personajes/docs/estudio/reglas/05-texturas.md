# UV, materiales y texturas

Vale para piel, telas, máquinas y salas.

**Lo más importante: el detalle chico va en la imagen, no en la malla.** Puntadas, trama, tornillos y arrugas finas se hornean.

## Orden
1. **Cortar donde la cosa real tiene costura o unión.** En ropa, el mapa es el molde, en metros.
2. **Misma densidad** de textura en piezas vecinas.
3. **Hornear** de la malla detallada a la liviana: *Selected to Active* con *Cage*. Sin jaula, el manual avisa fallos en los bordes.
4. **Color, brillo y relieve** por separado. Cada material con variación de tono, borde gastado y polvo arriba.
5. Mirar a 1 m y a 20 cm, con la luz del juego.

## Topes
| Qué | Tope |
|---|---|
| Estiramiento del mapa | menor de 3 |
| Tamaño | 1K o 2K, potencia de 2. El relieve pide más que el color |
| Materiales por pieza | los menos posibles: cada uno es otro dibujo |
| Colores lisos | 0 |
| Manchas oscuras pintadas en el suelo | 0 |

## Espacios de color
- Color y emisión: **sRGB**. Relieve, brillo y metal: **Non-Color**.
- El mapa de relieve de glTF es tangente, con **+Y arriba** (OpenGL). Si viene de DirectX, los relieves salen hundidos.
- Blender 5.1 permite elegir OpenGL o DirectX en el nodo *Normal Map*.

## Ya falló
- Pliegues quietos horneados en la axila: aparecían dientes al levantar el brazo. **Lo que se abre lleva solo trama.**
- Puntadas modeladas: 42.262 triángulos en Tess.
- Arreglar el color en otra escala: salía saturado y oscuro.

## Lo nuevo de Blender que sirve
- **5.3:** horneado mejor en triángulos chicos o finos y cerca de los márgenes.
- **5.0:** *Bake from Multires* corregido para niveles distintos de 0, y desplazamiento en vector.

## Fuentes
- https://docs.blender.org/manual/en/latest/render/cycles/baking.html
- https://docs.blender.org/manual/en/latest/modeling/meshes/uv/unwrapping/seams.html
- https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html
- Khronos, guía de recursos en tiempo real: https://github.com/mlimper/3DC-Asset-Creation/blob/main/asset-creation-guidelines/RealtimeAssetCreationGuidelines.md
- https://developer.blender.org/docs/release_notes/5.3/cycles/ · https://developer.blender.org/docs/release_notes/5.0/rendering/
