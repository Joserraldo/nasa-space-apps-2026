# Que el exterior pese menos

**Qué hace:** la casa, el rover e Iris se dibujan con la mitad de triángulos o menos. Pedido de Paula en #471, punto 2.

| | Antes | Ahora, en la peor vista |
|---|---|---|
| Casa | 244 714 | 119 831 |
| Rover | 90 616 | 43 400 (está a 37 m; de cerca, 78 808) |
| Iris | 73 692 | 40 336 |
| **Los tres** | **409 022** | **203 567** |

La peor vista es a 1 m de la casa, con Iris al lado. Junto al rover quedan unos 148 000. La escena entera pasa de 2,00 a 1,75 millones por cuadro, contando las sombras.

## Cómo
- **Tres niveles por pieza:** de cerca, con 2 mm de error; de lejos, con 8 mm; de muy lejos, con 25 mm. Cada pieza usa uno más liviano solo cuando ese error mide cerca de un píxel en esa pantalla y con ese lente (`src/scenes/jezero/niveles.ts`).
- **No se movió ningún vértice:** solo se eligió qué triángulos quedan (`tools/aligerar-exterior.mjs`; ahí está cómo repetirlo desde los originales).
- **La tela dorada refleja**, así que en ella pesa más la luz que el sitio. Se simplifica mirando cinco momentos, de plegada a llena. Junto a la tapa del fondo, de cerca, no se quita nada.
- **Las caras planas conservan su luz.** Al quitar un canto redondeado, la esquina de la cara se quedaba con la luz del canto y aparecía un corte en diagonal: lo vio Paula en las placas junto a la casa, que quedaban torcidas 25°. Ahora cada esquina recupera la luz que había ahí en el original (5,1°, contra 5,0°). Son las mismas caras; solo se añaden puntos.
- **La casa ya no se dibuja dos veces.** Sus piezas rígidas se pintaban antes solo en profundidad. Sin eso, el cuadro tarda lo mismo.

## Qué medí
- 18 fotos con la misma cámara, a 1 y a 5 m, tres por objeto, y 9 de la casa plegada y a medio inflar. A 1 m, `exterior-liviano.jpg`: izquierda antes, derecha ahora. Cambian bordes de un píxel y algún brillo de la tela.
- `revisar-mundo afuera 25 2` pasa: cámara 12,7 cm, mano 7,6 cm, peor cuadro 8,8 ms.
- `tests/unit/jezero-niveles.test.ts` falla si vuelven a pasar de la mitad.

## Qué falló en el camino
- Quitar lo que nunca se ve desde afuera: solo ahorraba un 2 %.
- Simplificar la tela solo por distancia: a 1 m se veían triángulos alargados.

- Mirar solo mi pantalla: a 5 m no llegaba a los niveles lejanos y no vi el corte. Ahora las fotos se repiten obligando cada nivel (`placas-luz.jpg`: original, con el corte, corregido).

## Qué NO probé
- Un teléfono de verdad. Ahí la doble pasada de la casa sí podía ahorrar algo; si va más lento, es lo primero que hay que mirar.
- El cambio de nivel en movimiento lo cuida la prueba, pero no lo grabé en video.

## Lo que más pesa ahora
La niña, 280 598, y la copia que hace su sombra, 257 734. Después, suelo y piedras, unos 458 000.
