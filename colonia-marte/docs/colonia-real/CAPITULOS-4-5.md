# Capítulos 4 y 5 jugados con el cuerpo

Propuesta, falta el visto bueno de Paula. La lógica no cambia (`polvo-c4.ts`, `silencio-c5.ts`): cambia lo que hace la niña, sin menús ni botones.
Los costos (E: energía; V: aire, agua y comida) son valores de juego, no datos de NASA.

## Capítulo 4: la gran tormenta de polvo

| Con las manos | Qué responde | Qué aprende |
|---|---|---|
| Sube una o dos palancas de cultivo y cierra el tablero | Se encienden las luces. Bajan las agujas E y V | La batería no alcanza para todo |
| Limpia con la palma el medidor | La aguja baja, aunque Iris dice «llena» | Comprobar antes de creer |
| Se pone el casco y gira el volante de la esclusa | Silba el aire. Afuera casi no se ve | Se sale preparado |
| En la bifurcación: carga con los dos brazos una batería para las luces del atajo, o sigue el cable largo mano sobre mano | Atajo: corto, gasta E. Cable: largo, gasta V. Al final aparece el rover | Elegir qué gastar |
| Engancha el remolque, baja la puerta y cierra el refugio | El viento queda afuera | Ponerse a cubierto |
| Levanta la tapa de la bandeja | La planta muestra cómo pasó la noche | Lo que decidió tuvo efecto |

**Lógica.** `actuarPolvo(partida, polvo, accion)` recibe `estante-uno` o `estante-ambos`, `medidor`, `atajo` o `balizas` (el cable), `garaje`, `refugio` y `revisar-cultivo`. Antes de confirmar, `avisoPolvo` hace temblar la aguja y habla Tess. `costoRelativoPolvo` dice qué aguja sube o baja.

**La decisión difícil.** Con los dos estantes, el atajo agota E. Con uno, el cable agota V.

**Escenario.** Jezero (`terreno.ts`, `sombra.ts`, `huellas.ts`, la niebla de `escena.ts`). En la rama `feat/colonia-afuera`: cables y cuerda guía que ya se sigue con la mano. En `feat/colonia-entrada`: la esclusa. Faltan el rover varado (no es Iris), el garaje, el refugio y la tormenta.

**Sonidos (ElevenLabs).** Ya hay viento, ráfaga y respiración. Faltan palanca, mosquetón y polvo contra el casco.

## Capítulo 5: silencio con la Tierra

| Con las manos | Qué responde | Qué aprende |
|---|---|---|
| Gira la antena con el volante, de oído | El ruido se limpia. Sale el informe | La señal tarda en llegar |
| Lleva la batería de regreso a su cuna y la traba | Luz verde: «regreso reservado» | Dejar un plan |
| Se pone el traje y cierra la escotilla del vehículo | Vuela al polo (corte) | Sin la Tierra, decide el equipo |
| Enchufa el cable de la estación y espera, o carga las baterías a pulso | Esperar gasta V. Las baterías gastan E | Tiempo o energía |
| Clava la estaca en el hielo cercano o en el lejano. Antes puede volver a guardar el equipo | Perfora y sale un cilindro con capas | Cuánto arriesgar |
| Sujeta el hielo con correas y mueve la palanca de regreso | Vuelve a Jezero | Guardar para volver |
| Mete las manos en los guantes, revisa la muestra, conecta la manguera y abre la llave | Sube el nivel del tanque | El hielo se revisa y se trata |
| Vuelve a apuntar la antena y conecta la pieza de Iris | Llega la voz. Iris enciende | La colonia aguantó |

**Lógica.** `actuarSilencio(partida, silencio, accion)` recibe `enviar`, `plan`, `traje`, `volar`, `cargar` o `baterias`, `cerca` o `lejos` (o `retirada`), `cargar-hielo`, `volver`, `muestra`, `tanque`, `radio`, `iris` y `cierre`. `avisoSilencio` avisa antes de agotar algo. El tanque suma V: 16 si fue cerca, 34 si fue lejos.

**La decisión difícil.** El hielo lejano da más agua, pero hoy, con 50 y 50 de salida, siempre pierde (ver pregunta 2).

**Escenario.** `antena.ts` (lógica y sonido), el plato de `feat/colonia-afuera`, `estaca.ts` y la esclusa. Faltan vehículo, campamento polar, taladro [S], guantes y tanque. El campamento espera al capítulo 3 (`COLONIA-REAL.md` §5).

**Sonidos (ElevenLabs).** La antena ya los tiene. Faltan taladro, correas y agua del tanque.

## La primera pieza que propongo construir

**Seguir el cable en plena tormenta hasta el rover.** Es tu idea y cambia más lo que hace la niña: camina, agarra y busca. Prueba lo que más dudas tiene (ver poco sin asustar, manos sobre el cable). Aprovecha Jezero y la cuerda guía ya armada. Incluye tormenta, cable, batería del atajo y un rover simple. No incluye garaje ni refugio.

## Para que Paula decida

1. En la tormenta, ¿cuánto se ve? Propongo ver sus manos, el próximo poste y la luz del rover.
2. El hielo lejano hoy siempre pierde. ¿Lo dejamos como riesgo, o pedimos a Jose que la reserva de capítulos anteriores permita ganarlo?
3. ¿La niña mide 1,12 m o 1,3 m? El encargo dice 1,12; `COLONIA-REAL.md` §1 dice 1,3. Las alturas de palancas y volantes dependen de eso.
