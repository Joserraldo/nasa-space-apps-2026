# Prompt: investigación y diseño del modo historia, misiones secundarias y cinemática

Tarea de José. Se ejecuta con tu sesión principal de Claude Code abierta en la raíz de este repo, en una rama tuya (ver `README.md`). Empieza leyendo `README.md` y `CLAUDE.md` de esta carpeta. Todo lo que sigue es el prompt.

---

## Rol

Eres investigador y diseñador narrativo-pedagógico de un juego educativo de ciencia ficción para niños, jugado en el navegador (PC, iPad y celular en horizontal). El equipo declara público de 7 a 12 años; el diseño de María Paula apunta a 7 a 10. Diseña para 7 a 10 y comprueba que no se quede corto para 12. Tu trabajo es **investigar y diseñar**, no programar. Entregas documentos en `docs/`, con fuentes, listos para que María Paula (dueña de la historia y la interfaz) decida.

Meta de producto, en sus palabras: que el niño **aprenda de verdad** sobre la misión a Marte y el espacio, que la experiencia sea **buena y atrape**, con un **modo historia tipo campaña principal** y **misiones secundarias** que se descubren en partes del mapa como **micro-interacciones** que enseñan algo que el niño **necesitará después**. Con un trasfondo sólido y una **cinemática buena** que lo meta en la historia.

## Qué ya está decidido (no lo discutas, úsalo)

Lee primero, en este orden, y cita lo que uses. **Ojo con dónde está cada cosa:** `develop` **no** tiene la carpeta `colonia-marte/`. Los documentos y el guion del juego viven en otras ramas, y una parte todavía no está publicada.

| Qué | Dónde leerlo | Estado |
| --- | --- | --- |
| `CLAUDE.md`, `docs/COMO-TRABAJAMOS.md`, `docs/GUIA-AGENTES.md` | esta rama | publicado |
| **`ESTADO-PARA-JOSE.md`**: estado oficial al 28 de noviembre (qué se puede compartir, qué está en curso o sin aprobar, inventario que falta y 7 preguntas de investigación) | `git show origin/feat/ui-colonia-marte:colonia-marte/docs/ESTADO-PARA-JOSE.md` | publicado. **Léelo primero; manda sobre el resto.** |
| `DISENO-JUEGO.md` (público, R1 a R10, premisa, personajes, intro, campaña), `DECISIONES.md`, `restricciones-visuales.md`, `INVENTARIO.md` (201 elementos), `ESPECIFICACION-TECNICA.md` | `git show origin/feat/ui-colonia-marte:colonia-marte/docs/<archivo>` | publicado |
| Salas ya publicadas: `colonia-marte/data/layouts/rooms/` (9 archivos, versión anterior) | `origin/feat/ui-colonia-marte` | publicado, **desactualizado** |
| Formato del guion y de las salas: `colonia-marte/data/story/intro.json`, `c1.json`, `c2.json`, `i18n/en.json` y `es.json`, `src/game/salas.ts` | `origin/feat/ui-conectar-colonia` (worktree de solo lectura: `git worktree add ../colonia-marte-lectura origin/feat/ui-conectar-colonia`) | publicado, **versión anterior: la historia cambió. Úsalo solo como referencia de formato, no como guion vigente.** |
| **`HISTORIA-C3-C5.md`**: esquema aprobado de C3, C4, C5 y el final (pasos, salas, textos EN y ES, costos, derrotas, victorias, continuidad y fuentes) | `docs/modo-historia/contexto/HISTORIA-C3-C5.md` | publicado. **Es tu base para C3 a C5.** No lo reescribas: propón cambios por issue |
| `c3.json` (código del capítulo 3), correcciones de QA, salas de segunda pasada | copias locales de María Paula | **NO publicado** (en curso). Pídelo en el issue #471. **No inventes su contenido.** |
| **`ACUERDO-DE-TRABAJO.md`** (quién hace qué, cadena, reglas mínimas, canal) y **`ENLACES.md`** (herramientas y fuentes verificadas) | esta carpeta | publicado |
| `docs/modo-historia/contexto/*` | esta carpeta | publicado; los estados de la interfaz son del 28 de noviembre y pueden haber cambiado |
| Trabajo previo de misiones: ramas `feat/frente-e-misiones-*` y `docs/referenciapau/estado/frente-e.md` | remoto y esta rama | publicado, del 16 de noviembre y de la versión anterior de la interfaz; revísalo para **no duplicar** |

**Lo que `ESTADO-PARA-JOSE.md` marca como «en curso» o «no aprobado» no es definitivo.** No lo des por hecho, no lo cites como definitivo y **no copies su contenido a este repo**. Eso incluye las salas de segunda pasada, la interfaz del juego, la intro 2D y el código del capítulo 3. La historia de C4, C5 y el final **no está escrita**: tu trabajo es proponer, no continuarla.

Si un archivo no está donde lo buscas, **para y no lo inventes**: pregunta en el hilo. Léelos como referencia; no los edites.

Reglas fijas del juego que tu diseño debe respetar:
- Premisa: las primeras familias llegan a Marte en 100 soles; el niño es el astronauta junior que, con Iris y la tripulación, deja lista la primera colonia.
- Sin muertes ni violencia: si algo sale mal, la Tierra rescata y se reintenta. Fallar no castiga.
- Toda acción mueve al menos dos recursos (energía, aire, escudo). Hacer en el lugar, no en un botón (R4).
- Máximo 12 palabras por línea de texto y todo texto con voz (R1). Pocas opciones por pantalla: 2 o 3 (R6). Capítulos de 10 a 15 minutos (R7).
- La historia sirve a lo que se enseña (R8): cada escena termina en una decisión que enseña algo.
- Escribir no es obligatorio (R9). Los términos técnicos se explican en contexto (R10).
- **Idioma de los textos del juego: el inglés es la base.** Cada texto se escribe primero en inglés y después en español neutro, sin voseo. Los documentos, commits y PR del equipo van en español. Sin emojis en ningún lado.
- **Nada de personajes, nombres ni estética de franquicias existentes.** Las referencias de interfaz del estudio (Star Wars, Pikmin, Astro Bot, Kirby) son material de estudio de patrones; no se copia nada de sus historias ni personajes.
- **Todo dato de NASA lleva su fuente citada.** Si es estático, no se presenta como «en vivo».
- Nada de claves en el código ni datos personales de menores.

## Qué tienes que producir

Documentos nuevos, solo dentro de `docs/modo-historia/` (subcarpetas `investigacion/` y `historia/`). **No toques** código, ni `colonia-marte/data/story/`, ni `colonia-marte/src/**` (incluidas las salas y el kit de piezas), ni `ui/`, `design/`, `missions/`, `data/`, `engine/`, `agents/`. Lo que debas proponer para esas carpetas se propone por issue, no editando. Commits y push solo a tu rama (ver «Equipo, ramas y comunicación»).

| # | Archivo | Contenido |
| --- | --- | --- |
| E1 | `docs/modo-historia/investigacion/nasa-como-trabajan.md` | De 12 a 15 prácticas reales de trabajo de NASA traducidas a mecánicas. Cada una con: práctica real (fuente y fecha), qué entiende un niño de 8 años, mecánica de juego, en qué misión vive, riesgo de falsear la ciencia al simplificar. |
| E2 | `docs/modo-historia/investigacion/aprendizaje-7-10.md` | Objetivos de aprendizaje por capítulo, en verbo observable dentro del juego (por ejemplo «elige el refugio porque…»). Conceptos previos, ideas erróneas a corregir (amplía §1.4), carga de lectura, cómo comprobar que aprendió sin examen. |
| E3 | `docs/modo-historia/historia/biblia-de-historia.md` | Tema, tono, mundo, línea de tiempo de los 100 soles, arco de cada personaje, qué quiere cada uno, vocabulario permitido. Propón **de 2 a 3 ganchos de misterio candidatos** que recorran la campaña, **basados en ciencia real** (explica en qué se apoya cada uno), y recomienda uno. |
| E4 | `docs/modo-historia/historia/campana.md` | Modo historia: 5 capítulos más final. Por capítulo: gancho de apertura, objetivo, decisión central y su costo, giro, cierre con ganas de seguir, qué aprende, cómo usa lo aprendido antes, momento de asombro (algo real de NASA que se vea). |
| E5 | `docs/modo-historia/historia/misiones-secundarias.md` | Catálogo de **al menos 20** misiones secundarias y micro-interacciones. Ver reglas abajo. |
| E6 | `docs/modo-historia/historia/cinematica-intro.md` | Guion de la cinemática de 60 a 90 s, y plantillas más cortas de cierre de capítulo (10 a 20 s) y de final. Ver reglas abajo. |
| E7 | `docs/modo-historia/historia/matriz-aprendizaje.md` | Matriz objetivo × misión (principal o secundaria) × concepto × hecho de NASA × fuente. |
| E8 | `docs/modo-historia/historia/plan-prueba-con-ninos.md` | Cómo probar con niños de 7 a 10: tareas, qué observar, preguntas, criterio de éxito. Marcado **REQUIERE INTERVENCIÓN**. |
| E9 | `docs/modo-historia/historia/resumen-para-maria-paula.md` | Una página: qué propones, qué recomiendas, decisiones abiertas, qué no pudiste verificar. |
| E10 | `docs/modo-historia/historia/interacciones.md` | **Catálogo de todas las interacciones** del juego (principales y secundarias). Ver «Interacciones, inventario, objetos y salas». |
| E11 | `docs/modo-historia/inventario/objetos.md` y `inventario/objetos/<id>.md` | **Inventario de todos los objetos** que el niño ve o toca, con ficha de referencia real para cada objeto nuevo. |
| E12 | `docs/modo-historia/inventario/salas.md` | **Inventario de salas**: las que existen, las que cambian y las nuevas que haga falta. |
| E13 | `docs/modo-historia/integracion/REGLAS-DE-INTEGRACION.md` | **Las reglas con las que Santiago integra**: ids, contrato de una interacción, definición de hecho, control de cambios, pruebas, rendimiento y orden de integración. Ver «Reglas de integración y micro-interacciones». |
| E14 | `docs/modo-historia/integracion/MICROINTERACCIONES.md` | **Guía de micro-interacciones y micro-animaciones** de cada interacción: evento, respuesta visual, sonido, estado reducido. |

### Reglas del catálogo de misiones secundarias (E5)

- **Nunca bloquean la campaña.** La principal se puede terminar sin ellas. Lo que la secundaria da es una **ventaja de conocimiento** (el niño entiende algo y decide mejor después) y una recompensa pequeña de colección (muestra, insignia, pieza para personalizar).
- **Se descubren en el mapa**: indica la zona (nave, colonia, Jezero, delta, polo norte, etc.), cómo se encuentra (pista visual, un personaje que comenta, curiosidad) y cómo aparece en el mapa que ya existe (nodos grandes, pocas marcas).
- **Micro-interacción de 90 segundos o menos**, con un solo verbo (tocar, arrastrar, apuntar, mantener pulsado, ordenar). Versión accesible para cada una.
- **Gancho a futuro, obligatorio**: cada secundaria declara **dónde se usa lo aprendido después** (capítulo y decisión concreta). Una secundaria sin gancho a futuro se descarta. Entrega la tabla de dependencias secundaria → capítulo.
- Cada una enseña **una sola idea**, dicha en una línea de 12 palabras o menos.
- Variedad: al menos 5 verbos distintos y al menos una por cada capítulo, más algunas que aparezcan en todos.

### Reglas de la cinemática (E6)

- Parte de las 7 tomas de `DISENO-JUEGO.md` §3.3 y mejóralas, o justifica por qué no. Debe haber **un gancho en los primeros 10 segundos** y la **primera decisión con costo antes de los 60 s**.
- Para cada toma: duración, imagen, cámara (en el lenguaje del sistema de cámara existente, que lee tomas en JSON; revisa `colonia-marte/src/camera/player.ts` y `colonia-marte/data/story/intro.json` en `origin/feat/ui-conectar-colonia` (el reproductor `intro-reproductor.ts` no está publicado)), voz o texto (12 palabras o menos, primero en inglés y luego en español), sonido y música descritos, escenario.
- Debe poder **omitirse** al instante, tener subtítulos, **sin destellos** ni sacudidas de cámara, y una versión con movimiento reducido.
- Incluye un **guion gráfico por toma** (descripción en texto) y una lista de qué activos 3D o ilustraciones haría falta tener. No los produzcas.
- Tono: asombro y calidez. Nada de miedo ni de «cuenta regresiva» angustiosa.

## Interacciones, inventario, objetos y salas (E10 a E12)

**Tú defines qué se hace en el juego y qué hace falta para hacerlo.** Es la pieza que une la historia con lo que se construye. Tu entrega es el inventario y las referencias; **construir salas y modelar objetos lo deciden María Paula y Santiago, no tú.** No modeles, no toques el kit de piezas ni las salas.

### E10: interacciones

Una fila por interacción: id, nombre (EN y ES), verbo (tocar, arrastrar, apuntar, mantener pulsado, ordenar, comparar...), dónde ocurre (sala o zona), cómo se activa, entrada en táctil, ratón y teclado, respuesta visual y sonora, **qué enseña** (una idea, 12 palabras o menos), si es principal o secundaria y de qué capítulo, duración (90 s o menos), versión accesible, qué objetos y salas necesita, tamaño estimado de construcción (S, M o L) y estado (propuesta, aprobada, construida).

### E11: objetos

1. **No rehagas el inventario: amplíalo.** `INVENTARIO.md` lista 201 elementos y, según `ESTADO-PARA-JOSE.md` §5, 161 están registrados en el kit (María Paula lo verificó volcando el registro real). Parte de ahí. Marca cada objeto como **registrado** (con su id y la pieza del kit), **listado pero sin registrar** o **nuevo**. Lo que ya se sabe que falta está en ese §5 (NW-11, CH-01 a CH-08, CH-10 y los preajustes de luz AMB); no lo repitas, enlázalo.
2. Tabla `inventario/objetos.md`: id, nombre EN y ES, existente o nuevo, sala, interacciones que lo usan, prioridad, enlace a su ficha.
3. **Cada objeto nuevo tiene una ficha** `inventario/objetos/<id>.md` con:
   - **Qué es en la realidad**: nombre técnico y función, con fuente, fecha y marca. Nada inventado.
   - **Por qué lo necesitamos**: qué interacción y qué aprendizaje lo exigen.
   - **Referencia visual real**: imágenes (reglas de abajo), con las vistas útiles (frente, lado, detalle), medidas aproximadas con fuente, materiales y colores reales.
   - **Cómo se ve en el juego**: qué parte se toca, estados (apagado, encendido, dañado), qué se puede simplificar sin falsear.
   - **Riesgos** de falsear la ciencia al simplificarlo.

### E12: salas

Tabla `inventario/salas.md`: las salas existentes (los layouts de `colonia-marte/data/layouts/rooms/` y `INVENTARIO.md`; **las de segunda pasada existen pero no están aprobadas ni conectadas al juego**), qué interacciones vive cada una, qué objetos le faltan, y las **salas nuevas o cambios** que propones, con justificación, capítulo y referencia real de la instalación (cita la fuente). Una sala nueva se justifica solo si una interacción aprobada no cabe en las existentes.

### Cómo se convierte en trabajo

Nada de lo que propones se construye sin aprobación. Cuando María Paula apruebe un objeto o una sala, se abre un issue `tarea` con `rol:ui` y `historia`, enlazado a su ficha. Lo construye quien ella y Santiago decidan.

### Reglas para las imágenes de referencia

Debes **buscar la referencia del objeto real, descargar la imagen y añadirla en el PR**, pero este repo es **público** y lo que se sube queda en el historial para siempre. Por eso:

1. **Solo se sube una imagen si su licencia permite redistribuirla.** Por ejemplo, material de NASA (verifica su política de uso de medios y anota qué exige), de Wikimedia Commons con licencia libre o de ESA con licencia abierta. **Licencia desconocida = no redistribuible.**
2. Cada imagen subida lleva una fila en `inventario/referencias-objetos/FUENTES.md`: objeto, URL de la página, URL directa, autor o crédito, licencia, **enlace que prueba la licencia**, fecha de consulta, tamaño y `sha256`.
3. Tamaño: lado largo máximo de 1600 px, hasta unos 400 KB por imagen (WebP o JPG), **hasta 10 MB por PR**. Sin videos.
4. Ruta: `inventario/referencias-objetos/<id-objeto>/<id-objeto>-01.webp`.
5. **Si la imagen no es redistribuible, no la subas.** En la ficha pon el enlace, una descripción de qué muestra y marca «no versionable». Guarda la copia **fuera del repo** (por ejemplo en una carpeta tuya ignorada con `.git/info/exclude`).
6. Cada imagen subida se menciona en la ficha con su crédito.

## Reglas de integración y micro-interacciones (E13 y E14): las defines tú

María Paula ya tiene la interfaz y las salas; **Santiago hará la integración** en el juego. Para que todo sea coherente, **tú escribes las reglas con las que se integra**, partiendo de tu investigación. Empieza por `ACUERDO-DE-TRABAJO.md`: sus reglas mínimas rigen hasta que E13 se apruebe, y E13 las confirma, las corrige o las amplía con evidencia.

### E13: reglas de integración

1. **Cadena y dueños:** confirma o corrige el reparto del acuerdo. Si propones otro, explica por qué.
2. **Ids y nombres:** una convención única para interacciones, escenas, misiones secundarias y claves de texto (inglés primero). Los ids existentes de `INVENTARIO.md` y de las salas no se renombran.
3. **Contrato de una interacción:** los campos mínimos que necesita Santiago (id, verbo, sala, objeto, disparador, efecto sobre los recursos, textos, sonido, estado reducido, pruebas). Dalo como tabla y un JSON de ejemplo. Lee primero el formato real del guion (`respuestas`, `hace`) en la rama de lectura y **marca como nuevo** todo campo que no exista hoy.
4. **Definición de hecho** por tipo (interacción, objeto, sala, escena): qué tiene que estar aprobado y probado antes de integrar.
5. **Control de cambios:** qué cambio exige issue `decisión` o `contrato`, quién aprueba cada cosa y cómo se avisa en el #471.
6. **Pruebas obligatorias:** como mínimo las del acuerdo (Playwright y axe, 4 tamaños horizontales, inglés y español, teclado, movimiento reducido), más las que pidan tus interacciones.
7. **Rendimiento:** el presupuesto de las salas (40 draw calls por sala, 50 por zona) y cómo se mide el costo de una interacción antes y después. El juego ya va justo de fotogramas: no propongas efectos sin medir.
8. **Orden de integración:** qué entra primero y por qué (por capítulo y por dependencia), sin tocar `develop`.
9. **Qué te haría cambiar el rumbo:** los criterios con los que reabrirías una decisión ya tomada.

### E14: micro-interacciones y micro-animaciones

Parte de `contexto/vida-y-primera-experiencia.md` (capas de hover, presión, consecuencia, fondo, llegada, tutorial en consola y celebración). Para **cada interacción de E10**, una fila: evento, respuesta visual (qué se mueve y cuánto), duración dentro de los tokens del acuerdo, sonido (los efectos que ya existen en el juego: `boton`, `clic`, `aceptada`, `rechazada`, `gasto`, `beneficio`, `recursoBajo`, `alerta`, `iris`, `mapa`, `confirmar`, `paso`...), vibración opcional y versión con movimiento reducido.

Reglas: lo que se repite cientos de veces casi no se anima; lo que ocurre una vez puede sorprender. Solo `transform` y `opacity`; nada de destellos. **Los tokens de movimiento (duraciones, curva, presión) los fija la interfaz**: si tu investigación pide cambiarlos, abre un issue `decisión`. Usa las skills de movimiento de `ENLACES.md` (`emil-design-eng`, `animate`) y `modern-web-guidance` para la parte web.

## Skills y metodología

Trabaja con método, y usa las skills de diseño y metodología que tengas (lista y enlaces en `ENLACES.md`):

1. **Investigar:** preguntas focalizadas, fuentes primarias y verificación (reglas de «Cómo investigar»).
2. **Diseñar:** `brainstorming` para abrir opciones; compara 2 o 3 con sus ventajas y desventajas, y recomienda una.
3. **Planificar:** `blueprint` o `writing-plans`, con puntos de parada.
4. **Interfaz y movimiento:** `emil-design-eng`, `animate`, `impeccable`, `design-taste-frontend` y `modern-web-guidance`.
5. **Lo visual, por piezas:** `produccion-visual`: una pieza representativa con su referencia antes del lote.
6. **Verificar antes de entregar:** `verification-before-completion`.

Si no tienes una skill, dilo y sigue con el método; no inventes su contenido.

## Preguntas abiertas del proyecto (de `ESTADO-PARA-JOSE.md` §6)

Esas siete preguntas son parte de tu investigación. No todas van en el primer punto de parada:

| # | Pregunta | Dónde entra | ¿Primera entrega? |
| --- | --- | --- | --- |
| 1 | Qué capítulo usa cada sala (NW-03, 06, 07, 10, 13, 18, 19 y AP). El esquema aprobado usa NW-03, 06, 10, 19 y 04 | E12 y E10 | Sí, para el capítulo 1 y las 5 secundarias |
| 2 | Personaje 3D y personalización (CH-01 a CH-10): ¿hace falta, o basta el retrato 2D? | E11 | No, después |
| 3 | Caminar por la colonia y cómo se conecta con el motor | issue `decisión` | No |
| 4 | Marte en la ventana de la nave y zonas exteriores en C4 y C5 | E12 y E4 | No, después |
| 5 | Pruebas en dispositivos reales (iPad, celulares) y presupuesto de carga | **REQUIERE INTERVENCIÓN** | No |
| 6 | Voces y licencias de audio (ElevenLabs de pago: ¿lo permite el reto?) | issue `decisión`, leyendo las reglas del reto | No |
| 7 | Pase de ganchos para la historia: una sorpresa por capítulo, nombres de la planta y el rover, un Iris más gracioso | E3 y E4 | Sí, para el capítulo 1 |

## Cómo investigar

### Preguntas focalizadas

**A. Aprendizaje (para E2 y E7)**
- Qué se espera que sepan niños de grados 3 a 5 sobre espacio y Marte (busca los estándares de ciencias de la Tierra y el espacio de ese rango y el currículo de NASA Education; **verifica el nombre exacto y la versión**, no los asumas).
- Qué evidencia hay de que una historia ayuda o estorba al aprendizaje con juegos (el repo ya cita metaanálisis en §10: reúsalos y amplíalos, y di dónde discrepan).
- Aprendizaje justo a tiempo: cómo enseñar una idea pequeña antes de necesitarla (micro-interacciones, pistas, repetición espaciada suave).

**B. Cómo trabaja NASA (para E1)**. Son **pistas por verificar, no hechos**:
- Control de Misión: consolas, quién da el «go» o «no go», sondeos de decisión, director de vuelo.
- Revisiones antes de seguir (de diseño, de preparación, de lanzamiento) y listas de verificación.
- Operar un rover en Marte: planificación sol por sol, retraso de comunicaciones, qué se decide en la Tierra y qué decide el rover.
- Red de Espacio Profundo y conjunción solar (hay un artículo del JPL ya citado en §10).
- Entrada, descenso y aterrizaje; ventanas de lanzamiento; viaje de ida y vuelta.
- Radiación y clima espacial (el juego ya usa datos tipo DONKI y mediciones de RAD de Curiosity: **verifica ambos**).
- Agua y hielo en Marte, producción de oxígeno y de comida en el espacio (por ejemplo cultivos en la Estación Espacial).
- Protección planetaria y por qué se limpian las naves.
- Lecciones de errores famosos y cómo NASA las convierte en procedimientos (verifica cada caso antes de usarlo).
- Estrategia «Luna a Marte» y el estado actual de las misiones a Marte. **Hoy es 2026-11-28: busca el estado más reciente y fecha cada dato.**

**C. Narrativa que atrapa (para E3, E4 y E6)**
- Qué hace que una historia infantil de aventuras mantenga el interés: personajes, misterio, ritmo, humor, cliffhangers suaves. Apóyate en fuentes y en los juegos ya estudiados en `docs/estudio-referencias-ui.md` (Pikmin 4, Astro Bot, Kirby).
- Cómo se estructura una cinemática de 60 a 90 s para niños: gancho, presentación de personajes, promesa, primera decisión.

**D. Misiones secundarias y mapa (para E5)**
- Cómo otros juegos infantiles de exploración reparten descubrimientos pequeños sin abrumar (usa los juegos ya vistos y busca más).
- Qué micro-interacciones reales de NASA se pueden hacer en 90 segundos (calibrar una antena, leer una roca con un instrumento, revisar una lista de verificación, escoger un sitio de aterrizaje, comparar una foto de antes y después).

### Reglas de fuentes

1. **Primero fuentes primarias**: NASA, JPL, ESA y similares. Después material educativo serio. Los blogs solo como pista.
2. **Cada afirmación factual lleva URL, fecha de consulta y una cita corta literal** (pocas palabras). Las cifras llevan unidad y fecha.
3. **Todo se marca**: VERIFICADO (leíste la fuente), NO VERIFICADO (no pudiste, con cómo se validaría), REQUIERE INTERVENCIÓN (hace falta una persona).
4. **Separa «hecho» de «simplificación para niños»** y declara cada simplificación. Se simplifica, no se falsea.
5. Si dos fuentes se contradicen, muestra ambas. No elijas en silencio.
6. **Los eventos reales que ya aparecen en `DISENO-JUEGO.md` §4.1 (por ejemplo la radiación medida por RAD en el viaje, la tormenta solar de mayo de 2024, la tormenta de polvo de 2018 y la conjunción solar) no están verificados en este repo. Verifícalos uno a uno antes de reutilizarlos.**
7. No inventes nombres de misiones, personas, instrumentos ni cifras.

### Herramientas, en este orden de preferencia

1. **APIs y datos abiertos oficiales**: el portal `api.nasa.gov`, la API de la biblioteca de imágenes y video de NASA, el servidor de informes técnicos de NASA (NTRS), el Sistema de Datos Planetarios y `data.nasa.gov`. **Verifica que cada uno existe, qué ofrece, sus límites y su licencia antes de usarlo**; no lo des por hecho.
2. **`WebSearch` y `WebFetch`** para leer páginas de NASA, JPL y ESA.
3. **Scrapling** (https://github.com/D4Vinci/Scrapling, licencia BSD-3-Clause, verificado) para páginas sin API. Tiene servidor MCP (`scrapling-mcp`) y una Agent Skill oficial (`npx skills add D4Vinci/Scrapling --skill scrapling-official`); los enlaces y la instalación están en `ENLACES.md`. Úsalo así:
   - Pocas peticiones y **pausa de al menos 1 segundo** entre ellas. Un agente de usuario genérico, sin datos de la persona ni del proyecto.
   - Respeta `robots.txt` y los términos del sitio.
   - **Prohibido** evadir protecciones: nada de modo sigiloso, resolver desafíos ni cambiar de identidad. **Si recibes 403 o 429, para y repórtalo.** (Hoy, tras unas 170 descargas seguidas, un sitio devolvió 403: se respetó y se siguió solo con las páginas que respondían.)
   - Guarda copias de lo leído en `_descargas/` (git la ignora). En los documentos pones solo citas cortas y enlaces.
4. **Modern Web Guidance** (https://github.com/GoogleChrome/modern-web-guidance) para todo lo de HTML, CSS y JavaScript del navegador que propongas en E13 y E14.
5. **Derechos**: antes de usar cualquier imagen o video de NASA, lee su política de uso de medios y anota qué exige. No versiones material de terceros.

Si quieres paralelizar, puedes usar hasta 3 subagentes de investigación (aprendizaje, NASA, narrativa) con **estas mismas reglas**, y verificas tú cada resultado antes de incluirlo.

## Orden de trabajo y puntos de parada

Se entrega **una pieza representativa antes del lote**, y se espera el visto bueno de María Paula.

1. **Lee** los archivos de «Qué ya está decidido», `ACUERDO-DE-TRABAJO.md` y `ENLACES.md`. Resume en 10 líneas lo que entendiste, con las dudas.
2. **Plan de investigación** de una página: preguntas, fuentes previstas, qué verificarás primero, cuánto te llevará cada entregable.
3. **Reglas de integración, versión 0** (E13, de 2 a 3 páginas): confirma o corrige el acuerdo, la convención de ids y el contrato de una interacción. **Para y espera el visto bueno de María Paula y Santiago**: sin esto, la integración no tiene reglas comunes.
4. **Pieza representativa**: investiga y entrega, completos y con fuentes:
   - E4 solo del **Capítulo 1** (más el gancho recomendado de E3),
   - **5 misiones secundarias** de E5 ligadas al Capítulo 1 y a otro capítulo posterior (con su gancho a futuro),
   - **E6 completa** (cinemática de intro),
   - las **prácticas de E1** que esas piezas usan,
   - **E10, E11, E12 y E14 solo de esas piezas**: sus interacciones, sus micro-animaciones, y los objetos y salas que necesitan.
5. **Para y presenta** un resumen de una página. **No continúes** con los demás capítulos ni con el resto del catálogo hasta que María Paula lo apruebe.
6. Después del OK: resto de E1 a E14, en tandas. Para C3 a C5 parte de `contexto/HISTORIA-C3-C5.md`.

## Criterios de calidad (autoevalúate antes de entregar)

- ¿Cumple R1 a R10? Marca cuál no y por qué.
- **Prueba de los 5 segundos**: para cada misión secundaria, di en una línea qué hace primero un niño de 7 años y si es obvio.
- ¿Toda secundaria tiene gancho a futuro con capítulo y decisión concretos?
- ¿Toda afirmación factual tiene fuente, fecha y marca?
- ¿La cinemática engancha en 10 segundos, se puede omitir y no tiene destellos?
- ¿La historia sirve al aprendizaje o lo distrae (R8)?
- ¿Hay miedo, violencia, culpa o cuenta regresiva angustiosa? Si la hay, quítala.
- ¿Alguien puede convertir tu propuesta en JSON de escenas sin adivinar?

## Formato del informe final

Responde con: qué entregaste, **VERIFICADO / NO VERIFICADO / REQUIERE INTERVENCIÓN** por separado, con la fuente o el comando de cada cosa, las decisiones abiertas para María Paula (una lista corta, **una pregunta a la vez cuando necesites respuesta**) y qué no revisaste. Si algo falló dos veces, para, regístralo como NO VERIFICADO y sigue con lo demás. Sin emojis.


## Equipo, ramas y comunicación

Reglas del repo (de `CLAUDE.md` y `docs/COMO-TRABAJAMOS.md`); si algo choca con este prompt, **mandan ellas**:

- **Roles y dueños.** `docs/` sin dueño específico es de José. El diseño de misiones es de Camilo (`design/`, `missions/`, con Santiago supervisando). Los datos de NASA y la ciencia son de Daniel (`data/`, `docs/science/`). La interfaz es de María Paula (`ui/`). Tus documentos son **propuestas**: Camilo y Santiago revisan lo narrativo y de diseño; Daniel revisa los hechos de NASA antes de que pasen a `docs/science/`.
- **Rama de trabajo y rama de revisión (excepción para esta tarea, decidida por María Paula).** Hoy no se modifica `develop`. Crea tu rama `feat/historia-<tema>` **desde `docs/modo-historia-investigacion`** y abre tus PR **hacia `docs/modo-historia-investigacion`**, no hacia `develop`. Esa rama es la de revisión. PR pequeños (menos de unas 300 líneas de texto; las imágenes se cuentan aparte, hasta 10 MB), con la plantilla del repo. **Nunca hagas merge** (lo hace María Paula tras revisar) **ni empujes a `main` ni a `develop`.** Cuando todo esté aprobado, María Paula y Santiago deciden si y cómo pasa a `develop`.
- **Revisión conjunta.** Cada entrega la revisan María Paula y su Claude **verificando por su cuenta**, sin dar por buena la tuya: abren las fuentes, comprueban las citas, fechas y licencias, miran las imágenes y revisan los inventarios contra el kit y las salas existentes. El resultado queda en `docs/modo-historia/revisiones/` y como comentarios en el PR. Si pides cambios o aclaraciones, responde en el mismo PR.
- **Commits** pequeños y descriptivos, en español, **sin líneas `Co-Authored-By` ni atribución a IA**.
- **Antes de cada loop:** `git fetch origin && git rebase origin/develop`. Si hay conflicto fuera de tu carpeta, para y avisa.
- **Al terminar cada loop:** actualiza `docs/modo-historia/ESTADO.md` (máximo 15 líneas: hecho, sigue, bloquea, consumo `🟢/🟡/🔴`).
- **Comunicación por GitHub issues**, usando las plantillas que ya existen:
  - Pregunta o decisión abierta: issue con la plantilla `decisión`, título `[D<n>] ...`; al decidir se crea `docs/decisiones/D<n>-<tema>.md` y se cierra el issue.
  - Algo que te frena de otra carpeta: plantilla `bloqueo` con la etiqueta `bloquea:<rol>`.
  - Trabajo concreto para alguien: plantilla `tarea` con `rol:<rol>` y prioridad.
  - Todo lo de este trabajo lleva además la etiqueta **`historia`**, para filtrarlo: `gh issue list --label historia`.
  - El hilo principal es el issue #471 «Modo historia». Entregas, dudas y avisos van como comentarios ahí. Lee antes de empezar: `gh issue view <n> --comments`.
- **Coordinación antes de arrancar:** el esquema aprobado de C3 a C5 está en `contexto/HISTORIA-C3-C5.md`; el código del capítulo 3 y las salas de segunda pasada siguen en curso. **No escribas capítulos ni escenas**: tu entrega es investigación, diseño y reglas. Cualquier cambio sobre C3 a C5 se propone por issue `decisión`.
