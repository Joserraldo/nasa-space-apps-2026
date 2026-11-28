# Plan de investigación (Parada 1)

**Autor:** José · **Fecha:** 2026-11-28 · **Rama:** `feat/historia-investigacion` · **Estado:** para revisión de María Paula.

## 1. Pregunta guía

¿Qué tiene que vivir un niño de 7 a 10 años, en 5 capítulos de 10 a 15 minutos y con lo que el stack permite, para salir entendiendo **una restricción real** de cada uno de los 5 objetivos del reto (soporte vital, blindaje, energía, comida y retraso de comunicaciones)?

## 2. Las cuatro áreas (PROMPT.md §5) y lo que cada una debe responder

| Área | Preguntas que más cambian el diseño | Entregable | Fuentes primarias |
| --- | --- | --- | --- |
| A. Reto y juego actual | ¿Dónde falla hoy cada objetivo? ¿Qué del guion de C1 y C2 no pasa la prueba de los 5 segundos? | E1 | `RETO.md`, `DISENO-JUEGO.md`, `c1.json` y `c2.json` (`origin/feat/ui-conectar-colonia`), `HISTORIA-C3-C5.md` |
| B. Cómo trabaja NASA | ¿Qué prácticas reales se entienden a los 8 años sin falsearse? ¿Siguen vigentes los datos que usa el juego? | E1 (y E2 en la Parada 2) | NASA, JPL, ESA, OSDR, artículos revisados por pares |
| C. Cómo aprenden de 7 a 10 | ¿Cuánto leen, cuánto recuerdan a la vez, cómo razonan sobre efectos diferidos, qué pueden tocar? | E3 y E4 | NN/G, Piaget, CAST, teoría de la autodeterminación, WCAG 2.2, estudios revisados por pares |
| D. Historias que atrapan | ¿Qué engancha sin distraer del aprendizaje? ¿Cómo debe equivocarse Iris para enseñar? | E1 (y E5 a E8 en la Parada 2) | Investigación sobre narrativa y aprendizaje, agentes que se equivocan, 5Rights |

## 3. Método

1. **Mapa amplio:** tres líneas de investigación en paralelo (aprendizaje, NASA y narrativa), con las reglas de `PROMPT.md` §7. Cada resultado lo verifico yo antes de usarlo.
2. **Embudo:** me quedo con los hallazgos que cambian una decisión de diseño. Lo que solo confirma va en una línea.
3. **Síntesis (E1):** qué confirma lo aprobado, qué lo contradice y qué propongo cambiar. Las propuestas no se aplican todavía: se registran en `historia/CAMBIOS.md` en la Parada 2.
4. **Público (E3 y E4):** por edad y por objetivo del reto, con una forma de comprobar lo aprendido **sin examen**. Después, 6 perfiles de niño más 2 de adulto, y el recorrido de los primeros 15 minutos de cada uno.
5. **Reglas de integración (E12 v0):** a partir del formato real del guion (`historia.ts`, `c1.json`), sin inventar campos: lo nuevo va marcado.

## 4. Herramientas, en este orden

1. Páginas oficiales de NASA, JPL, ESA y OSDR.
2. WebSearch y WebFetch.
3. Scrapling 0.5.1 (instalado aparte en `~/.venvs/scrapling`), solo para páginas sin API: 1 segundo entre peticiones, `robots.txt`, nada de modo sigiloso, y parar ante un 403 o 429.
4. Copias de lo leído fuera del repo. En los documentos van solo enlaces y citas cortas.

## 5. Reglas de fuentes

- Cada dato lleva URL, fecha de consulta (2026-11-28), una cita corta y una marca: **VERIFICADO**, **NO VERIFICADO** (con cómo se valida) o **REQUIERE INTERVENCIÓN**.
- Se separa **hecho** de **simplificación para niños**.
- Los eventos reales que ya usa el juego se vuelven a verificar.
- Los perfiles son arquetipos: cada rasgo sale de una fuente o se marca NO VERIFICADO.

## 6. Qué queda fuera de la Parada 1

E2, E5 a E11 y E13 a E16. Lo que no está publicado (código de C3, salas de segunda pasada, correcciones de QA) no se usa ni se supone.

## 7. Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Muchas fuentes de aprendizaje son de EE. UU. o del Reino Unido | Se declara, y se buscan datos de hispanohablantes; donde no hay, NO VERIFICADO |
| Las fuentes NN/G y algunas revistas cierran el acceso automático | Se marca NO VERIFICADO y se pide abrirlas en el navegador |
| El guion publicado de C1 y C2 es una versión anterior | Se cita con su rama y se marca que puede haber cambiado |
| Las pruebas con niños no se han hecho | Todo lo de comprensión queda como hipótesis hasta E15 (REQUIERE INTERVENCIÓN) |
