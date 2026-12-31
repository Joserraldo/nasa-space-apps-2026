# Capítulo 2: por dónde seguir (31 de diciembre de 2026)

Rama `feat/colonia-capitulo-2`, con `feat/c2-primera-casa` ya traída. El PR va hacia `feat/c2-primera-casa`. El detalle está en `CAPITULO-2-RECORRIDO.md`.

## Hecho

- El recorrido completo en los tres sitios, con teclas y con toque. Al cerrar y volver, sigue donde estaba.
- La demora en la primera puerta era del juego: en el porche, "adelante" no era lo que mostraba la imagen.
- Los cuatro pedidos de Paula del 30 de diciembre (#471): estacas y postes, aire a medio entrar, frase del traje y tecla de la antena.
- Otro agente lo revisó. Se arregló todo lo que encontró: la historia seguía en pausa, el sello se quedaba esperando con la puerta de adentro abierta, y al volver había paneles que ella no abrió.
- El aro señala bien lo que no se ve. Antes, con la casa a la espalda, seguirlo la llevaba de costado sin fin.
- Con las animaciones apagadas, las frases duran lo mismo que con ellas. Antes duraban 0,25 s.

## Comprobado

- Capítulo entero en un teléfono virtual (Android 14, 360×720), con el dedo y a velocidad normal: unos 10 minutos en llanura. Usa la gráfica de la computadora, así que no dice cómo irá en un teléfono modesto.
- `aro-casa.mjs`: con el dedo mantenido vuelve a la casa 126 de 126. A pulsos muy cortos, 118 de 126.
- Partida entera con el código final, de la bola a "¡Misión cumplida!" y sin recargar: llanura central y pared sur con teclas, Perseverance con toque vertical.
- `retomar-capitulo2`: cierra y vuelve cada nueve segundos en los tres sitios, y queda igual.
- `revisar-mundo` en entrada, afuera y refugio: cámara, manos, cuerpo y errores pasan. El tiempo por cuadro en computadora no pasa en la gráfica integrada (30 a 42 ms, tope 26,3), y **tampoco pasaba antes** de estos cambios. En una dedicada va de 2,5 a 4,6 ms.
- Pruebas: pasan 1295. Fallan las tres de `audio-carpetas`, que ya fallaban en Windows.

## Sin comprobar

- Que lo juegue una persona, y en un teléfono de verdad.
- Los sonidos con altavoces.

## De otros

- #556 (María Paula) y este PR cambian `en.json` y `es.json`: el que se una segundo resuelve el conflicto.
- María Paula, `personas/andar.ts`: si los dos pies quedan lejos del cuerpo a la vez, la línea que adelanta la fase (`this.fase + z.apoyo - f`) la mueve dos veces en el mismo cuadro. Siempre levanta el mismo pie y ella no arranca hasta soltar la tecla. Con un `break` después del primer pie se destrabó en la prueba, pero cambian algunas pausas: hay que mirarlo con ojos. No se tocó.
- María Paula: el salto de fase al girar en el mismo archivo (la mano se mueve 9,3 cm en un cuadro; tope 8).
- Santiago: revisar los cambios en `src/audio/mezclador.ts` y `src/game/guardado.ts`, y mirar juntos el orden de los pasos (#543).
- Las frases nuevas no tienen voz grabada.
- Después: plano nuevo de la entrada y plano de la torre de comunicaciones.
