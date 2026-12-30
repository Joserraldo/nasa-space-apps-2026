# Capítulo 2: el recorrido completo

Rama `feat/colonia-capitulo-2`, sobre `integra/salas-y-velocidad`. Une puerta, entrada, exterior y refugio en los tres sitios que ella puede elegir.

## Qué hace la niña

| Tramo | Lugar | Qué hace | Aviso a la historia |
|---|---|---|---|
| `llega` | Entrada | Cierra, cepilla el polvo, da aire, abre adentro y se quita el casco. Iris dice que queda poca energía: casco, cierra adentro, saca el aire y sale. | — |
| `campo` | Afuera | Abre los tres paneles, gira y barre hasta la mitad de la energía. Luego apunta la antena y llega el aviso de tormenta. Vuelve a la casa. | `panel-abierto`, `antena-apuntada` |
| `esclusa` | Entrada | Cierra, da aire, pasa y toma las manijas del túnel. | — |
| `refugio` | Refugio | Mira el medidor, llena seis bolsas y cierra la puerta. Pasa la tormenta y la abre. | `iris-revisada`, `refugio-cerrado` |
| `informe` | Afuera | El satélite se movió: apunta otra vez la antena y sale el informe. | `informe-enviado` |
| `sello` | Entrada | Cierra, da aire y mira que la aguja no baje. Llega la respuesta de la Tierra. | `sello-revisado`, `respuesta-leida` |

"Omitir", o un lugar que no se pueda dibujar, lleva a las tarjetas de antes.

## Los tres sitios

La entrada y el refugio son iguales en los tres. Afuera, cada sitio tiene su plano en `src/scenes/colonia/afuera/plano.ts`, en metros desde el centro del claro de la casa:

- **Llanura central:** el de siempre, sin cambios.
- **Junto a Perseverance:** la fila de paneles va entre la casa, el rover y el borde, con 2,25 m entre paneles en vez de 3,1. La antena va al otro lado de los escalones.
- **Pie de la pared sur:** la fila va al noroeste, lejos de la pared, y la antena más al norte.

En los tres, la fila cruza la dirección del Sol, y ni la casa ni el rover tapan los paneles. `tests/unit/afuera-sitios.test.ts` lo revisa junto con rocas, borde, escalones, giro de los paneles y el paso por la cuerda.

El aro señala ahora el poste de cada panel, que es donde se usa, y el pie de los escalones mientras ella está arriba.

## Dónde está cada cosa

- `src/ui/organisms/colonia-ruta.ts`: el orden, sin pantalla. Dado el estado de un lugar, dice qué sigue.
- `src/ui/organisms/colonia.ts`: abre un lugar a la vez, pone la tecla, la frase de arriba y el aro, y avisa a la historia.
- `src/game/main.ts`: `tramoColonia` y `verColonia`. La partida se guarda con cada aviso.
- Entrada: `abrirTunel`, `salir`, evento `sale` y `tunel`. Refugio: la rueda de la puerta. Afuera: abre con la casa ya inflada y recuerda los paneles.
- Textos: `colonia.*` en `data/story/i18n/en.json` y `es.json`.

## Decisiones

- Se cambia de lugar al cruzar una puerta, a oscuras. Solo hay un lugar en memoria.
- La puerta de la casa no se ofrece hasta que hay motivo para volver.
- La salida por la esclusa después de la tormenta se salta con un cambio a oscuras: ya la hizo una vez.
- Al salir, la puerta de adentro se cierra desde cualquiera de los dos lados; ella entra a la esclusa y tira de la hoja.
- Abrir la casa ya no se cancela por seguir empujando hacia adelante; solo al ir hacia atrás.

## Cómo probarlo

`npm run dev` y abrir `/spikes/mundos/index.html?mundo=colonia&lang=es`. Con `&tramo=campo|esclusa|refugio|informe|sello` empieza más adelante, y con `&sitio=cerca-de-perseverance|pie-de-la-pared-sur` se cambia de sitio. Solo el exterior con la casa inflada: `?mundo=afuera&casa&sitio=…`. En el juego: capítulo 2, cualquier sitio.

Pruebas: `tests/unit/colonia-ruta.test.ts` (la historia llega al final en las tres dificultades; textos en los dos idiomas) y la puerta en `refugio-usos.test.ts`.

Comprobado con un robot que sigue el aro, a cuatro veces la velocidad: todos los tramos en el juego real, por partes y a partir de partidas guardadas, con teclas y con toque, horizontal y vertical. Cerrar y volver lleva al mismo tramo.

## Lo que falta

- Una partida seguida de principio a fin sin recargar, por una persona y en un teléfono de verdad.
- Junto a Perseverance, un giro en el sitio mueve la mano 9,3 cm en un cuadro (tope 8). Es el cambio de fase al girar de `personas/andar.ts`, no del sitio.
- Al cerrar el juego se vuelve al comienzo del tramo, no al punto exacto; los paneles vuelven listos (paso 3).
- Las frases nuevas no están grabadas y los sonidos son los que ya tenía el juego (paso 4).
- Junto a la esquina del banco, camino al casco, 2 de 25 comienzos se quedan trabados hasta que se mueve la palanca.
- La opción vieja del refugio habla de "apagar el invernadero", que en este recorrido no existe.
- En vertical, al entrar al refugio la cámara queda muy cerca de su hombro hasta que camina.
