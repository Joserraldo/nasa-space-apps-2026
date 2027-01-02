# José · Luna, la tripulación y el movimiento

**Primera entrega mientras vuelve Paula.** Reproducí el fallo de la ingle y la rodilla, aislá piel, pantalón y gesto, y mostrá el primer arreglo en un PR de prueba. Trabajá después el hombro y el giro. La propuesta de acortar piernas, dar forma al torso y levantar hombros va en una comparación aparte, de frente, perfil y espalda. Conservá altura de referencia de 1,12 m con pelo y cadera medida a 53 cm. Esperá revisión para sustituir el cuerpo. Preservá la identidad y la cara.

## Qué abrir primero

- [Pantalón y transferencia](docs/capturas/nina-ropa-v3/transfer-lamina.jpg), [molde y caída](docs/capturas/nina-ropa-v3/pantalon-lamina.jpg), [fallos en juego](docs/capturas/personaje-pruebas/diagnostico-lamina.jpg), [rig](docs/capturas/rigging-v1/lamina.jpg) y [Tess](docs/capturas/tripulacion-v2/tess-lamina.jpg).
- El pantalón v3 está en los NPZ de `docs/capturas/nina-ropa-v3/telas`. El GLB de torsión usa **ropa v2**. Lleva 68 articulaciones y 242.878 triángulos. Es un experimento pesado. No lo des por equivalente al pantalón v3. Tess v2 tiene 56.889 triángulos y 58 articulaciones en la piel exportada. El esqueleto de referencia de Luna es de 64. Verificá correspondencias por nombre y jerarquía antes de reutilizar clips.
- El paquete contiene entradas para repetir el diagnóstico y scripts de construcción. Para reconstruir el personaje completo se requieren los originales de Space Adventure, el paquete de mallas humanas y las fuentes de trabajo externas. No reconstruyas la malla editable a partir de los triángulos del GLB como si fueran el original.

## 1. Reproducir antes de tocar

Desde `docs/capturas/nina-ropa-v3` en esta entrega, Blender 5.3 en segundo plano y Python con NumPy. Los dos primeros comandos leen datos guardados. Los demás se ejecutan en una copia nueva de telas llamada ensayo, con ruta absoluta, porque escriben resultados.

```sh
blender -b --factory-startup -P control.py -- telas/prenda.npz telas/cuerpo.npz telas/caida.npz telas/pose-pasoI.npz telas/pose-sube.npz telas/pose-junto.npz
python torsion.py telas
blender -b --factory-startup -P transfiere.py -- "$ENSAYO" "$ENSAYO/vestida.npz"
blender -b --factory-startup -P suelta.py -- "$ENSAYO" pasoI
```

Repetí con pasoD, sube y junto. Ejecutá control.py sobre cada salida nueva. Compará vértices y caras con los de la misma versión del patrón. Recuento repetido el 2 de enero sobre las poses guardadas de la serie A, con transferencia y física.

| Pose | Caras contra cuerpo | Cruces propios | Caras dobladas | Botas |
|---|---:|---:|---:|---:|
| Parada | 0 | 0 | 0 | 0 |
| Paso izquierdo | 0 | 0 | 3 | 0 |
| Subir | 349 | 925 | 161 | 0 |
| Agacharse | 703 | 3353 | 301 | 0 |

La meta es cero en las cuatro columnas durante toda la secuencia. El paso sigue pendiente. Con transferencia sola se registraron 21/22, 82/59 y 216/233 para cuerpo y cruces propios en esas tres poses. El cuerpo solo ya se cruza al subir y agacharse. Corregí la pose inicial y los pesos locales antes de volver a simular. Una tela que arranca atravesada puede empeorar con las colisiones.

## 2. Retopología, cuerpo y cabello

1. Separá piel, cara, cabello, ropa, parches, botas, mochila y piezas rígidas. Medí cada objeto en el editable con `blender -b --disable-autoexec modelo.blend -P docs/herramientas/revisar_malla.py -- Luna`. Marcá triángulos, n-gons, polos, duplicados, caras internas o invertidas y aristas sin soporte. Corregí los triángulos de zonas deformables siguiendo el flujo de la anatomía. En el GLB la triangulación al exportar es normal.
2. Partí de la red de estudio cuando sirva. Ajustá puntos o proyectá una retopología con snap a caras. Anillos continuos alrededor de ingles, axilas, ojos y boca. Al menos tres en codo y rodilla como punto de partida, polos fuera del pliegue. Conservá volumen a 90°. Objetivos para lo deformable de al menos 95 % quads, menos de 10 % de caras alargadas y cero duplicados, caras nulas o vértices sueltos. Ropa editable íntegramente en quads. Quitá anillos completos, sin Decimate Collapse en pelo, brazos, botas o zonas que doblan.
3. Mirá raíz, raya, sienes, orejas, nuca, puntas y silueta por mechones en cuatro vistas. Revisá normales, UV y uniones al cuero cabelludo. Probá giro, inclinación y quitar o poner casco cuadro a cuadro. En Tess revisá rodete, banda apoyada sobre el pelo sin cruzar oreja, correas del muslo y zigzag de mangas. No tapes intersecciones con sombras o más densidad.

## 3. Molde, física y Transfer Weights

1. Diseñá liso, simétrico y con holgura. El código de corta.py usa 0,030 m extra. La base de 688 quads da 2.752 para juego y otra subdivisión para simular. Separá piernas hasta la costura del tiro. Conservá el largo en el molde. No infles la piel ni copies sus pliegues. Si cambiás el molde, empezá en otra carpeta sin vestida.npz ni transfer previo. Generá prenda con corta.py y la caída parada con suelta.py. Guardá esa caída como vestida.npz antes de transferir.
2. Cintura fija, tobillo con elástico, cuerpo y botas como colisionadores. Armature antes de Cloth en la prenda y Collision al final en el cuerpo. Activá autocolisión. Parámetros de partida usados aquí: 1,8–2,2 mm, calidad 7/3, gravedad 3,71 m/s² y time_scale = 1/(fps × 0,0319). El pantalón usó rigidez de flexión 3000. Verificá caída con prueba_gravedad.py. No alteres topología durante la caché.
3. Cuerpo como origen activo, prenda como destino. Transfer Weights de Blender, grupos por nombre, cara más cercana interpolada (POLYINTERP_NEAREST), reemplazar. Revisá que izquierda y derecha no contaminen el lado opuesto en la entrepierna. Normalizá, máximo cuatro influencias, cero vértices huérfanos. Compará con y sin física, y con piel sola. Corregí ingle y detrás de rodilla. Después repetí el transfer y evaluá formas correctivas locales.
4. Revisá estiramiento p95 menor de 1,5 y separación del resultado respecto a la simulación de hasta 5 mm en mediana y 15 mm en p95. Objetivo de 1.500–5.000 caras por prenda. Parche, rodillera, bolsillo y franja deben deformarse con la misma red. cosidas.py espera revisión. Horneá puntadas y trama. Evitá hornear un pliegue en una axila que se abre. Esperá la revisión del pantalón antes del acabado.

## 4. Rig y movimiento

- Medí ejes, reposo y pesos antes de recolocar articulaciones. El punto de peso 1 del hombro es interno. En superficie el máximo es 0,48 y en la parte usada para ropa 0,47. La campera apenas llegaba a 0,31. Probá la acción del omóplato y clavícula sobre la manga con el brazo elevado. Conservá al menos 90 % de grosor en codo y rodilla al flexionar 90°. Usá probar_doblez.py y compará la misma pose reimportada y en el motor. Preserve Volume de Blender requiere comprobar equivalencia en el juego.
- Ensayo de cuatro huesos, musloGiroI/D y brazoGiroI/D. Reparten torsión desde la raíz hacia rodilla y codo. P99 repetido con torsion.py en muslo a 42° de 2,74 a 1,23, brazo a 90° de 2,83 a 1,12 y pantalón de 1,45 a 1,08. En juego el giro S apenas pasó de 2,62 a 2,60. Queda un pliegue oscuro junto al bolsillo izquierdo. El ensayo está en `ensayo/torsion.patch` para cuerpo.ts y `prueba-torsion.glb` para exploradora.glb. Aplicar juntos solo en copia de prueba. El parche incluye el cambio de mezcla de pliegues. Separá ese efecto al comparar.
- Conservá ritmo y postura de #560. Primero giro de 90° desde parado y caminando, ambos lados. Hoy el pie queda clavado unos 34° y el muslo llega a 42°. Usá captura de cuerpo entero con licencia, compará original y personaje a velocidad normal. Mirada, tronco, pelvis, apoyo, paso y recuperación. Evitá arrastrar el pie de carga. Después cepillo, rueda, empuje, casco y carga. Revisá la mano que gira 101° en un cuadro al quitar el casco y la palma que penetra la varilla hasta 19,9 mm. Corregí el contacto con la geometría visible. Objetivos de máximo 8 cm por cuadro de mano y 3 cm de cambio de desplazamiento en mano o pie.
- Desde la carpeta colonia-marte con dependencias del juego y Playwright, usá el servidor del juego en 5281 con la escena de entrada de #561. Ejecutá `node docs/entrega-personajes/docs/capturas/personaje-pruebas/mide.mjs 5281 resultados gira cepillo varillas` y `tela.mjs` con puerto y salida. Banco adicional en rigging-v1/banco con graba.mjs y mide.py (SciPy). Las rutas del banco presuponen esa carpeta de ejecución. Coordiná cambios de entrada/acciones.ts con #561, que ya contiene a99008c4.
- Entregá pruebas con malla y video en tiempo real. Un resultado del banco no valida el gesto. Tras Luna, revisá Tess sentada y agachada, correa, camisa y gestos propios. Aplicá el método a Nia, Vera y Teo en piezas separadas. Objetivo provisional de 60.000 triángulos por personaje. Declarar cualquier exceso.

## Cómo entregar cada mejora

Una pieza por rama y PR. Tomá como base del juego `feat/c2-primera-casa` (12dd29c7 al preparar esta entrega), actualizala antes de empezar y traé este material a una copia de trabajo. No publiques directamente sobre la base. Los ejemplos están fuera de producción. Las notas de ensayos anteriores explican el proceso. En caso de contradicción, seguí esta guía y dejá registro del motivo. Las reglas de estudio en `docs/estudio/reglas/` son propuestas técnicas. [D] señala una decisión de diseño para comprobar. No hace falta instalar agentes.

1. Guardá la versión original. Anotá archivo, escala, versión de Blender, acción del jugador, referencia y licencia. Una persona escribe cada .blend. Trabajá en una copia nueva con las texturas vinculadas por rutas relativas.
2. Reproducí el defecto y guardá un caso que falle antes de cambiarlo. Cambiá una causa por vez. Si falla dos veces por el mismo motivo, revisá el método. Conservá antes y después con la misma cámara, pose, luz, exposición y escala.
3. Entregá la fuente editable, GLB de ensayo y comandos. Reabrí el editable y reimportá el GLB en limpio. Revisá unidades, ejes, normales, tangentes, UV, escala y pivotes. Validá contra el juego y verificá que el empaquetado conserva los créditos. No copies este paquete de estudio completo a public.
4. En el PR anotá por prueba el valor anterior, el nuevo, el objetivo, el archivo o captura y el resultado. Distinguir medido, observado y pendiente. Incluí limitaciones y decisiones que necesita tomar María Paula. La aprobación visual y del movimiento queda abierta.

## Texturas, render y coste

- Revisá las UV con cuadrícula en toda la pieza y en un primer plano. Costuras en juntas o cortes reales, escala de texel uniforme entre vecinos, margen entre islas para mipmaps, sin solapes accidentales, inversión de letras ni estiramiento ≥3 según la prueba del proyecto. Identificá espejados intencionales. Si horneás iluminación, separá un mapa sin solapes.
- Horneá del modelo detallado al liviano con Selected to Active y jaula. Revisá bordes y fugas. Usá 1K o 2K según distancia, color y emisión en sRGB, normal tangente +Y, rugosidad y metal en Non-Color. Revisá a 1 m, 20 cm y con la cámara real del juego. Comprobá que el relieve no se invierta bajo luz rasante.
- Compará malla, arcilla, materiales y resultado en el navegador. Contá triángulos del GLB, vértices después de cortes UV, materiales, texturas, llamadas de dibujo y tamaño. Medí antes y después de comprimir. Meshopt y KTX2 son opciones de prueba si el cargador los admite. Compará ETC1S para color y UASTC para normales con el original.
- Misma ruta y equipo, sin Blender calculando. Objetivo de 38 fps de mediana en integrada a 1280 × 720 y menos del 10 % de pérdida. Registrar el 1 % más lento, tirones de más de 50 ms en 18 s y tiempo hasta poder jugar. Objetivos de ensayo de 50 ms, cero tirones y 8 s, respectivamente. Comparar memoria de geometrías y texturas tras entrar y salir cinco veces. Consola limpia. Anotá dispositivo, navegador, controles y qué quedó sin probar en móvil.
- Créditos de las referencias de personaje modificadas. Space Adventure de LowPolyBoy (cabeza, cabello, ojos y botas), CC BY 4.0. MakeHuman y manos de Blender Studio, CC0. Rain Rig © Blender Foundation | cloud.blender.org, CC BY 4.0, modificado para Tess. Movimiento de referencia de The 100STYLE Dataset, Ian Mason, CC BY 4.0. [Licencia CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mantener la atribución al derivar piezas.
