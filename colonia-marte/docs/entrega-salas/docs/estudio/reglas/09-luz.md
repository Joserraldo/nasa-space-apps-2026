# Luz y sombras

**Lo más importante: lo que no se mueve lleva la luz ya calculada.** En vivo va solo lo que se mueve.

## Reparto (propuesto en `docs/LUZ-Y-SOMBRAS.md`, sin aprobar)
| Cosa | Luz y sombra |
|---|---|
| Paredes, máquinas y muebles | Fija, calculada en Blender |
| La niña y lo que agarra | En vivo, una sola luz principal, con cuerpo simple para la sombra |
| Contacto con el suelo | Sombra suave, siempre |
| Equipo modesto | Sin sombra viva; quedan la fija y el contacto |

## Orden
1. Poner al lado la imagen aprobada del lugar y medir su brillo.
2. Una luz principal con origen visible. Después el relleno.
3. Revisar contacto: nada flota.
4. Hornear y comparar antes y después.
5. Medir milisegundos con y sin sombra.

## Topes
| Qué | Tope |
|---|---|
| Brillo medio contra su referencia | ±15 |
| Luces con sombra viva por sala | 1 [D]. Hoy hay 2 o 3 |
| Sombra quieta que se recalcula | 0: `shadow.autoUpdate = false` |
| La niña entra en una sombra | se oscurece |

## Ya falló
- Imagen demasiado oscura: 49 % de píxeles oscuros contra 17 % de la referencia.
- Calcular la luz al abrir el juego: 9,4 s de espera. Guardada en un archivo de 18 kB, 1,7 a 2,3 s.

## Fuentes
- https://threejs.org/docs/pages/LightShadow.html
- https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/using_lightmap_gi.html
- Propias: `docs/LUZ-Y-SOMBRAS.md`, `docs/OPTIMIZACION.md`
