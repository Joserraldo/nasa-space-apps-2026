# Retopología

**Lo más importante: las líneas siguen el movimiento.** Anillos completos alrededor de lo que se dobla: codo, rodilla, hombro, cadera, boca y ojos.

El manual de Blender lo dice directo: los remesh automáticos no suelen dar una malla que se deforme bien. Para animar se hace a mano.

## Orden
1. ¿Hay malla de estudio que sirva? Entonces se mueven sus puntos, no se rehace la red.
2. Malla nueva encima, con *Retopology* (overlay) y *snap* a la cara.
3. Anillos en las articulaciones: tres como mínimo en codo y rodilla **[D]**.
4. Polos (puntos con 3, 5 o más líneas) en zonas quietas, nunca en el pliegue.
5. Doblar a 90 grados **antes** de seguir.

## Topes
| Qué | Tope | Con qué |
|---|---|---|
| Caras de cuatro lados en lo que se dobla | 95 % o más | `docs/herramientas/revisar_malla.py` |
| Caras alargadas | menos de 10 % | igual |
| Caras nulas, puntos repetidos | 0 | igual |
| Grosor a 90 grados | 90 % o más | `docs/herramientas/probar_doblez.py` |
| Triángulos por persona en el juego | 60.000 [D] | al exportar |

## Para aligerar
- Quitar anillos enteros (*Un-Subdivide*) y hornear el relieve perdido.
- **Nunca** reducción automática (*Decimate Collapse*) en lo que se ve o se dobla: dejó triángulos largos en los brazos de Tess.
- Se triangula **solo al exportar**. Un `.glb` siempre guarda triángulos: la malla se revisa en Blender.

## Lo nuevo de Blender que sirve
- **5.2 y 5.3:** todo Loop Tools ya viene adentro: *Space Edge Loops Evenly*, *Relax Edge Loops*, *To Circle*, *Flatten*, *Curve Edge Loops*.
- **5.1:** la selección de anillos puede frenar en costuras, bordes marcados o cambios de material.

## Fuentes
- https://docs.blender.org/manual/en/latest/modeling/meshes/retopology.html
- https://docs.blender.org/manual/en/latest/modeling/meshes/structure.html
- https://developer.blender.org/docs/release_notes/5.3/modeling/ · https://developer.blender.org/docs/release_notes/5.2/modeling/ · https://developer.blender.org/docs/release_notes/5.1/modeling/
- Medidas propias: `docs/PERSONAJES-TECNICA.md`
