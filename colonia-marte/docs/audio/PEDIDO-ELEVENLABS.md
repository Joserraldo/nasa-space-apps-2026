# Pedido de voces a ElevenLabs

> **No grabar todavía (recomendación de Claude del 27 dic; Paula no lo decidió).** Los capítulos 4, 5, el final y los extras van a cambiar su forma de jugarse y con eso sus textos; grabar ahora gastaría créditos dos veces. Este documento es solo una **lista de referencia**.
> **Licencia de los efectos: abierta.** Los términos de ElevenCreative (actualizados el 18 dic) permiten usar los efectos dentro de un juego, pero no ofrecerlos como archivos aislados ni como parte de una biblioteca, y este repo es público. Lo deciden Paula y José; mientras tanto no se suben más efectos sueltos.

Actualizado: 2026-11-30. Voces que faltan por grabar, en inglés y español.

## Antes de generar: licencia

Revisado el 30 nov (páginas de ElevenLabs actualizadas el 09 oct 2026). Falta confirmarlo con una persona:

- **Efectos:** los [términos de ElevenCreative](https://elevenlabs.io/creative-terms) permiten usarlos dentro de un juego, pero **no** distribuirlos como archivos sueltos. Hoy están como archivos en este repo público.
- **Música:** los [términos de Eleven Music](https://elevenlabs.io/eleven-music-model-specific-terms) para el plan Starter son de uso individual, excluyen los juegos de estudio y prohíben crear bibliotecas de música para terceros. Un repo público probablemente entra ahí.
- **Voces:** esas páginas no las cubren; faltan por revisar los Términos de Servicio. Ninguna página habla de repos públicos ni de hackatones.

## De dónde sale esta lista

- Se calculó sobre la punta de la pila `feat/extra-outpost` (`35af4158`, #479 a #487), contra `src/audio/archivos.json`.
- Incluye líneas de diálogo (por página, como las lee el juego), opciones y tarjetas de capítulo.
- **No incluye** los comentarios de la tripulación (`tripulacion.ts`, el juego aún no los muestra), las tarjetas de ciencia, otros textos que dependan de la partida, ni efectos o sonidos de la UI v2.
- Los PR de #482 en adelante pueden cambiar textos: **generar cada capítulo solo cuando esté fusionado**.
- Capítulo 3: no le falta ninguna.
- **Capítulo 1: no grabar por ahora.** Con la unión S0 la escena donde Iris se equivoca ya no aparece, así que esos 11 audios no se usan (revisión de Jose en #488).

## Costo estimado

| Parte | Audios | Caracteres |
|---|---|---|
| Capítulo 2: Llegada a Jezero | 14 | 493 |
| Capítulo 4: tormenta de polvo (#482) | 65 | 2 335 |
| Capítulo 5: silencio con la Tierra (#483) | 84 | 3 338 |
| Final: llegan las familias (#484) | 54 | 2 321 |
| Extra: polo sur de la Luna (#485) | 70 | 3 376 |
| Extra: lado visible de la Luna (#486) | 62 | 3 195 |
| Extra: puesto sorpresa (#487) | 54 | 3 084 |
| **Total** | **403** | **18 142** |

Estimando 1 crédito por carácter: la cuenta tenía **16 875 créditos libres** el 30 nov (plan Starter, 40 000 al mes). **El total no cabe.** La historia (capítulos 1 a 6) suma 8 487; las misiones extra, 9 655.

Orden propuesto: 1) capítulo 2 (ya está en la base), 2) capítulos 4, 5 y Final según se fusionen, 3) extras.

## Cambios del 25 dic (a revisar con la rama `feat/capitulos-4-a-final`)

- **Mensaje de cierre:** ahora dice «¡Terminaste la historia!» y no tiene grabación; falta agregarlo a esta lista cuando esa rama se una.
- **Derrotas de los capítulos 4 y 5:** son las claves `juego.capitulo.c4.fallo.*` y `juego.capitulo.c5.fallo.*`. Las filas de «tarjeta de capítulo» de esos dos capítulos que aparecen abajo son las anteriores: **no grabarlas**.
- **Extra polo sur / lado visible (`extra-luna-vera`), en inglés:** el texto dice «2.3 times» y al paginar el juego lo corta en «2.» y «3 times», por el punto decimal. Hay que arreglar `paginateLine` (`src/ui/organisms/crew-dialogue.ts`, de Paula) o escribir «2 point 3»; recién entonces grabar esa línea.
- **Voz `jezero-call`:** queda fuera de esta lista.
- Los totales ya descuentan el capítulo 1.

## Común a todas las fichas

- **Tipo:** voz. **Duración:** la que pida el texto, sin silencios largos al inicio ni al final.
- **Carácter:** claro, cálido y pausado, para niños de 7 a 10 años.
- **Volumen relativo:** igual al de las voces ya publicadas.
- **Voces:** las mismas de `assets/LICENCIAS.md` (narrador Ingrid, Iris Daniela Valentina, Tess Diana, Nia Luz Dary, Vera Azul, Control Lucciano, Teo Agustín). Modelo `eleven_v4`.
- **Prompt (en inglés):** `Read this line for a children's science game, ages 7 to 10: warm, clear, unhurried.` seguido del estilo de la voz en `docs/GUION-AUDIO.md`.
- Al agregar un archivo, registrar el texto exacto en `src/audio/archivos.json` y actualizar `tests/unit/game-recordings.test.ts`.

## Capítulo 2: Llegada a Jezero

| id (`voz/{idioma}/<id>.m4a`) | voz | dónde suena | inglés | español |
|---|---|---|---|---|
| `c2-viaje` | vera | diálogo `c2.viaje` | Our message needs 4 to 20 minutes to reach Earth. | Nuestro mensaje tarda de 4 a 20 minutos hasta la Tierra. |
| `historia-mientras` | narrador | opción `historia.mientras` | Work while we wait | Trabajar mientras esperamos |
| `c2-tarea` | tess | diálogo `c2.tarea` | While it travels, check the module seals. | Mientras viaja, revisa los sellos de los módulos. |
| `historia-sellos-puerta` | narrador | opción `historia.sellos.puerta` | Check the air door | Revisar la puerta de aire |
| `historia-sellos-tubos` | narrador | opción `historia.sellos.tubos` | Check the water pipes | Revisar las tuberías de agua |
| `c2-respuesta` | control | diálogo `c2.respuesta` | The seals are tight! And Earth answered: well done, crew. | ¡Los sellos están firmes! Y la Tierra respondió: bien hecho, tripulación. |
| `historia-leer` | narrador | opción `historia.leer` | Read the reply | Leer la respuesta |

## Capítulo 4: tormenta de polvo (#482)

| id (`voz/{idioma}/<id>.m4a`) | voz | dónde suena | inglés | español |
|---|---|---|---|---|
| `c4-mapa` | vera | diálogo `c4.mapa` | Look! Dust is dimming the Sun. | ¡Mira! El polvo tapa el Sol. |
| `c4-mapa-2` | vera | diálogo `c4.mapa` | The rover stopped moving. | El rover se detuvo. |
| `c4-accion-ubicar` | narrador | opción `c4.accion.ubicar` | Find the rover | Ubica el rover |
| `c4-accion-nasa` | narrador | opción `c4.accion.nasa` | Real Opportunity data | Dato real de Opportunity |
| `c4-nasa-polvo` | vera | diálogo `c4.nasa.polvo` | Dust blocked sunlight from Opportunity's panels. | El polvo tapó la luz de los paneles de Opportunity. |
| `c4-nasa-ultima` | vera | diálogo `c4.nasa.ultima` | It last called Earth on June 10, 2018. | Su última señal llegó el 10 de junio de 2018. |
| `c4-bateria-vera` | vera | diálogo `c4.bateria.vera` | Little power now. No solar power after dark. | Ahora hay poca energía. De noche no habrá energía solar. |
| `c4-bateria-nia` | nia | diálogo `c4.bateria.nia` | The air and water pumps need power through the night. | Las bombas de aire y agua necesitan energía toda la noche. |
| `c4-accion-estanteuno` | narrador | opción `c4.accion.estanteUno` | Power one grow rack | Enciende un estante de cultivo |
| `c4-accion-estanteambos` | narrador | opción `c4.accion.estanteAmbos` | Power both grow racks | Enciende ambos estantes |
| `c4-medidor-iris` | iris | diálogo `c4.medidor.iris` | I think the battery is full. Is it? | Creo que la batería está llena. ¿Lo está? |
| `c4-accion-medidor` | narrador | opción `c4.accion.medidor` | (ya grabado) | Mira el medidor |
| `c4-accion-tess` | narrador | opción `c4.accion.tess` | Ask Tess | Pregúntale a Tess |
| `c4-medidor-tess` | tess | diálogo `c4.medidor.tess` | See that low bar? Trust the meter. | ¿Ves esa barra baja? Confía en el medidor. |
| `c4-lectura` | tess | diálogo `c4.lectura` | The battery is low. | La batería tiene poca carga. |
| `c4-traje` | nia | diálogo `c4.traje` | Check your suit. | Revisa tu traje. |
| `c4-accion-traje` | narrador | opción `c4.accion.traje` | Check the suit | Revisa el traje |
| `c4-esclusa` | nia | diálogo `c4.esclusa` | Follow the lit markers back. | Sigue las balizas al volver. |
| `c4-accion-salir` | narrador | opción `c4.accion.salir` | Go outside | Sal al exterior |
| `c4-ruta` | tess | diálogo `c4.ruta` | The short route needs lights. The marked route takes longer. | La ruta corta necesita luces. La ruta señalizada tarda más. |
| `c4-accion-atajo` | narrador | opción `c4.accion.atajo` | Take the shortcut | Toma el atajo |
| `c4-accion-balizas` | narrador | opción `c4.accion.balizas` | Follow the markers | Sigue las balizas |
| `c4-garaje` | nia | diálogo `c4.garaje` | Rover inside. | El rover está adentro. |
| `c4-accion-garaje` | narrador | opción `c4.accion.garaje` | Close the garage | Cierra el garaje |
| `c4-refugio` | nia | diálogo `c4.refugio` | Come in while the dust settles. | Entra mientras baja el polvo. |
| `c4-accion-refugio` | narrador | opción `c4.accion.refugio` | Enter the shelter | Entra al refugio |
| `c4-cultivo-uno` | nia | diálogo `c4.cultivo.uno` | That tray rested. Let's turn its light back on. | Esa bandeja descansó. Volvamos a encender su luz. |
| `c4-accion-revisar` | narrador | opción `c4.accion.revisar` | Check the tray | Revisa la bandeja |
| `c4-cultivo-ambos` | nia | diálogo `c4.cultivo.ambos` | The plants stayed lit. Let's check their water. | Las plantas tuvieron luz. Revisemos su agua. |
| `c4-tarjeta` | narrador | tarjeta de capítulo | Chapter 4: The great dust storm. Keep the colony running and bring the rover home. | Capítulo 4: La gran tormenta de polvo. Mantén la colonia activa y trae el rover de vuelta. |
| `c4-tarjeta-2` | narrador | tarjeta de capítulo | Chapter 4: The great dust storm. The rover is home. The plants made it, too. | Capítulo 4: La gran tormenta de polvo. El rover volvió. Las plantas también están a salvo. |
| `c4-tarjeta-3` | narrador | tarjeta de capítulo | Chapter 4: The great dust storm. The power ran out. We stopped safely and went back to shelter. | Capítulo 4: La gran tormenta de polvo. Se acabó la energía. Nos detuvimos a salvo y volvimos al refugio. |
| `c4-tarjeta-4` | narrador | tarjeta de capítulo | Chapter 4: The great dust storm. The air ran out. We stopped safely and went back to shelter. | Capítulo 4: La gran tormenta de polvo. Se acabó el aire. Nos detuvimos a salvo y volvimos al refugio. |

## Capítulo 5: silencio con la Tierra (#483)

| id (`voz/{idioma}/<id>.m4a`) | voz | dónde suena | inglés | español |
|---|---|---|---|---|
| `c5-control` | control | diálogo `c5.control` | Signals take minutes to cross the space between our planets. | Las señales tardan minutos en viajar entre nuestros planetas. |
| `c5-accion-nasa` | narrador | opción `c5.accion.nasa` | Real NASA data | Datos reales de NASA |
| `c5-nasa-demora` | control | diálogo `c5.nasa.demora` | Perseverance's landing signal took 11 min 22 s to reach Earth. | La señal de Perseverance tardó 11 min 22 s en llegar. |
| `c5-antena-c2` | tess | diálogo `c5.antena.c2` | Your antenna is ready to send. | Tu antena está lista para enviar. |
| `c5-accion-enviar` | narrador | opción `c5.accion.enviar` | Send the report | Envía el informe |
| `c5-antena-nueva` | tess | diálogo `c5.antena.nueva` | The new antenna is ready to send. | La nueva antena está lista para enviar. |
| `c5-plan-vera` | vera | diálogo `c5.plan.vera` | The Sun will get between us. Keep the plan here. | El Sol quedará en medio. Deja el plan aquí. |
| `c5-nasa-conjuncion` | vera | diálogo `c5.nasa.conjuncion` | In 2023, NASA paused Mars commands for two weeks. Some updates came. | En 2023, NASA pausó comandos a Marte dos semanas. Algunos avisos llegaron. |
| `c5-plan` | tess | diálogo `c5.plan` | Set aside the charge we'll need to get home. | Reserva la carga que necesitaremos para volver. |
| `c5-accion-plan` | narrador | opción `c5.accion.plan` | Save the plan | Guarda el plan |
| `c5-traje` | nia | diálogo `c5.traje` | Your suit is sealed. The base has your plan. | Tu traje está sellado. La base tiene tu plan. |
| `c5-destino-louth` | nia | diálogo `c5.destino.louth` | Louth crater, 70° N. About 36 km wide. | Cráter Louth, 70° N. Unos 36 km de ancho. |
| `c5-accion-volar` | narrador | opción `c5.accion.volar` | Fly north | Vuela al norte |
| `c5-accion-nosabemos` | narrador | opción `c5.accion.nosabemos` | What we don't know | Lo que no sabemos |
| `c5-destino-escorial` | nia | diálogo `c5.destino.escorial` | Escorial crater, 77° N. About 22 km wide. | Cráter Escorial, 77° N. Unos 22 km de ancho. |
| `c5-destino-chasma` | nia | diálogo `c5.destino.chasma` | Chasma Boreale canyon, 83° N. About 460 km across. | Cañón Chasma Boreale, 83° N. Unos 460 km de ancho. |
| `c5-nosabemos` | teo | diálogo `c5.nosabemos` | We don't know yet how much light reaches there. | Aún no sabemos cuánta luz llega allá. |
| `c5-equipo` | tess | diálogo `c5.equipo` | Charging here saves power. Waiting uses more supplies. | Cargar aquí ahorra energía. Esperar gasta más provisiones. |
| `c5-accion-cargar` | narrador | opción `c5.accion.cargar` | Charge at the station | Carga en la estación |
| `c5-accion-baterias` | narrador | opción `c5.accion.baterias` | Use stored power | Usa las baterías |
| `c5-ruta` | tess | diálogo `c5.ruta` | Nearby ice takes less power. Farther ice fills the tank. | El hielo cercano gasta menos energía. El lejano llena el tanque. |
| `c5-accion-cerca` | narrador | opción `c5.accion.cerca` | Collect ice nearby | Recoge hielo cercano |
| `c5-accion-lejos` | narrador | opción `c5.accion.lejos` | Collect ice farther away | Recoge hielo más lejos |
| `c5-accion-retirada` | narrador | opción `c5.accion.retirada` | Return early | Regresa antes |
| `c5-carga` | tess | diálogo `c5.carga` | Strap down the ice. Keep the return battery connected. | Asegura el hielo. Mantén conectada la batería de regreso. |
| `c5-accion-cargarhielo` | narrador | opción `c5.accion.cargarHielo` | Load the ice | Carga el hielo |
| `c5-vuelta` | tess | diálogo `c5.vuelta` | The ice is secure. Jezero is waiting. | El hielo está seguro. Jezero nos espera. |
| `c5-accion-volver` | narrador | opción `c5.accion.volver` | Return to Jezero | Vuelve a Jezero |
| `c5-muestra` | teo | diálogo `c5.muestra` | Water ice. Check it before filling the tank. | Hielo de agua. Revísalo antes de llenar el tanque. |
| `c5-accion-muestra` | narrador | opción `c5.accion.muestra` | Check the sample | Revisa la muestra |
| `c5-nasa-hielo` | teo | diálogo `c5.nasa.hielo` | Mars's north polar cap is mostly water ice. | El casquete del polo norte marciano es principalmente hielo de agua. |
| `c5-tanque` | nia | diálogo `c5.tanque` | The water is ready for our plants and crew. | El agua está lista para las plantas y la tripulación. |
| `c5-accion-tanque` | narrador | opción `c5.accion.tanque` | Fill the tank | Llena el tanque |
| `c5-radio` | control | diálogo `c5.radio` | Jezero, we got your report. It's good to hear you. | Jezero, recibimos tu informe. Qué bueno escucharte. |
| `c5-accion-radio` | narrador | opción `c5.accion.radio` | Open the reply | Abre la respuesta |
| `c5-iris-pieza` | tess | diálogo `c5.iris.pieza` | The new part fits. Connect it here. | La pieza nueva encaja. Conéctala aquí. |
| `c5-accion-conectar` | narrador | opción `c5.accion.conectar` | Connect the new part | Conecta la pieza nueva |
| `c5-iris-vuelve` | iris | diálogo `c5.iris.vuelve` | I'm back! You made all those choices? | ¡Ya volví! ¿Tú tomaste todas esas decisiones? |
| `c5-tarjeta` | narrador | tarjeta de capítulo | Chapter 5: Silence with Earth. Leave a plan. Bring water from the north pole. | Capítulo 5: Silencio con la Tierra. Deja un plan. Trae agua del polo norte. |
| `c5-tarjeta-2` | narrador | tarjeta de capítulo | Chapter 5: Silence with Earth. The tank is ready. Earth and Iris are back. | Capítulo 5: Silencio con la Tierra. El tanque está listo. La Tierra e Iris volvieron. |
| `c5-tarjeta-3` | narrador | tarjeta de capítulo | Chapter 5: Silence with Earth. The power ran out. We turned back safely. Let's try the trip again. | Capítulo 5: Silencio con la Tierra. Se acabó la energía. Volvimos a salvo. Probemos el viaje otra vez. |
| `c5-tarjeta-4` | narrador | tarjeta de capítulo | Chapter 5: Silence with Earth. The air ran out. We turned back safely. Let's try the trip again. | Capítulo 5: Silencio con la Tierra. Se acabó el aire. Volvimos a salvo. Probemos el viaje otra vez. |

## Final: llegan las familias (#484)

| id (`voz/{idioma}/<id>.m4a`) | voz | dónde suena | inglés | español |
|---|---|---|---|---|
| `final-mapa` | iris | diálogo `final.mapa` | Let's see what your choices built. | Veamos qué construiste con tus decisiones. |
| `final-accion-historia` | narrador | opción `final.accion.historia` | Open your story | Abre tu historia |
| `final-nasa-artemis` | control | diálogo `final.nasa.artemis` | NASA plans to learn on the Moon for Mars missions. | NASA planea aprender en la Luna para futuras misiones a Marte. |
| `final-recuerdo-neutro` | iris | diálogo `final.recuerdo.neutro` | The crew reached Jezero and started building. | La tripulación llegó a Jezero y empezó a construir. |
| `final-accion-siguiente` | narrador | opción `final.accion.siguiente` | Next memory | Siguiente recuerdo |
| `final-accion-terminar` | narrador | opción `final.accion.terminar` | Finish the recap | Termina el recorrido |
| `final-luna` | iris | diálogo `final.luna` | Here is your storm, seen from the Moon. | Esta es tu tormenta, vista desde la Luna. |
| `final-cosecha` | nia | diálogo `final.cosecha` | You grew food here. Let's put some on the table. | Aquí cultivaste comida. Pongamos un poco en la mesa. |
| `final-accion-cosecha` | narrador | opción `final.accion.cosecha` | Check the harvest | Revisa la cosecha |
| `final-mesa` | nia | diálogo `final.mesa` | The table is ready. Everyone will eat together. | La mesa está lista. Todos comerán juntos. |
| `final-accion-mesa` | narrador | opción `final.accion.mesa` | Set the table | Prepara la mesa |
| `final-luces` | tess | diálogo `final.luces` | We can use stored power or rest the grow lamps. | Podemos usar las baterías o apagar un rato las lámparas. |
| `final-accion-lamparas` | narrador | opción `final.accion.lamparas` | Pause the grow lamps | Pausa las lámparas |
| `final-aplazo-energia` | tess | diálogo `final.aplazo.energia` | Not enough power for the lights. We'll wait and recharge. | No hay energía para las luces. Esperamos y recargamos. |
| `final-accion-reintentar` | narrador | opción `final.accion.reintentar` | Try the other way | Prueba la otra opción |
| `final-aplazo-reservas` | tess | diálogo `final.aplazo.reservas` | Not enough supplies for that. We'll wait and recharge. | No hay reservas para eso. Esperamos y recargamos. |
| `final-pista` | tess | diálogo `final.pista` | The pad lights are on. Ready to clear the landing? | Las luces de la pista están encendidas. ¿Autorizamos el aterrizaje? |
| `final-accion-autorizar` | narrador | opción `final.accion.autorizar` | Clear the landing | Autoriza el aterrizaje |
| `final-control` | control | diálogo `final.control` | Lights confirmed. The families are coming down. | Luces confirmadas. Las familias están descendiendo. |
| `final-esclusa` | nia | diálogo `final.esclusa` | Door sealed. Welcome to your new home! | Puerta sellada. ¡Bienvenidos a su nuevo hogar! |
| `final-accion-puerta` | narrador | opción `final.accion.puerta` | Open the inner door | Abre la puerta interior |
| `final-insignias` | iris | diálogo `final.insignias` | We did it together. Ready for our badges? | Lo logramos juntos. ¿Recibimos nuestras insignias? |
| `final-accion-insignias` | narrador | opción `final.accion.insignias` | Get your badges | Recibe tus insignias |
| `c6-tarjeta` | narrador | tarjeta de capítulo | Chapter 6: The families arrive. Get the colony ready to welcome the families. | Capítulo 6: Llegan las familias. Prepara la colonia para recibir a las familias. |
| `c6-tarjeta-2` | narrador | tarjeta de capítulo | Chapter 6: The families arrive. The families are home. You and Iris earned your badges. | Capítulo 6: Llegan las familias. Las familias están en casa. Tú e Iris ganaron sus insignias. |
| `c6-tarjeta-3` | narrador | tarjeta de capítulo | Chapter 6: The families arrive. The power ran out. The landing can wait. Let's try again. | Capítulo 6: Llegan las familias. Se acabó la energía. El aterrizaje puede esperar. Probemos otra vez. |
| `c6-tarjeta-4` | narrador | tarjeta de capítulo | Chapter 6: The families arrive. The air ran out. The landing can wait. Let's try again. | Capítulo 6: Llegan las familias. Se acabó el aire. El aterrizaje puede esperar. Probemos otra vez. |

## Extra: polo sur de la Luna (#485)

| id (`voz/{idioma}/<id>.m4a`) | voz | dónde suena | inglés | español |
|---|---|---|---|---|
| `extra-luna-satelite` | iris | diálogo `extra.luna.satelite` | Our satellite reached the Moon. It circles the south pole. | Nuestro satélite llegó a la Luna. Orbita el polo sur. |
| `extra-luna-ruta` | control | diálogo `extra.luna.ruta` | The satellite is mapping the Moon's south pole. | El satélite mapea el polo sur de la Luna. |
| `extra-luna-zona` | tess | diálogo `extra.luna.zona` | Where do we land? Sunny highlands or dark craters? | ¿Dónde aterrizamos? ¿Tierras altas con sol o cráteres oscuros? |
| `extra-luna-zona-sol` | narrador | opción `extra.luna.zona.sol` | Sunny highlands | Tierras altas con sol |
| `extra-luna-zona-sombra` | narrador | opción `extra.luna.zona.sombra` | Dark craters | Cráteres oscuros |
| `extra-luna-sitiosol` | tess | diálogo `extra.luna.sitioSol` | Nobile or Malapert? Both get sunlight. | ¿Nobile o Malapert? Los dos reciben luz del Sol. |
| `extra-luna-sitio-nobile` | narrador | opción `extra.luna.sitio.nobile` | Nobile crater | Cráter Nobile |
| `extra-luna-sitio-malapert` | narrador | opción `extra.luna.sitio.malapert` | Malapert mountain | Montaña Malapert |
| `extra-luna-sitiosombra` | tess | diálogo `extra.luna.sitioSombra` | Shackleton or Faustini? Both hide in shadow. | ¿Shackleton o Faustini? Los dos se esconden en sombra. |
| `extra-luna-sitio-shackleton` | narrador | opción `extra.luna.sitio.shackleton` | Shackleton crater | Cráter Shackleton |
| `extra-luna-sitio-faustini` | narrador | opción `extra.luna.sitio.faustini` | Faustini crater | Cráter Faustini |
| `extra-luna-modulo1` | tess | diálogo `extra.luna.modulo1` | What do we build first? Power, water or shield? | ¿Qué armamos primero? ¿Energía, agua o escudo? |
| `extra-luna-modulo2` | nia | diálogo `extra.luna.modulo2` | One more module. What will help us most? | Un módulo más. ¿Qué nos ayudará más? |
| `extra-luna-micro-panel` | tess | diálogo `extra.luna.micro.panel` | A tiny space rock hit the panel! It makes half the energy. | ¡Una piedrita espacial golpeó el panel! Ahora da la mitad. |
| `extra-luna-micro-reparar` | narrador | opción `extra.luna.micro.reparar` | Fix the panel | Reparar el panel |
| `extra-luna-micro-medio` | narrador | opción `extra.luna.micro.medio` | Keep it at half | Dejarlo a la mitad |
| `extra-luna-micro-lejos` | tess | diálogo `extra.luna.micro.lejos` | A tiny space rock fell far from the base. No damage. | Una piedrita espacial cayó lejos de la base. Sin daños. |
| `extra-luna-aviso` | vera | diálogo `extra.luna.aviso` | A real flare! NASA DONKI saw it on September 10, 2017. | ¡Llamarada real! DONKI la vio el 10 de septiembre de 2017. |
| `extra-luna-nia` | nia | diálogo `extra.luna.nia` | A NASA spacecraft orbiting the Moon measured very high radiation. | Una nave de NASA que orbita la Luna midió radiación muy alta. |
| `extra-luna-tess` | tess | diálogo `extra.luna.tess` | The Moon has almost no air to slow radiation down. | La Luna casi no tiene aire que frene la radiación. |
| `extra-luna-vera` | vera | diálogo `extra.luna.vera` | On Mars, Curiosity measured about 2. 3 times more radiation. | En Marte, Curiosity midió unas 2,3 veces más radiación. |
| `extra-luna-iris` | iris | diálogo `extra.luna.iris` | Iris says the shield is perfect. Is it? | Iris dice que el escudo está perfecto. ¿Seguro? |
| `extra-luna-dilema` | vera | diálogo `extra.luna.dilema` | The storm is here. The ice team is halfway there. | La tormenta llegó. El equipo del hielo va a medio camino. |
| `extra-luna-dilema-refugio` | narrador | opción `extra.luna.dilema.refugio` | Everyone back to shelter | Todos de vuelta al refugio |
| `extra-luna-dilema-expedicion` | narrador | opción `extra.luna.dilema.expedicion` | Finish the ice trip | Terminar el viaje al hielo |
| `extra-luna-dilema-escudo` | narrador | opción `extra.luna.dilema.escudo` | Raise the shield and wait | Subir el escudo y esperar |
| `extra-luna-telemetria` | control | diálogo `extra.luna.telemetria` | Earth is about one second away. Send your data! | La Tierra está a un segundo. ¡Envía tus datos! |
| `extra-luna-respuesta` | control | diálogo `extra.luna.respuesta` | Earth answered: well done, crew! | La Tierra respondió: ¡bien hecho, tripulación! |
| `c7-tarjeta` | narrador | tarjeta de capítulo | Chapter 7: Moon South Pole. Land at the Moon's south pole. A real storm is coming. | Capítulo 7: Polo sur de la Luna. Aterriza en el polo sur de la Luna. Viene una tormenta real. |
| `c7-tarjeta-2` | narrador | tarjeta de capítulo | Chapter 7: Moon South Pole. Earth got your report. Great work, crew! | Capítulo 7: Polo sur de la Luna. La Tierra recibió tu informe. ¡Buen trabajo, tripulación! |
| `c7-tarjeta-3` | narrador | tarjeta de capítulo | Chapter 7: Moon South Pole. The power ran out. Earth came to help. Let's try again. | Capítulo 7: Polo sur de la Luna. Se acabó la energía. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c7-tarjeta-4` | narrador | tarjeta de capítulo | Chapter 7: Moon South Pole. The air ran out. Earth came to help. Let's try again. | Capítulo 7: Polo sur de la Luna. Se acabó el aire. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c7-tarjeta-5` | narrador | tarjeta de capítulo | Chapter 7: Moon South Pole. The shield broke. Earth came to help. Let's try again. | Capítulo 7: Polo sur de la Luna. El escudo se rompió. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c7-tarjeta-6` | narrador | tarjeta de capítulo | Chapter 7: Moon South Pole. The crew took too much radiation. Earth came to help. Let's try again. | Capítulo 7: Polo sur de la Luna. La tripulación recibió demasiada radiación. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c7-tarjeta-7` | narrador | tarjeta de capítulo | Chapter 7: Moon South Pole. Time ran out. Earth came to help. Let's try again. | Capítulo 7: Polo sur de la Luna. Se acabó el tiempo. La Tierra vino a ayudar. Intentémoslo otra vez. |

## Extra: lado visible de la Luna (#486)

| id (`voz/{idioma}/<id>.m4a`) | voz | dónde suena | inglés | español |
|---|---|---|---|---|
| `extra-visible-tierra` | iris | diálogo `extra.visible.tierra` | We are on the Moon's near side. Earth hangs in our sky. | Lado visible de la Luna. La Tierra cuelga en nuestro cielo. |
| `extra-visible-ruta` | control | diálogo `extra.visible.ruta` | The satellite is mapping three old Apollo landing sites. | El satélite mapea tres antiguos sitios de alunizaje Apolo. |
| `extra-visible-sitio` | tess | diálogo `extra.visible.sitio` | Where do we land? Each place is good at something. | ¿Dónde aterrizamos? Cada lugar es bueno en algo. |
| `extra-visible-sitio-llanura-tranquilidad` | narrador | opción `extra.visible.sitio.llanura-tranquilidad` | Tranquility plain | Llanura de Tranquilidad |
| `extra-visible-sitio-tierras-altas-descartes` | narrador | opción `extra.visible.sitio.tierras-altas-descartes` | Descartes highlands | Tierras altas de Descartes |
| `extra-visible-sitio-borde-rima-hadley` | narrador | opción `extra.visible.sitio.borde-rima-hadley` | Hadley Rille edge | Borde de la Rima Hadley |
| `extra-visible-modulo1` | tess | diálogo `extra.visible.modulo1` | Night has fallen. What do we build first? | Cayó la noche. ¿Qué construimos primero? |
| `extra-visible-modulo2` | nia | diálogo `extra.visible.modulo2` | One more module. What will help most tonight? | Un módulo más. ¿Qué ayuda más esta noche? |
| `extra-visible-antena` | tess | diálogo `extra.visible.antena` | The antenna broke! Earth can't hear us until it's fixed. | ¡Se dañó la antena! La Tierra no nos oye hasta arreglarla. |
| `extra-visible-antena-reparar` | narrador | opción `extra.visible.antena.reparar` | Repair it now | Repararla ya |
| `extra-visible-antena-salida` | narrador | opción `extra.visible.antena.salida` | Fix it on a spacewalk | Arreglarla con una salida |
| `extra-visible-antena-luego` | narrador | opción `extra.visible.antena.luego` | Fix it later | Arreglarla después |
| `extra-visible-aviso` | vera | diálogo `extra.visible.aviso` | A real flare! NASA DONKI saw it on May 9, 2024. | ¡Llamarada real! NASA DONKI la vio el 9 de mayo de 2024. |
| `extra-visible-crater` | nia | diálogo `extra.visible.crater` | A NASA spacecraft orbiting the Moon saw radiation rise about 206 times. | En órbita lunar, una nave vio la radiación subir unas 206 veces. |
| `extra-visible-kp` | vera | diálogo `extra.visible.kp` | On Earth, the same storm hit Kp 9, the top level. | En la Tierra, la tormenta llegó a Kp 9, el máximo. |
| `extra-visible-noche` | control | diálogo `extra.visible.noche` | How long will this night last? We don't know yet. | ¿Cuánto dura esta noche? Todavía no lo sabemos. |
| `extra-visible-consulta` | control | diálogo `extra.visible.consulta` | Earth is about one second away. Call now, or decide ourselves? | La Tierra está a un segundo. ¿Llamamos o decidimos solos? |
| `extra-visible-consulta-llamar` | narrador | opción `extra.visible.consulta.llamar` | Call Earth now | Llamar a la Tierra ya |
| `extra-visible-consulta-decidir` | narrador | opción `extra.visible.consulta.decidir` | Decide ourselves | Decidir nosotros |
| `extra-visible-dilema` | vera | diálogo `extra.visible.dilema` | The storm is here and the night goes on. What now? | La tormenta llegó y la noche sigue. ¿Qué hacemos? |
| `extra-visible-dilema-refugio` | narrador | opción `extra.visible.dilema.refugio` | Everyone to the shelter | Todos al refugio |
| `extra-visible-dilema-ahorrar` | narrador | opción `extra.visible.dilema.ahorrar` | Save the battery | Guardar la batería |
| `extra-visible-telemetria` | control | diálogo `extra.visible.telemetria` | Earth is about one second away. Send your report! | La Tierra está a casi un segundo. ¡Envía el informe! |
| `extra-visible-respuesta` | control | diálogo `extra.visible.respuesta` | Earth answered: well done, crew! | La Tierra respondió: ¡buen trabajo, tripulación! |
| `c8-tarjeta` | narrador | tarjeta de capítulo | Chapter 8: Moon Base: The Long Night. Land on the Moon's near side. A real storm is coming. | Capítulo 8: Base lunar: la noche larga. Aterriza en el lado visible de la Luna. Viene una tormenta real. |
| `c8-tarjeta-2` | narrador | tarjeta de capítulo | Chapter 8: Moon Base: The Long Night. Earth got your report. You made it through! | Capítulo 8: Base lunar: la noche larga. La Tierra recibió tu informe. ¡Lo lograron! |
| `c8-tarjeta-3` | narrador | tarjeta de capítulo | Chapter 8: Moon Base: The Long Night. The power ran out. Earth came to help. Let's try again. | Capítulo 8: Base lunar: la noche larga. Se acabó la energía. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c8-tarjeta-4` | narrador | tarjeta de capítulo | Chapter 8: Moon Base: The Long Night. The air ran out. Earth came to help. Let's try again. | Capítulo 8: Base lunar: la noche larga. Se acabó el aire. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c8-tarjeta-5` | narrador | tarjeta de capítulo | Chapter 8: Moon Base: The Long Night. The shield broke. Earth came to help. Let's try again. | Capítulo 8: Base lunar: la noche larga. El escudo se rompió. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c8-tarjeta-6` | narrador | tarjeta de capítulo | Chapter 8: Moon Base: The Long Night. The crew took too much radiation. Earth came to help. Let's try again. | Capítulo 8: Base lunar: la noche larga. La tripulación recibió demasiada radiación. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c8-tarjeta-7` | narrador | tarjeta de capítulo | Chapter 8: Moon Base: The Long Night. Time ran out. Earth came to help. Let's try again. | Capítulo 8: Base lunar: la noche larga. Se acabó el tiempo. La Tierra vino a ayudar. Intentémoslo otra vez. |

## Extra: puesto sorpresa (#487)

| id (`voz/{idioma}/<id>.m4a`) | voz | dónde suena | inglés | español |
|---|---|---|---|---|
| `extra-outpost-sorpresa` | iris | diálogo `extra.outpost.sorpresa` | Surprise! There is no ground here. | ¡Sorpresa! Aquí no hay suelo. |
| `extra-outpost-sorpresa-2` | iris | diálogo `extra.outpost.sorpresa` | Our outpost is a ship. | Nuestro puesto es una nave. |
| `extra-outpost-rumbo` | control | diálogo `extra.outpost.rumbo` | The ship flies toward the Moon. Check the course. | La nave vuela hacia la Luna. Revisa el rumbo. |
| `extra-outpost-rumbo-fijar` | narrador | opción `extra.outpost.rumbo.fijar` | Set the course | Fijar el rumbo |
| `extra-outpost-zona` | tess | diálogo `extra.outpost.zona` | Where does the crew stay? Each zone is good at something. | ¿Dónde se queda la tripulación? Cada zona es buena en algo. |
| `extra-outpost-zona-cabina` | narrador | opción `extra.outpost.zona.cabina` | Cabin | Cabina |
| `extra-outpost-zona-centro` | narrador | opción `extra.outpost.zona.centro` | Middle | Centro |
| `extra-outpost-zona-fondo` | narrador | opción `extra.outpost.zona.fondo` | Bottom | Fondo |
| `extra-outpost-modulo1` | tess | diálogo `extra.outpost.modulo1` | What do we build first? Power, battery or shield? | ¿Qué construimos primero? ¿Energía, batería o escudo? |
| `extra-outpost-modulo2` | nia | diálogo `extra.outpost.modulo2` | One more module. What will help us most? | Un módulo más. ¿Qué nos ayuda más? |
| `extra-outpost-micro-panel` | tess | diálogo `extra.outpost.micro.panel` | A tiny space rock hit the panel! It makes half the energy. | ¡Una roca espacial diminuta golpeó el panel! Da la mitad de energía. |
| `extra-outpost-micro-reparar` | narrador | opción `extra.outpost.micro.reparar` | Fix the panel | Arreglar el panel |
| `extra-outpost-micro-salida` | narrador | opción `extra.outpost.micro.salida` | Fix it on a spacewalk | Arreglarlo con una salida |
| `extra-outpost-micro-lejos` | tess | diálogo `extra.outpost.micro.lejos` | A tiny space rock missed the ship. No damage. | Una roca espacial diminuta pasó lejos. Sin daños. |
| `extra-outpost-aviso` | vera | diálogo `extra.outpost.aviso` | A real solar storm! Its fast particles can reach a ship. | ¡Una tormenta solar real! Sus partículas rápidas pueden alcanzar la nave. |
| `extra-outpost-particulas` | vera | diálogo `extra.outpost.particulas` | Satellites near Earth detected the storm's fast particles. | Satélites cerca de la Tierra detectaron las partículas rápidas. |
| `extra-outpost-refugio` | nia | diálogo `extra.outpost.refugio` | On Orion, astronauts can build a shelter from supply bags. | En Orion, los astronautas arman un refugio con bolsas de provisiones. |
| `extra-outpost-dilema` | vera | diálogo `extra.outpost.dilema` | The storm is here. Shelter, shield, or wait? | La tormenta llegó. ¿Refugio, escudo o esperar? |
| `extra-outpost-dilema-refugio` | narrador | opción `extra.outpost.dilema.refugio` | Shelter behind the supplies | Refugio tras las provisiones |
| `extra-outpost-telemetria` | control | diálogo `extra.outpost.telemetria` | Earth is far away. The reply takes a few turns. | La Tierra está lejos. La respuesta tarda unos turnos. |
| `c9-tarjeta` | narrador | tarjeta de capítulo | Chapter 9: Surprise Outpost: the deep-space ship. Surprise! Your outpost is a ship flying to the Moon. | Capítulo 9: Puesto sorpresa: la nave del espacio profundo. ¡Sorpresa! Tu puesto es una nave que vuela a la Luna. |
| `c9-tarjeta-2` | narrador | tarjeta de capítulo | Chapter 9: Surprise Outpost: the deep-space ship. Earth got your report. Great work, crew! | Capítulo 9: Puesto sorpresa: la nave del espacio profundo. La Tierra recibió tu informe. ¡Buen trabajo, tripulación! |
| `c9-tarjeta-3` | narrador | tarjeta de capítulo | Chapter 9: Surprise Outpost: the deep-space ship. The power ran out. Earth came to help. Let's try again. | Capítulo 9: Puesto sorpresa: la nave del espacio profundo. Se acabó la energía. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c9-tarjeta-4` | narrador | tarjeta de capítulo | Chapter 9: Surprise Outpost: the deep-space ship. The air ran out. Earth came to help. Let's try again. | Capítulo 9: Puesto sorpresa: la nave del espacio profundo. Se acabó el aire. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c9-tarjeta-5` | narrador | tarjeta de capítulo | Chapter 9: Surprise Outpost: the deep-space ship. The shield broke. Earth came to help. Let's try again. | Capítulo 9: Puesto sorpresa: la nave del espacio profundo. El escudo se rompió. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c9-tarjeta-6` | narrador | tarjeta de capítulo | Chapter 9: Surprise Outpost: the deep-space ship. The crew took too much radiation. Earth came to help. Let's try again. | Capítulo 9: Puesto sorpresa: la nave del espacio profundo. La tripulación recibió demasiada radiación. La Tierra vino a ayudar. Intentémoslo otra vez. |
| `c9-tarjeta-7` | narrador | tarjeta de capítulo | Chapter 9: Surprise Outpost: the deep-space ship. Time ran out. Earth came to help. Let's try again. | Capítulo 9: Puesto sorpresa: la nave del espacio profundo. Se acabó el tiempo. La Tierra vino a ayudar. Intentémoslo otra vez. |
