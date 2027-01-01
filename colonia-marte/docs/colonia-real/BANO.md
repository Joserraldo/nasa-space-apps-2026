# Los baños

Propuesta para María Paula: **falta tu visto bueno.** Es el paso 3 de [ESTANDARES](ESTANDARES.md): planta, corte y ciclo del agua. No hay código del juego.

**[N]** NASA o norma citada · **[C]** cuenta nuestra · **[D]** decisión nuestra · **[S]** sin fuente. Medidas en metros.

## El problema, en tres líneas
Ningún plano tenía baño, y NASA pide al menos dos, apartados de la comida.
La niña usa el agua, mira cuánta queda, la manda a limpiar y aprende que **el agua de hoy es la de ayer**, y que en Marte casi nada se tira.

## Las cuatro respuestas
**1. Dónde va y cómo se llega de noche.** Un módulo de metal de 3,10 de largo (la cáscara de soporte vital, Ø 4,4) en lugar del pasillo entre la casa y la sala. Dos baños con inodoro y lavamanos a un lado, y el lavado con ducha al otro; en medio, un paso de 1,20.
Peor cuarto (el de ella y el 4): **10,5 m, 13 s** al baño más cercano; **11,3 m, 14 s** si está ocupado, a 0,8 m/s [S]. Cruza la puerta de su cuarto, la escotilla de la casa y la del baño; no pasa por la sala ni por la cocina. Luz tenue en el piso. En el pasillo de la casa (1,00) un adulto y ella no pasan de frente sin ladearse; en el del módulo, sí.

| Lugar (mismo recorrido: puerta del cuarto a delante del inodoro) | Más cercano | Si está ocupado | Caños | Sala | Qué mueve |
|---|---|---|---|---|---|
| **A. Entre casa y sala** (elegido) | 10,5 m | 11,3 m | 10,5 m | No la cruza | La casa se corre al oeste |
| B. En el pasillo a soporte vital | 17,2 m | 18,0 m | 1,8 m | Sí, junto a la cocina | Soporte vital se corre al norte |
| C. Detrás de la casa | 11,8 m | 12,6 m | 25,1 m | No | Tapa la ventana de la casa |

Peor cuarto en cada caso. Los caños de A están dibujados; B y C son cuentas sobre puntos, sin plano.  
**Por qué A:** baños lejos de cuartos y cocina, por ruido y olor, y a la vez cerca para ir de noche. A da las dos cosas: el recorrido más corto desde un cuarto es de 6,2 m, con la escotilla, la pared de la casa y la puerta del baño en medio, y sin cruzar la cocina.

**Las escotillas abiertas ocupan sitio.** La hoja de 1,44 barre el cuello (la de la casa, por el norte; la de la sala, por el sur, como en su plano). Con cuellos cortos entraba 54 cm en el baño. Por eso los cuellos miden 1,70 de ancho y 1,55 (sala) y 1,50 (casa) de largo: **la casa se corre 3,45 al oeste** del plano general (1,50 más que antes) y la noche se alarga 0,70 m, casi 1 s. La casa de José no cambia.
Otra salida: una escotilla corrediza en la casa ahorraría 0,70 de casa y de camino, pero sella peor [S] y cambia su plano; abrir hacia adentro no cabe (pasillo de 1,00).

**2. Cuánta agua usa cada cosa y a qué tanque vuelve.** Para seis personas, por día:

| Uso | Por vez | Veces | L por día | Va a |
|---|---|---|---|---|
| Manos | 0,15 L [D] | 6 por persona | 5,4 | Tanque de agua usada |
| Dientes | 0,15 L [D] | 2 por persona | 1,8 | Tanque de agua usada |
| Ducha | 5,4 L [D] | una cada 3 días | 10,8 | Tanque de agua usada |
| Enjuague del inodoro | 0,05 L [C] | 6 por persona | 1,8 | Procesador de orina |
| Orina (sale de lo que se bebe) | | | 9,0 | Procesador de orina |
| Agua en el residuo sólido | | | 0,55 | Bidón cerrado |

**Entran 29,35 L, vuelven 28,58 y se pierden 0,76.** Como en `soporte-vital.ts` (líneas 132 a 152): el agua usada vuelve **entera**; el 98 % es solo de la orina con enjuague (10,8: vuelven 10,58 y 0,22 quedan en la bolsa de salmuera). Los 0,55 del bidón no vuelven. Que el agua usada no pierda nada es del juego, no de la realidad [S].
Lo que sale del procesador de orina todavía pasa por el procesador de agua antes de llegar al tanque limpio. No se cuenta aquí el vapor del cuerpo, que ya lleva soporte vital.
- Lavarse suma **3,0 L por persona**, lo mismo que el juego. La base temprana de NASA gasta 7,67 (enjuague 0,5; dientes 0,37; manos 4,08; ducha 2,72): los 3,0 siguen **[S]**.
- **Faltan en `soporte-vital.ts`:** los 1,8 L de enjuague y los 0,55 del residuo sólido. **Ropa:** sin lavarropas; NASA anota 12,47 L por persona y día en una base madura.

**3. Por dónde sale el aire.** Cada cuarto está a menos presión que el pasillo: el aire **entra** por una rendija de 15 mm bajo la puerta y **sale** por arriba, detrás del inodoro, a un ventilador con filtro de carbón bajo el piso. Sigue por el aire usado de la casa (A4) a soporte vital. El limpio entra al pasillo por el tubo A3.

| | En espera | En uso | Presión (espera / uso) | Renovaciones por hora |
|---|---|---|---|---|
| Cada baño (4,1 m³) | 10 L/s [D] | 25 L/s [N] | 0,9 / 5,3 Pa | 9 / 22 |
| Lavado (8,3 m³) | 20 L/s [D] | 25 L/s | 3,4 / 5,3 Pa | 9 / 11 |

Presiones [C] con coeficiente de rendija [S].  
**Si se corta la luz:** el ventilador para. Una **aleta liviana** en la rendija cae y la tapa, y una compuerta cierra el caño [D, sin probar]. No sella del todo: **algo de olor puede escapar al pasillo** hasta que vuelva la luz. No hay ventilador de respaldo. El cerrojo es manual y la luz del piso tiene batería [D].

**4. Cuánto suma el volumen.**

| m³ | Presurizado | Libre (criterio de la sala) | Prudente (sobre piso pisable) |
|---|---|---|---|
| Casa | 170,3 | 54,9 | 54,9 |
| Sala común | 70,2 | 64,6 | 52,6 |
| Baños | 44,1 | 25,9 | 25,9 |
| **Total** | **284,6** | **145,4** | **133,4** |
| Por persona | | **24,2** (faltan 4,6 para 150) | 22,2 (faltan 16,6) |

**No alcanza con estas tres piezas.** La principal usa el mismo criterio que `SALA-COMUN.md` (64,6 contra 150). En casa solo se pudo contar cuartos y pasillo, sin huecos curvos ni lo que hay sobre 2,10: es más estricto que el de la sala y no se puede igualar sin recalcular la casa. En los baños los dos criterios dan lo mismo.
Aparte, **sin sumar:** los dos cuellos tienen 12,4 m³ presurizados; son de paso y por dentro barre la hoja. La curva de NASA para 180 días pide 26,85 por persona. Falta contar taller, invernadero y soporte vital.

## Fuentes y qué se tomó de cada una
| Fuente (páginas del PDF) | Qué se tomó |
|---|---|
| [NASA, volumen mínimo habitable, 2014](https://ntrs.nasa.gov/api/citations/20140016951/downloads/20140016951.pdf), p. 3 (es el [N1] de `ESTANDARES.md`) | 25 m³ por persona; baños lejos de cuartos y cocina, pensando también en la distancia de noche. **Yo no pude abrirlo** (el sitio no respondió): lo abrió y confirmó una segunda revisión |
| [NASA-STD-3001 vol. 2 rev. F](https://standards.nasa.gov/system/files/tmp/NASA-STD-3001%20Vol%202%20Rev%20F.pdf), p. 122 a 124 | Baño apartado de la comida (V2 7021), con privacidad (7022) y control de olor (7026); en misiones de más de 30 días, **inodoro y aseo en espacios separados** (7101) |
| [HIDH SP-2010-3407 rev. 1](https://www.nasa.gov/wp-content/uploads/2015/03/human_integration_design_handbook_revision_1.pdf), p. 606 | El aseo va **cerca de los cuartos**, lejos de la cocina, en poco tránsito. La ducha de Skylab echaba 2,8 L |
| Igual, p. 644, 675 y 676 | Cuartos cerca del baño; 26,85 m³ por persona; higiene del transbordador 1,76 m³, de Skylab 2,42 |
| [NASA/CR-2006-213693](http://spacearchitect.org/pubs/NASA-CR-2006-213693.pdf), p. 56 y 82 (valores base de soporte vital, edición 2006) | Agua por uso; 0,091 L de agua en el residuo sólido |
| [NASA, recuperación de agua](https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station) | 98 % con el procesador de salmuera |
| [NASA, baño nuevo de la estación](https://www.nasa.gov/humans-in-space/boldly-go-nasas-new-space-toilet-offers-more-comfort-improved-efficiency-for-deep-space-missions) | El aire arranca al levantar la tapa; separa la orina para reciclarla |
| [NASA, ficha de desechos OCHMO-TB-042](https://nasa.gov/wp-content/uploads/2023/12/ochmo-tb-042-waste-management.pdf), p. 3 | El olor importa: afecta hasta el apetito |
| [ASHRAE 62.2, adenda](https://www.ashrae.org/File%20Library/Technical%20Resources/Standards%20and%20Guidelines/Standards%20Addenda/62_2_2010_k_m_Final.pdf), p. 3 | Extracción de un baño: 25 L/s |
| [NASA, CHAPEA](https://www.nasa.gov/humans-in-space/chapea/about-chapea/) | Dos baños en 1.700 pies² para cuatro |
| Fotos miradas: `iss041e080672`, `jsc2020e026648` (images.nasa.gov) | Inodoro compacto con tapa, manguera de aire al costado, gabinete chico |

No se pudo abrir la edición 2022 de los valores base (los 6,62 kg de `ESTANDARES.md`). No encontramos fotos del baño de CHAPEA ni de HERA en images.nasa.gov.

## Los dibujos
[Planta](bano-planta.png) · [Corte](bano-corte.png) · [El agua, casi sin palabras](bano-agua.png), con flechas tan gruesas como los litros (menos de 1 L, con un grosor mínimo). Cada uno también en `.svg`.
Desde `colonia-marte/`: `python docs/colonia-real/bano_plano.py docs/colonia-real` (los `.png` se sacan con un navegador). Si una comprobación falla, no dibuja.
## Piezas y presupuesto
Triángulos: tope propuesto [D], sin medir.

| Pieza | Medidas | Tope |
|---|---|---|
| Cáscara y puntas (como soporte vital) | Ø 4,4 × 3,10 | 6.000 |
| 2 cuellos (las escotillas son de la casa y la sala) | 1,70 × 2,40; 1,55 y 1,50 | 2.000 |
| Tabiques y 3 puertas corredizas con cerrojo y aleta | huecos de 0,69 | 4.000 |
| 2 inodoros | 0,40 × 0,55, asiento a 0,42 | 4.000 cada uno |
| 2 lavamanos chicos, 2 barras | barra a 0,60 | 3.000 |
| Ducha con botón | 0,90 × 0,90 | 4.000 |
| Tubo transparente, banco, lavamanos largo | | 4.000 |
| Tanquecito, bomba, ventilador y filtro | bajo el piso | 5.000 |
| Caños y luces | | 4.000 |

Unos 40.000 en total, con texturas dentro de 3 MB [D].
## Qué hace ella con las manos
1. **Carga la ducha:** abre la llave y el tubo transparente se llena hasta la marca (5,4 L). Con el agua corriendo, el nivel baja; la cierra mientras se enjabona y el nivel se queda quieto.
2. **Pone a andar la recuperación:** aprieta el botón verde y ve pasar el agua gris por el caño transparente, camino al soporte vital.
3. **Cierra el ciclo:** en soporte vital baja el tanque usado y sube el limpio. Es el agua de la ducha, de vuelta.

El juego muestra la ducha y el inodoro vacíos; nunca a alguien usándolos.
## La física de Marte
| [C], sin contar el aire | Marte | Tierra |
|---|---|---|
| Saliendo a 2 m/s [S], cae 2 m en | 0,63 s | 0,47 s |
| Llega abajo a | 4,34 m/s | 6,58 m/s |
| El chorro se afina hasta | 68 % del ancho | 55 % |
| Caño de 4 cm con 5 % de pendiente [S] | 0,70 m/s | 1,14 m/s |

El chorro cae más lento y más gordo, y lo que salpica llega más lejos: la ducha va cerrada. El inodoro no necesita ser el de la estación, porque el peso ayuda; la succión queda por el olor. Los caños no llegan por caída hasta soporte vital (el piso de la sala tiene 0,30 de hueco): caen a un tanquecito bajo el módulo y **una bomba** empuja el resto.
## Comprobaciones y roturas
**37 roturas en copias (36 en el programa y 1 en `soporte-vital.ts`), todas vistas.**
El programa comprueba: muebles y techo curvo; uso y giro; puertas; paso de 1,09; caminos de noche desde los seis cuartos; alcance de ella; dos inodoros y ducha aparte; cocina; sala, módulo y casa como tres cuerpos con posición propia; barrido de las dos escotillas; líneas E8 y A4; agua solo por conexiones permitidas (origen, uso, destino), contra `soporte-vital.ts`; cada caja del dibujo suma; desagües; presión y renovaciones de cada cuarto; volúmenes, rótulos e inventario.

| Rotura en una copia | Qué la vio |
|---|---|
| Lavamanos junto a la puerta (así estaba al principio) | en el camino se choca un mueble |
| Inodoro corrido; banco en el giro; ducha dentro de un baño | giro, pies, muebles encimados |
| Ducha contra la curva; botón a 1,60 | sin 2,00 de alto; fuera de su alcance |
| Puerta de 0,55; hoja más allá de la pared; pasillo de 1,00 | hueco; atraviesa la punta; no pasa |
| Casa donde estaba; cuello de la sala corto | la hoja de la escotilla invade el módulo |
| Cuello de 1,44 de ancho | la hoja no cabe |
| Casa metida 20 cm en el módulo | separación negativa |
| Módulo pegado a la sala o del lado de la cocina | toca la tela; camino demasiado largo |
| Caño sobre E8 | se chocan en el marco |
| Ducha de 12 L; el juego usa 4 L; orina al 90 % | no coincide con `soporte-vital.ts` |
| Enjuague a ninguna parte, al bidón, a la salmuera o al tanque limpio; destilado perdido | conexión no permitida; no cierra |
| Flecha del agua sin dibujar o con litros de más | la caja no suma |
| Hoja de la sala al norte o hacia la sala | no coincide con los cuatro vértices del plano de la sala |
| Rendija de 2 mm o 10 cm; ventilador en 2 L/s; lavado en 40 L/s | presión y renovaciones |
| Tanquecito chico o muy alto | menos de dos duchas; sin pendiente |
| Sin la aleta o una puerta en el dibujo; rótulo sobre otro | inventario; rótulos |

Cuatro pasaron sin que nada las viera y se corrigieron: la orina que no volvía (el balance restaba de sí mismo), el lavado con 40 L/s (la presión en espera no tenía tope) y, hasta la primera revisión, un destino de agua inventado y la escotilla abierta.
## Lo que NO se probó
- Nada en 3D ni caminado; triángulos, cuadros por segundo, y los dibujos con un niño.
- Hubo dos revisiones; los arreglos de la segunda no tuvieron una tercera.
- La aleta: que el aire la sostenga abierta y que caiga bien a 0,38 g.
- Ruido del ventilador junto a los cuartos; agua caliente; energía del ventilador y la bomba.
- La ruta de los caños **dentro** de la sala: solo se comprobaron los dos marcos.
- Caudal total de aire de la sala con los 75 L/s que suman los baños. Sección y sello de los cuellos.
- Cómo se une el módulo a la tela de la sala y a la pared impresa de la casa; radiación (se dibuja tierra encima sin calcular).
- Que el filtro de carbón alcance, y cada cuánto se cambia.
## Decisiones para María Paula
1. **Lugar A**, aunque la casa se corra 3,45 al oeste. ¿O B, con tubos cortos y paso junto a la cocina?
2. **Una ducha para los seis.** NASA pide separar aseo e inodoro, y dos duchas no cambian el agua pero sí el volumen.
3. **Escotillas:** hojas hacia cuellos largos (dibujado), o una corrediza en la casa que ahorra 0,70. La de la sala, si abriera hacia la sala, ahorraría 0,80 más, pero cambia ese plano.
4. **La escotilla de la casa de noche:** ¿queda abierta y se cierra con la alarma [D], o ella la abre cada vez?
5. **El volumen:** faltan 4,6 m³ (16,6 en la cuenta prudente). ¿Se cuentan taller e invernadero?
