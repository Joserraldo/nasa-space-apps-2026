# Un personaje: cómo se prueba

Sección para `docs/COMO-SE-PRUEBA.md`, que lleva Mecánicas. Revisión del 2 de enero de 2027.

**Regla:** una prueba sirve si falla donde ella ya vio el error. Las tres marcadas con  se corrieron el 2 ene 2027 sobre `muestra/cruza-como-persona`. **[D]**: tope elegido por Claude, sin fuente.

`node docs/capturas/personaje-pruebas/mide.mjs <puerto> <carpeta> [gira cepillo varillas]`

## Movimiento
| Prueba | Cómo se mira | Pasa con | Niña de hoy |
|---|---|---|---|
| Girar parada y arrancar de costado | Parada, tocar A, D y S; piernas de cerca, cuadro por cuadro | Cuerpo girado sobre el pie apoyado: 10 grados o menos [D]. Pie apoyado que gira: 0. Cambio del tobillo: 3 cm o menos | **Falla hoy:** 34 grados; el pie apoyado gira a 149 grados por segundo; 3,1 cm |
| Cada gesto de uso, cuerpo entero | Recorrido de cadera, tronco, hombros, cabeza y los dos brazos, al lado del de la persona grabada | Cada parte recorre al menos la mitad que en la persona [D] | **Falla hoy (cepillo):** cadera 1 cm, tronco gira 1,3 grados, hombro izquierdo 0, mano izquierda 0,6 cm. Falta la persona grabada para comparar |
| Manos contra lo que tocan | Malla dibujada de la mano contra **toda** la pieza: hoja, varillas, pernos y rueda | 5 mm o menos adentro [D] | **Falla hoy:** 19,9 mm en las varillas al cerrar la de afuera; 13,1 al abrir la de adentro; 12,4 en la rueda al cerrarla. `encimado.mjs` no lo veía: no mide las varillas |
| Caminar, correr, frenar | `ERRORES-DE-MOVIMIENTO.md`, secciones 2, 3 y 8 | Sus topes | No se repitió |
| Escalones | Subir y bajar la casa, de costado y de cerca | Suela: 0,5 cm adentro o menos | Filmado, no medido |

## Articulaciones y ropa
| Prueba | Cómo se mira | Pasa con | Niña de hoy |
|---|---|---|---|
| Tela de la manga al usar cosas | Lados de la malla contra su largo quieta, en todo el gesto | 99 % por debajo de 1,5 veces [D] | **Falla hoy:** 1,75. Con la ropa v2: 1,62, tampoco pasa |
| Torsión del brazo | Giro del hueso sobre sí mismo | Por comparar con la persona grabada | 65 grados el brazo; la muñeca se dobla 43 |
| Grosor en rodilla y codo | `nina-ropa-v2/mide.py`, en todo el recorrido | Pierde 5 % o menos [D] | No pasa muy doblados |
| Tela con cuerpo y consigo misma | `nina-ropa-v3/control.py`, quieta y en cada pose | 0 cruces | Pantalón v3: 0 quieto. Dando un paso: 0. Subiendo y agachada **no pasa**: 82 y 216 caras cruzan el cuerpo |

## Malla y texturas
| Prueba | Cómo se mira | Pasa con | Niña de hoy |
|---|---|---|---|
| Cuadrados | En Blender, antes de exportar: un .glb siempre trae triángulos | 0 triángulos en la ropa; 95 % en piel y piezas | No pasa: piel de la cara 76 %, refuerzos 87 % |
| Puntos repetidos, caras dobladas | `control.py` | 0 | Sin medir en la malla de origen |
| Anillos donde dobla | Lámina de malla de cerca: rodilla, codo, cadera, hombro | Un anillo en el pliegue y dos a cada lado [D] | No pasa: usa la red del cuerpo |
| Caras alargadas, más de 3 a 1 | `control.py` | Menos de 10 % | No pasan: cara 19 %, botas 30 %, pelo 22 % |
| Triángulos | Persona entera | 60.000 o menos | No pasa: 242.878 |
| Huesos por punto, puntos sin hueso | `revisar_malla.py` | 4 o menos; 0 | Pasa (medido el 27 dic) |
| Texturas | Tamaño, puntos por centímetro, peso | Peso 3 MB o menos | 3,23 MB. Puntos por centímetro: sin medir |

## Sombra, física y fluidez
| Prueba | Cómo se mira | Pasa con | Niña de hoy |
|---|---|---|---|
| Sombra propia | De costado se distinguen pelo, brazos y mochila; apoyo bajo cada pie; ella se oscurece en la sombra de otra cosa | Las tres | Sin revisar en esta ronda |
| Lo que cuelga | Pelo, tela y mochila caen a 3,71 m/s² y frenan | Medir la caída | Sin medir |
| Fluidez con ella | `jugar.mjs`, antes y después, sin otra cosa calculando | Empeora 10 % o menos | Sin medir: había otros cálculos corriendo |

## Lo que solo decide ella
Si se ve natural. Siempre en video, con la persona grabada al lado. Ningún número lo reemplaza.
