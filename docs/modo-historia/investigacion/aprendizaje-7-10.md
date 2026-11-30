# E3. Cómo aprenden los niños de 7 a 10 años

**Autor:** José · **Fecha de consulta:** 2026-11-28 · **Estado:** Parada 1. Marcas como en `hallazgos.md`.

**Advertencia de alcance.** Casi toda la evidencia es de EE. UU. o del Reino Unido y en inglés. Las edades de Piaget son aproximadas. No hay pruebas con niños de este juego todavía: lo que dice «se comprueba con» es una **hipótesis** que valida E15 (**REQUIERE INTERVENCIÓN**).

## 1. Por edad

| Rasgo | 7 años | 8 años | 9 años | 10 años | Fuente y marca |
| --- | --- | --- | --- | --- | --- |
| Lectura | Lectura inicial y muy desigual; texto corto y simple | Todavía texto breve | Escanea más que lee; necesita títulos claros | Igual que a los 9 | NN/G separa 6-8 y 9-12: VERIFICADO (https://www.nngroup.com/articles/childrens-websites-usability-issues/). Normas de fluidez en inglés de Hasbrouck y Tindal (2017): segundo grado, mediana de 50 a 100 palabras por minuto entre otoño y primavera; cuarto grado, de 94 a 133. NO VERIFICADO (validar en el informe técnico 1702). **No hay normas en español**: sin hallazgos |
| Memoria de trabajo | Menor que la de un adulto; el repaso espontáneo apenas empieza | Mejora gradual | Mejora gradual | Mejora gradual | Gathercole et al. (2004) y el aumento del span de dígitos de unos 4 a unos 6,5 entre los 5 y los 12 años (Dempster 1981): NO VERIFICADO (solo resumen de búsqueda). **Regla prudente, no dato:** una sola cosa nueva por pantalla y nunca más de 3 opciones (R6) |
| Funciones ejecutivas | «ability to plan and execute is still limited» (7 a 11) | igual | igual | igual | NN/G: VERIFICADO (https://www.nngroup.com/articles/kids-cognition/) |
| Razonamiento | Concreto y literal; conservación emergente | Concreto con objetos presentes; varias variables a la vez, difícil | Lógica sobre lo tangible; lo hipotético todavía cuesta | El paso a lo abstracto es gradual | Simply Psychology (operaciones concretas, 7 a 11): VERIFICADO. NN/G, «take specific instructions literally»: VERIFICADO |
| Números y medidas | Sin hallazgos de fuente | Sin hallazgos | Sin hallazgos | Sin hallazgos | **Sin hallazgos.** Inferencia de Piaget: comparar «más» y «menos» con objetos funciona antes que porcentajes. Confirma R2 (sin cifras en fácil) |
| Motricidad táctil | Toque simple sí; arrastre preciso difícil | Algunos pasan al ratón para arrastrar | Arrastre y desplazamiento dominados | Dominados | NN/G: objetivos de «2cm × 2cm» para niños pequeños; «under 9 should emphasize swiping, tapping, and dragging», con alternativa de toque para arrastrar. VERIFICADO (https://www.nngroup.com/articles/children-ux-physical-development/). Mantener pulsado: **sin hallazgos** |
| Mínimo de accesibilidad | 24 × 24 px CSS (WCAG 2.2, criterio 2.5.8) | igual | igual | igual | VERIFICADO (https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). Es el mínimo legal; para niños, NN/G pide mucho más |
| Atención y sesión | Sin cifra de fuente | Sin cifra | Sin cifra | Sin cifra | **Sin hallazgos.** Los capítulos de 10 a 15 minutos (R7) siguen como decisión de diseño, no como dato |
| Motivación | Autonomía, competencia y relación | igual | igual | igual | Teoría de la autodeterminación: «autonomy, competence, and relatedness». VERIFICADO (https://selfdeterminationtheory.org/theory/). La aplicación a juegos (Ryan, Rigby y Przybylski 2006) no se leyó: NO VERIFICADO |
| Miedos y sensibilidades | Sin hallazgos por edad | | | | **Sin hallazgos.** Lo que sí está: Radesky et al. (2022) documentan presión parasocial y de tiempo como patrones de manipulación en apps infantiles (VERIFICADO vía PMC9206186). Regla: sin cuenta regresiva, sin culpa, sin que un personaje se entristezca porque el niño se va |

## 2. Accesibilidad

| Condición | Dato | Marca | Qué pide al juego |
| --- | --- | --- | --- |
| Dislexia | Prevalencia agrupada de un 7,10 % en primaria, mayor en niños (9,22 %) que en niñas | VERIFICADO en el navegador (https://pmc.ncbi.nlm.nih.gov/articles/PMC8870220/: «pooled prevalence of DD was 7.10%»). El rango entre estudios no se comprobó | Todo texto con voz (R1), fuente legible, nada que dependa de leer rápido |
| TDAH | Las cifras varían según la fuente y el país (5 %, 8,8 %, 12 %) | NO VERIFICADO (las páginas del CDC no respondieron) | Una tarea a la vez, objetivo siempre visible (R3), poca animación de fondo (máximo 2) |
| Daltonismo rojo-verde | Cerca del 8 % de los varones y 0,4 % a 0,5 % de las mujeres de ascendencia europea | NO VERIFICADO (PubMed 22472762, no abierto). En población latinoamericana: sin hallazgos | Nunca solo color: forma e icono en los medidores (ya en el acuerdo, «sin porcentajes: ícono, forma y color») |
| Baja visión | Sin hallazgos | — | Texto de 20 px en celular (acuerdo §3) y opción de texto grande (ya existe en la interfaz, según el PR #461) |
| Diseño universal | CAST UDL: varias formas de implicación, representación y acción | VERIFICADO (https://udlguidelines.cast.org/) | Cada concepto con objeto, voz e icono; cada acción con toque, ratón y teclado |

**Pregunta para María Paula (H4 de E1):** 44 px a la densidad de un celular típico son unos 7 mm, lejos de los 2 cm de NN/G. ¿Medimos en el celular de prueba antes de cerrar el token? (Conversión NO VERIFICADO: depende del dispositivo.)

## 3. Ideas erróneas sobre el espacio

| Idea | Qué es verdad | Fuente | Marca |
| --- | --- | --- | --- |
| Marte es caliente porque es rojo | Media de unos -63 °C (209,8 K); el rojo es óxido de hierro | NSSDC, https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html | VERIFICADO el dato y la idea errónea: Explorify, «believe that Mars is a hot planet because of its colour» (PDF en `FUENTES.md`) |
| El Sol no es una estrella | El Sol es nuestra estrella | Explorify: «do not realise that our Sun is a star» | VERIFICADO (PDF en `FUENTES.md`) |
| En el espacio no hay gravedad | La gravedad actúa en todas partes | Atribuido al Smithsonian Astrophysical Observatory (grados 5 a 8) | NO VERIFICADO (validar en cfa.harvard.edu) |
| La radiación «se pega» o siempre es letal | Lo que importa es la dosis acumulada | `DISENO-JUEGO.md` §1.4, estudio con estudiantes de secundaria | NO VERIFICADO para primaria: el propio diseño dice «revisado, sin hallazgos» |
| Un día en Marte dura lo mismo que en la Tierra | Un sol dura 24 h 39 min | NSSDC, «24.6597» horas | VERIFICADO |
| La Tierra contesta al instante | Las señales tardan minutos | NASA (3 a 22 min) | NO VERIFICADO en NASA (ver E1 §2) |

## 4. Los 5 objetivos del reto por edad, y cómo se comprueba sin examen

Las representaciones salen de R2 (objetos, no números) y del razonamiento concreto (§1). La columna «se comprueba con» es una **decisión observable dentro del juego**, no una pregunta.

| Objetivo | 7 y 8 años entienden... | 9 y 10 años entienden... | Representación | Se comprueba con |
| --- | --- | --- | --- | --- |
| Soporte vital | «Sin aire, agua y comida no se puede vivir aquí» | Que gastar en una cosa deja menos para otra | Burbuja que se vacía; con 3 iconos dentro (aire, gota y plato) | Ante una burbuja baja, elige la opción que la sube aunque cueste energía |
| Blindaje | «Las paredes y el refugio nos protegen del Sol enojado» | Que la protección cuesta energía o tiempo, y que la dosis se suma | Escudo que se agrieta; refugio con puerta | En la segunda tormenta (C2) se protege **antes** del aviso, o explica con una de 2 opciones por qué eligió refugio o escudo |
| Energía | «La batería se gasta y el Sol la llena» | Que de noche y con polvo los paneles casi no dan | Batería con barras; panel con y sin polvo | En C4 reparte la batería y deja reserva para volver |
| Comida | «Las plantas necesitan agua y luz» | Que el agua y la luz salen de la energía | Bandeja que pasa de semilla a brote; gota y lámpara | Ante una bandeja inclinada, toca la gota (agua) y no la lámpara |
| Retraso de comunicaciones | «La Tierra tarda en contestar» | Que por eso hay que decidir sin esperar y dejar un plan | Icono del mensaje que viaja; reloj de arena sin números | Mientras el mensaje viaja, sigue haciendo otra tarea en vez de esperar, o deja el plan guardado antes de la conjunción |

**Simplificaciones declaradas (se simplifica, no se falsea):**
- «El Sol enojado» es una metáfora: el texto de la tarjeta de ciencia debe decir «tormenta solar».
- La radiación se representa con un efecto simbólico y se dice que es simbólico (`DISENO-JUEGO.md` §5.4).
- La burbuja junta aire, agua y comida como el medidor `soporte_vital` del motor; los 3 iconos dentro existen para que se vea la comida (H5 de E1).

## 5. Implicaciones para el diseño (resumen)

1. Botones que dicen lo que hacen; nada de «Got it» o «Do our plan» si hay un costo detrás.
2. Un costo diferido siempre tiene un objeto que lo anuncia en pantalla (razonamiento concreto).
3. Toda interacción de arrastre tiene versión de toque; mantener pulsado, solo con alternativa.
4. Iris se equivoca para que el niño la corrija (efecto protégé, E1 §4), nunca para asustarlo.
5. Ninguna presión de tiempo ni culpa, tampoco de Iris (patrones oscuros, Radesky 2022).
