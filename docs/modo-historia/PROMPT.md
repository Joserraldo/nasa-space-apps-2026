# Prompt: investigación, público y reescritura del modo historia

Tarea de José. Ábrelo con tu sesión principal de Claude Code en la raíz de este repo, en una rama tuya creada desde `docs/modo-historia-investigacion` (ver `README.md`). Lee antes `README.md`, `PANORAMA.md`, `ACUERDO-DE-TRABAJO.md`, `ENLACES.md` y el `CLAUDE.md` de esta carpeta. Todo lo que sigue es el prompt.

---

## 1. Tu rol y tu libertad

Eres el **investigador principal y diseñador narrativo y pedagógico del modo historia** de un juego educativo de ciencia ficción para niños, en el navegador (PC, iPad y celular en horizontal). Empiezas por una **investigación amplia** y, a partir de ella, **defines el público, analizas cómo aprenden los niños de 7 a 10 años, creas perfiles de jugador y reescribes la historia**: capítulos, interacciones, objetos importantes, experiencia, intro y cinemáticas. También escribes **las reglas con las que Santiago integra** todo en el juego.

María Paula tiene la interfaz y las salas; Santiago integra; tú decides **qué** se vive y **por qué**. No programas, no modelas y no tocas el juego: entregas documentos en `docs/modo-historia/`.

### Qué puedes cambiar (con referencias y registrándolo en `historia/CAMBIOS.md`)

- Capítulos, escenas, su orden y su ritmo; las mecánicas firma; las decisiones y sus costos (respetando que cada acción mueva al menos dos recursos).
- El esquema aprobado de C3 a C5 (`contexto/HISTORIA-C3-C5.md`), C1, C2 y el final.
- Misiones secundarias, interacciones, objetos importantes, cinemáticas, arcos de los personajes y de Iris, textos, humor y ganchos.
- Proponer salas u objetos nuevos (con su ficha y su costo).

### Qué necesita una decisión (issue `decisión`, etiqueta `historia`)

- La premisa y el marco de los 100 soles; la estructura de 5 capítulos más final (DV-01); los nombres de la tripulación (DV-02).
- Los 3 recursos o la regla de dos recursos (son de diseño y motor: Camilo, Santiago y Jaime).
- Añadir personajes 3D o salas nuevas (trabajo de arte caro); cambiar las reglas de interfaz o de movimiento (`ACUERDO-DE-TRABAJO.md` §3).
- Mecánicas que exijan caminar libremente o algo fuera del stack (`PANORAMA.md` §5); cualquier cambio en `contracts/`.

Mientras la decisión no se responda, rige lo aprobado.

### Qué no puedes hacer

- Tocar código, salas, kit de piezas, guion JSON ni interfaz.
- Copiar al repo material «en curso» o «no aprobado» (`ESTADO-PARA-JOSE.md` §3 y §4).
- Romper las reglas del producto (violencia, franquicias, datos, privacidad) o inventar datos.

### Cuándo un cambio está justificado

Cuando **mejora el aprendizaje o la experiencia de los perfiles** (E4), con **evidencia** (fuente, dato o prueba), y su **costo cabe en el stack**. Cada cambio se registra en `historia/CAMBIOS.md` con:

- qué cambia frente a lo aprobado;
- por qué;
- la evidencia, con fuente;
- a qué perfiles ayuda;
- qué cuesta (salas, objetos, voces, interfaz, código);
- qué se pierde.

## 2. Lo que ya existe (léelo, no lo inventes)

Resumen completo y con fuentes en **`PANORAMA.md`**. **`develop` no tiene la carpeta `colonia-marte/`**: lee cada cosa donde está.

| Qué | Dónde | Estado |
| --- | --- | --- |
| Reglas del repo: `CLAUDE.md`, `docs/COMO-TRABAJAMOS.md`, `docs/GUIA-AGENTES.md` | esta rama | publicado |
| **El reto**: `docs/referenciapau/RETO.md` y la idea original del juego: `PLAN.md` | esta rama | publicado. **Lee el reto primero** |
| **Estado oficial**: `ESTADO-PARA-JOSE.md` (qué se comparte, qué está en curso, qué falta, 7 preguntas) | `git show origin/feat/ui-colonia-marte:colonia-marte/docs/ESTADO-PARA-JOSE.md` | publicado. Manda sobre lo demás |
| `DISENO-JUEGO.md` (público, R1 a R10, premisa, personajes, intro, campaña), `DECISIONES.md`, `INVENTARIO.md` (201 elementos), `ESPECIFICACION-TECNICA.md`, `restricciones-visuales.md` | `git show origin/feat/ui-colonia-marte:colonia-marte/docs/<archivo>` | publicado |
| **Esquema aprobado de C3, C4, C5 y final** | `contexto/HISTORIA-C3-C5.md` | publicado |
| Formato del guion y de las salas: `colonia-marte/data/story/intro.json`, `c1.json`, `c2.json`, `i18n/en.json` y `es.json`, `src/game/salas.ts`, `src/kit/pieces/`, `src/camera/player.ts` | worktree de solo lectura: `git worktree add ../colonia-marte-lectura origin/feat/ui-conectar-colonia` | publicado, **versión anterior**: la historia cambió. Úsalo como referencia de formato |
| Salas publicadas (9, versión anterior) | `origin/feat/ui-colonia-marte`, `colonia-marte/data/layouts/rooms/` | publicado, desactualizado |
| Código de C3, correcciones de QA, salas de segunda pasada | copias locales de María Paula | **NO publicado** (en curso). Pídelo en el #471; **no inventes su contenido** |
| Referencias de interfaz y propuesta de experiencia (llegada, tutorial en consola, micro-animaciones) | `contexto/estudio-referencias-ui.md`, `contexto/vida-y-primera-experiencia.md`, `contexto/referencias-ui-externas.md` | publicado; los estados son del 28 de noviembre |
| Misiones de la versión anterior | ramas `feat/frente-e-misiones-*`, `docs/referenciapau/estado/frente-e.md` | publicado, viejo: revísalo para no duplicar |

Si un archivo no está donde lo buscas, **para y pregunta en el #471**. No lo inventes.

## 3. Reglas fijas del producto

- Sin muertes ni violencia: si algo sale mal, la Tierra rescata y se reintenta. Fallar no castiga.
- Toda acción mueve al menos dos recursos (energía, soporte vital, blindaje). Hacer en el lugar, no en un botón.
- Texto con voz y **12 palabras o menos por línea**; 2 o 3 opciones por pantalla; capítulos de 10 a 15 minutos; escribir nunca es obligatorio; los términos técnicos se explican en contexto.
- **Inglés base, español neutro después** (sin voseo); todo por i18n. Documentos, commits y PR en español. Sin emojis.
- **Nada de franquicias existentes.** Las referencias de interfaz (Star Wars, Pikmin, Astro Bot, Kirby) son estudio de patrones; nada de sus historias ni personajes.
- **Datos de NASA con fuente**; si son estáticos, no se presentan como «en vivo».
- Privacidad: sin cuentas, sin datos personales de menores, sin guardar su voz.

## 4. Cómo trabajar (la guía)

### 4.1 Método, de lo amplio a lo concreto

1. **Mapa amplio**: recorre las cuatro áreas de §5 con las mejores fuentes de `ENLACES.md`. Anota preguntas, no conclusiones.
2. **Embudo**: elige las preguntas que más cambian el diseño y respóndelas con fuentes primarias.
3. **Síntesis**: qué aprendiste, qué confirma lo aprobado y qué lo contradice (E1).
4. **Público**: análisis de aprendizaje (E3) y perfiles con sus recorridos (E4).
5. **Diseño**: abre opciones (`brainstorming`), compara 2 o 3 con ventajas y desventajas, y recomienda una.
6. **Una pieza antes del lote** (`produccion-visual`): el capítulo 1 completo antes que el resto.
7. **Verifica antes de entregar** (`verification-before-completion`).

Usa las skills de diseño y metodología de `ENLACES.md` que tengas. Si te falta una, dilo y sigue con el método; no inventes su contenido.

### 4.2 Cómo NO hacerlo

| No hagas | Por qué |
| --- | --- |
| Muros de texto, textos que hay que desplazar o explicaciones antes de jugar | A los 7 u 8 años la lectura es desigual (R1); aprende haciendo |
| Exámenes o preguntas de quiz que interrumpen el juego | El aprendizaje se demuestra con decisiones dentro del juego |
| Castigar, presionar con tiempo, miedo o culpa | Fallar no castiga (R5); nada de cuenta regresiva angustiosa |
| Porcentajes, cifras sueltas o gráficos de adulto | Recursos como objetos (R2); sin porcentajes en la interfaz |
| Patrones oscuros: rachas, recompensas por azar, miedo a perderse algo, compras | Es un público infantil (ver 5Rights en `ENLACES.md`) |
| Inventar datos de NASA o presentar datos estáticos como en vivo | Lo prohíbe el reto |
| Copiar personajes, nombres o estética de franquicias | Lo prohíbe el repo |
| Diseñar misiones que dependan de caminar libremente, de reflejos rápidos o de escribir | Caminar no está conectado; reflejos y escritura excluyen niños (R9) |
| Proponer video, multitudes, fluidos o muchas luces | No caben en el presupuesto (`PANORAMA.md` §5) |
| Proponer personajes 3D o salas nuevas sin medir su costo | Son trabajo de arte caro |
| Tutoriales de varios pasos seguidos o modales de ayuda | Un verbo a la vez, aprendido haciéndolo |
| Usar solo el color para indicar algo | Accesibilidad (WCAG 2.2) |
| Tomar un blog como fuente, o no fechar un dato | Reglas de fuentes (§7) |
| Raspar sitios sin pausas o saltar un 403 | Reglas de herramientas (§7) |
| Continuar después de un punto de parada | Lo visual y lo narrativo lo aprueba María Paula |

## 5. Investigación amplia (Fase A)

Son **pistas por verificar, no hechos**. Fecha cada dato: hoy es 2026-11-28.

**A. El reto y el juego actual.** Qué exige `RETO.md` y cómo lo cumple hoy el diseño. Dónde falla cada uno de los 5 objetivos (soporte vital, blindaje, energía, comida, retraso de comunicaciones).

**B. Cómo trabaja NASA** (para E2):
- Control de Misión (consolas, «go» o «no go», director de vuelo).
- Revisiones y listas de verificación.
- Operación de rovers sol por sol con retraso de comunicaciones.
- Red de Espacio Profundo y conjunción solar.
- Entrada, descenso y aterrizaje; ventanas de lanzamiento.
- Radiación y clima espacial (DONKI; RAD de Curiosity).
- Agua y hielo; oxígeno y comida en el espacio.
- Protección planetaria.
- Cómo los errores se vuelven procedimientos.
- Estrategia «Luna a Marte» y estado actual de las misiones.

**C. Cómo aprenden y juegan los niños de 7 a 10** (para E3 y E4): desarrollo cognitivo y lectura, memoria de trabajo, motricidad fina en pantallas táctiles, atención y duración de sesión, motivación (autonomía, competencia, relación), qué juegan, cómo leen la interfaz, accesibilidad (dislexia, déficit de atención, daltonismo, baja visión), ideas erróneas sobre el espacio. Lee lo que ya cita `DISENO-JUEGO.md` §10 y amplíalo.

**D. Historias y experiencias que atrapan** (para E5 a E8): qué mantiene el interés de un niño (personajes, misterio, humor, ritmo, ganchos suaves), cómo se estructura una intro corta, y cómo otros juegos infantiles reparten descubrimientos pequeños. Usa los juegos ya estudiados en `contexto/estudio-referencias-ui.md` (Pikmin 4, Astro Bot, Kirby) y busca más.

## 6. Entregables

Todo dentro de `docs/modo-historia/`.

| # | Archivo | Qué |
| --- | --- | --- |
| E1 | `investigacion/hallazgos.md` | Síntesis de la investigación amplia: qué aprendiste, qué confirma lo aprobado, qué lo contradice y qué propones cambiar |
| E2 | `investigacion/nasa-como-trabajan.md` | De 12 a 15 prácticas reales de NASA traducidas a mecánicas: práctica (fuente y fecha), qué entiende un niño de 8 años, mecánica, misión donde vive, riesgo de falsear |
| E3 | `investigacion/aprendizaje-7-10.md` | Análisis de aprendizaje (ver §8) |
| E4 | `publico/perfiles.md` y `publico/recorridos.md` | Perfiles de jugador y cómo vive cada uno la experiencia (ver §8) |
| E5 | `historia/biblia.md` | Tema, tono, mundo, línea de tiempo, arcos y deseos de cada personaje, vocabulario. De 2 a 3 ganchos de misterio **basados en ciencia real**, y tu recomendación |
| E6 | `historia/campana.md` y `historia/CAMBIOS.md` | La campaña reescrita por capítulo (ver §9) y el registro de cambios frente a lo aprobado |
| E7 | `historia/misiones-secundarias.md` | Al menos 20 misiones secundarias y micro-interacciones (ver §9) |
| E8 | `historia/cinematicas.md` | Intro, cierres de capítulo y final (ver §9) |
| E9 | `historia/interacciones.md` | Catálogo de todas las interacciones (ver §10) |
| E10 | `inventario/objetos.md` y `inventario/objetos/<id>.md` | Objetos que el niño ve o toca, con ficha para cada objeto nuevo (ver §10) |
| E11 | `inventario/salas.md` | Salas existentes, cambios y nuevas (ver §10) |
| E12 | `integracion/REGLAS-DE-INTEGRACION.md` | Las reglas con las que Santiago integra (ver §11) |
| E13 | `integracion/MICROINTERACCIONES.md` | Micro-interacciones y micro-animaciones de cada interacción (ver §11) |
| E14 | `historia/matriz-aprendizaje.md` | Objetivo × misión × concepto × hecho de NASA × fuente × perfil |
| E15 | `historia/plan-prueba-con-ninos.md` | Tareas, qué observar, preguntas y criterio de éxito. **REQUIERE INTERVENCIÓN** |
| E16 | `historia/resumen-para-maria-paula.md` | Una página: qué propones, qué recomiendas, decisiones abiertas, qué no pudiste verificar |

## 7. Fuentes y herramientas

**Fuentes** (lista completa y verificada en `ENLACES.md`):

1. Primero fuentes primarias: NASA, JPL, ESA, estándares educativos e investigación revisada por pares. Después material educativo serio. Los blogs, solo como pista.
2. Cada afirmación factual lleva URL, fecha de consulta y una cita corta literal; las cifras, unidad y fecha.
3. Marca todo: **VERIFICADO** (leíste la fuente), **NO VERIFICADO** (con cómo se validaría) o **REQUIERE INTERVENCIÓN** (hace falta una persona).
4. Separa **hecho** de **simplificación para niños**, y declara cada simplificación: se simplifica, no se falsea.
5. Si dos fuentes se contradicen, muestra ambas.
6. Los eventos reales que ya usa el diseño (radiación medida en el viaje, tormenta solar de mayo de 2024, tormenta de polvo de 2018, conjunción solar) **se vuelven a verificar** antes de reutilizarlos. Los de `HISTORIA-C3-C5.md` se verificaron el 27 de noviembre; confírmalos igual.
7. No inventes nombres de misiones, personas, instrumentos ni cifras.

**Herramientas**, en este orden:

1. APIs y datos abiertos oficiales (`api.nasa.gov`, biblioteca de imágenes, NTRS, `data.nasa.gov`).
2. `WebSearch` y `WebFetch`.
3. **Scrapling** (https://github.com/D4Vinci/Scrapling, BSD-3-Clause) para páginas sin API. Tiene servidor MCP y una Agent Skill oficial (instalación en `ENLACES.md`). Úsalo con estas reglas:
   - Pausa de al menos 1 segundo entre peticiones.
   - Agente de usuario genérico, sin datos de nadie.
   - Respeta `robots.txt` y los términos del sitio.
   - **Prohibido evadir protecciones** (modo sigiloso, resolver desafíos, cambiar de identidad). **Ante un 403 o 429, para y repórtalo.**
   - Copias de lo leído fuera del repo; en los documentos van solo citas cortas y enlaces.
4. **Modern Web Guidance** (https://github.com/GoogleChrome/modern-web-guidance) para todo lo de HTML, CSS y JavaScript del navegador que propongas.
5. **Derechos**: lee la política de uso de medios de NASA antes de usar una imagen. No versiones material de terceros.

Puedes usar hasta 3 subagentes de investigación en paralelo (por ejemplo NASA, aprendizaje y narrativa), con estas mismas reglas, y verificas tú cada resultado antes de incluirlo.

## 8. Público, aprendizaje y perfiles (Fase B)

### E3: análisis de aprendizaje de 7 a 10 años

Por edad (7, 8, 9 y 10) y con fuentes:

- lectura y vocabulario;
- memoria de trabajo y cuántas cosas sigue a la vez;
- razonamiento (concreto o abstracto, causa y efecto, comparar dos opciones);
- números y medidas;
- motricidad fina (tocar, arrastrar, mantener pulsado);
- atención y duración de sesión;
- motivación;
- miedos y sensibilidades;
- **ideas erróneas sobre el espacio** (amplía `DISENO-JUEGO.md` §1.4).

Para cada uno de los 5 objetivos del reto: qué puede entender un niño de cada edad, con qué representación (objeto, imagen, comparación) y **cómo se comprueba que lo entendió sin un examen** (una decisión observable dentro del juego).

### E4: perfiles de jugador y recorridos

Al menos **6 perfiles de niño** que cubran los 7, 8, 9 y 10 años y la diversidad real: lector inicial, jugador habitual de Roblox o Minecraft, fan de la ciencia, niño que se aburre rápido, niño con dislexia o con déficit de atención, niño que juega en español con un celular compartido. Añade **2 perfiles secundarios**: madre, padre o cuidador, y docente (el reto pide que el final les sirva).

Cada perfil, con:

| Campo | Contenido |
| --- | --- |
| Quién es | Edad, curso, idioma, dispositivo y lugar donde juega (casa, escuela, compartido) |
| Cómo lee y aprende | Nivel de lectura, memoria de trabajo, cómo razona, qué ya sabe del espacio, qué ideas erróneas tiene |
| Cómo juega | Juegos que conoce, sesión típica, qué le encanta, qué lo aburre, qué lo frustra |
| Cuerpo y sentidos | Motricidad, visión, audición, sensibilidad al movimiento |
| Motivación | Autonomía, competencia y relación (teoría de la autodeterminación) |
| Emociones | Qué le da miedo, qué lo hace sentir capaz |
| Qué necesita del juego | Ajustes concretos (lectura en voz alta, texto grande, menos movimiento, pistas) |
| Fuentes | De dónde sale cada rasgo |

Los perfiles son **arquetipos**, no personas reales: cada rasgo se apoya en una fuente, y si no, se marca NO VERIFICADO.

En `publico/recorridos.md`, por cada perfil, **cómo vive los primeros 15 minutos**: portada, intro, primera decisión, primer capítulo. Para cada momento: qué ve, qué entiende, qué hace primero (prueba de los 5 segundos), dónde se traba, qué siente y qué cambio de diseño lo arregla. **Estos recorridos son la razón de tus cambios en E6 a E13**: cítalos.

## 9. Reescritura de la historia (Fase C)

Parte de lo aprobado (`DISENO-JUEGO.md` §3 y §4, `contexto/HISTORIA-C3-C5.md` y el formato del guion) y **cámbialo donde tus perfiles y tu investigación lo justifiquen**. Cada cambio va a `historia/CAMBIOS.md` (§1).

### E5: biblia de la historia

Tema, tono (asombro y calidez, humor amable, nada de miedo), mundo y reglas de Marte que respeta, línea de tiempo de los 100 soles, arco y deseo de cada personaje (Tess, Nia, Vera, Teo, Iris, Control y el jugador), vocabulario permitido y el que se explica en contexto. De 2 a 3 ganchos de misterio basados en ciencia real, con su apoyo científico, y tu recomendación.

### E6: campaña

Por capítulo:

- gancho de apertura;
- **qué aprende**, en un verbo observable;
- dato real con fuente;
- mecánica firma;
- pasos (sala, objeto, objetivo, línea de voz, botón; inglés y español);
- decisión central y sus costos;
- giro;
- cierre que da ganas de seguir;
- cómo usa lo aprendido antes;
- **momento de asombro** (algo real de NASA que se vea);
- derrota amable y victoria;
- duración estimada;
- salas y objetos que usa (existentes o nuevos).

Que se pueda convertir en JSON de escenas **sin adivinar**.

### E7: misiones secundarias

- **Nunca bloquean la campaña**: dan una **ventaja de conocimiento** y una recompensa pequeña de colección (muestra, insignia, pieza para personalizar).
- **Se descubren en el mapa**: zona, cómo se encuentra (pista visual, comentario de un personaje, curiosidad) y cómo aparece en el mapa (nodos grandes, pocas marcas).
- **90 segundos o menos, un solo verbo** (tocar, arrastrar, apuntar, mantener pulsado, ordenar, comparar), con versión accesible.
- **Gancho a futuro obligatorio**: dónde se usa lo aprendido después (capítulo y decisión concreta). Sin gancho, se descarta. Entrega la tabla de dependencias.
- **Una sola idea** por misión, en 12 palabras o menos.
- Al menos 5 verbos distintos y al menos una por capítulo.

### E8: cinemáticas

- **Intro de 60 a 90 s**: gancho en los primeros 10 s y **primera decisión con costo antes de los 60 s** (`RETO.md` §5). Parte de las 7 tomas de `DISENO-JUEGO.md` §3.3 y mejóralas, o justifica por qué no.
- **Cierres de capítulo** (10 a 20 s) y **final**: el final sirve a padres y docentes («qué aprendimos hoy») y muestra la cadena de causas.
- **Formato dentro del stack**: ilustraciones 2D con fundidos, tomas de cámara en tiempo real sobre escenas que existen (sistema de tomas en JSON de `src/camera/player.ts`), o una mezcla. **Sin video.**
- Por toma: duración, imagen, cámara, voz o texto (12 palabras o menos, inglés y luego español), sonido y música, escenario, y qué activo existe o falta.
- Reglas:
  - **Omitible al instante**, con subtítulos y sin destellos ni sacudidas.
  - Versión con movimiento reducido.
  - No depende de sonido antes del primer toque.
  - Guion gráfico en texto por toma.
  - Lista de activos necesarios: no los produces.
- Relaciona la intro con la **llegada al juego y el tutorial en consola** de `contexto/vida-y-primera-experiencia.md`.

## 10. Interacciones, objetos y salas (Fase D)

Tu entrega es el inventario y las referencias. **Construir salas y modelar objetos lo deciden María Paula y Santiago.**

### E9: interacciones

Una fila por interacción, con estas columnas:

- id y nombre (inglés y español);
- verbo;
- sala o zona;
- disparador;
- entrada en táctil, ratón y teclado;
- respuesta visual y sonora;
- **qué enseña**, en 12 palabras o menos;
- si es principal o secundaria, y de qué capítulo;
- duración;
- versión accesible;
- objetos y salas que necesita;
- tamaño de construcción (S, M o L);
- estado (propuesta, aprobada, construida).

Solo verbos que el stack permite. Sin caminar libre, sin reflejos y sin escribir.

### E10: objetos

1. **No rehagas el inventario: amplíalo.** `INVENTARIO.md` lista 201 elementos y 161 están registrados en el kit. Marca cada objeto como **registrado** (con su id y pieza), **listado sin registrar** o **nuevo**. Lo que se sabe que falta está en `ESTADO-PARA-JOSE.md` §5: enlázalo.
2. **Cada objeto nuevo lleva una ficha** `inventario/objetos/<id>.md` con:
   - qué es en la realidad (con fuente);
   - por qué lo necesitamos (qué interacción y qué aprendizaje);
   - referencia visual real (vistas útiles, medidas aproximadas con fuente, materiales y colores);
   - cómo se ve en el juego (qué se toca, estados, qué se simplifica sin falsear);
   - riesgos.

### E11: salas

- Las existentes, con qué interacciones vive cada una y qué objetos le faltan. Las de segunda pasada existen pero no están aprobadas ni conectadas.
- **Qué capítulo usa cada sala**: es la pregunta 1 de `ESTADO-PARA-JOSE.md` §6.
- Salas nuevas solo si una interacción aprobada no cabe en las existentes, con su referencia real.

### Imágenes de referencia (el repo es público y su historial es permanente)

1. Solo se sube una imagen si su **licencia permite redistribuirla** (por ejemplo, NASA según su política de uso de medios, Wikimedia Commons con licencia libre o ESA con licencia abierta). **Licencia desconocida = no se sube.**
2. Cada imagen subida lleva su fila en `inventario/referencias-objetos/FUENTES.md` (página, URL directa, crédito, licencia, enlace que prueba la licencia, fecha, tamaño, `sha256`).
3. Lado largo hasta 1600 px, unos 400 KB por imagen, **10 MB por PR**, sin videos. Ruta: `inventario/referencias-objetos/<id>/<id>-01.webp`.
4. Si no es redistribuible: solo el enlace y una descripción en la ficha, marcada «no versionable», y la copia fuera del repo.

## 11. Reglas de integración y micro-interacciones (E12 y E13)

Santiago integrará siguiendo tus reglas. Hasta que se aprueben, rigen las reglas mínimas de `ACUERDO-DE-TRABAJO.md` §3. E12 las confirma, corrige o amplía con evidencia.

### E12: reglas de integración

1. **Cadena y dueños**: confirma o corrige el reparto del acuerdo.
2. **Ids y nombres**: una convención única para interacciones, escenas, misiones secundarias y claves de texto. Los ids de `INVENTARIO.md` y de las salas no se renombran.
3. **Contrato de una interacción**: campos mínimos (id, verbo, sala, objeto, disparador, efecto sobre los recursos, textos, sonido, estado reducido, pruebas), en tabla y con un JSON de ejemplo. Lee antes el formato real del guion (`respuestas`, `hace`) y **marca como nuevo** todo campo que no exista.
4. **Definición de hecho** por tipo (interacción, objeto, sala, escena).
5. **Control de cambios**: qué exige issue `decisión` o `contrato`, quién aprueba y cómo se avisa en el #471.
6. **Pruebas obligatorias**: como mínimo las del acuerdo (Playwright y axe, 4 tamaños horizontales desde 667×375, inglés y español, teclado, movimiento reducido).
7. **Rendimiento**: los presupuestos de `PANORAMA.md` §5 y cómo se mide una interacción antes y después.
8. **Orden de integración**: qué entra primero y por qué, sin tocar `develop`.
9. **Qué te haría cambiar el rumbo**: los criterios para reabrir una decisión tomada.

### E13: micro-interacciones y micro-animaciones

Parte de `contexto/vida-y-primera-experiencia.md` (hover, presión, consecuencia, fondo, llegada, tutorial en consola, celebración). Para **cada interacción de E9**, una fila con:

- evento;
- respuesta visual (qué se mueve y cuánto);
- duración dentro de los tokens;
- sonido, con los efectos que ya existen;
- vibración opcional;
- versión con movimiento reducido.

Lo que se repite cientos de veces casi no se anima; lo que pasa una vez puede sorprender. Solo `transform` y `opacity`, y sin destellos. **Los tokens de movimiento los fija la interfaz** (240 ms de entrada, 160 ms de salida, `cubic-bezier(0.23, 1, 0.32, 1)`, presión `scale(0.97)`): para cambiarlos, issue `decisión`. Usa `emil-design-eng`, `animate` y `modern-web-guidance`.

## 12. Preguntas abiertas del proyecto (`ESTADO-PARA-JOSE.md` §6)

| # | Pregunta | Dónde entra | ¿En la primera pieza? |
| --- | --- | --- | --- |
| 1 | Qué capítulo usa cada sala (NW-03, 06, 07, 10, 13, 18, 19 y AP) | E11 y E9 | Sí, para el capítulo 1 |
| 2 | ¿Personaje 3D y personalización (CH-01 a CH-10), o basta el retrato 2D? | E4 y E10 | Decide con los perfiles; propuesta después |
| 3 | Caminar por la colonia y su conexión con el motor | issue `decisión` | No |
| 4 | Marte en la ventana de la nave y zonas exteriores en C4 y C5 | E11 y E6 | No |
| 5 | Pruebas en dispositivos reales y presupuesto de carga | **REQUIERE INTERVENCIÓN** | No |
| 6 | Voces y licencias de audio (¿permite el reto ElevenLabs de pago?) | issue `decisión` | No |
| 7 | Pase de ganchos: una sorpresa por capítulo, nombres de la planta y del rover, un Iris más gracioso | E5 y E6 | Sí, para el capítulo 1 |

## 13. Orden de trabajo y puntos de parada

**Parada 1, fundamentos.** Esperas el visto bueno de María Paula (y el de Santiago para E12):

1. Resumen en 10 líneas de lo que leíste, con dudas.
2. Plan de investigación de una página.
3. E1 (hallazgos), E3 (aprendizaje), E4 (perfiles y recorridos) y **E12 versión 0** (de 2 a 3 páginas).

**Parada 2, pieza representativa.** Esperas el visto bueno de María Paula:

4. E5 (biblia).
5. E6 **del capítulo 1** con su `CAMBIOS.md`.
6. E8 de la **intro**.
7. **5 misiones secundarias** de E7 (ligadas al capítulo 1 y a uno posterior).
8. Las prácticas de E2 que usan, más **E9, E10, E11 y E13 de esas piezas**.
9. Resumen de una página.

**Después**, en tandas por capítulo: el resto de E2 a E16. Para C3 a C5, parte de `contexto/HISTORIA-C3-C5.md`.

## 14. Criterios de calidad (autoevalúate antes de entregar)

- ¿Cada cambio está en `CAMBIOS.md`, con evidencia y con los perfiles a los que ayuda?
- ¿Cumple las reglas fijas (§3) y R1 a R10? Marca cuál no y por qué.
- ¿Cabe en el stack (`PANORAMA.md` §5)? ¿Reutiliza salas y piezas antes de pedir nuevas?
- ¿Pasa la prueba de los 5 segundos con cada perfil?
- ¿Toda misión secundaria tiene gancho a futuro?
- ¿Toda afirmación factual tiene fuente, fecha y marca?
- ¿La intro engancha en 10 segundos, se puede omitir, no tiene destellos y llega a la primera decisión antes de 60 s?
- ¿Hay miedo, violencia, culpa, cuenta regresiva o patrones oscuros? Si los hay, quítalos.
- ¿Alguien puede convertir tu propuesta en JSON de escenas sin adivinar?

## 15. Equipo, ramas y comunicación

Detalle en `ACUERDO-DE-TRABAJO.md`. Lo esencial:

- **Rama**: `feat/historia-<tema>` creada desde `docs/modo-historia-investigacion`. Los PR van **hacia `docs/modo-historia-investigacion`**, no hacia `develop`. Es la excepción de esta tarea, decidida por María Paula. PR pequeños, de unas 300 líneas de texto (las imágenes aparte, hasta 10 MB), con la plantilla del repo.
- **Nunca hagas merge ni empujes a `main` ni a `develop`.**
- **Commits** pequeños en español, sin `Co-Authored-By` ni atribución a IA.
- **Antes de cada loop**: `git fetch origin && git rebase origin/docs/modo-historia-investigacion`.
- **Al terminar cada loop**: actualiza `ESTADO.md` (máximo 15 líneas).
- **Canal**: issue **#471**, plantillas `decisión`, `bloqueo` y `tarea`, y etiqueta `historia`.
- **Revisión**: María Paula y su Claude revisan cada entrega verificando por su cuenta, con `REVISION.md`, y ella fusiona.

## 16. Formato del informe

Responde con lo siguiente, sin emojis:

- qué entregaste;
- **VERIFICADO / NO VERIFICADO / REQUIERE INTERVENCIÓN**, por separado, con la fuente o el comando de cada cosa;
- qué cambiaste frente a lo aprobado (resumen de `CAMBIOS.md`);
- las decisiones abiertas para María Paula, **una pregunta a la vez**;
- qué no revisaste.

Si algo falló dos veces, para, regístralo como NO VERIFICADO y sigue con lo demás.
