# Mecánicas de la campaña: C1 y C2 (Modo Historia, Solar Shield)

- **Autor:** José
- **Fecha:** 2026-11-28
- **Estado:** Parada 2, borrador para revisión de María Paula
- **Alcance:** bucle principal y progresión C1 a C5; detalle completo solo de C1 (El viaje) y C2 (Jezero). C3 a C5 esperan el visto bueno.
- **Público:** niños de 7 a 10 años. Todo se juega con toques y se puede escuchar.

**Leyenda de marcas**

- **VERIFICADO:** abrí la página o el archivo y lo dice.
- **NO VERIFICADO:** solo resumen de búsqueda, inferencia mía o algo que no leí. Se dice cómo validarlo.
- **REQUIERE INTERVENCIÓN:** hace falta una persona (jugar, medir con niños, abrir un PDF).

Todos los tiempos de este documento son **ESTIMACIÓN** (método de la sección 3.9 del informe D, `investigacion/agentes/D.md`), no medición. Las propuestas de diseño son mías; los hechos científicos llevan fuente en la sección 6.

---

## 1. Bucle principal y su progresión C1 a C5

### 1.1 El bucle (6 pasos, repetidos en cada capítulo)

| # | Paso | Qué ve y hace el niño | Pieza de interfaz aprobada |
| --- | --- | --- | --- |
| 1 | **Escuchar la situación** | Un tripulante o Iris cuenta el problema en una o dos líneas (voz). Nada de párrafos. | Diálogo en holograma |
| 2 | **Hacer el verbo del capítulo, en el lugar** | Toca la escena 3D o el HUD para ejecutar la acción (apilar, escanear, marcar...). No hay minijuego aparte. | Escena 3D, HUD, mapa con nodos |
| 3 | **Decidir con costo visible** | 2 o 3 tarjetas impresas; cada una muestra con icono qué sube y qué baja (RC-3). «Pregúntale a la tripulación» antes de tocar. | Decisiones como tarjetas |
| 4 | **Ver la consecuencia** | Inmediata (el medidor se mueve, la escena cambia) y, a veces, diferida (vuelve en otro capítulo). | HUD (vitales), aviso ¡Bien hecho! o alerta |
| 5 | **Corregir a Iris** | Iris duda o se equivoca sobre lo que el niño acaba de aprender; el niño la corrige tocando la prueba (el medidor, el mapa). Efecto protegido [C-F9, C-F11]. | Diálogo + HUD; Iris sin tristeza ni presión |
| 6 | **Carta de dato** | El dato real aparece como carta coleccionable, ganado por haber hecho algo, no como lectura obligada. | Aviso «dato aprendido» |

El orden no es rígido: el paso 2 puede venir antes del 1 (el niño toca algo y Iris reacciona) y el paso 3 puede faltar en un tramo para no pasar de 2 tarjetas seguidas. Lo que no cambia: en cada capítulo existe un paso 2 y un paso 5.

### 1.2 Capa transversal: la tripulación viva

- **Pregúntale a la tripulación.** En cada decisión con costo, el niño toca a un tripulante y oye qué opina, con botones y sin escribir. Cada experto defiende una opción distinta, como en `escenaTormenta`. Agents solo propone; el niño confirma.
- **Reacciones al estado.** Cuando baja un recurso, empieza una tormenta o el niño duda, el experto que corresponde dice una línea útil (`alerta`, `consejo` o `charla`), sin repetirse.
- **Límite de ruido:** como máximo **una línea espontánea cada 60 s**. Las líneas pedidas por el niño no cuentan, y la tripulación nunca presiona ni se pone triste.
- **Memoria corta:** la tripulación recuerda 2 o 3 decisiones y las menciona después (`recuerdos.ts`, `lineaDeRecuerdo`). Es la base de la consecuencia diferida.
- Correspondencia de nombres con el paquete `agents/` (Tess = Ingeniera, Nia = Doctora, Vera = Meteoróloga, Teo = Matemático, Iris = IA de la base): detalle en `TRIPULACION.md`.

### 1.3 Cómo cambia el bucle de C1 a C5

El verbo nuevo de C3 a C5 es **propuesta**, parte de «ideas de partida» de PARADA-2 §4 y de los informes (B); esperan visto bueno antes de diseñarse.

| Cap. | Verbo nuevo | Verbos acumulados (ya sabe) | Paso 5 (corregir a Iris) | Estado |
| --- | --- | --- | --- | --- |
| C1 El viaje | **Construir el refugio** (apilar masa) | elegir tarjeta, tocar objetos | Iris dice un número o un lado del refugio mal | Detalle en sección 2 |
| C2 Jezero | **Escanear y marcar el sitio** | + apilar | Iris propone aterrizar entre piedras o dice mal el retraso | Detalle en sección 3 |
| C3 Comida | Cultivar con el tiempo (luz, agua, calor) | + escanear, marcar | Iris cree que la planta crece al instante | Propuesta, sin detalle |
| C4 Tormenta de polvo | Repartir la energía y limpiar paneles | + cultivar | Iris cree la batería llena (ya está en el esquema) | Propuesta, sin detalle |
| C5 Silencio | Dejar listas de tareas y descifrar mensajes con retraso | + repartir | Iris dice «llamamos y responden ya» | Propuesta, sin detalle |

Cada verbo se vuelve a usar en forma pequeña en el capítulo siguiente (por ejemplo, en C2 el niño aún puede tocar una bolsa para el módulo), así el repaso viene dentro de un contexto nuevo y no como ejercicio repetido [C-R4].

---

## 2. C1, El viaje: construir el refugio

### 2.1 Verbo nuevo

**CONSTRUIR EL REFUGIO (apilar masa).** Al sonar el aviso de la tormenta solar, el niño toca bolsas y contenedores de agua y provisiones y los coloca alrededor del rincón de la tripulación.

### 2.2 Cómo se juega, paso a paso

1. **Aviso.** Vera dice una línea («the Sun is acting up») y el radar de partículas del HUD marca un pico creciente. Es una alerta, no un cronómetro: no hay cuenta regresiva.
2. **Aparecen las bolsas.** En la sala común salen 4 o 5 bolsas brillantes: agua (azules), comida (naranja) y una de repuestos (gris). Un contorno punteado marca el rincón de la tripulación.
3. **Toque 1 a 4 (3-4 toques).** El niño toca una bolsa; esta se coloca sola en el hueco libre más cercano a la pared que da al Sol. No hay arrastre obligatorio. **Alternativa de toque (accesibilidad):** tocar una bolsa y luego tocar el hueco. Arrastrar queda como opción, no como requisito.
4. **El medidor responde.** Cada bolsa sube el indicador «escudo del refugio» (pieza vital de escudo del HUD) y sonido de `beneficio`; el agua sube más que la comida. El niño lo ve y lo oye al instante.
5. **Costo visible.** Cada bolsa de agua o comida usada queda marcada «en el refugio» y baja la reserva correspondiente (icono de recurso en la bolsa antes de tocar, RC-3). Se puede deshacer tocando la bolsa otra vez antes de confirmar.
6. **Confirmar.** Botón «Cerrar el refugio» (verbo y objeto, RC-4). La tormenta pasa con una escena corta (mirar, no esperar a ciegas): la nave se ilumina, el medidor de dosis sube y baja, y la tripulación habla.
7. **Fallar sin castigo.** Con una sola bolsa también se sobrevive; el resultado cambia el margen y la línea de Iris («la próxima vez, más agua cerca del Sol»), nunca la derrota. Si no toca nada, Iris coloca las bolsas con él y lo cuenta.

### 2.3 Piezas de interfaz

| Pieza | Uso |
| --- | --- |
| **Aprobada:** HUD con vitales (escudo), diálogo en holograma, aviso alerta, ¡Bien hecho!, carta de dato aprendido | Marcador del escudo, voz de Vera, cierre |
| **Aprobada:** decisiones como tarjetas | Solo para el dilema posterior, no para apilar |
| **NUEVA, para María Paula (solo descrita):** *capa de objetos tocables sobre la escena*, con contorno punteado celeste de «hueco libre», brillo en bolsas tocables y una etiqueta pequeña con icono de recurso que sube y baja. Se lee sin texto y funciona en 667x375 con objetivos grandes. | Apilar las bolsas |
| **NUEVA, para María Paula:** *medidor «escudo del refugio»* si el vital de escudo existente no basta (por ejemplo, con 3 niveles de aire, energía y escudo). | Respuesta inmediata |

Según PARADA-2 §7, no la diseño; solo digo qué hace falta.

### 2.4 Qué aprende y cómo se comprueba

- **Aprende:** la radiación viene del Sol y la **masa, sobre todo el agua, protege**.
- **Se comprueba corrigiendo a Iris.** Dos variantes:
  - **A (reutiliza `agents/`, costo bajo):** `irisDanada` con forma `numero_falso`. Tras cerrar el refugio, Iris lee en voz alta un valor falso del escudo («el refugio está al máximo»). El niño compara con el medidor del HUD, Tess ayuda (`verificarIris`) y el niño repara. La primera falla es siempre `numero_falso` por diseño de `formaFalla`.
  - **B (texto nuevo, voz nueva):** Iris dice «el lado de la nave más lejos del agua es el más seguro». El niño toca el lado con agua y el medidor sube; Iris se corrige («¡el agua es el escudo!»). Es la que enseña mejor, pero obliga a líneas y voces nuevas.
- Recomendación: construir A y dejar B para después de ver si los niños piden más. Iris nunca se pone triste; se corrige con humor suave.

### 2.5 Fuente científica

| Dato | Fuente | Marca |
| --- | --- | --- |
| En Artemis, la tripulación de Orion arma un refugio con bolsas de almacenamiento ante una tormenta solar | S1 | **VERIFICADO** |
| Tormenta del 20 de mayo de 2024 medida por Curiosity: 8.100 microgray, «30 chest X-rays» | S2 | **VERIFICADO** |

**S1 (verificado hoy, 2026-11-28):** NASA, *Scientists and Engineers Evaluate Orion Radiation Protection Plan* (publicado el 22 de septiembre de 2016), https://www.nasa.gov/missions/artemis/orion/scientists-and-engineers-evaluate-orion-radiation-protection-plan/. Citas cortas de la página: «The crew will use stowage bags on board Orion during missions to deep space to create a dense shelter»; «while not adding mass to the crew module itself»; la tripulación «would create the shelter within an hour» y a veces «would need to stay inside for as long as 24 hours». **VERIFICADO.** Matiz: es un plan y una evaluación de procedimientos de 2016; **no** afirmo que una tripulación ya lo haya usado. Hacer «en el juego como en la vida» es: «NASA planea esto». El juego debe decirlo así.

**S2 (informe B, fuente 18):** JPL, https://www.jpl.nasa.gov/news/nasa-watches-mars-light-up-during-epic-solar-storm/. La cifra es la **dosis que habrían recibido astronautas junto al rover**, no una medición en personas. **VERIFICADO.**

Todo dato es «real, no en vivo» (regla de producto del repositorio).

### 2.6 La sorpresa

**«El agua que beben también es su escudo.»** El niño descubre al apilar que las bolsas azules suben más el medidor que las de comida. La carta de dato lo cuenta con la nota «NASA planea usar las bolsas de la nave para esto». Sorpresa secundaria: las cámaras de Curiosity vieron «nieve» durante la tormenta (informe B, S2, **VERIFICADO**).

### 2.7 Consecuencia diferida (hacia C2 y después)

- Cuántas bolsas armó y **cuáles usó** (agua o comida) se guarda como decisión. Al llegar a C2, Iris o Nia lo recuerdan en una línea («usamos agua para el refugio, quedamos justos») y el recurso inicial de C2 baja o sube un poco según esa elección. Los valores exactos los fija el balance de `solar-shield-game-balance`; **no inventé cifras**.
- Si armó refugio bueno, la tripulación llega más tranquila y C2 empieza con un consejo menos (menos ruido); si armó poco, Nia sugiere vigilar el aire. Siempre sin culpa.
- Requisito técnico: hoy `continuar` crea una partida con `plan: null` (informe D); hay que guardar la decisión del refugio (ver sección 5).

### 2.8 Costo de construirlo: MEDIO

- **Existe:** escena `nave-comun`, interfaz DOM, motor (`motor.ts`, acciones `aplicar-plan`, `dilema`), `agents/` (`irisDanada`, `verificarIris`, `lineaDeRecuerdo`), medidor de escudo del HUD, efectos de sonido `beneficio` y `aceptada`.
- **Falta:** una acción nueva del motor («poner bolsa» con recurso gastado y efecto en el escudo), objetos tocables en Three.js con hueco libre, su estado en el guardado y 8 a 10 líneas i18n (inglés primero, más voz grabada: cada línea nueva se anota en `VOCES-PENDIENTES.md`).
- **Por qué no es bajo:** hay un objeto interactivo nuevo en 3D y estado nuevo. **Por qué no es alto:** no hay física, ni arrastre obligatorio, ni IA nueva. No leí `src/ui/**` ni el código 3D: **NO VERIFICADO** cuánto hay ya de objetos tocables en `nave-comun`.

### 2.9 Mapa minuto a minuto rediseñado de C1 (ESTIMACIÓN)

| Min | Qué hace el niño | Tipo de interacción | Tarjetas seguidas |
| --- | --- | --- | --- |
| 0:00 | Toca el punto rojo de Marte en la consola del puente; algo se enciende (RC-6) | OBJETO en escena | 0 |
| 0:30 | Oye el rumbo y toca «Got it» | ESCUCHAR / SEGUIR | 0 |
| 1:00 | Elige dónde duerme la tripulación (con «Pregúntale») | TARJETA con costo | 1 |
| 1:40 | Elige un módulo (el segundo módulo sale de C1; ver riesgos) | TARJETA con costo | **2** |
| 2:10 | Toca el hueco de la nave donde colocar el módulo | OBJETO en escena | 0 |
| 2:40 | Vera avisa; el niño mira el radar de partículas (pico) y recibe la carta de dato | ESCANEAR (leer HUD) + DATO | 0 |
| 3:10 | **Construye el refugio**: 3 o 4 toques sobre bolsas (verbo nuevo) | OBJETO en escena (verbo) | 0 |
| 4:00 | Mira pasar la tormenta (escena corta con medidor) y ¡Bien hecho! | OBSERVAR consecuencia | 0 |
| 4:30 | Iris falla: el niño compara con el medidor, Tess ayuda y repara | TARJETA libre + verificación | 1 |
| 5:10 | Dilema de energía con «Pregúntale a la tripulación» | TARJETA con costo | **2** |
| 5:50 | Recibe la carta «el agua es escudo» | DATO | 0 |
| 6:20 | Envía los datos y, mientras viaja el mensaje, **toca 3 sellos de compuerta** para revisarlos | ACCIÓN + OBJETO (espera como juego) | 0 |
| 7:10 | Resultado con parche | ESCUCHAR | 0 |

- **Duración estimada: unos 7 min 30 s**, frente a los ~2 min del C1 actual (D). Más larga porque se añade el verbo y la tarea de espera; **REQUIERE INTERVENCIÓN** (medir con niños).
- **Tarjetas:** máximo 2 seguidas; se rompe la racha de 3 (zona, módulo 1, módulo 2) de C1 (D, hallazgo 2) con un OBJETO entre medias.
- **Cambio de tipo cada 3 a 5 min:** OBJETO (0:00), TARJETA (1:00), OBJETO (2:10), ESCANEAR (2:40), verbo nuevo (3:10), verificación (4:30), TARJETA (5:10), espera-juego (6:20). Ningún tramo pasa de 2 min sin cambio.

---

## 3. C2, Jezero: escanear y marcar el sitio

### 3.1 Verbo nuevo

**ESCANEAR Y MARCAR EL SITIO.** Desde la órbita, el niño pasa el escáner por el mapa de Jezero y **marca** las zonas planas y seguras frente a rocas y acantilados. El delta antiguo atrae por la ciencia (agua antigua). **Verbo opcional:** enviar el **dron explorador** (estilo Ingenuity, sin la marca) a ver lo que el orbitador no ve.

### 3.2 Cómo se juega, paso a paso

1. **Arranque distinto al de C1.** El capítulo empieza ya en órbita, con la nave mirando Jezero y una línea de recuerdo de C1 (sección 3.7). No empieza con «Got it» ni con «Release the satellite» (D: arranque casi idéntico).
2. **Escanear (3-4 toques).** Sobre el mapa con nodos y la foto de NASA, el niño toca cuatro cuadrantes. Cada toque pasa el escáner y revela una capa: rocas grandes en rojo, pendientes fuertes en naranja, zonas planas en azul y verde (paleta de la fuente S5, informe B). La capa de color tiene también **trama/símbolo** para quien no distingue colores.
3. **Marcar (2-3 toques).** Toca las zonas que le parecen seguras; cada una recibe una marca. El delta muestra una etiqueta de «ciencia: agua antigua» (carta de dato), de modo que ve el compromiso: **seguro** contra **interesante**.
4. **Dron explorador (opcional, 3-4 toques).** «Enviar el dron»: elige una de tres flechas, toca «foto» y recibe una imagen simple que revela una duna o un parche transitable que el mapa no mostraba. Se ve sin joystick. Ganar la foto no cuesta recursos, solo un poco de batería del dron.
5. **Elegir el sitio.** Con las marcas hechas, una tarjeta final (2 o 3 opciones: llanura, cerca del delta, junto a la pared) con costo visible; «Pregúntale a la tripulación»: Tess defiende el suelo plano, Vera la luz, Nia el aire y el agua.
6. **Descenso.** Escena corta de descenso hacia el sitio elegido (observar). La carta de dato explica cómo la nave comparó imágenes con un mapa.
7. **Espera del mensaje como juego** (sección 3.8).
8. **Fallar sin castigo.** Si marca una zona de rocas, el escáner la pinta de rojo y Tess dice «ese lugar nos haría trabajar el doble»; puede cambiar la marca. La elección final solo cambia costos, nunca derrota.

### 3.3 Piezas de interfaz

| Pieza | Uso |
| --- | --- |
| **Aprobada:** mapa con foto de NASA, nodos y panel del lugar | Base del escáner y de las marcas |
| **Aprobada:** diálogo, tarjetas de decisión, HUD, aviso ¡Bien hecho! y carta de dato aprendido | Voz, elección del sitio, cierre |
| **NUEVA, para María Paula (solo descrita):** *capas del mapa* (rocas, pendiente, plano) que aparecen una a una, con color **y** símbolo, y un icono de escáner que se «pasa» por el mapa con un toque. | Escanear |
| **NUEVA, para María Paula:** *marca de zona* que el niño coloca y quita con un toque (objetivo táctil grande). | Marcar |
| **NUEVA, para María Paula:** *vista del dron* (un recuadro con flechas y botón «foto»). | Dron opcional |

### 3.4 Qué aprende y cómo se comprueba

- **Aprende:** un buen lugar para aterrizar es **seguro y, a la vez, interesante**; se elige mirando el suelo antes de bajar.
- **Se comprueba corrigiendo a Iris.** Iris propone aterrizar «donde hay muchas piedras, porque es más interesante». El niño toca el mapa (rojo) y la corrige; Tess confirma. Segunda forma: Iris dice mal el retraso del mensaje («llega al instante» o «en 3 a 22 minutos»); el niño compara con la carta de dato del capítulo («de 4 a 20 minutos»). Se usa `irisDanada` (forma `experto_equivocado`) o una línea guionada nueva. Nunca castiga ni se pone triste.

### 3.5 Fuente científica

| Dato | Fuente (informe B) | Marca |
| --- | --- | --- |
| Más de 60 sitios candidatos examinados y Jezero elegido | S3 (B fuente 1) | **VERIFICADO** |
| Jezero «was previously considered too hazardous for landing»; la navegación comparó datos del sensor con un mapa | S4 (B fuente 2) | **VERIFICADO** |
| Mapa de peligros: «Landing hazards are depicted in red; safer areas are colored blue and green» | S5 (B fuente 3) | **VERIFICADO** |
| Ingenuity: 72 vuelos frente a 5 planeados; fotos desde unos 10 m con más detalle que la órbita | S6 y S7 (B fuentes 5 y 6) | **VERIFICADO** |
| Retraso de la señal Tierra-Marte: de 4 a 20 minutos en un sentido | S8 (B fuente 14) | **VERIFICADO** |
| El delta del río como criterio científico (cita textual); aterrizaje a unos 5 m del punto | B, operación 1 | **NO VERIFICADO** (validar en NTRS 20230006986 y en la página de NASA del cráter) |

**Discrepancia con el juego.** El juego usaba «de 3 a 22 minutos» para el retraso. Lo verificado en NASA es **de 4 a 20 minutos** (S8). El 22 aparece como máximo en un documento técnico de misiones tripuladas y en un PDF binario que no se pudo leer (**REQUIERE INTERVENCIÓN**, B fuente 24). Recomiendo el texto del juego: «de 4 a 20 minutos». El juego comprime ese tiempo y lo dice («not live»).

### 3.6 La sorpresa

**«Jezero era demasiado peligroso hasta que la nave aprendió a mirar el suelo mientras caía.»** Aparece como carta al terminar el descenso. La sorpresa secundaria del dron: «se planeó para 5 vuelos y dio 72».

### 3.7 Consecuencia diferida

- **Hacia C4:** el sitio elegido cambia la tormenta de polvo. Propuesta: llanura = polvo cubre más los paneles y obliga a limpiar antes; pared = menos polvo pero menos sol; cerca del delta = más viento y limpieza «por sorpresa». Los efectos exactos se fijan con balance. **NO VERIFICADO** que `HISTORIA-C3-C5.md` hoy lo recoja (no lo leí en esta tarea); se coordina en `CONSECUENCIAS.md`.
- **Hacia atrás:** el arranque recuerda el refugio de C1 (sección 2.7).
- Igual que en C1, hay que guardar el sitio, porque `continuar` pone `plan: null`.

### 3.8 La espera como juego (RC-9, regla 3)

Al terminar el descenso, el niño toca «Enviar el informe a la Tierra». El mensaje viaja; mientras viaja, Iris propone una tarea corta en la nave: **revisar los sellos de los módulos** (tocar 3 módulos y ver el sello verde) o **preparar el primer módulo**. No hay cuenta regresiva: una barra suave muestra el viaje de la señal. El texto dice «no en vivo: aquí lo hacemos más corto; en la realidad tarda de 4 a 20 minutos». Cuando acaba el viaje, llega la respuesta de la Tierra con la carta del retraso.

### 3.9 Costo de construirlo: MEDIO-ALTO

- **Existe:** pieza de mapa con nodos y foto (interfaz aprobada), `aterrizar` con `sitio` en el motor, `consejosAterrizaje` en `agents/` (SitioCandidato, Criterio), medidores, sonidos.
- **Falta:** capas del escáner en el mapa, marcas del niño, comparación de su elección con criterios (seguridad y ciencia), vista del dron opcional, tarea de espera, guardado del sitio y varias líneas nuevas.
- **Por qué medio-alto:** el mapa con capas es la pieza nueva más grande; conviene dividir en dos entregas: primero escanear y marcar sin dron, luego el dron. No leí el código de la interfaz: **NO VERIFICADO**.

### 3.10 Mapa minuto a minuto rediseñado de C2 (ESTIMACIÓN)

| Min | Qué hace el niño | Tipo de interacción | Tarjetas seguidas |
| --- | --- | --- | --- |
| 0:00 | Llega a órbita; Iris recuerda el refugio de C1 (consecuencia) | ESCUCHAR + recuerdo | 0 |
| 0:30 | **Escanea** 4 cuadrantes del mapa (verbo nuevo) | OBJETO en mapa | 0 |
| 1:30 | Marca 2 o 3 zonas seguras | OBJETO en mapa | 0 |
| 2:30 | Opcional: envía el dron, elige flecha y toma foto | OBJETO (dron) | 0 |
| 3:10 | Iris propone las piedras; el niño la corrige tocando el mapa | TARJETA libre + verificación | 1 |
| 3:50 | Elige el sitio con «Pregúntale a la tripulación» | TARJETA con costo | **2** |
| 4:30 | Mira el descenso; recibe carta de dato (Jezero «too hazardous») | OBSERVAR + DATO | 0 |
| 5:10 | Elige un módulo; luego lo coloca tocando el lugar | TARJETA (1) + OBJETO | 1, luego 0 |
| 6:10 | Aviso de tormenta: oye a Nia y a Tess y toca a quién escuchar | TARJETA libre | 1 |
| 6:50 | Dilema: refugio, escudo o aguantar | TARJETA con costo | **2** |
| 7:40 | Envía el informe a la Tierra | ACCIÓN | 0 |
| 8:10 | Mientras viaja: revisa 3 sellos | OBJETO (espera como juego) | 0 |
| 9:00 | Llega la respuesta de la Tierra; resultado con parche | ESCUCHAR | 0 |

- **Duración estimada: unos 9 min** (D estimaba ~2 min 10 s en el C2 actual); **REQUIERE INTERVENCIÓN** para medirla.
- Máximo 2 tarjetas seguidas; se rompe la racha de 3 (sitio, módulo 1, módulo 2) cambiando el primer módulo de tarjeta a un solo módulo más colocar.
- El segundo módulo y los dos «Got it» de Nia y Tess (D, hallazgo 3) desaparecen: se convierten en una elección con costo cero.
- Cambio de tipo cada 3 a 5 min: mapa (0:30), verificación (3:10), tarjeta (3:50), observar (4:30), objeto (5:10), tarjeta (6:10), espera-juego (8:10).

---

## 4. Cómo se cumple cada regla de PARADA-2 §3

| Regla | Cómo se cumple en C1 | Cómo se cumple en C2 | Dónde |
| --- | --- | --- | --- |
| 1 · Un verbo nuevo por capítulo | Construir el refugio | Escanear y marcar (dron opcional) | 2.1, 3.1 |
| 2 · Máximo 2 tarjetas seguidas; cambio cada 3 a 5 min | Tarjetas 2+0+1+2; objeto o dato entre medias | Tarjetas 1+2+0+1+2; objeto o dato entre medias | 2.9, 3.10 |
| 3 · Las esperas son juego | Tormenta: se construye el refugio; telemetría: tres sellos | Descenso se observa; espera del mensaje: revisar sellos | 2.2, 2.9, 3.8 |
| 4 · El niño enseña a Iris | `irisDanada` con número falso (o frase del lado equivocado) | Iris propone las piedras o dice mal el retraso | 2.4, 3.4 |
| 5 · Consecuencias que vuelven | Refugio y recursos usados vuelven en C2 | Sitio vuelve en C4; recuerdo de C1 al inicio | 2.7, 3.7 |
| 6 · Fallar sin castigo; sin patrones oscuros; nada que dependa de leer rápido | Con una bolsa también se sobrevive; Iris coloca si no toca; sin cuenta regresiva ni culpa; todo con voz | Marca mal y puede cambiarla; sin cuenta regresiva en el mensaje; todo con voz | 2.2, 3.2, 3.8 |
| 7 · Construible con lo que hay | Three.js, DOM, motor, `agents/`; sin minijuego aparte | Mapa aprobado, motor `aterrizar`, `consejosAterrizaje`; sin minijuego aparte | 2.8, 3.9 |

**Sobre patrones oscuros (Radesky 2022 [C-F16]):** Iris nunca ruega que se vuelva a jugar, no hay recompensas aleatorias, no hay presión de tiempo, las cartas se ganan al hacer algo y nunca son «te falta una».

---

## 5. Riesgos y preguntas abiertas

1. **`continuar` reinicia la partida con `plan: null`.** Para que las decisiones vuelvan (refugio, sitio) hay que guardarlas en el estado entre capítulos. Es un cambio en `motor.ts`/`flujo.ts` y en `guardado.ts`; si toca el contrato, requiere issue `contrato`. Pregunta abierta: ¿lo implementa José, Santiago o el equipo de motor?
2. **Segundo módulo de C1.** El rediseño quita `c1-modulo2` para romper la racha de 3 tarjetas. ¿El balance del capítulo se sostiene con un solo módulo? Consultar a Santiago y la skill de balance.
3. **Tamaño de los objetivos táctiles.** Las bolsas, marcas y sellos deben ser grandes en 667x375; sin medir. **REQUIERE INTERVENCIÓN** (prueba con celular real). También objetivo mínimo y espacio entre bolsas.
4. **Tiempos sin medir con niños.** Los 7 min 30 s y los 9 min son ESTIMACIÓN. Si resultan largos, se recorta el dron y la tarjeta de módulo.
5. **Voz grabada.** Cada línea nueva o cambiada deja audio sin usar o por grabar; hay que anotarla en `VOCES-PENDIENTES.md`.
6. **Prueba con niños de 7 a 10.** La evidencia sobre error de un agente y corrección en niños es limitada: un estudio con 114 niños de 8 a 11 años con un robot [C-F11] (**NO VERIFICADO** en el informe C porque no se abrió el artículo completo); tratar como hipótesis.
7. **Fuente S1 es de 2016 y es un plan.** No afirmar que Artemis ya lo usó. Preguntar a un revisor de ciencia si prefiere una fuente más reciente (`docs/science/revision-agentes.md`).
8. **Datos NO VERIFICADOS pendientes:** el delta como criterio científico con cita textual y el «5 m» de aterrizaje (B); la cifra de 22 minutos (PDF, **REQUIERE INTERVENCIÓN**).
9. **Pieza nueva de interfaz.** Capa de objetos tocables, capas del mapa, marca de zona y vista del dron se piden en el #471 para María Paula; mientras tanto no hay prototipo en el juego real.
10. **Riesgo de ruido:** la regla de una línea espontánea cada 60 s hay que probarla con las reacciones de C1 (refugio, tormenta, Iris) y C2 (escáner, dron); posible choque con la voz.
11. **C3 a C5** no se diseñan hasta el visto bueno (PARADA-2 §6).

---

## 6. Fuentes numeradas

**Verificadas en esta tarea**

- **S1.** NASA, *Scientists and Engineers Evaluate Orion Radiation Protection Plan* (22 de septiembre de 2016): https://www.nasa.gov/missions/artemis/orion/scientists-and-engineers-evaluate-orion-radiation-protection-plan/ **VERIFICADO** (página abierta el 2026-11-28; cuatro citas cortas en 2.5).

**Heredadas del informe B (`investigacion/agentes/B.md`)**

- **S2.** JPL, *NASA Watches Mars Light Up During Epic Solar Storm* (B fuente 18): https://www.jpl.nasa.gov/news/nasa-watches-mars-light-up-during-epic-solar-storm/ **VERIFICADO** (8.100 micrograys; 30 chest X-rays; 20 de mayo). El «sol 4.190» y la dosis en órbita: **NO VERIFICADO**.
- **S3.** NASA Science, *Mars 2020 Perseverance* (B fuente 1): https://science.nasa.gov/mission/mars-2020-perseverance/ **VERIFICADO** (más de 60 sitios).
- **S4.** NASA Science, *Terrain Relative Navigation: Landing Between the Hazards* (B fuente 2): https://science.nasa.gov/science-research/science-enabling-technology/technology-highlights/terrain-relative-navigation-landing-between-the-hazards/ **VERIFICADO**.
- **S5.** JPL, *Jezero's Hazard Map* (B fuente 3): https://www.jpl.nasa.gov/images/jezeros-hazard-map **VERIFICADO**.
- **S6.** NASA, *After three years on Mars, Ingenuity mission ends* (B fuente 5): https://www.nasa.gov/news-release/after-three-years-on-mars-nasas-ingenuity-helicopter-mission-ends **VERIFICADO**.
- **S7.** JPL, *Mars helicopter reveals intriguing terrain for rover team* (B fuente 6): https://www.jpl.nasa.gov/news/nasas-mars-helicopter-reveals-intriguing-terrain-for-rover-team/ **VERIFICADO**.
- **S8.** NASA, *How an Atomic Clock Will Get Humans to Mars on Time* (B fuente 14): https://www.nasa.gov/missions/tech-demonstration/deep-space-atomic-clock/how-an-atomic-clock-will-get-humans-to-mars-on-time/ **VERIFICADO** («4 to 20 minutes»).
- **S9.** NTRS 20230006986 (aterrizaje a unos 5 m): https://ntrs.nasa.gov/citations/20230006986 **NO VERIFICADO** (B).
- **S10.** NASA, *Mars Communications Disruption and Delay* (PDF; contiene el 22): https://www.nasa.gov/wp-content/uploads/2024/01/mars-communications-disruption-and-delay.pdf **REQUIERE INTERVENCIÓN** (B fuente 24).

**Heredadas de otros informes**

- **A (patrones de juegos):** un verbo nuevo por nivel (Astro Bot, P1) **VERIFICADO**; densidad (Alba, P9) **VERIFICADO**; quitar opciones (P3) **VERIFICADO**; la espera que sigue moviéndose (P17, P19) según A. Texto completo en `investigacion/agentes/A.md`.
- **C-F9, C-F11 (efecto protegido):** Chase y otros 2009 **NO VERIFICADO**; Bowman-Smith y otros 2025 (114 niños de 8 a 11 años) según informe C (`C.md`, sección 4).
- **C-F16:** Radesky y otros 2022, JAMA Network Open **VERIFICADO** en C.
- **C-R4:** regla de repaso en contexto nuevo, informe C (sección 2); evidencia infantil escasa.
- **D:** auditoría de monotonía y tiempos (`D.md`), lectura de `c1.json`, `c2.json`, `flujo.ts` en el commit `82a5db8` de `feat/ui-conectar-colonia`. **VERIFICADO** para estructura; tiempos NO VERIFICADO (ESTIMACIÓN).

**Código leído en esta tarea:** `agents/src/index.ts`, `iris.ts`, `escenas.ts`, `recuerdos.ts`, `iris-pregunta.ts` de `origin/feat/ui-conectar-colonia` (funciones `irisDanada`, `verificarIris`, `formaFalla`, `preguntaIris`, `escenaTormenta`, `lineaDeRecuerdo`, `dialogosDelPaso`). Del paquete solo leí cabeceras y comentarios, no la implementación completa: **NO VERIFICADO** el comportamiento exacto de `dialogosDelPaso` con las acciones nuevas.
