# Huesos y pesos (rigging)

**Lo más importante: la articulación está donde la tiene una persona.** Un hueso corrido no se arregla con pesos.

## Orden
1. Articulaciones medidas contra Rain o Snow en la misma pose.
2. Codo y rodilla apenas doblados, para que sepan hacia dónde doblar.
3. Nombres `.L` y `.R` y el **mismo esqueleto de la niña** para todos: 64 huesos.
4. Pesos. Los automáticos sirven para empezar: el manual avisa que a menudo no deforman como se quiere.
5. **Ropa:** transferir los pesos del cuerpo y después corregirlos con la tela calculada.
6. Probar poses extremas antes de animar.
7. Formas correctivas solo donde los pesos no alcanzan.

## Topes
| Qué | Tope | Con qué |
|---|---|---|
| Huesos por punto | 4 | `revisar_malla.py` |
| Puntos sin hueso | 0 | igual |
| Grosor de codo y rodilla a 90 grados | 90 % o más | `probar_doblez.py` |
| Rodilla y codo fuera de su eje | 5 grados [D] | `docs/capturas/pruebas-de-movimiento/de-persona-al-umbral/giros.py` |
| Estiramiento de la piel del cuello | 1,5 veces | |
| Clavícula | sube poco: 8 grados como mucho en Tess. Comparar contra Rain | `contra_rain.py` |

**Poses obligatorias:** brazo al costado, al frente y arriba; codo y rodilla a 90 grados; sentada; agachada; zancada con cada pierna.

## Cuidado
- *Preserve Volume* usa cuaterniones duales: evita que el codo se aplaste, pero **glTF no lo guarda**. Si el juego no lo hace igual, lo que se ve en Blender no es lo que se juega. Comparar los dos.
- Partes rígidas (casco, hebillas): un solo hueso con peso 1.

## Lo nuevo de Blender que sirve
- **5.3:** pintar pesos con protección por zonas (*Automasking*), y de fábrica *Auto-Normalize* y espejo encendidos.
- **5.1:** formas guardadas y acciones se calculan más del doble de rápido.
- **5.2:** *Duplicate and Rename* evita los nombres `.001`.

## Fuentes
- https://docs.blender.org/manual/en/latest/animation/armatures/skinning/parenting.html
- https://docs.blender.org/manual/en/latest/modeling/modifiers/deform/armature.html
- https://docs.blender.org/manual/en/latest/modeling/modifiers/deform/corrective_smooth.html
- https://docs.blender.org/manual/en/latest/addons/rigify/bone_positioning.html
- https://github.khronos.org/glTF-Tutorials/gltfTutorial/gltfTutorial_020_Skins.html
- https://developer.blender.org/docs/release_notes/5.3/sculpt/ · https://developer.blender.org/docs/release_notes/5.1/animation_rigging/
