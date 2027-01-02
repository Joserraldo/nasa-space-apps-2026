# Exportar y cargar en el juego

**Lo más importante: lo que se juega se ve igual que lo aprobado.** Se compara el `.glb` dentro del juego contra Blender, no solo que abra.

## Antes de exportar
- Escala aplicada, metros, origen en los pies, caras hacia afuera.
- Huesos por punto: 4. El manual avisa que otro valor puede verse mal en muchos visores.
- Sin formas correctivas: *Apply Modifiers* encendido. **Con formas correctivas: apagado**, porque la API avisa que aplicarlos impide exportarlas. Se aplican antes, a mano.
- Triángulos solo en la copia que se exporta. El original queda en cuadrados.

## Comprimir
| Qué | Con qué | Cuándo |
|---|---|---|
| Malla | Meshopt | Por defecto [D]: también cubre animación |
| Color y dibujos planos | KTX2, **ETC1S** | Más chico |
| Relieve y brillo | KTX2, **UASTC** | Más calidad |

Un PNG liviano ocupa en la gráfica lo mismo que uno pesado: se descomprime entero. KTX2 queda comprimido también ahí.

## Cargar
1. Lo del capítulo actual primero. Lo siguiente, mientras se juega.
2. Cargador y descompresor se crean **una vez**.
3. Descomprimir fuera del hilo del juego y subir imágenes de a una.
4. Preparar los materiales antes de la primera imagen.
5. Al salir de una sala, liberar geometría, material y textura con `dispose()`. Sacarla de la escena no libera memoria.

## Topes
| Qué | Tope |
|---|---|
| Archivo por pieza | 3 MB. Khronos recomienda menos de 5 |
| Abre y se puede jugar | 8 s [D] |
| Memoria después de entrar y salir 5 veces | vuelve al mismo nivel (`renderer.info.memory`) |
| Errores en la consola | 0 |

## Fuentes
- https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html · https://docs.blender.org/api/current/bpy.ops.export_scene.html
- https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md
- https://gltf-transform.dev/cli · https://threejs.org/docs/pages/KTX2Loader.html
- https://threejs.org/manual/#en/cleanup
