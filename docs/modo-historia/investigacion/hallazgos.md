# E1. Hallazgos de la investigación amplia

**Autor:** José · **Fecha de consulta de todas las fuentes:** 2026-11-28 · **Estado:** Parada 1, para revisión de María Paula.

**Marcas:** **VERIFICADO** = se abrió la página y la cita está en ella (comprobado con Scrapling 0.5.1, guion en la carpeta temporal de la sesión, o con WebFetch). **NO VERIFICADO** = solo se vio un resumen de búsqueda o la página no abrió; se dice cómo validarlo. **REQUIERE INTERVENCIÓN** = hace falta una persona.

Las propuestas de cambio de §5 **todavía no se aplican**: pasan a `historia/CAMBIOS.md` en la Parada 2, con su evidencia y su costo.

## 1. El reto frente al juego actual (área A)

Base: `docs/referenciapau/RETO.md`; guion `c1.json`, `c2.json` e `i18n/en.json` de `origin/feat/ui-conectar-colonia` (**versión anterior**); `contexto/HISTORIA-C3-C5.md`.

| Objetivo del reto | Dónde vive hoy | Dónde falla | Marca |
| --- | --- | --- | --- |
| Blindaje | C1 (refugio o escudo) y C2 (tormenta de mayo de 2024) | Bien cubierto. El riesgo es que la radiación no se ve: hay que decir que el efecto es simbólico (`DISENO-JUEGO.md` §5.4) | VERIFICADO en el guion |
| Energía | C1, C2 y C4 | En C1 la decisión de zona («The cabin / The middle / The back») no muestra qué cuesta cada una antes de elegir | VERIFICADO (`c1.zona` y `historia.sitio.*`) |
| Soporte vital | C1 a C5 | «Life support» junta aire, agua y comida en un solo medidor: un niño de 7 no ve que la comida está ahí dentro | VERIFICADO (`HISTORIA-C3-C5.md`, «V = reservas de aire, agua y comida») |
| **Comida** | Solo C3 (invernadero). En C1 no existe el invernadero y en C2 solo si se elige | Si el niño no elige el invernadero en C2, no ve comida hasta C3. El reto lo marcaba como «Parcial» y la mejora 1 de `RETO.md` §3 (comida visible en toda partida) sigue sin cubrirse en C1 y C2 | VERIFICADO (`c2.modulo2`: «Think about air and food») |
| **Retraso de comunicaciones** | C1 («The message travels slowly. We wait.»), C2 («Light needs minutes to reach Earth.») y C5 (conjunción) | En C1 y C2 se dice, pero no se **vive**: la espera es una línea y un botón «Wait for Earth». No hay una decisión que cambie por el retraso hasta C5 | VERIFICADO (`c1.espera`, `c2.espera`) |

Otras observaciones del guion publicado:

- Todas las líneas de C1, C2 y la intro tienen **12 palabras o menos** (la más larga, `intro.iris`, tiene 10). VERIFICADO con un conteo sobre `en.json`.
- Respuestas abstractas para un lector de 7 años: «Do our plan» (`historia.alPlan`) y «Got it» no dicen qué pasa al tocarlas. VERIFICADO.
- La voz grabada se busca por el **texto exacto** (`src/audio/archivos.json`), no por la clave: reescribir una línea deja su grabación sin uso. Afecta al costo de cada cambio de texto. VERIFICADO.
- Los pasos 1 y 2 de C1 («Wake up the ship», «Set the course») son solo «seguir»: el primer costo llega en el paso 3. Encaja con `RETO.md` §5 si la intro ya trae la decisión de refugio o escudo antes de los 60 s. VERIFICADO.

## 2. Datos reales que el juego usa, vueltos a verificar (área B)

| Dato del juego | Lo que dice la fuente | Fuente | Marca |
| --- | --- | --- | --- |
| Crucero a Marte: 1,84 mSv/día | «1.8 milliSieverts of GCR per day on its journey to Mars» (nota del 30 de mayo de 2013, Zeitlin et al. 2013) | https://www.jpl.nasa.gov/news/data-from-nasa-rovers-voyage-to-mars-aids-planning/ | **VERIFICADO** el 1,8. El 1,84 exacto: NO VERIFICADO (el resumen de Zeitlin 2013 en Europe PMC solo da «0.66 ± 0.12 sievert» para el viaje de ida y vuelta más corto; la cifra por día está dentro del artículo, que no es de acceso abierto) |
| Superficie: 0,64 mSv/día | «an average of 0.67 millisieverts per day from August 2012 to June 2013, according to a report by Don Hassler» | https://www.nasa.gov/news-release/nasa-rover-results-include-first-age-measurement-on-mars-and-help-for-human-exploration/ | **VERIFICADO el 0,67** (nota de NASA, con datos de agosto de 2012 a junio de 2013). El 0,64 de `data/ciencia/radiacion.json` probablemente sale del artículo publicado de Hassler 2014, pero eso es NO VERIFICADO: las dos fuentes difieren y se muestran ambas. El resumen de Hassler 2014 (Europe PMC) no trae cifra por día y el artículo completo no es de acceso abierto |
| Tormenta solar de mayo de 2024 en Marte | El mayor evento fue el 20 de mayo, «solar flare later estimated to be an X12»; Curiosity midió «8,100 micrograys — equivalent to 30 chest X-rays» | https://www.jpl.nasa.gov/news/nasa-watches-mars-light-up-during-epic-solar-storm | **VERIFICADO**. Ojo: el 10 de mayo fue la tormenta geomagnética en la Tierra y el 20 de mayo la llamarada que llegó a Marte. El juego no debe mezclarlas. El apodo «Gannon» no aparece en esta página: NO VERIFICADO |
| Opportunity y la tormenta de polvo de 2018 | Última comunicación el «June 10» de 2018; fin de misión anunciado el «Feb. 13» de 2019 | https://www.jpl.nasa.gov/news/nasas-opportunity-rover-mission-on-mars-comes-to-end/ | **VERIFICADO** |
| Conjunción solar de 2023 | Nota del «Nov. 10, 2023» sobre la flota de Marte durante la conjunción | https://www.jpl.nasa.gov/news/nasas-mars-fleet-will-still-conduct-science-while-lying-low/ | **VERIFICADO** que la nota existe con esa fecha. Duración: NO VERIFICADO (2019 duró unos 11 días y 2021 unas dos semanas, según el resumen de búsqueda). Propuesta: decir «una o dos semanas» |
| Retraso de 3 a 22 minutos; 11 min 22 s en el aterrizaje de Perseverance | Solo fuentes secundarias | nasaspaceflight.com (secundaria) | **NO VERIFICADO** en NASA. Validar en https://science.nasa.gov/mission/mars-2020-perseverance/ |
| Plant Habitat-04: 137 días, 26 chiles | «137 days» y «26» en la nota de NASA | https://www.nasa.gov/missions/station/nasas-second-pepper-harvest-sets-record-on-space-station | **VERIFICADO**. Matiz del informe de búsqueda: la nota habla de chiles cultivados, no todos cosechados. Revisar la frase «dieron 26 chiles» |
| Marte, «-59 °C de media» (`DISENO-JUEGO.md` §1.4) | Temperatura media «209.8» K en la ficha de NSSDC (unos -63 °C). La página de NASA Science da un rango: de unos 20 °C a unos -153 °C | https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html y https://science.nasa.gov/mars/facts/ | **VERIFICADO**. **Contradice** el -59 °C del diseño: propuesta, «unos -60 °C» con la ficha NSSDC como fuente |
| Un sol dura 24 h 39 min | «Length of day (hrs) 24.6597» (24 h 39 min 35 s). NASA Science redondea a «24.6 hours» | NSSDC y NASA Science, arriba | **VERIFICADO** |
| MOXIE produjo oxígeno en Marte | «122 grams of oxygen», hasta «12 grams of oxygen an hour» | https://www.jpl.nasa.gov/news/nasas-oxygen-generating-experiment-moxie-completes-mars-mission/ | **VERIFICADO**. Riesgo: no decir que alcanza para una colonia |
| La Estación recupera el 98 % del agua | «98% of the water that crews bring along» | https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/ | **VERIFICADO** |
| Artemis | «In April 2026, Artemis II launched on a nearly 10-day voyage around the Moon» | https://www.nasa.gov/artemis | **VERIFICADO**. El juego no puede hablar de Artemis II en futuro |

## 3. Cómo aprenden de 7 a 10 (área C, detalle en E3)

1. **Instrucciones al pie de la letra.** NN/G: los niños son «more likely to take specific instructions literally». VERIFICADO (https://www.nngroup.com/articles/kids-cognition/). Confirma R1 y R3; pide que el botón diga lo que pasa («Use the shelter»), no «Do our plan».
2. **Objetivos táctiles de 2 × 2 cm para niños pequeños**, «4 times bigger» que la recomendación para adultos. VERIFICADO (https://www.nngroup.com/articles/children-ux-physical-development/). El acuerdo fija 44 px (56 en acciones principales): **podría no alcanzar** en celular para 7 y 8 años (ver E3 §2 y la pregunta para María Paula).
3. **Menores de 9: tocar, deslizar y arrastrar**, pero el arrastre preciso cuesta; NN/G recomienda una alternativa de toque. VERIFICADO (misma página). Confirma que toda interacción de arrastre necesita versión de toque.
4. **Razonamiento concreto (operaciones concretas, 7 a 11).** Les cuestan las hipótesis y cambiar varias variables a la vez. VERIFICADO vía Simply Psychology (https://www.simplypsychology.org/concrete-operational.html), que advierte que las edades son aproximadas. Afecta a los **efectos diferidos** del motor: un costo que llega dos turnos después necesita un objeto que lo muestre.
5. **Dispositivo propio:** «nearly 1 in 4 have a personal cellphone by age 8» (EE. UU.). VERIFICADO (Common Sense Census 2025). Para hispanohablantes, solo fuentes comerciales: NO VERIFICADO. Confirma el perfil de celular compartido.
6. **Lectura por tramos:** NN/G separa 6-8 y 9-12; «there's no such thing as 'designing for children'». VERIFICADO (https://www.nngroup.com/articles/childrens-websites-usability-issues/).

## 4. Historias que atrapan sin distraer (área D)

1. **El diseño pesa tanto como el medio.** Clark, Tanner-Smith y Killingsworth (2016): los juegos mejoran el aprendizaje frente a la instrucción sin juego (g = 0,33). VERIFICADO en el resumen de SRI y del Cooney Center (informe del agente; yo no lo reabrí). No dicen que la narrativa ayude por sí sola.
2. **Los detalles seductores estorban.** Metaanálisis de Rey (2012): efecto negativo en retención y transferencia. NO VERIFICADO (validar en doi 10.1016/j.edurev.2012.05.003). Confirma R8: cada chiste o dato debe servir a la decisión.
3. **Interacciones que imitan al protagonista, sí; minijuegos aparte, no.** Resumen del Cooney Center sobre libros digitales (blog, solo pista). VERIFICADO que lo dice; la fuente no es revisada por pares. Confirma R4 («hacer en el lugar»).
4. **Enseñar a un agente motiva.** Chase, Chin, Oppezzo y Schwartz (2009): los estudiantes se esfuerzan más cuando creen enseñar a un agente («protégé effect»), sobre todo los de menor rendimiento. VERIFICADO vía https://purl.stanford.edu/zm369yx3532 (informe del agente). Eran alumnos de octavo grado. **Refuerza a Iris**: que el niño la corrija, no que ella explique.
5. **Apego a un personaje y aprendizaje.** Calvert (Georgetown): niños de 3 a 6 años con más apego a un personaje respondieron mejor. VERIFICADO en el comunicado; edad menor que la nuestra, así que es inferencia.
6. **Patrones oscuros comunes en apps infantiles.** Radesky et al. (2022): presión parasocial, presión de tiempo y señuelos en casi todas las apps de 160 niños de 3 a 5 años. VERIFICADO en el navegador (https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/: «parasocial relationship pressure, fabricated time pressure»). **Riesgo directo**: Iris nunca debe ponerse triste porque el niño se va, ni pedirle que vuelva.
7. Sin hallazgos de fuente seria sobre humor por edad ni ganchos de fin de capítulo. Son criterio de diseño, no dato.

## 5. Qué confirma, qué contradice y qué propongo

**Confirma lo aprobado:** R1 a R10, el apego a Iris y su avería (puntos D4, D5), fallar sin castigo, el toque como entrada principal y la campaña en varias sesiones.

**Contradice o corrige:**

| # | Hallazgo | Qué cambia | Evidencia |
| --- | --- | --- | --- |
| H1 | -59 °C no está en las fuentes | «unos -60 °C», con NSSDC | §2 |
| H2 | El 10 y el 20 de mayo de 2024 son eventos distintos | Al hablar de Marte, usar el 20 de mayo | §2 |
| H3 | La conjunción duró entre 11 días y dos semanas | «una o dos semanas» | §2 |
| H4 | 44 px puede ser poco para 7 y 8 años en celular | Medir 2 cm en el celular de prueba antes de fijar el token; decisión de interfaz de María Paula | §3.2 |
| H5 | La comida no se ve en C1 ni en C2 si no se elige el invernadero | Propuesta para la Parada 2: una despensa visible desde C1 (objeto, no recurso nuevo) | §1 |
| H6 | El retraso de comunicaciones se dice pero no se decide hasta C5 | Propuesta: una decisión pequeña en C2 que cambie por la espera | §1 |
| H7 | La voz grabada depende del texto exacto | Cada cambio de texto cuesta una grabación; propuesta de buscar por clave en E12 | §1 |
| H8 | Artemis II ya voló (abril de 2026) | Ningún texto del juego habla de ella en futuro | §2 |
| H9 | La nota de NASA da 0,67 mSv/día en la superficie; el juego usa 0,64 sin fuente abierta | Dos caminos: confirmar el 0,64 en el artículo de Hassler (requiere acceso) o usar 0,67 con la nota de NASA. La razón con el viaje sigue siendo casi 3 veces. Cambiar el dato toca `data/` y `missions/`: se pide por issue a sus dueños, no lo edito yo | §2 |

## 6. Qué no pude verificar

El 1,84 exacto de Zeitlin 2013 y el 0,64 de Hassler 2014: los resúmenes (Europe PMC) no traen la cifra por día y los artículos no son de acceso abierto. science.org (Cloudflare) y PubMed (reCAPTCHA) no se evadieron. Se reemplazan por las notas de NASA (1,8 y 0,67), que sí están verificadas. Tampoco: el retraso de 3 a 22 minutos en una página de NASA, el código del ICO (403), Ofcom (403) y las cifras de TDAH y daltonismo (ver E3). El índice de copias y su verificación está en `FUENTES.md`.
