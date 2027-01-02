# Tess, segunda versión: técnica corregida

1 ene 2027. Revisión de modelo, sombras, topología, rig y caída de la ropa.

**Estado:** espera su visto bueno. Lámina: `tess-lamina.jpg`. Video de trabajo conservado localmente. Nia, Vera y Teo no están empezados.

## 1. Lo que muestran los videos que envió, contra lo que hacíamos

Vistos en cuadros, en el navegador. No se descargaron. El cuarto se leyó en su transcripción.

| Video | Paso | Antes | Ahora |
|---|---|---|---|
| [Ropa realista](https://www.youtube.com/shorts/MBB4RZ4YPFk), Blend Tweaks | Plano con forma de T, adelante y atrás, con muchas divisiones | El suéter era el cuerpo inflado | Suéter y pantalón cortados así |
| | Borrar los costados y dejar solo los hilos que cosen | Solo camisa y pantalón | Las tres prendas |
| | El cuerpo choca, la tela cae, chocar consigo misma | Con un cálculo propio | En Blender, suéter y pantalón. La camisa sigue con el propio |
| | Calidad 10, choque 15, distancia 1 mm | No se usaba | 7, 3 y 2,2 mm: cierra igual y tarda un minuto |
| | Aplicar, dar grosor, suavizar | Sí | Sí, y después se hace la malla liviana |
| [Ropa y huesos](https://www.youtube.com/shorts/j3OEXQQDpLM) | La ropa copia los pesos del cuerpo (Data Transfer). Con pesos automáticos se deforma mal | Sin huesos | Copiados y suavizados |
| [Rig profesional](https://www.youtube.com/watch?v=XMc-qO_DaFE) | Codo y rodilla apenas doblados, controles de pie y mano, control maestro | Nada | Hecho: `controles.py` |
| [Miles](https://www.youtube.com/shorts/6O6OkKaFZLQ) | Controles en la cara | Nada | **Falta** |

Contra el manual de Blender (*Physics, Cloth, Examples, Cloth on Armature*): pide huesos primero, ropa ligada a los huesos y la tela al final. Lo hacíamos al revés.

## 2. Auditoría

| Qué | Antes | Ahora | Tope |
|---|---|---|---|
| Triángulos para el juego | 135.315 (219.987 al suavizar) | 56.889 | 60.000 |
| Piezas | 93 | 6 | |
| Caras de cuatro lados: piel, ropa, piezas | 100, 100, sin medir | 100, 100, 94 % | 95 % en lo que se dobla |
| Huesos que mueven piel | 0 | 58 | los de la niña |
| Puntos sin hueso | todos | 0 | 0 |
| Huesos por punto | 23 | 4 | 4 |
| Cruces del pantalón | 14 | 0 | 0 |
| Cruces de la camisa consigo misma | 5.612 | 825 | casi todos dentro del nudo |
| Grosor del codo a 90° | no se podía medir | 99 % | 90 % |
| Grosor de la rodilla a 90° | no se podía medir | 96 % | 90 % |
| Articulaciones contra las de Rain, misma pose | sin huesos | 0,0 mm | 0 |
| Saco contra la tela simulada, en todo el recorrido | 4,9 mm en la mitad, 24 en el 95 % | 3 a 4 mm, 13 a 16 | 5 y 15. **El brazo al frente se pasa por 1 mm** |
| Pantalón contra la tela simulada, dando un paso | 15 mm en la mitad, 51 en el 95 % | 4 mm, 15 | 5 y 15 |
| Pantalón, sentada | igual que arriba | 6,3 mm, 27 | 5 y 15. **No cumple** |
| Cintura del saco contra el pecho | igual de ancha | 18 % menos | 15 % menos |
| Gravedad de la tela | 9,81 | 3,71 | 3,71 |
| Punta de la camisa a la pierna | 3,7 cm | 1,8 y 3,2 cm | 3 cm. **Una pasa por 2 mm** |
| Manos dentro del pantalón al caminar | 30 mm con los brazos de la niña | 0 | 0 |
| Camisa dentro del pantalón al caminar | no se medía | 7,0 mm, 3 puntos en 4 de 50 cuadros | 3 mm. **No cumple en esos 4** |
| Archivo para el juego | no existía | 7,7 MB (3,5 comprimido) | 3 MB. **No cumple** |

Herramientas: `revisar_malla.py`, `probar_doblez.py`, `dobla.py` y `anda.py` (50 cuadros de la caminata, malla dibujada contra malla dibujada).

## 3. Errores encontrados, con su causa
1. **La gravedad no alcanzaba con escribirla.** Blender mueve la tela 0,0319 s por cuadro sin mirar los cuadros por segundo. Hay que poner `time_scale = 1 / (fps × 0,0319)`. Comprobado soltando un cuadrado: cae 0,46 m en medio segundo y la cuenta da 0,464 (`prueba_gravedad.py`).
2. **Blender no usaba las medidas del molde.** Toma como tamaño de la tela la forma con la que empieza; la opción *Rest Shape Key* no cambia nada en la versión 5.3, probado con un cuadrado suelto. Por eso el primer entalle del saco no se notaba. `medida.py` le da a la prenda el largo exacto del molde antes de soltarla.
3. **Mangas de la camisa con otro dibujo.** En `camisa_tela.py` un contador pisó el ancho del hilo: quedó en 2 en vez de 0,005. Los cuadros salían estirados 400 veces.
4. **Simular mientras camina arruga como papel.** La tela quieta cae limpia. Por eso va con los huesos, pero aprendiendo de la tela (punto 8).
5. **Volver a soltar la camisa en Blender la enredó.** Empieza doblada sobre sí misma. Se recalculó con su propio programa.
6. **Hombro quebrado y después encogido.** Primero giraba solo el brazo; después la clavícula subía 24 grados. Puesta al lado de Rain, casi no sube: ahora 8 como mucho.
7. **Rodete que se quedaba atrás** y pantalla del medidor en el aire: pesos viejos y una distancia mal puesta. Solo se vieron caminando y sentada.
8. **La ropa se deformaba al moverse.** Copiaba los pesos de la piel, y la tela no se mueve como la piel. Ahora se simula cada movimiento entero y de ahí salen los pesos de cada punto (`ajusta.py`) y las formas que faltan (`formas.py`). Las correas, hebillas, funda y medidor siguen a la tela.
9. **Malla rota por bajar triángulos.** Una reducción automática dejó triángulos largos en brazos, pelo y botas. Ahora se quitan anillos enteros (*Un-Subdivide*) y cada punto de la red del estudio se lleva a la superficie suave. Nada se subdivide para redondear. Las piezas duras llevan bevel de un corte.
10. **Dobladillo por fuera.** Iba derecho hacia arriba y salía por la tela: una bandeja en la cintura y una ranura negra en el puño. Ahora sigue la tela por dentro.
11. **Axila con dientes.** El pliegue de estar quieta quedaba grabado en el relieve. En la axila va solo el tejido, y la sisa tiene más aire.
12. **Rodete del revés.** Sus caras miraban hacia adentro; en el juego habría desaparecido.

## 4. Cómo se hace, en orden
1. `huesos_rain.py`, `esqueleto.py`: articulaciones desde Rain, con los nombres de la niña.
2. `graba.py`: pasa la grabación de una persona a sus huesos (sección 5). `camina.mjs`, que corría el andar del juego, quedó solo para sacar la forma de los dedos.
3. `arma.py`: huesos y pesos del cuerpo.
4. `patron_pantalon.py`, `patron_sueter.py`: moldes. `medida.py <carpeta> sueter`: le da al saco las medidas del molde. `suelta.py <prenda>`: cose y deja caer. Con `POSES=lado,frente,codo` (saco) o `POSES=zancadaI,zancadaD,sentada` (pantalón) simula los movimientos de los que aprende la ropa.
5. `camisa.py` y `rehace.sh`: la camisa atada, costuras cerradas y las dos mallas.
6. `pinta.py`: trama, costuras, parches y desgaste, en metros sobre el molde.
7. `termina.py`, `cabeza.py`, `cara.py`, `hornea.py`: piezas, banda, pelo, cejas, ojos e imágenes.
8. `matrices.py`, `ajusta.py`: pesos aprendidos de la tela. Después se repite el paso 7.
9. `formas.py`, `recorrido.py`, `anda.py`, `video.py`, `exporta.py`: formas, recorrido medido, caminata medida, video y archivo del juego. `cierre.sh` corre todo lo que sigue a las simulaciones. `axila.py` mira las axilas de cerca.

`rain_dobla.py` y `contra_rain.py` comparan huesos y cuerpo con los del estudio.

`gris.py` muestra una prenda en gris por los cuatro lados. Para Nia, Vera y Teo cambian los moldes, los colores y las herramientas; el resto sirve igual.

Telas: valores de los ajustes que trae Blender para mezclilla (pantalón) y algodón (camisa). El tejido del suéter es **[D]**: algodón más pesado y menos flexible.

**Archivos:** `modelo/tess.glb` va al juego. Los de Blender están en `modelo/`, sin subir por su peso. Los moldes y cómo cayeron, en `telas/`.

## 5. Cómo camina, contra `docs/ERRORES-DE-MOVIMIENTO.md` (2 ene 2027)
Antes usaba el andar del juego, hecho para el cuerpo de la niña: promediado y agrandado. Ahora es **una toma seguida de una persona** (100STYLE, Neutral_FW, cuadros 3765 a 4095), sin promediar. `paso.py` mide la lista; `junta.py` arma el video con la persona al lado.

| Qué | Antes | Ahora | Tope |
|---|---|---|---|
| Entre tobillos, lo menos | 8,8 cm | 11,3 cm | 11 (sus caderas miden 16,3) |
| Cara contra el horizonte | 6,9° arriba, fija | de −1,2° a 4,8° | 5° |
| Giro que cambia de golpe | 6,8° | 3,5° | 5° |
| Rodilla fuera de su eje | 0,7° | 1,6° | 5° |
| Codo fuera de su eje | 3,5° | 0° | 5° |
| Pecho hacia adelante, medio | 2,3° | 1,3° | 1 a 2° |
| Rodilla por fuera de cadera y pie | 0,3 cm | 2,0 cm | 2,5 [D]; la persona, 4,4 a 5 |
| Pie que apoya, por cuadro | 0,1 mm | 0,3 mm | no resbala |
| Manos dentro de la ropa | 0 | 0 | 0 |

Lo que se cambió de la grabación: 15 % más lenta [D], cada pierna por su carril, menos de la mitad del cabeceo (la persona miraba hasta 13° abajo) y los brazos desde la postura de Tess.

**Errores nuevos, para la lista general:**
- Un andar hecho para un cuerpo no sirve para otro: el de la niña, puesto en una adulta, mete las manos en los muslos y junta los pies.
- Abrir los brazos para que no toquen tapa el problema y deja postura de vaquero. Se parte de la postura parada y se mide la mano contra la ropa.
- El hombro casi no sube con el brazo. Levantado 24° por una regla de memoria, parecía encogerse. Se compara con Rain en la misma pose.
- Medir cambios por cuadro sin decir a cuántos cuadros por segundo da números cuatro veces distintos. Los topes de la lista son a 60.

**Para rehacer el andar:** `python graba.py <carpeta> modelo/grabacion/Neutral_FW.bvh modelo/grabacion/Neutral_ID.bvh`, con lo de `modelo/trabajo/` en la carpeta; después `final.sh <carpeta> solo`. Los `.json` van en el repositorio; las grabaciones, los `.blend` y los datos pesados están solo en esta computadora. Estas copias no se probaron rehaciendo a Tess desde cero.

## 6. Qué falta o no se probó
- El visto bueno de María Paula.
- Verla dentro del juego: su luz, el acabado Wish y los cuadros por segundo. El archivo se abrió en Blender, no en el juego.
- Bajar el archivo de 3 MB. Comprimido con meshopt queda en 3,5; el juego hoy usa gzip (rama `perf/modelos-comprimidos`), sin probar con este archivo.
- Sentada, la camisa se estira hasta 1,5 veces y queda un punto dentro del pantalón.
- De costado, el canalé del saco forma una espiga donde se cosen delantero y espalda: es el entalle del molde.
- Las formas de las poses están en el archivo; el juego todavía no las llama.
- La caminata grabada es la del video. El juego mueve a todos con el andar de la niña: para la tripulación hace falta poder darle a cada persona su grabación.
- No se midió agachada del todo, solo sentada.
- Controles de la cara, y manos agarrando algo.
- El movimiento de la camisa es un péndulo con 3,71 m/s², no tela simulada.

## 7. Crédito obligatorio
"Rain Rig © Blender Foundation | cloud.blender.org", CC BY 4.0, modificado. De Ellie ya no queda ninguna pieza en Tess: las cejas ahora son propias. Caminata: The 100STYLE Dataset, Ian Mason, CC BY 4.0.
