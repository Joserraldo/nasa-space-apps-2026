# Capítulo 2: por dónde seguir (30 de diciembre de 2026)

Rama `feat/colonia-capitulo-2`, sobre `integra/salas-y-velocidad`. Sin PR y sin unir. El detalle está en `CAPITULO-2-RECORRIDO.md`.

## Hecho

- El recorrido completo en los tres sitios, con teclas y con toque.
- Al cerrar y volver, ella sigue donde estaba y todo queda como lo dejó: `src/game/guardado-recorrido.ts`.
- Los sonidos grabados de cada lugar: `src/game/sonido-colonia.ts` y `mezclador.muestras()`.
- Al entrar al refugio la cámara ya no queda pegada a su hombro.
- El aro de la puerta de la casa la lleva alrededor de la casa y de la baranda: `src/scenes/jezero/camino.ts`.
- Los dos comienzos "trabados" del casco no eran un fallo: es un rincón cerrado al que no se llega jugando.

## Comprobado

- Tipos sin errores. Todas las pruebas pasan, menos las tres de `audio-carpetas`, que ya fallaban en Windows.
- Llanura central, con teclas: un robot fue de la bola en el suelo a "¡Misión cumplida!" sin recargar. Fue **antes** del último cambio del aro, y para llegar a la primera puerta el robot llevaba una ayuda propia.
- Cerrar y volver, cada ocho o nueve segundos, en entrada, exterior, esclusa y refugio: vuelve igual.

## Sin comprobar

- **Una partida entera con el código final en los tres sitios.** Quedó corriendo al cerrar la sesión. Junto a Perseverance (toque, vertical) ya había entrado a la casa. En la llanura central y en la pared sur el robot seguía sin llegar a la primera puerta.
- Volver a pasar `revisar-mundo` en entrada, afuera y refugio después de juntar todo.
- Escuchar los sonidos con altavoces, y jugarlo en un teléfono de verdad.

## Lo siguiente, en orden

1. Ver por qué se demora en la primera puerta, junto a los escalones: puede ser el robot (solo anda en ocho direcciones) o que ella no resbala por la baranda. Correr `tests/visual/jugar-capitulo2.mjs` en los tres sitios; las instrucciones están arriba del archivo.
2. `tests/visual/retomar-capitulo2.mjs` prueba cerrar y volver.
3. Que lo juegue una persona. Luego, abrir el PR si José lo pide.

## De otros

- José: los controles de GitHub no arrancan desde las 18:21 UTC del 30 de diciembre; mirar Billing y Actions.
- María Paula: el salto de fase al girar en `personas/andar.ts` (la mano se mueve 9,3 cm en un cuadro; tope 8).
- Santiago: revisar los cambios en `src/audio/mezclador.ts` y `src/game/guardado.ts`.
- Las frases nuevas no tienen voz grabada.
- Después: plano nuevo de la entrada y plano de la torre de comunicaciones.
