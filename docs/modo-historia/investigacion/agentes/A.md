# Patrones de diseño de juegos infantiles contra la monotonía: catálogo para Solar Shield

- Autor: Agente A (Claude Sonnet) para José
- Fecha: 2026-11-28 (todas las fuentes se consultaron ese día)
- Alcance: patrones de Astro Bot, Pikmin 4, Kirby y la Tierra olvidada, Mini Metro, Toca Boca, Kerbal Space Program, Before Your Eyes, Alba, Lumino City, PBS Kids y otros, traducidos a Solar Shield (DOM + Three.js, tarjetas de decisión y diálogo, sin minijuegos aparte, solo toques, 667x375, jugable escuchando).

## Leyenda de marcas

- **VERIFICADO**: abrí la página y lo dice. La cita o paráfrasis sale de ese texto.
- **NO VERIFICADO**: solo vi un resumen de búsqueda, la página dio error (403) o no traía el texto, o es descripción de jugabilidad de mi conocimiento sin fuente. Se indica cómo validarlo.
- **REQUIERE INTERVENCIÓN**: hace falta una persona (por ejemplo, jugar el juego).

Importante: el catálogo separa dos cosas. El "qué hace el juego" lleva la marca de su fuente. El "cómo se aplica en Solar Shield" es propuesta mía de diseño, no un hecho de ninguna fuente. Las cifras y mecánicas de Solar Shield que menciono (tarjetas, recursos, Iris, tripulación) vienen del encargo, no las revisé en el código.

## Catálogo de patrones

### Categoría 1: variedad de verbos

**P1. Un verbo nuevo por nivel**
- Descripción: cada tramo del juego estrena una acción distinta en lugar de pedir más de lo mismo.
- Ejemplo: en Astro Bot el director Nicolas Doucet explica que, como no hay árbol de habilidades y cada poder es de un solo uso, "introducimos una mecánica nueva todo el tiempo" [2] (VERIFICADO). Un adelanto dice que cada uno de los tres primeros niveles tiene su propio poder (Digital Trends, vía búsqueda, NO VERIFICADO, ver [21]).
- Solar Shield: cada capítulo estrena un gesto táctil propio sobre la misma tarjeta o escena 3D, y no se reutiliza como verbo principal en el capítulo siguiente. Propuesta: C1 arrastrar para orientar el escudo durante el viaje; C2 tocar puntos del terreno de Jezero para sondear; C3 sembrar tocando bandejas; C4 sostener para cerrar compuertas; C5 escribir o elegir tonos para el mensaje a la Tierra. Marca de la propuesta: diseño nuestro.

**P2. Poderes de un solo uso, sin acumulación**
- Descripción: la herramienta nueva existe solo en su tramo y desaparece, así no hay que memorizar un menú creciente.
- Ejemplo: Doucet liga la falta de árbol de habilidades con la entrada constante de mecánicas nuevas, y añade que un amigo puede unirse a mitad de partida y tener una experiencia típica [2] (VERIFICADO).
- Solar Shield: cada capítulo presta una "herramienta de Iris" (lupa, sonda, regadera) que solo aparece en ese capítulo; la tarjeta de decisión sigue igual, lo que cambia es cómo se obtiene la información antes de decidir.

**P3. Quitar opciones en vez de añadirlas**
- Descripción: si el niño pierde el hilo, se elimina una variante.
- Ejemplo: Team Asobi recortó un tercer tamaño de esponja porque los jugadores perdían la cuenta de su tamaño; quedó solo grande y pequeño. Doucet: "como diseñadores pensamos que más es mejor, pero no es así" [2] (VERIFICADO).
- Solar Shield: máximo 3 tarjetas por decisión y un solo gesto nuevo por capítulo. Si una prueba con niños muestra confusión, se quita, no se explica más.

**P4. Transformación contextual de la acción central**
- Descripción: el mismo botón hace algo distinto según el objeto del entorno.
- Ejemplo: en Kirby y la Tierra olvidada, el Modo Bocazas hace que Kirby inhale objetos grandes como coches o conos y tome su forma; no gana habilidad de copia, hace movimientos propios del objeto, por ejemplo un aro metálico que sopla viento para impulsar un bote, o un tubo grande que rueda sobre enemigos [10] (VERIFICADO).
- Solar Shield: el toque único sobre un objeto 3D de la colonia (panel, bomba, antena) abre una acción propia de ese objeto. Un solo gesto, muchos resultados.

**P5. Cada etapa con identidad jugable propia**
- Descripción: los escenarios no son reskins; cada uno tiene su regla de juego.
- Ejemplo: Kirby, el centro comercial usa el mapa y los letreros para resolver acertijos y el parque temático hace avanzar en una fila de desfile; el equipo apuntó a "un viaje emocional" por etapa [10] (VERIFICADO).
- Solar Shield: cada capítulo (viaje, Jezero, comida, tormenta, silencio) tiene una regla de interacción distinta y un ambiente sonoro distinto. Evitar que C3 sea "C2 con otro fondo".

**P6. Enseñar sin texto: introducir, probar, torcer**
- Descripción: el primer nivel enseña la mecánica en un espacio seguro, la prueba con poco riesgo y luego la combina.
- Ejemplo: World 1-1 de Super Mario Bros. enseña saltos, peligros y mejoras sin texto; el primer Goomba es lento y fácil de leer [17] (NO VERIFICADO: resumen de búsqueda de fuentes secundarias; validar leyendo el análisis en Medium/Wikipedia o jugando el nivel, REQUIERE INTERVENCIÓN para jugarlo).
- Solar Shield: la primera vez que aparece un gesto nuevo, la consecuencia es inofensiva y reversible; la segunda vez ya cuenta; la tercera lo combina con otro. Iris lo narra con una frase y la acción se resalta en pantalla.

### Categoría 2: ritmo e intercalado

**P7. Intercalar modos de juego con distinto ritmo**
- Descripción: alternar historia tranquila, retos medidos y secciones de otro tipo para que la atención se reinicie.
- Ejemplo: Pikmin 4 incorporó el modo Misión de Pikmin 3 dentro de la historia como "Retos Dandori" para enseñar el concepto, y añadió expediciones nocturnas [9] (VERIFICADO para Retos Dandori y Oatchi). Que la expedición nocturna es de estilo defensa de torre con el temporizador invertido (el final es alivio) viene de un resumen de búsqueda [22] (NO VERIFICADO; validar en la entrevista Ask the Developer parte 3 de Nintendo).
- Solar Shield: regla de alternancia: nunca dos escenas seguidas del mismo tipo. Secuencia sugerida: diálogo corto, acción táctil en el lugar, tarjeta de decisión, observación de consecuencias, ritmo distinto (escena nocturna o silenciosa).

**P8. Invertir la presión: el final del temporizador es alivio**
- Descripción: se cambia el significado del tiempo para que no angustie.
- Ejemplo: ver [22] (NO VERIFICADO). Además Pikmin 4 quitó el límite de tiempo manteniendo el Dandori, según Kando [9] (VERIFICADO).
- Solar Shield: no usar cuentas regresivas que castiguen. Si hay tiempo (la tormenta que llega), es un "reloj de la naturaleza" visible y lento que el niño puede mirar sin presión, y que termina en una escena, no en una pérdida.

**P9. Densidad sobre tamaño: respetar el tiempo del niño**
- Descripción: un mundo pequeño con algo pasando en cada rincón.
- Ejemplo: en Alba, el director creativo David Fernández Huerta dice que la densidad importaba más que el tamaño de la isla, que se cruza en minutos, y que eso "respeta el tiempo del jugador" [12] (VERIFICADO).
- Solar Shield: escenas de 60 a 90 segundos máximo entre toques significativos; si el niño pasa 10 segundos sin nada que hacer, falta un elemento.

### Categoría 3: sorpresa y descubrimiento

**P10. Secretos escondidos que se descubren explorando**
- Descripción: rincones y recompensas ocultas premian la curiosidad, no el progreso obligatorio.
- Ejemplo: Doucet invita a descubrir los "muchos secretos y sorpresas" ocultos en Astro Bot [3] (VERIFICADO). La existencia de 80 planetas elegida para controlar la variedad aparece en resúmenes de búsqueda [21] (NO VERIFICADO).
- Solar Shield: en cada escena 3D, 2 o 3 objetos tocables sin función de misión que dan un dato NASA curioso o una reacción de la tripulación. Siempre opcionales y sin contador "te falta uno".

**P11. Quedarse más revela más (curiosidad por paciencia)**
- Descripción: la acción pasiva también es una elección y trae extras.
- Ejemplo: en Before Your Eyes, mantener los ojos abiertos revela contexto extra, huevos de pascua y logros; parpadear antes salta casi toda la escena [6] (VERIFICADO).
- Solar Shield: si el niño no toca nada durante unos segundos, Iris o un personaje añade un comentario o aparece un detalle visual. No hay penalización por avanzar rápido.

**P12. Objetos "comunes para nosotros, desconocidos para el personaje"**
- Descripción: sorpresa por reinterpretar lo cotidiano.
- Ejemplo: para el Modo Bocazas el equipo eligió objetos comunes para los humanos pero desconocidos para Kirby, ponderando el factor sorpresa [11] (NO VERIFICADO: resumen de búsqueda de Nintendo Life, la página dio 403; validar en Ask the Developer, Kirby, parte 3 [10], que sí abrí pero sin esa frase exacta).
- Solar Shield: objetos terrestres cotidianos (un vaso, una manguera, una regadera) usados de forma distinta en Marte (el agua no hierve igual, el aire es fino).

### Categoría 4: recompensa sin patrones oscuros

**P13. Lista negra de patrones oscuros**
- Descripción: el diseño no debe usar los patrones documentados por Radesky et al. 2022: presión parasocial (un personaje culpa o se burla para que el niño siga), presión de tiempo (cuentas regresivas, "tiempo limitado"), restricciones de navegación (no poder salir o saltarse), señuelos (destellos, botones que pulsan en puntos de decisión, recompensas diarias), y anuncios con refuerzo o "roadblock" [1] (VERIFICADO).
- Ejemplo: en My Talking Tom 2, Tom pregunta "¿quieres rendirte?" cuando el niño deja de avanzar [1] (VERIFICADO).
- Solar Shield: reglas de producto: Iris nunca culpa ni suplica; no hay rachas diarias, vidas ni "vuelve mañana"; siempre hay botón de salir o pausar; ningún botón pulsa para llamar la atención; la recompensa es narrativa (una escena nueva, un cambio visible en la colonia), nunca una moneda a gastar.

**P14. Recompensa intrínseca: el cambio visible**
- Descripción: el premio es ver el efecto de lo que se hizo, no un objeto.
- Ejemplo: en Alba, reparar nidos y fotografiar fauna se registra en una app del móvil del personaje, y la isla responde [12] (VERIFICADO). Que el efecto sea de "libertad y asombro infantil" viene de un resumen [21] (NO VERIFICADO).
- Solar Shield: cada decisión buena cambia el modelo 3D de la colonia (luz, plantas, panel limpio) y la voz de la tripulación. El "álbum de la colonia" guarda lo descubierto sin puntuación.

**P15. Juego abierto, jugar por jugar**
- Descripción: sin metas obligatorias; el niño inventa la historia.
- Ejemplo: Toca Boca hace juegos abiertos y "play for the sake of play", con "diseñadores de juego" que mantienen la mirada infantil, y pide mundos no perfectos con un elemento extraño o gracioso [13] (VERIFICADO). Que ya no evita las compras dentro de la app es de un resumen [23] (NO VERIFICADO; validar en Axios 2018). Para Solar Shield solo se toma el principio de diseño, no el modelo de negocio.
- Solar Shield: tras cada capítulo, una escena de "patio" de 30 a 60 segundos donde el niño toca la colonia y la tripulación reacciona de forma graciosa, sin objetivo.

### Categoría 5: esperas convertidas en juego

**P16. Ciclo decisión-resolución: la espera como tensión**
- Descripción: si el jugador se compromete con un plan concreto y luego espera el resultado, la espera genera tensión útil; si es demasiado larga o abstracta, se pierde.
- Ejemplo: Ticket to Ride, donde el jugador necesita cartas concretas y un rival puede quitárselas antes de su turno. El autor también dice que los niños pequeños no pueden planear a largo plazo, por lo que su juego infantil lo evita [15] (VERIFICADO).
- Solar Shield: tras elegir una tarjeta, la consecuencia no es instantánea: se ve la colonia "ejecutar" el plan en 3D durante 5 a 10 segundos con un indicador concreto (por ejemplo el panel que se orienta). Plan corto y concreto, no abstracto, por la edad del público.

**P17. La espera que sigue moviéndose mientras el jugador actúa**
- Descripción: el mundo corre mientras el jugador reorganiza, así la espera no es vacía.
- Ejemplo: en Mini Metro la idea original fue invertir el viaje en metro: el ordenador "viaja" por la red que construye el jugador [5] (VERIFICADO). Que el jugador pueda cambiar la red mientras los pasajeros se mueven es mi conocimiento de jugabilidad (NO VERIFICADO; REQUIERE INTERVENCIÓN: jugar unos minutos).
- Solar Shield: durante la espera de recursos (energía que sube, tormenta que se acerca) el niño puede hacer tareas opcionales de un toque (limpiar un panel, mover un cable) que afectan la simulación.

**P18. Esperar como elección significativa**
- Descripción: esperar es una acción con costo y recompensa, no tiempo muerto.
- Ejemplo: Before Your Eyes, la escena no acaba mientras los ojos sigan abiertos; el incomodar al cuerpo es el incentivo para avanzar, con un metrónomo que avisa que el próximo parpadeo cierra la escena [6] (VERIFICADO).
- Solar Shield: ofrecer en C5 (silencio de la conjunción) una escena donde "escuchar" el silencio es la acción: el niño puede mantener el toque para oír, y soltar para seguir. Útil también para jugar escuchando.

**P19. No hacer esperar sin sentido**
- Descripción: tiempos de carga, temporizadores de reaparición y cinemáticas de fallo no saltables son tiempo muerto activo.
- Ejemplo: el artículo "Honor Thy Player's Time" pide volver al juego rápido, evitar cinemáticas largas no saltables y recortar minijuegos pegados [16] (VERIFICADO).
- Solar Shield: toda animación de transición tiene botón de saltar (tocar en cualquier lugar). La narración por voz se puede acelerar. Coincide con la regla del proyecto de no hacer minijuegos aparte.

### Categoría 6: fallar sin castigo

**P20. Fallo cómico y suave**
- Descripción: el fallo es gracioso y la figura que falla no sufre.
- Ejemplo: los Kerbals enfrentan la ruina "con confianza alegre"; el director de arte K. Ness dice que los usan "para suavizar la dureza del fallo"; los cohetes pueden explotar y el jugador aprende [8] (VERIFICADO). Sobre explosiones como aprendizaje hay también un artículo académico sobre juego intergeneracional [18] (NO VERIFICADO: visto solo en resumen).
- Solar Shield: si una decisión sale mal, el resultado es una escena de ajuste con humor de la tripulación ("Teo, otra vez no"), nunca una pantalla de "perdiste". La colonia nunca "muere" en este modo; se recupera con un costo narrativo (una escena de reparar).

**P21. Rebobinar el tiempo**
- Descripción: volver atrás en cualquier momento es una función de primera clase.
- Ejemplo: Pikmin 4 incluye "Rebobinar tiempo", que permite empezar de nuevo desde cualquier punto, creado para jugadores en apuros [9] (VERIFICADO).
- Solar Shield: botón "Probar otra cosa" tras cada decisión, que devuelve a la tarjeta con los efectos deshechos, y no cuenta contra nada. Para niños que eligen al azar, los resultados distintos son información.

**P22. El fallo igual entrega lo esencial**
- Descripción: se diseña para que parpadear (o fallar) pronto no pierda la historia.
- Ejemplo: en Before Your Eyes, el contenido clave se coloca al inicio de cada escena para que quien parpadea pronto reciba igual lo central [6] (VERIFICADO).
- Solar Shield: la información esencial y el avance de capítulo se entregan en los primeros segundos y por voz; lo opcional va después.

### Categoría 7: hacer en el lugar

**P23. Resolver el acertijo con el entorno, no con un menú**
- Descripción: la herramienta es el propio escenario.
- Ejemplo: Kirby, el centro comercial usa su mapa y letreros como parte del acertijo [10] (VERIFICADO). En Lumino City el manual que se "lleva" da pistas y explica tecnología con diagramas [14] (VERIFICADO, solo ese detalle); que el juego carece de instrucciones y se aprende por prueba y error viene de resumen de búsqueda [24] (NO VERIFICADO).
- Solar Shield: en vez de abrir un panel de "gestión de energía", el niño toca directamente el panel solar o el generador en la escena 3D; la tarjeta de decisión aparece como burbuja anclada al objeto. Sin cambiar de pantalla.

**P24. Aprender la ciencia haciendo y fallando**
- Descripción: el juego es el laboratorio.
- Ejemplo: Kerbal Space Program enseña mecánica orbital y cohetería; sus nuevos tutoriales cubren "construir, volar y estrellar" [8] (VERIFICADO). Sobre KerbalEDU, se lanzó en 2014 con TeacherGaming y no encontré estudios riguroso de resultados [19] (NO VERIFICADO). Los estudios con KSP en aula (Ranalli 2013; Würzburg 2018) son preliminares y no confirmé que usen KerbalEDU [18] (NO VERIFICADO).
- Solar Shield: cada dato NASA se vive antes de nombrarse: primero el niño siente el efecto (el panel produce menos con polvo), luego Iris lo nombra con la fuente.

**P25. Co-juego y accesibilidad como diseño**
- Descripción: pensar en el adulto que acompaña y en el niño con otras capacidades.
- Ejemplo: PBS KIDS usa marcos de aprendizaje y destaca el beneficio del co-juego con adultos [20] (NO VERIFICADO: resumen de búsqueda; validar en el artículo de Zero to Three). Before Your Eyes añadió una opción de clic en lugar de parpadeo para quien no puede usar la cámara [22b] (NO VERIFICADO: resumen de búsqueda de Destructoid). Pikmin 4 bajó la barrera de control con el compañero Oatchi [9] (VERIFICADO).
- Solar Shield: todo se puede hacer con un toque y también con voz o texto alterno; un modo "juego con mamá o papá" que lee en voz alta y propone una pregunta para comentar. Controles hit-area grandes para 667x375.

## Top 5 para Solar Shield (con prioridad)

1. **Prioridad 1, P1 + P3: un verbo nuevo por capítulo y quitar antes que añadir.** Ataca directamente el "leer, elegir, ver moverse". Costo bajo (un gesto por capítulo), impacto alto. Evidencia: [2] VERIFICADO.
2. **Prioridad 1, P13: lista negra de patrones oscuros como regla de producto.** Es requisito ético y de confianza de padres. Se implementa como checklist de revisión de PR. Evidencia: [1] VERIFICADO.
3. **Prioridad 2, P23 + P4: hacer en el lugar, con la tarjeta anclada al objeto 3D.** Evita minijuegos aparte y cambia la monotonía visual. Evidencia: [10] VERIFICADO.
4. **Prioridad 2, P16 + P17: la espera como ejecución visible y tareas opcionales mientras corre la simulación.** Resuelve las esperas aburridas. Cuidar que el plan sea concreto y corto por la edad [15]; validar con niños (REQUIERE INTERVENCIÓN).
5. **Prioridad 3, P20 + P21 + P22: fallar con humor, rebobinar y entregar lo esencial siempre.** Quita el miedo a elegir y convierte el azar en exploración. Evidencia: [8], [9], [6] VERIFICADO.

Siguiente paso recomendado: una prueba de 10 minutos con 3 a 5 niños de 7 a 12 años sobre P1, P16 y P21 (REQUIERE INTERVENCIÓN, necesita personas y consentimiento de adultos).

## Fuentes

Todas consultadas el 2026-11-28.

1. Radesky et al. 2022, patrones manipuladores en apps infantiles. https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/ . VERIFICADO.
2. Game Developer, Doucet, "It's okay to make a small game". https://www.gamedeveloper.com/design/-it-s-okay-to-make-a-small-game-astro-bot-director-nicolas-doucet-says-tiny-ideas-contain-huge-potential . VERIFICADO.
3. PlayStation Blog, Astro Bot, Team Asobi. https://blog.playstation.com/2024/09/09/astro-bot-how-team-asobi-created-a-unified-vision-for-fun/ . VERIFICADO.
4. Game Developer, postmortem de Mini Metro (alcance y audio procedural; no habla de fallo ni mejoras semanales). https://www.gamedeveloper.com/audio/postmortem-dinosaur-polo-club-s-i-mini-metro-i- . VERIFICADO.
5. MCV, "Going underground: the story of Mini Metro". https://www.mcvuk.com/business-news/going-underground-the-story-of-dinosaur-polo-clubs-mini-metro/ . VERIFICADO.
6. Game Developer, "Gone before you blink", Before Your Eyes. https://www.gamedeveloper.com/design/gone-before-you-blink-the-webcam-driven-gameplay-of-before-your-eyes . VERIFICADO.
7. PC Gamer, entrevista con desarrollador de KSP sobre la alegría de fallar. https://www.pcgamer.com/uk/kerbal-space-program-dev-on-random-solar-systems-the-joy-of-failure-and-the-cult-of-steam . NO VERIFICADO: el cuerpo no cargó; validar abriéndolo en un navegador. (No se usa para ninguna afirmación del catálogo.)
8. Vice, avance de Kerbal Space Program 2. https://www.vice.com/en/article/kerbal-space-program-2-preview/ . VERIFICADO.
9. Nintendo, Ask the Developer Vol. 10, Pikmin 4, parte 2. https://www.nintendo.com/whatsnew/ask-the-developer-vol-10-pikmin-4-part-2/ . VERIFICADO.
10. Nintendo, Ask the Developer, Kirby y la Tierra olvidada, parte 3. https://www.nintendo.com/ph/interview/arzg/03.html . VERIFICADO.
11. Nintendo Life, origen del Modo Bocazas. https://www.nintendolife.com/news/2022/07/kirby-and-the-forgotten-land-developer-shares-the-origins-of-mouthful-mode . NO VERIFICADO (403). También Nintendo Wire, https://nintendowire.com/news/2022/03/24/kirby-and-the-forgotten-land-developers-didnt-want-kirby-to-suffer-by-giving-him-too-many-enemies-to-fight/ , NO VERIFICADO (403). No se usa la afirmación de dificultad de esta fuente.
12. Film Stories, "How we made Alba". https://filmstories.co.uk/features/how-we-made-alba-a-wildlife-adventure/ . VERIFICADO (tareas, fotos, densidad; no habla de fallos ni accesibilidad).
13. Motionographer, proceso de diseño de Toca Boca. https://motionographer.com/2016/04/27/the-design-process-behind-toca-bocas-infectious-apps/ . VERIFICADO.
14. Game Developer, Road to the IGF: Lumino City (solo el manual con pistas). https://www.gamedeveloper.com/design/road-to-the-igf-state-of-play-s-i-lumino-city-i- . VERIFICADO (limitado).
15. Game Developer, "Creating tension through decision-resolution cycles". https://gamedeveloper.com/design/creating-tension-through-decision-resolution-cycles . VERIFICADO.
16. Game Developer, "Honor thy player's time". https://gamedeveloper.com/design/honor-thy-player-s-time . VERIFICADO.
17. Análisis de World 1-1 de Mario (Medium, Wikipedia). https://medium.com/swlh/the-perfect-game-tutorial-analyzing-super-marios-level-design-92f08c28bdf7 y https://en.wikipedia.org/wiki/World_1-1 . NO VERIFICADO: solo resumen de búsqueda; validar abriéndolos.
18. Estudios con KSP en aula: Ranalli 2013 https://jranalli.github.io/preprints/Ranalli2013FIE.pdf ; Würzburg 2018 https://downloads.hci.informatik.uni-wuerzburg.de/2018-vsgames-ksp-preprint.pdf ; trabajo CMU sobre juego intergeneracional https://press.etc.cmu.edu/file/download/1943/7c9f233b-ba4a-4dbf-90b6-202b700f60f7 . NO VERIFICADO: solo fragmentos de búsqueda; validar leyendo metodología y resultados.
19. PC Gamer, lanzamiento de KerbalEdu. https://pcgamer.com/kerbaledu-launches-to-bring-kerbal-space-program-to-more-classrooms . NO VERIFICADO: resumen de búsqueda.
20. Zero to Three, "The PBS KIDS approach to learning through media". https://www.zerotothree.org/resource/journal/getting-the-most-out-of-screen-time-the-pbs-kids-approach-to-learning-through-media/ . NO VERIFICADO: resumen de búsqueda.
21. Resúmenes sobre Astro Bot (80 planetas, poderes por nivel): https://www.gamesradar.com/games/platformer/astro-bot-almost-went-open-world-but-opted-for-80-planets-instead-because-that-led-to-the-most-control-over-the-games-variety , https://www.digitaltrends.com/gaming/astro-bot-summer-game-fest-preview/ , y resumen de GamesRadar sobre Alba https://gamesradar.com/alba-a-wildlife-adventure-is-about-a-young-girls-quest-to-save-an-island-and-its-wildlife . NO VERIFICADO: solo resumen de búsqueda.
22. Resúmenes sobre Pikmin 4 (expediciones nocturnas) y Before Your Eyes (opción de clic). Pikmin: https://www.nintendo.com/us/whatsnew/ask-the-developer-vol-10-pikmin-4-part-3/ ; Before Your Eyes (22b): https://www.destructoid.com/before-your-eyes-interview-goodbyeworld-games-webcam-netflix/ . NO VERIFICADO: solo resumen de búsqueda; validar abriendo las entrevistas.
23. Axios 2018, Toca Boca cambia de rumbo (compras dentro de la app). https://www.axios.com/2018/11/21/toca-boca-in-app-purchases-toca-life-world . NO VERIFICADO.
24. Reseñas de Lumino City (sin instrucciones, prueba y error). https://www.engadget.com/2014-11-15-lumino-city-is-a-handmade-puzzler-launching-this-month.html . NO VERIFICADO: solo resumen de búsqueda.

Resumen de marcas: 14 fuentes VERIFICADAS (1 a 6, 8, 9, 10, 12 a 16, y el uso limitado de 14); 11 entradas NO VERIFICADAS (7, 11, 17 a 24, incluida la 22b); ninguna prueba de usuario hecha (REQUIERE INTERVENCIÓN para validar con niños y para jugar Mini Metro y Mario 1-1).
