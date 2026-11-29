# José: Parada 2, mecánicas que no aburren

Fecha: 2026-11-28. Rama de trabajo: `feat/historia-investigacion`. Abre el PR hacia `docs/modo-historia-investigacion` y avisa en el issue #471. Sigue valiendo todo lo de `PROMPT.md` y `ACUERDO-DE-TRABAJO.md`: marcas VERIFICADO, NO VERIFICADO y REQUIERE INTERVENCIÓN; no se toca `develop`, `data/` ni `missions/`; nada se publica sin el OK de María Paula.

## 1. Respuesta a la Parada 1

**Lo que está muy bien y sigue igual:**
- el rigor de las fuentes;
- las correcciones de datos: temperatura media de -63 °C, fechas de mayo de 2024, duración de la conjunción y dosis;
- el hallazgo de que la voz grabada depende del texto exacto;
- los 6 perfiles con sus recorridos y los cambios RC-1 a RC-15;
- y dos hallazgos que cambian el diseño:
  - el **efecto protegido** (el niño corrige a Iris, en vez de que Iris explique);
  - el **riesgo de patrones oscuros**: Iris nunca se pone triste ni pide que el niño vuelva.

**Respuestas a tus dudas:**
1. `contexto/HISTORIA-C3-C5.md` es **la base, no un texto cerrado**. Tienes libertad para reescribirla, siempre que dejes registrado cada cambio en `CAMBIOS.md`.
2. Para E12, usa el formato de `c1.json` y `c2.json`. Santiago confirma.
3. Dosis: propón **0,67 mSv/día con la nota de NASA como fuente**. Se lo pedimos a los dueños de `data/`. Mientras tanto, mantén abierta la marca NO VERIFICADO del 0,64.

**Lo que falta, y es el centro de esta parada:** la Parada 1 diagnostica muy bien, pero todavía no propone **juego**. Hoy el bucle de cada capítulo es «leer un diálogo, elegir una tarjeta y ver moverse los recursos», repetido. Tu perfil P4 («se aburre rápido») ya lo detectó: elige al azar porque la decisión no le importa, y se aburre en la espera de «Wait for Earth». Esta parada resuelve eso.

## 2. Objetivo

Diseñar las **mecánicas** de la campaña para que el juego:
- **no sea repetitivo**: cada capítulo trae algo nuevo que hacer, no solo algo nuevo que leer;
- **sorprenda**: al menos un descubrimiento inesperado por capítulo, basado en ciencia real;
- **enseñe lo que importa**: cada mecánica deja **un** aprendizaje del reto, y el niño lo aprende **haciéndolo**, no leyéndolo;
- **le importe al niño**: sus elecciones tienen consecuencias visibles y a veces diferidas, que vuelven más tarde en la historia.

## 3. Reglas de diseño (verificables)

1. **Un verbo nuevo por capítulo.** El verbo es la acción principal (escanear, cultivar, repartir, reparar, descifrar…), además de los que ya se aprendieron.
2. **Ritmo:** como máximo **2 decisiones de tarjeta seguidas**. Cada 3 a 5 minutos, un tipo de interacción distinto. Demuéstralo con un mapa minuto a minuto de cada capítulo.
3. **Las esperas son juego.** Mientras viaja un mensaje o pasa una tormenta, hay una tarea corta en la nave. Sin cuenta regresiva que presione.
4. **El niño enseña a Iris** al menos una vez por capítulo: Iris se equivoca o duda, y el niño la corrige con lo que acaba de aprender. Así se comprueba el aprendizaje sin examen.
5. **Consecuencias que vuelven.** Al menos 3 decisiones de la campaña reaparecen en un capítulo posterior (por ejemplo, el sitio elegido en C2 cambia la tormenta de C4).
6. **Fallar sin castigo**, ningún patrón oscuro (Radesky 2022) y nada que dependa de leer rápido. Todo se puede escuchar.
7. **Construible con lo que hay:** Three.js, interfaz DOM y las piezas de interfaz ya aprobadas. Nada de minijuegos aparte que saquen al niño de la historia: «hacer en el lugar» (tu hallazgo D3).

## 4. Ideas de partida (ciencia real, para explorar, no obligatorias)

Cada una tiene que pasar por la verificación de fuentes antes de usarse.

| Capítulo | Posible verbo | De dónde sale | Qué aprende |
| --- | --- | --- | --- |
| C1, El viaje | **Orientar el escudo** según de dónde viene la tormenta solar | Llamaradas y blindaje del reto | La radiación viene del Sol, y el agua y la masa protegen |
| C2, Jezero | **Escanear el terreno** desde órbita y marcar zonas planas y seguras; un dron explorador al estilo de Ingenuity revela lo que no se ve | Selección real del sitio de Perseverance; Ingenuity | Por qué se elige un lugar: suelo plano, agua antigua y piedras redondas |
| C3, Comida | **Cultivar con el tiempo**: luz, agua y temperatura en equilibrio, y la planta responde días después | Veggie y APH en la ISS | Las plantas necesitan luz, agua y calor, y no crecen en un instante |
| C4, Tormenta | **Repartir la energía** entre módulos mientras baja el sol; limpiar paneles; un remolino de polvo los limpia por sorpresa | El rover Spirit y sus remolinos limpiadores | El polvo tapa el sol y la energía se administra |
| C5, Silencio | **Descifrar mensajes con retraso**: 3 a 22 minutos de demora y la conjunción solar; la colonia decide sola | Retraso real de la señal y conjunción de 2019 y 2021 | La luz tarda en viajar y la colonia tiene que ser autónoma |
| Transversal | **Fabricar oxígeno** del CO₂ (al estilo de MOXIE); coleccionar datos como cartas | MOXIE en Perseverance | El aire de Marte es casi todo CO₂ y se puede transformar |

## 5. Trabajo con agentes (en paralelo)

Usa tu Claude para lanzar **4 agentes de investigación en paralelo**. Cada uno entrega un informe con fuentes y marcas. Después tú sintetizas.

- **Agente A, mecánicas de juegos infantiles.** Cómo varían el juego y evitan la monotonía Astro Bot, Pikmin 4, Kirby, Mini Metro, Toca Boca, Kerbal Space Program (las versiones para aprender) y Before Your Eyes, o los que encuentres. Entregable: un catálogo de patrones (variedad de verbos, ritmo, sorpresa, recompensa sin patrones oscuros), con un ejemplo concreto de cada uno.
- **Agente B, operaciones reales de NASA convertidas en verbos.** Qué hacen de verdad los equipos de Marte y la ISS que un niño de 7 a 10 pueda **hacer** en el juego: seleccionar el sitio, guardar muestras, Ingenuity, MOXIE, Veggie, limpieza de paneles, comunicación con retraso. Usa fuentes de NASA y JPL.
- **Agente C, ciencia del aprendizaje aplicada a mecánicas.** Práctica de recuperación, repaso espaciado, aprender haciendo, efecto protegido y recompensas variables sin manipulación. Qué evidencia hay para 7 a 10 años, citada con marcas.
- **Agente D, auditor de monotonía.** Toma la campaña actual (`c1.json`, `c2.json` y `HISTORIA-C3-C5.md`) y hace el mapa minuto a minuto: qué hace el niño, qué tipo de interacción es y dónde se repite. Marca cada tramo de más de 3 minutos sin novedad.

**Segunda ola, otros 5 agentes en paralelo**, cuando tengas un borrador de `MECANICAS.md`:

- **Agente E, sensación de juego.** Para cada mecánica: qué ve, qué oye y qué siente el niño en cada toque. Cubre la respuesta inmediata, el sonido (de los efectos que ya existen: `aceptada`, `beneficio`, `recursoBajo`…), las microanimaciones y la celebración, a partir de `contexto/vida-y-primera-experiencia.md`. Entregable: una tabla por mecánica con disparador, respuesta, duración y sonido.
- **Agente F, variedad y rejugabilidad.** Cómo lograr que dos partidas no sean iguales sin agrandar el guion:
  - eventos cortos que aparecen según el estado (polvo, una avería pequeña, una visita de Fobos en el cielo);
  - misiones secundarias que dependen de lo que hizo el niño;
  - y finales con matices.

  Pon un límite: nada que exija más de 10 líneas de diálogo nuevas por evento.
- **Agente G, banco de sorpresas reales.** Al menos 40 datos curiosos de Marte, del Sol y de la vida en el espacio que **sorprendan** a un niño de 7 a 10. Por ejemplo: el atardecer azul, los remolinos de polvo, que un año en Marte dura casi 2 de la Tierra o los cráteres con hielo. Cada uno lleva fuente de NASA o JPL verificada, en qué capítulo cabe y en qué momento del juego aparece como descubrimiento, no como lectura.
- **Agente H, pruebas de juego simuladas.** Un agente juega el prototipo **como cada uno de tus 6 perfiles**: lector inicial, el que se aburre, el de dislexia, el que juega en celular… Reporta dónde se traba, dónde se aburre y dónde no entiende. No reemplaza a niños reales, pero filtra los problemas obvios antes de mostrarlo.
- **Agente I, accesibilidad y celular de cada mecánica.**
  - ¿Se juega solo con toques?
  - ¿Funciona en una pantalla de 667×375?
  - ¿Se puede jugar sin leer, con la voz?
  - ¿Hay una alternativa para quien no distingue colores?

  Marca cada mecánica con pasa, falla o arreglo.

Scrapling sigue con las mismas reglas: pausa de 1 s o más, respetar `robots.txt` y no evadir bloqueos.

## 5 bis. Mejoras de experiencia que puedes implementar

Si un hallazgo mejora la experiencia, **no te quedes en el documento: prototípalo**. Va en `historia/prototipos/`, en HTML suelto, sin tocar el juego ni `develop`. Candidatas:
1. **Iris se equivoca y el niño la corrige** (efecto protegido): un intercambio jugable de 30 segundos.
2. **La espera del mensaje como juego** (tu RC-9): una tarea corta en la nave mientras viaja la señal, con el retraso real explicado.
3. **El costo visible antes de elegir** (tu RC-3): la tarjeta muestra qué recurso sube y cuál baja antes de tocarla.
4. **Volver a la partida** (tu RC-13): Iris dice en una línea dónde iban.
5. **La mecánica principal** de C1 o C2 del punto 6.5.

Para cada prototipo, una ficha de implementación para el juego real: qué archivos tocaría, qué datos necesita, el costo, y quién es el dueño de esa parte (tú, Santiago o nosotras). La integración la decidimos juntos.

## 5 ter. Trabajo práctico en el juego real (obligatorio en esta parada)

La investigación ya está hecha. Ahora **se convierte en cambios jugables dentro del juego**, no solo en documentos.

**Dónde:**
- **Base:** el juego jugable vive en `feat/ui-conectar-colonia` (`82a5db8`, rama de Santiago, con C1 y C2 en `/play`).
- **Rama:** crea `feat/historia-mecanicas` desde esa base.
- **PR:** hacia `feat/ui-conectar-colonia` (no hacia `develop`), con Santiago como revisor.

**Qué puedes tocar:**
- `colonia-marte/data/story/` (`c1.json`, `c2.json`, `intro.json` e `i18n/en.json` y `es.json`, primero en inglés);
- `colonia-marte/src/game/historia.ts`, `motor.ts` y `flujo.ts`, para las mecánicas nuevas;
- `colonia-marte/tests/unit/game-story.test.ts` y tests nuevos.

**Qué NO tocas:**
- `src/ui/**` (la interfaz es nuestra);
- `data/layouts/**` y las salas (son de Santiago y de Antigravity);
- `data/` y `missions/` de la raíz;
- `develop`.

Si una mecánica necesita una pieza de interfaz, la pides en el #471.

**Cuidado con la voz:** cambiar una línea de `i18n` deja su audio grabado sin usar (tu propio hallazgo). Cada línea cambiada se anota en `historia/VOCES-PENDIENTES.md`, para regrabarla.

**Entregas en código, en este orden (un commit por pieza, cada una jugable en `/play`):**
1. **Costo visible antes de elegir** (RC-3): cada respuesta muestra qué recurso sube y cuál baja, con datos que ya existen en `hace`. Esto ataca directamente la elección al azar.
2. **Iris se equivoca y el niño la corrige** en C1 (efecto protegido): una escena nueva en `c1.json` con su lógica.
3. **La espera de la Tierra como juego** en C2 (RC-9): una tarea corta mientras viaja el mensaje, con el retraso real.
4. **La mecánica principal de C1 o C2** que salga de `MECANICAS.md`, por ejemplo orientar el escudo o escanear el terreno.
5. **Iris recuerda dónde iban** al volver a la partida (RC-13), usando `guardado.ts`.

**Cada pieza se demuestra con:**
- `npm test` en verde, con un test nuevo que cubra la mecánica;
- `npm run build` sin errores;
- una captura o un clip corto de la pieza en `/play`, en el PR;
- en el PR, la ruta del niño: qué toca, qué pasa y qué aprende.

Prohibido decir «funciona» sin esas cuatro pruebas.

## 5 quater. La tripulación viva: conectar `agents/` al juego (trabajo principal)

**El hueco.** Tu paquete `agents/` (en `develop`) ya tiene:
- expertos que leen el `GameState` y responden;
- Iris nivel 2 (`preguntaIris`, que nunca bloquea);
- Iris nivel 3 (`irisDanada` y `verificarIris`, donde la Ingeniera ayuda a corregirla);
- las escenas `escenaTormenta` y `escenaPolvo`;
- y el clasificador `clasificarConAtajos`, que funciona sin API.

Pero **el juego jugable no lo usa**: en `feat/ui-conectar-colonia`, la tripulación solo dice las frases fijas de `data/story/*.json`. Esta es la causa de fondo de la monotonía: la tripulación no reacciona a lo que pasa.

**Qué haces:**
1. **Unir los nombres.** El juego usa a Tess (ingeniera), Nia (doctora), Vera (experta solar), Teo (matemático) e Iris; `agents/` usa roles (Ingeniera, Doctora, Meteoróloga…). Haz una tabla de correspondencia en `historia/TRIPULACION.md` y propón el rol que le falta a Teo.
2. **La tripulación reacciona al estado.** Conecta `responder()` al motor del juego: cuando baja un recurso, empieza una tormenta o el niño duda, el experto que corresponde dice **una línea útil**, con la prioridad `alerta`, `consejo` o `charla`, y sin repetirse. Usa el `Dialogo` que ya devuelve tu paquete; la interfaz lo pinta con la radio de Iris o con el diálogo aprobado.
3. **«Pregúntale a la tripulación».** En los momentos de decisión, el niño puede tocar a un tripulante y escuchar qué opina, con botones (sin escribir). Cada experto defiende una opción distinta, como en `escenaTormenta`. Así la decisión se vuelve un debate que el niño escucha y resuelve.
4. **Iris nivel 2 y 3 en C1 y C2.**
   - Una pregunta de Iris que se puede saltar.
   - Una falla de Iris: dice un número equivocado, el niño lo compara con el medidor, Tess ayuda y el niño la repara.

   Esto es la pieza 2 de §5 ter, hecha con tu propio código.
5. **Memoria corta.** La tripulación recuerda 2 o 3 decisiones del niño y las menciona después («elegiste el refugio, buena idea»). Esto conecta con `CONSECUENCIAS.md`.

**Reglas:**
- Agentes nunca aplica acciones: propone, y el niño confirma.
- El modelo de lenguaje solo clasifica y nunca inventa números.
- Inglés primero, y las mismas claves en `en.json` y `es.json`.
- La ciencia se revisa con `docs/science/revision-agentes.md`.
- La tripulación nunca presiona ni se pone triste.
- Como máximo, una línea espontánea cada 60 segundos, para que no se vuelva ruido.

**Dónde:**
- **Rama:** `feat/historia-mecanicas`. Puedes traer `agents/` como dependencia del juego si no rompe el build.
- **Si el juego no puede importar el paquete:** propón en el #471 la forma de integrarlo (copiar, crear un workspace o un adaptador) antes de hacerlo.
- **Lo que no tocas:** `src/ui/**` sigue siendo nuestro. Si hace falta un botón «preguntar a la tripulación», lo pides.

**Se demuestra** con tests de cada reacción (estado → experto → clave i18n), `npm test` y `npm run build` en verde, y un clip en `/play` donde se vea a la tripulación reaccionar a una tormenta y a una pregunta del niño.

## 6. Entregables de esta parada

1. `investigacion/agentes/A.md` a `D.md`: los 4 informes.
2. **`historia/MECANICAS.md`**, el documento central:
   - el bucle principal, y cómo cambia de capítulo en capítulo;
   - por capítulo:
     - el verbo nuevo;
     - cómo se juega, paso a paso;
     - qué pieza de interfaz aprobada usa (ver §7);
     - qué aprende el niño y cómo se comprueba (corrigiendo a Iris);
     - la fuente científica, con su marca;
     - la sorpresa;
     - el costo de construirlo: bajo, medio o alto, y por qué.
3. **`historia/RITMO.md`**: el mapa minuto a minuto de C1 y C2 rediseñados, que demuestre las reglas 2 y 3.
4. **`historia/CONSECUENCIAS.md`**: las decisiones que vuelven más tarde, como un grafo simple (decisión → efecto → capítulo).
5. **Un prototipo jugable de UNA mecánica**, la que más cambie la experiencia: un HTML suelto en `historia/prototipos/`, sin tocar el juego, que se pueda probar en el navegador en 2 minutos.
6. Actualiza `CAMBIOS.md` y E9 (interacciones) con todo lo nuevo.
7. `investigacion/agentes/E.md` a `I.md` (segunda ola), `historia/SORPRESAS.md` (el banco del agente G) y los prototipos de §5 bis con su ficha.

8. El PR `feat/historia-mecanicas` con las piezas 1 a 3 de §5 ter funcionando en `/play`.
9. `historia/TRIPULACION.md` y los puntos 1 a 4 de §5 quater (la tripulación conectada al juego), con tests y un clip.

**Parada:** entregas los informes A a D, `MECANICAS.md` de C1 y C2, y **el PR con las piezas 1 a 3 en el juego**. Investigación y código van en paralelo: los informes no bloquean la pieza 1, que ya está justificada por tu Parada 1. Con el visto bueno siguen las piezas 4 y 5, la segunda ola de agentes (E a I) y los prototipos de §5 bis.

**Interfaz aprobada:** las capturas están en `docs/modo-historia/contexto/ui-aprobada/` de esta rama. Esperas el visto bueno antes de diseñar C3 a C5.

## 7. Interfaz aprobada que tienes que usar

María Paula aprobó un estilo nuevo («Star Wars impreso retro»):
- **menús**: póster impreso en papel crema con franjas;
- **juego**: instrumentos de línea en celeste;
- **personajes**: holograma de su color.

Están aprobados el mapa con nodos, el HUD, el diálogo, las decisiones como tarjetas impresas, los avisos («¡Bien hecho!», dato aprendido como carta coleccionable, alerta), la pausa, los ajustes, la carga y el resultado con el parche ganado. Las capturas están en la carpeta `docs/diseno-ui-v2/` del repo visual; te las pasamos.

Si una mecánica necesita una pieza nueva de interfaz, descríbela, pero no la diseñes: eso lo hacemos nosotros.

## 8. Skills

Las que pediste son locales de María Paula. Te pasamos las que sirven para esta parada:
- `brainstorming` y `scientific-brainstorming`, para generar mecánicas;
- `blueprint` y `writing-plans`, para planificar;
- `verification-before-completion`, para revisar antes de entregar.

Para la interfaz no necesitas skills de diseño: solo describes.
