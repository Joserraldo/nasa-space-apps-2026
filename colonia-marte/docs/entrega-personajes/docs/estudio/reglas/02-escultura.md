# Escultura

**Lo más importante: primero las masas grandes.** Silueta y proporción antes que cualquier detalle.

## ¿Hace falta esculpir?
En este proyecto, casi nunca el cuerpo entero: parte de las mallas de Blender Studio (Rain, Snow), que ya tienen líneas correctas en codos, rodillas, boca y ojos. Se esculpe pelo, piedras, zapatos, objetos blandos y personajes sin base.

## Qué método
| Método de Blender | Para qué |
|---|---|
| **Voxel Remesh** | Empezar: une volúmenes y reparte la malla pareja |
| **Dyntopo** | Explorar forma sin pensar en la resolución: agrega y quita malla bajo el pincel |
| **Multiresolution** | Detalle fino **sobre una malla ya retopologizada**. Es el que sirve para hornear |

## Orden
1. Foto o medida real al lado, en la misma cámara.
2. Masas grandes. Comparar la silueta.
3. Planos y masas medianas.
4. Detalle fino solo si se va a hornear.

## Topes
| Qué | Tope |
|---|---|
| Diferencia de contorno con la referencia | se mide y se declara |
| Cambio en la cara de la niña | 0 |
| Cruces nuevos respecto de la base | 0 |

## Lo nuevo de Blender que sirve
- **5.3:** Quad-Sphere como forma inicial, toda de cuadrados. Multires muestra texturas al esculpir.
- **5.2:** pincel *Scene Project*, que lleva la malla a la superficie de otro objeto. El voxel remesh conserva mejor los colores.
- **5.0:** *Conform Base* en Multires. El tamaño del pincel pasó a ser el **diámetro**: los scripts viejos pintan con la mitad.

## Fuentes
- https://docs.blender.org/manual/en/latest/sculpt_paint/sculpting/introduction/adaptive.html
- https://docs.blender.org/manual/en/latest/modeling/modifiers/generate/multiresolution.html
- https://developer.blender.org/docs/release_notes/5.3/sculpt/ · https://developer.blender.org/docs/release_notes/5.2/sculpt/ · https://developer.blender.org/docs/release_notes/5.0/sculpt/
