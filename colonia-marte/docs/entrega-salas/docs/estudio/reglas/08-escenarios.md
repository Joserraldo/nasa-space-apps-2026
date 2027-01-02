# Escenarios: concepto y modelado

**Lo más importante: cada objeto sirve para algo real y tiene su medida en metros.** Después se mira a la altura de la niña, 1,12 m.

## Concepto
1. **Para qué sirve el lugar** y qué hace la niña ahí con las manos.
2. **Referencia real:** foto de NASA o plano, con medida y enlace.
3. **Cómo se sostiene y se sella.** Toda unión entre piezas grandes se construye.
4. **Paso de personas.** NASA-STD-3001 pide que las puertas dejen pasar a alguien con traje y con carga, que se abran de los dos lados sin herramientas, que se destraben en dos pasos distintos, que tengan ventana e indiquen presión y cierre.
5. Una imagen a su altura, sin carteles, y el sí de María Paula.

## Modelado de piezas duras
| Problema | Técnica | Por qué |
|---|---|---|
| Borde de cubo que se ve falso | **Bevel de 1 corte + *Harden Normals*** | La luz dibuja el borde redondo casi sin malla |
| Borde muy cerca de la cámara | Bevel de 2 o 3 cortes, solo ahí | Se nota la silueta |
| Caras planas que se ven infladas | *Weighted Normal*, último, con *Keep Sharp* | Las caras grandes mandan en la luz |
| Solo algunos bordes | *Limit Method*: *Angle* o *Weight* | No se gasta malla donde no se ve |
| Tornillos, ranuras, remaches | Horneados en el relieve | |
| Lo mismo muchas veces | Una malla repetida (*instances*) | Un solo dibujo en el juego |

**Medido en Blender 5.3 con un cubo:** arista viva, 12 triángulos; bevel de 1 corte, **44**; de 3 cortes, 188; bevel más subdivisión nivel 2, **1.728**. Imagen: `../referencias/bevel-comparado.png`. De cerca, el de 1 corte todavía muestra las esquinas cortadas.

No usar subdivisión para redondear piezas duras.

## Topes
| Qué | Tope |
|---|---|
| Por pieza | 3 MB y 100.000 triángulos |
| Objetos flotando, cruzados o sin apoyo | 0, con `docs/herramientas/revisar_escena.py` |
| Huecos con fondo magenta | 0 |
| Cables y tubos que no llegan a nada | 0 |
| Piezas sin función o sin fuente | 0 |

## Lo blando
Cables, lonas, cojines y plantas se simulan con peso y salen de un punto de apoyo hacia otro.

## Ya falló
- Casa de juguete: superficies lisas, puerta enorme, escala de carpa.
- Algo redondo clavado en un plano. Rejillas finas que titilan.
- Partir de una idea nueva en vez de la colonia aprobada (`docs/capturas/colonia-exterior-v1/edificios.py`).

## Fuentes
- https://docs.blender.org/manual/en/latest/modeling/modifiers/generate/bevel.html
- https://docs.blender.org/manual/en/latest/modeling/modifiers/normals/weighted_normal.html
- NASA, compuertas: https://www.nasa.gov/wp-content/uploads/2023/12/ochmo-tb-028-vehicle-hatches.pdf
- NASA-STD-3001 vol. 2, Rev F: https://standards.nasa.gov/system/files/tmp/NASA-STD-3001%20Vol%202%20Rev%20F.pdf
- Propias: `docs/CALIDAD-ESCENARIOS.md`, `docs/propuestas/interiores-v1/SALAS.md`
