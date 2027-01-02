# Código y rendimiento

**Lo más importante: medir antes de tocar.** Primero se sabe si frena la gráfica o las cuentas.

## Cuentas: que el trabajo no crezca con la cantidad
| Mal | Bien | Costo |
|---|---|---|
| Todos contra todos para ver choques | Cuadrícula: mirar solo las celdas vecinas | de O(n²) a casi O(n) |
| Recorrer todas las rocas para saber la altura del suelo | Cuadrícula | 4,35 ms a 1,09 por cuadro, medido acá |
| `array.find` o `includes` adentro de un bucle | `Map` o `Set` armado una vez | de O(n·m) a O(n + m) |
| Rayos contra mallas enteras | `three-mesh-bvh`, que ya está instalado | O(log n) aproximado |
| Crear `Vector3` en cada cuadro | Reusar uno fijo | menos pausas de limpieza |
| Recalcular lo que no cambió | Guardarlo, o recalcular solo al cambiar | |

**La prueba:** correr con N y con 4N objetos. Si el tiempo crece más de 5 veces **[D]**, no pasa.

Dos bucles anidados **no siempre están mal**: con 6 puertas da igual. Se corrige lo que corre en cada cuadro o crece.

## Gráfica: que se dibuje poco
1. **Menos dibujos.** Unir lo quieto que comparte material; `InstancedMesh` para lo repetido; `BatchedMesh` para formas distintas con el mismo material.
2. **Lo que no se ve no se dibuja.** Tres filtros: fuera de cámara (automático, pero **falla si se une todo en una malla gigante**: unir por sala), salas cerradas (apagarlas) y lejos (`LOD`).
3. **Menos píxeles** en equipos modestos: bajar la resolución antes que quitar cosas.
4. **Sombras:** dibujan la escena otra vez por cada luz.
5. **Texturas** con *mipmaps* y comprimidas.
6. **Transparencias** grandes, las menos posibles.
7. **Nunca** pedir errores o datos a la gráfica en cada cuadro: frena todo.

## Hilo principal
Ninguna tarea de más de 50 ms mientras se juega. Lo largo se parte o se pasa a un *worker*.

## Código
- Una función, una cosa. La lógica separada de lo que dibuja, para poder probarla sin gráfica.
- Nombres con unidad: `alturaM`, `tiempoS`.
- El movimiento usa el tiempo real entre cuadros, con tope, no la cantidad de cuadros.
- Nada de números sueltos: constante con nombre y de dónde sale.
- Cada error corregido deja una prueba que falla en la versión vieja.

## Topes
| Qué | Tope |
|---|---|
| Cuadros por segundo, gráfica integrada, 1280 × 720 | 38 o más |
| Peor 1 % de los cuadros | 50 ms [D] |
| Tirones de más de 50 ms en 18 s | 0 [D] |
| Empeora al agregar una pieza | menos de 10 % |
| Khronos, toda la escena web | 500 dibujos y 150.000 triángulos |
| Nosotros hoy, medido el 28 dic | 592.000 (refugio) a 2.128.000 (exterior), con sombras |

El número de Khronos es conservador y de 2020. Sirve para saber que **estamos muy arriba**, no como meta inmediata.

Una medición por vez, sin Blender calculando.

## Fuentes
- https://gameprogrammingpatterns.com/spatial-partition.html · https://gameprogrammingpatterns.com/object-pool.html
- https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
- https://web.dev/articles/optimize-long-tasks
- https://threejs.org/docs/pages/InstancedMesh.html · https://threejs.org/docs/pages/BatchedMesh.html · https://threejs.org/docs/pages/LOD.html
- https://threejs.org/manual/#en/optimize-lots-of-objects
- Khronos: https://github.com/mlimper/3DC-Asset-Creation/blob/main/asset-creation-guidelines/full-version/sec99_PublishingTargets/PublishingTargets.md
- Propias: `docs/OPTIMIZACION.md`, `docs/LUZ-Y-SOMBRAS.md`
