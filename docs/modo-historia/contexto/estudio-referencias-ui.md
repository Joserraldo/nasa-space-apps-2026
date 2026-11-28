# Estudio de referencias de UI e inventario de piezas

> **Vigencia:** los estados de la interfaz y de las salas citados aquí son del 2026-11-28 y no son aprobaciones; `ESTADO-PARA-JOSE.md` manda sobre ellos.
>
> Copia del repo visual de María Paula, 2026-11-28. Solo texto: las imágenes de referencia no se versionan (derechos de terceros) y viven en su equipo. Rutas citadas dentro de este documento que no existan en esta rama están en su rama local `feat/integracion-ninos`, pendiente de aprobación.

Fecha: 2026-11-28. Juego: sci-fi educativo para niños de 7 a 10 años; PC, iPad y celular en horizontal. Contrato visual vigente: `colonia-marte/docs/DESIGN.md` (no está en esta rama; vive en la rama local de María Paula). Imágenes locales: ver `referencias-ui-externas.md` (no se versionan).

Marcas de este documento: **Visto** = lo miré en imagen. **Código** = lo comprobé leyendo o buscando en el código. **Criterio mío** = juicio de diseño, no medición.

## 1. Qué se miró

| Material | Cantidad | Estado |
| --- | --- | --- |
| Star Wars: Galactic Racer, galería de la ficha | 103 | Visto en hojas de contacto (100 de 103; las últimas 3 no) |
| Star Wars, las 7 imágenes de María Paula | 7 | Visto |
| Pikmin 4 | 14 | Visto |
| Astro Bot | 10 | Visto |
| LEGO Star Wars: The Skywalker Saga | 14 | Visto |
| Kirby and the Forgotten Land | 14 | Visto |
| Ratchet & Clank: Rift Apart | 14 | Visto |

Límite: una hoja de contacto muestra el diseño, no la animación ni el comportamiento. Nada de esto se probó con niños.

## 2. Criterios para elegir (criterio mío)

1. Pocas piezas por pantalla y una sola acción principal evidente.
2. Texto grande y corto, sin listas largas ni desplazamiento.
3. Objetivos táctiles grandes y botón principal resaltado.
4. Dice qué hacer ahora (la guía nunca desaparece).
5. Se puede construir en DOM y CSS, con la paleta de 5 azules y sin imágenes pesadas.
6. No depende de mando ni de lectura de estadísticas.

## 3. Referencias elegidas, por función

**Decisión de María Paula, 2026-11-28:** se aprueban **Star Wars: Galactic Racer + Ratchet & Clank** y **Astro Bot**. **Pikmin 4 y Kirby quedan fuera**, así que el diálogo, las respuestas, confirmar, el fracaso y la carga se reasignaron a las aprobadas (filas marcadas «reasignado»).

| Función | Mejor referencia | Qué tomar | Qué no tomar |
| --- | --- | --- | --- |
| Diálogo de tripulación (reasignado) | **Star Wars** (comunicación en carrera y subtítulos de cinemática) y **Ratchet** (subtítulo con nombre) | Retrato en marco con acento, nombre del hablante en su color, una o dos líneas, la escena sigue visible detrás | Los subtítulos pequeños de Star Wars: aquí el texto va a 20 px en celular |
| Respuestas del diálogo (reasignado) | **Astro Bot** (botones en píldora) con el marco de **Star Wars** | Dos o tres botones grandes, el elegido resaltado, un ícono y una frase corta | Botones del mismo peso que no se distinguen |
| Confirmar (reasignado) | **Star Wars** («EXIT PHOTO MODE?») y **Ratchet** («QUIT GAME?») | Título corto con «/», una frase, dos botones; el principal resaltado | Texto pequeño (Star Wars) y acciones que solo se ven como glifo de mando (Ratchet) |
| Pausa | **Astro Bot** | Tres botones grandes en píldora, el principal («Resume») resaltado, sin textos largos | El resto de botones muy apagados, con poco contraste |
| Mapa | **Astro Bot** (mapa de mundos) y **Ratchet** (mapa de zona) | Nodos grandes, pocas cifras, nombre del lugar en cabecera. Ratchet: columna derecha con **la lista de objetivos de la misión** (con marcas de hecho), que llena el hueco bajo «Misiones» | Las cifras de progreso sobre cada nodo (Astro) y una leyenda de más de 6 símbolos (Ratchet) |
| Ajustes | **Ratchet** y **Star Wars** | Pestañas arriba, lista a la izquierda, panel de descripción a la derecha (el que ya tenemos) | Listas de 10 o más filas por pestaña |
| Accesibilidad | **Astro Bot** | Opción «Visual Aid» que agranda lo importante; una opción por fila con interruptor | Menús de accesibilidad con muchas filas (Star Wars, LEGO) |
| Lenguaje de formas | **Star Wars: Galactic Racer** (las 7 de María Paula) | Esquinas cortadas, títulos con «/», barras de acento, líneas finas de circuito, marcos en capas | Texto fino y pequeño sobre fondo claro desenfocado (pausa de Star Wars) |
| Tarjetas de capítulo y misión | **Star Wars** (carrusel de modos) | Tarjetas altas en fila, una destacada, el resto atenuado con candado | Candado y «bronce» como única señal de bloqueo |
| HUD en juego | **Star Wars** (HUD de carrera) | Pocas cifras grandes, barra de objetivo fina arriba, avisos cortos en el borde | Cualquier cifra suelta sin ícono ni nombre |
| Marcador del mundo y aviso contextual | **Star Wars** («TALK» sobre el personaje) | Una etiqueta corta junto al objeto, con el botón de acción | Marcadores sin etiqueta |
| Pantalla de resultado | **Star Wars** («FINISHED», «PASSED») | Una palabra grande y un solo botón «Continue» | Tablas de posiciones y tiempos |
| Fracaso (reasignado) | **Star Wars** («KNOCKED OUT», «LEAGUE TOKEN LOST») con nuestro tono amable | Una palabra grande, causa en una línea, un solo botón | Tono de castigo; el niño debe saber qué probar |
| Recompensa o desbloqueo | **Star Wars** («NEW UNLOCK», 5 tarjetas) | Una tarjeta destacada con el ícono grande y «Continue» | Cuadrícula de 9 mejoras con letra diminuta |
| Tutorial y pista de Iris | **Ratchet** (tutorial guiado) y **Star Wars** (QTE) | Globo corto con el botón a pulsar, resaltando el objeto | Tutoriales de 3 pasos seguidos |
| Carga (reasignado) | **Star Wars** (presentación de etapa: «SCRAP SPIRAL», «DEBRIS DUNES») | Nombre del lugar grande sobre la escena y un dato de Marte en una línea | Consejos largos en letra pequeña |
| Avisos breves | **Star Wars** (notificaciones cortas en la esquina) | Una píldora corta que aparece y se va, sin tapar la guía | Avisos que se acumulan |
| Mochila y equipo | **Ratchet** (galería) | Cuadrícula de íconos con ficha grande al seleccionar | Árboles de habilidades (Star Wars, Ratchet) |

### Referencias que no se deben copiar para esta edad (Visto)

| Pantalla | Por qué |
| --- | --- |
| LEGO Star Wars, pausa y ajustes | Muchos íconos pequeños, listas largas y texto diminuto. |
| Star Wars, equipo, mejoras, tienda, logbook, banner, tablas de posiciones y espectador | Listas de estadísticas con letra muy pequeña (a ojo, en capturas de 1080p) y sin guía. |
| Ratchet, ajustes | Listas largas con interruptores y barras sin ícono. |

### Referencias aprobadas (María Paula, 2026-11-28)

1. **Star Wars: Galactic Racer**: lenguaje de formas, diálogo, confirmar, carrusel de tarjetas, carga, avisos, resultado y fracaso, HUD.
2. **Ratchet & Clank**: mapa de zona con la lista de objetivos, ajustes con panel de descripción, tutorial guiado, confirmar.
3. **Astro Bot**: pausa, respuestas en píldora, mapa de nodos grandes, accesibilidad («Visual Aid»).

**No aprobadas:** Pikmin 4 y Kirby. No se usan como guía.

## 4. Inventario de piezas de UI

Estados: **Nueva** = construida en la ronda 1 con pruebas; **Vieja** = código previo a la guía; **Maqueta** = hay HTML aprobado en `docs/diseno-ui/pantallas/`; **Sin diseño** = no existe maqueta; **Sin uso** = existe en `src/ui` pero el juego no la monta; **Falta** = no existe.

### 4.1 En juego (el bucle principal)

| # | Pieza | Qué hace por el niño | Estado | Referencia | Prioridad |
| --- | --- | --- | --- | --- | --- |
| 1 | Cabecera de misión con pasos | Dice qué hacer | Nueva (a espera de tu OK) | Star Wars HUD | 1 |
| 2 | Botones de mapa y pausa | Abren el mapa y la pausa | Nueva | Astro Bot | 1 |
| 3 | Vitales: energía, aire, escudo | Muestran el estado de la colonia | Nueva (3 filas; «lleno» = bueno) | Star Wars HUD | 1 |
| 4 | Aviso de radiación | Avisa dosis | Nueva (sin texto; pendiente de tu OK y del ámbar) | Star Wars | 1 |
| 5 | Marcador del mundo | Dice dónde ir | Nueva (posición provisional, sin proyección 3D ni flecha de borde) | Star Wars «TALK» | 1 |
| 6 | Pista de Iris | Ayuda si se traba | Nueva (los 15 s no están validados) | Ratchet tutorial | 1 |
| 7 | Popup de tripulación | Cuenta por qué | Nueva (botón de audio aún tapa parte de la cara) | Star Wars y Ratchet | 1 |
| 8 | Respuestas con costo | Decide qué hacer | Vieja, con maqueta | Astro Bot (píldoras) | 1 |
| 9 | Mapa | Ubica y abre misiones | Nueva (Mochila y Equipo quitados; hueco bajo «Misiones») | Astro Bot, Ratchet | 1 |
| 10 | Pausa | Detiene y da salida | Vieja, con maqueta | Astro Bot | 1 |
| 11 | Confirmar | Evita errores | Vieja, con maqueta | Star Wars, Ratchet | 1 |
| 12 | Alerta solar (velo rojo) | Marca urgencia | Vieja, sin diseño | Star Wars HUD (aviso en el borde) | 2 |
| 13 | Vitales con costo al elegir | Muestra el efecto de cada respuesta | Falta (decisión abierta) | Star Wars HUD | 2 |

### 4.2 Flujo del juego

| # | Pieza | Estado | Referencia | Prioridad |
| --- | --- | --- | --- | --- |
| 14 | Selección de idioma | Vieja, sin diseño | Astro Bot (píldoras grandes) | 2 |
| 15 | Menú principal (continuar, nuevo, ajustes) | Vieja, sin diseño | Star Wars (carrusel y título) | 2 |
| 16 | Introducción ilustrada | Vieja, sin diseño | Star Wars (título) | 3 |
| 17 | Tarjeta de capítulo y de misión | Vieja, con maqueta | Star Wars carrusel | 2 |
| 18 | Carga con hecho de Marte | Vieja, con maqueta | Star Wars (presentación de etapa) | 2 |
| 19 | Resultado de éxito | Vieja (usa la tarjeta de capítulo), sin diseño propio | Star Wars «FINISHED» | 2 |
| 20 | Fracaso y reintento | Código reparte por `intento`; sin diseño | Star Wars «KNOCKED OUT» | 2 |
| 21 | Pantalla final (`terminado`) | Vieja: título y un botón, sin diseño | Star Wars «NEW TOUR» | 3 |
| 22 | Recompensa o desbloqueo | Falta | Star Wars «NEW UNLOCK» | 3 |

### 4.3 Ajustes y apoyo

| # | Pieza | Estado | Referencia | Prioridad |
| --- | --- | --- | --- | --- |
| 23 | Ajustes con pestañas y panel de ayuda | Vieja, con maqueta | Ratchet, Star Wars | 2 |
| 24 | Accesibilidad: hoy solo `bigText`, lectura en voz alta, volúmenes, dificultad | Vieja; falta contraste, subtítulos y movimiento | Astro Bot «Visual Aid» | 3 |
| 25 | Créditos (dentro de ajustes) | Vieja, sin diseño | Star Wars créditos | 4 |
| 26 | Aviso de fotosensibilidad | Falta; no se verificó si el juego tiene destellos | Star Wars (aviso inicial) | por confirmar |
| 27 | Aviso breve (toast) | Sin uso en el juego | Star Wars (notificaciones) | 3 |
| 28 | Barra de navegación | Sin uso en el juego | no aplica | 4 |
| 29 | Mantener pulsado para confirmar (hold gate) | Sin uso en el juego | Star Wars (confirmar) | 3 |
| 30 | Selector por pasos (stepper) | Sin uso en el juego | no aplica | 4 |
| 31 | Mochila | Falta contenido; botón quitado del mapa | Ratchet galería | 3 |
| 32 | Equipo (tripulación) | Falta contenido; botón quitado del mapa | Ratchet galería | 3 |
| 33 | Registro de misiones | Hoy es una línea de texto dentro del mapa | Ratchet (lista de objetivos) | 3 |

### 4.4 De la lista de Codex que **no** aparece en el juego (Código)

`login-code`, `login-error`, `profiles`, `connection-offline`, `start-saved` y `mobile-start` formaban parte de las 27 pantallas del brief de Figma. En el código del juego no encontré cuentas, perfiles ni modo sin conexión. Se consideran **no aplicables** salvo que María Paula quiera cuentas o perfiles.

## 5. Piezas transversales por elaborar

| Pieza | Para qué | Estado |
| --- | --- | --- |
| Distribución para pantallas menores de 667×375 | Cubrir teléfonos pequeños y zoom de 200 % | Sin resolver (54 casos con solapes) |
| Piso de soporte | Definir el tamaño mínimo | Decisión abierta; se usó 667×375 |
| Estados de cada botón | Normal, foco, presionado, desactivado, cargando | Parcial; sin botones muertos en el mapa |
| Íconos | Un set único; falta el de «trébol» con nombre visible y el de cada sitio de Jezero | Parcial |
| Colores de acento de Nia, Vera y Teo | Distinguir hablantes | Sin definir (solo Tess, en ámbar pendiente) |
| Tipografía final | Exo 2 propuesta | Pendiente de OK |

## 6. Orden recomendado (criterio mío)

1. Cerrar la ronda 1: OK de María Paula, piso 667×375, hueco del mapa, audio sobre la cara, rótulo del mapa de Jezero.
2. Ronda 2 con maqueta ya aprobada: respuestas (8), pausa (10), confirmar (11), ajustes (23), tarjetas (17), carga (18).
3. Diseñar y aprobar maqueta de lo que no la tiene: resultado (19), fracaso (20), alerta solar (12), menú principal (15), idioma (14), final (21).
4. Contenido: mochila, equipo, registro de misiones, recompensas.
5. Pruebas en iPad y celular reales: requieren a María Paula.

## 7. Decisiones que necesitan a María Paula

1. ¿Cuáles de las cinco referencias norte aprueba, y cuáles quita?
2. ¿Hay cuentas, perfiles o modo sin conexión? (el código no los tiene)
3. ¿Mochila y Equipo se construyen, o salen definitivamente del mapa?
4. ¿Los vitales muestran el costo de cada respuesta antes de elegir?
5. Piso de soporte: ¿667×375 o menor?
6. ¿Hay destellos en el juego que exijan aviso de fotosensibilidad? (sin verificar)
