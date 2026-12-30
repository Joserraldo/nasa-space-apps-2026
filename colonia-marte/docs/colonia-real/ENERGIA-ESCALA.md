# La energía a escala de verdad

Propuesta para María Paula: **la decisión es tuya.** Plano: [`energia-planta.svg`](energia-planta.svg) · [PNG](energia-planta.png).

**[N]** NASA · **[C]** cálculo nuestro · **[D]** decisión de diseño · **[S]** sin fuente. Fuentes **E1** a **E11** al final.

## El problema, en tres líneas
La casa del juego gasta 66,4 kWh por día: 54,4 de soporte vital y 12 de otros equipos [C, E11].
Afuera se dibujan 3 paneles de 1,2 m², que dan unos 2,4 kWh; hace falta unas 40 veces más superficie: 150 m² contra 3,6 [C].
La niña no puede entender «energía» si lo que toca no tiene el tamaño de lo que la mantiene viva.

Es un número **del juego**. El hábitat de un estudio de NASA para cuatro personas pide 14,9 kW de pico y 8 kW para sobrevivir [N, E1 p. 11]; nuestra casa promedia 2,8 kW [C].

## Camino A: campo solar
**Qué es:** 5 mesas de 10 × 3 m, inclinadas 30° al sur, y una batería de 48 kWh [D] (hoy el código usa 40).

**Balance de un día** [C], mesas limpias, equinoccio:

| Polvo en el aire (tau) | 1 mesa | 5 mesas |
|---|---|---|
| 0,5 (día claro elegido para el juego [D]) | 19,97 kWh | 99,9 kWh |
| 5,5 (tormenta de 2007, estimación [E10, no NASA]) | 2,38 kWh | 11,9 kWh |
| 10,8 (tormenta de 2018, estimación [N, E8 p. 4; E9]) | 0,62 kWh | 3,1 kWh |

NASA da como polvo de fondo tau 0,4 [N, E8 p. 1].

**Horas reales antes del primer apagón** [C], 5 mesas, casa simulada hora por hora, la tormenta empieza de golpe:

| Carga al empezar | tau 5,5: amanecer / anochecer | tau 10,8: amanecer / anochecer |
|---|---|---|
| 40 de 40 kWh | 19 / 16 h | 16 / 15 h |
| 20 de 40 kWh (como arranca el código) | 12 / 8 h | 9 / 8 h |
| 48 de 48 kWh | 21 / 21 h | 19 / 18 h |
| 24 de 48 kWh | 13 / 9 h | 10 / 9 h |

- **Invierno:** cada mesa da 15,26 kWh. 4 mesas no alcanzan (61 kWh). 5 dan 76, pero con 40 kWh hay apagón a las 25 horas; con 42 ya no [C, carga constante, batería llena]. Proponemos 48 como margen.
- **10 días a tau 5,5:** 28 mesas (840 m² de panel, sin contar pasillos) aguantan **solo** si se barren todos los días, la batería empieza llena y es equinoccio. Sin barrer, apagón en la hora 120 [C].
- **NASA es menos pesimista:** con tau 5 frente a tau 1 supone que llega el 35 % de la energía del Sol [N, E1 p. 10]. Nuestro modelo, comparando igual, entrega un 20 % de electricidad [C]. No es la misma magnitud (luz que llega contra electricidad producida), pero indica que el modelo es más duro.
- **Polvo que se asienta:** 0,28 % por sol en los primeros 30 soles de Pathfinder; en los rovers MER, datos preliminares de largo plazo daban cerca de la mitad [N, E7 p. 2]. El juego usa 0,2 %.

**Dónde:** un campo de unos 33 × 9 m a 10 m de la casa, al sur [D]; cable corto y sin sombra de los módulos. Cada mesa tiene su cable a la batería.

**Qué hace ella con las manos** [D]: gira una manivela y la mesa baja hasta quedar plana a 0,85 m; la barre con un cepillo desde un lado largo y luego desde el otro (1,5 m cada uno); la devuelve al Sol; conecta cables y mira la batería. En la tormenta elige qué apagar.

## Camino B: reactor pequeño
Un núcleo de uranio da calor y motores Stirling lo convierten en electricidad. Trabaja de noche y con tormenta [N, E1 p. 12].

| | Kilopower 3 kWe | Kilopower 10 kWe | Fission Surface Power 40 kWe |
|---|---|---|---|
| Por día ideal, con cualquier tau [C] | 72 kWh | 240 kWh | 960 kWh |
| Calor del núcleo (no es electricidad) | 13 kWt [E2 p. 5] | 43 kWt [E2 p. 5] | [S] |
| Masa | 751 kg [E3 d. 11] | 1.544 kg [E3 d. 11] | unos 7.000 kg [E2 p. 1] |
| Tamaño | 1,2 × 2,2 m guardado [E3 d. 11] | 1,5 × 3,3 m guardado [E3 d. 11]; radiador abierto de unos 5 m (E1 p. 5, que guardado le da 4 m de alto) | 7 m de alto; radiadores de 34 m [E2 p. 1] |
| Distancia en el estudio | 200 m [E2 p. 5] | 500 m [E2 pp. 5 y 7] | 1 km [E2 p. 7] |

Toda la tabla es [N] salvo la primera fila.

- **El de 3 kWe alcanza en el balance ideal:** sobran 5,6 kWh al día (8 % de lo que genera), sin descontar pérdidas de cable ni de batería. La suma de todos los equipos es 3,8 kW y el máximo simulado en 90 días fue 3,4 kW: ambos piden batería [C].
- **Radiación:** las distancias de Kilopower son para una dosis menor que 3 mR/h (E1 la define como milirem por hora) y dependen del blindaje supuesto [N, E2 p. 5; E1 pp. 2 y 5]. Cuatro unidades de 10 kWe piden 1 km de donde se vive todo el tiempo [N, E1 p. 12]. El diseño **lunar** de 40 kWe exige no superar 5 rem al año por encima del fondo, a 1 km [N, E6 p. 3].
- **El círculo «no pasar» del juego es nuestro** [D]: NASA no fija un cerco en estos documentos.
- **Tormenta:** la producción no depende del Sol. El polvo sobre el radiador podría bajarle el rendimiento [N, E1 p. 8]; cuánto, [S].
- **Probado y no probado:** KRUSTY (2018, en la Tierra) funcionó 28 horas, con un núcleo de hasta 5 kWt y dos motores de unos 90 We [N, E5 p. S89], 183 We juntos [N, E4 p. 11]. Los de 3, 10 y 40 kWe son propuestas. El de 40 kWe actual es para la Luna: menos de 6.000 kg y 10 años de vida [N, E6 p. 1].

**Qué hace ella con las manos** [D]: enchufa en la casa el cable que llega de lejos, sube la llave, lee el medidor y mira el reactor con binoculares. No se acerca: un Kilopower de 10 no es seguro hasta una semana después de apagado [N, E1 p. 17].

## Comparación

| | A: solar | B: un Kilopower de 10 kWe |
|---|---|---|
| Día claro | 99,9 kWh | 240 kWh |
| Tau 10,8 | 3,1 kWh | 240 kWh |
| Sin Sol, batería llena de 48 kWh | 0,72 días [C] | no depende del Sol |
| Ocupa | 33 × 9 m junto a la casa | un equipo a 500 m |
| Ella toca | casi todo | cable, llave y medidor |

## Recomendación
**A en las manos y B de respaldo:** 5 mesas junto a la casa (capítulo 2) y, antes de la tormenta (capítulo 4), un Kilopower de 10 kWe visible a lo lejos. La tormenta cobra sentido: el Sol no alcanza y por eso existe el otro. El de 3 kWe queda muy justo.
NASA advierte que el solar con limpieza puede servir solo en usos no críticos para la vida [N, E8b p. 3]; otro estudio suyo ve posible una misión solar, con más masa [N, E1 p. 19].
**Decide María Paula.** Con solo A, hay que aceptar apagones en la tormenta o bajar el consumo. Esta propuesta no cambia código ni escena.

## Qué no pudimos confirmar
- Las páginas de JPL que cita el código rechazaron la descarga (403). El 5,5 lo leímos solo en una fuente no NASA; «tau menor que 2 para recargar» queda [S].
- El modelo de luz con polvo es nuestro, ajustado y sin validar [D].
- Los 500 W de «otros equipos» son provisorios [S].
- Mesa que baja, tamaños, batería y distancia del campo: [D], sin diseño mecánico ni prueba.
- Por dónde protege el blindaje de un Kilopower y un reactor de 40 kWe aprobado para Marte: [S]. **El juego debe decir que no hay ningún reactor en Marte.**

## Fuentes
Página impresa; si no tiene, la del PDF.

- **E1** Rucker y otros, *Solar Versus Fission Surface Power for Mars*, 2016. https://ntrs.nasa.gov/citations/20160010550
- **E2** Rucker, *Integrated Surface Power Strategy for Mars*, 2015 (páginas del PDF; tabla 4 en p. 5). https://ntrs.nasa.gov/citations/20150000526
- **E3** NASA, *Nuclear Systems Kilopower Overview*, 2016, diapositiva 11. https://ntrs.nasa.gov/citations/20160012354
- **E4** Gibson y otros, KRUSTY, NASA/TM-2018-219941. https://ntrs.nasa.gov/citations/20180007389
- **E5** Poston y otros, *Results of the KRUSTY Nuclear System Test*, 2020. https://ntrs.nasa.gov/citations/20205009351
- **E6** Kaldon y otros, *Current Status of NASA's Fission Surface Power Project*, 2024. https://ntrs.nasa.gov/citations/20240011694
- **E7** Landis y otros, *Mars Solar Power*, NASA/TM-2004-213367. https://ntrs.nasa.gov/citations/20040191326
- **E8** Smith y Guzewich, *The Mars Global Dust Storm of 2018*, 2019 (p. 4: tau mayor que 10,7). https://ntrs.nasa.gov/citations/20190027303
- **E8b** NASA, *Mars Surface Power Generation Challenges and Considerations*, 2023. https://ntrs.nasa.gov/citations/20230015763
- **E9** NASA Science, *Last Images Opportunity Took*, párrafo del texto («tau of about 10.8»). https://science.nasa.gov/photojournal/last-images-opportunity-took/
- **E10** The Planetary Society (no NASA), actualización de agosto de 2018, párrafo sobre 2007. https://www.planetary.org/articles/08-mer-update-nasa-focuses-on-recovering-opportunity
- **E11** Código en `origin/feat/c2-primera-casa`, commit `8d4d0bf` (incluye el PR #521), rutas desde `colonia-marte/`:

| Número | Archivo y línea |
|---|---|
| Equipos: 400, 600, 300, 1.500, 500 W (con los 500 de otros, 3,8 kW) | `src/game/soporte-vital.ts`:42 y 114-116 |
| Otros equipos, 500 W; regla de potencia; 4 mesas | `tests/unit/casa-90-dias.test.ts`:7, 31 y 43 |
| Celda 26 %, tau, polvo 0,2 %, luz difusa | `src/game/energia-solar.ts`:30, 32, 35 y 42 |
| Panel 30 m², 30°, sur; batería 40 kWh con 20 | `src/game/energia-solar.ts`:88 y 95 |
| 3 paneles de (0,70 + 2 × 0,35) × 0,86 m | `src/scenes/colonia/afuera/medidas.ts`:10 y 18 |

**Para repetir las cuentas:** latitud 18,4° y equinoccio; invierno, declinación −25,19°. Balance: 24 h de `avanzarEnergia` sin consumo. Horas: `avanzarCasa` + 500 W + `avanzarEnergia` en pasos de 1 h, barrido al mediodía, amanecer 6 h y anochecer 18 h. El consumo diario es el promedio de 90 días. El balance se comprobó con un cálculo escrito aparte.
