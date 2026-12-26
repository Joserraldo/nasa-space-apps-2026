# Entrada: fuentes para modelar (26 dic 2026)

**Cómo leer.** Lectura: **E** = página leída (vía lector web, que la resume); **R** = solo resumen de buscador (casi todos son PDF que no se abrieron; la atribución a un enlace concreto puede fallar); **F** = foto vista en pantalla, sin descargar; **D** = deducción nuestra.
Confianza: A alta, M media, B baja. **[S]** = sin fuente. **[C]** = cálculo. **[D]** = decisión de diseño.
La figura 5 de [F1] (https://ntrs.nasa.gov/citations/20220013669) está solo en PDF: se leyó la ficha y el resumen, **no la figura**. 4,4 × 2,6 m viene de `COLONIA-REAL.md` y no se volvió a comprobar.

## Tres avisos antes de modelar
1. **No se halló fuente de un volante en escotillas de NASA.** La escotilla de Quest de las fotos se mueve con una **manivela** (brazo con puño giratorio) y una palanca de tiro. Volante = [D]; la manivela es lo fiel.
2. **La puerta de 0,8 × 1,1 m** de `COLONIA-REAL.md` §1 es menor que los 1000 mm que pide Artemis para pasar con traje.
3. **Acceso:** un estudio de NASA recomienda suitport-esclusa, que queda en vacío entre salidas (https://ntrs.nasa.gov/citations/20230000121, E resumen, A). Con ella la sala de los trajes por fuera no se presuriza en cada salida.

## 1. Escotillas
| Dato | Fuente | Lectura/Conf. |
|---|---|---|
| Paso para tripulante con traje presurizado: diámetro 1000 mm (requisito EVASC.0135) | NASA/TM-20240009010 (PDF) | R, M |
| Escotilla EVA de Quest: en "D", 36 × 40 pulg (0,91 × 1,02 m) | https://ntrs.nasa.gov/api/citations/20200001708/downloads/20200001708.pdf | R, M |
| EVA nominal: 40 pulg (1,02 m), un lado plano de al menos 36 pulg, abre hacia adentro | https://ntrs.nasa.gov/api/citations/20180007255/downloads/20180007255.pdf | R, B |
| Gateway: 1100 mm mínimo con traje; 800 mm en algún mamparo de esclusa | https://www.lpi.usra.edu/lunar/artemis/Mary-2018-EVA%20Airlocks-And-Alternative-Ingress-Egress-EVA-EXP-0031.pdf | R, B |
| Puerto de acoplamiento (Orion/IDA): 800 mm | mismo PDF | R, M |
| Puerta entre módulos (CBM): cuadrada de unas 50 pulg (1,27 m), esquinas redondeadas | https://en.wikipedia.org/wiki/Common_Berthing_Mechanism (cita diseño previo); PDF y foro | E/R, M |
| Esclusa del transbordador: "D" de 40 pulg, 6 seguros unidos, caja de engranajes, ventana de 4 pulg (10 cm), manómetro diferencial a cada lado, 2 válvulas de igualación | https://vdoc.pub/documents/nsts-1988-news-reference-manual-6gd18ordmgs0 (copia de terceros; la página de NASA dio 403) | R, M |
| Se abre la válvula de igualación antes de abrir la escotilla | https://www.nasa.gov/wp-content/uploads/2023/12/ochmo-tb-028-vehicle-hatches.pdf | R, A |
| La opera una sola persona, sin herramientas, desde cualquier lado | NASA-STD-3001 vol. 2 (PDF) | R, A |
| Orion: tren de seguros con caja de engranajes y manija, contrapeso, ventanilla | https://www.nasa.gov/reference/crew-module/ | R, M |
| Ventanilla redonda con arco "LATCHED / UNLATCHED" de colores alrededor | foto s104e5206 | F, A |
| Forma redonda: ninguna de Quest es un círculo; son cuadradas muy redondeadas o "D" | fotos s104e5206, iss060e038558 | F, A |
| Giro de la manivela (grados, vueltas), fuerza, número de seguros de Quest | — | [S] |

## 2. Procedimiento de esclusa
| Paso o dato | Fuente | Lectura/Conf. |
|---|---|---|
| Salida: revisar trajes, despresurizar la cámara, pasar el traje a batería, soltar el cordón, abrir la de afuera | https://ntrs.nasa.gov/api/citations/20210020897/downloads/A%20Multi%20Functional%20Two%20Chamber%20Airlock%20Node%20for%20a%20Common%20Habitat%20Architecture.pdf | R, A |
| Regreso: sacudir polvo afuera, entrar, cerrar, reconectar cordón, represurizar | mismo PDF | R, A |
| Quest: una bomba baja la presión (la cifra de 3 psi es ambigua en el resumen) y luego una válvula abre al vacío | https://en.wikipedia.org/wiki/Quest_Joint_Airlock y https://www.nasaspaceflight.com/2009/11/sts-129-eva-1-tps-cleared-focused-inspection/ | R, M |
| 14,7 a 10,2 psi (101 a 70 kPa) en unos 20 min: es la noche previa, no la salida | https://ntrs.nasa.gov/api/citations/20120011735/downloads/20120011735.pdf | R, M |
| Traje: 30 kPa (4,3 psi) de oxígeno | Wikipedia Quest | E, A |
| Cambio de presión máximo: 13,5 psi/min (93 kPa/min) para cambios mayores de 1 psi | NASA-STD-3001 V2 6007 | R, A |
| [C] De vacío a 70,3 kPa (10,2 psi) a ese máximo: no menos de 45 s. En el juego 45 a 60 s se puede acortar [D] | cálculo | D |
| Las dos no abren a la vez: la presión de la cabina aprieta la puerta; con las dos abiertas se escapa el aire | física; `COLONIA-REAL.md` §1 | D, A |
| Manómetro: en la escotilla del transbordador, uno a cada lado. En iss060e038558 hay un dial redondo junto a la puerta (parece manómetro, sin confirmar); en s104e5206 un panel con dial y pantalla en la pared, a la izquierda | fotos | F, M |
| Unidades en el juego: kPa [D]. Duración real de represurizar Quest | — | [S] |

## 3. Polvo
| Dato | Fuente | Lectura/Conf. |
|---|---|---|
| Apolo: cepillo de mango de aluminio, cabeza de acero inoxidable, cerdas de nailon; 34 × 13,3 × 4,4 cm, 0,5 kg (se dobla) | https://airandspace.si.edu/collection-objects/dust-brush-apollo/nasm_A19791044000 | E, A |
| También pateaban las botas en la escalera; aun así entraba mucho polvo | NASA TP-2006-213726 (PDF) | R, M |
| Aspiradora: servía para cajas de muestras; no limpiaba bien los trajes (fuentes discrepan) | https://ntrs.nasa.gov/api/citations/20060050035/downloads/20060050035.pdf | R, B |
| Propuesta: primero cepillo, después aspiradora portátil en la esclusa | https://ntrs.nasa.gov/api/citations/20100016327/downloads/20100016327.pdf | R, M |
| Boca angosta de mucha succión para superficies y boca ancha de mucho caudal para el aire; suelo pegajoso; esclusa a presión apenas menor que la cabina | memorando de 2009 en NTRS (PDF; enlace exacto sin confirmar) | R, B |
| Filtro HEPA en la cabina y protección en las válvulas | https://ntrs.nasa.gov/api/citations/20080013530/downloads/20080013530.pdf | R, M |
| **Rejilla en el piso** donde cae el polvo | no se halló | [S], usar como [D] |
| Dónde se junta: en la foto de Cernan, sobre todo el traje (pecho, brazos y pliegues grises) | AS17-145-22224 | F, A |

## 4. Trajes
| Dato | Fuente | Lectura/Conf. |
|---|---|---|
| Casco xEMU: burbuja de 10 × 13 pulg por dentro (25 × 33 cm); aro inclinado 48 grados | https://ntrs.nasa.gov/api/citations/20190027581/downloads/20190027581.pdf (y 20190027309) | R, M |
| Aro de casco Apolo 17: 9 3/4 pulg (24,8 cm), aluminio anodizado rojo | https://airandspace.si.edu/collection-objects/helmet-pressure-bubble-cernan-apollo-17/nasm_A19740133002 | R, A |
| Burbuja Apolo 17 (caja exterior): 30,5 × 26,7 × 27,9 cm | https://airandspace.si.edu/collection-objects/helmet-pressure-bubble-evans-apollo-17/nasm_A19740135001 | R, M |
| xEMU se entra por la espalda (torso de entrada trasera) | NTRS 20190027581 | R, A |
| En Quest el traje cuelga de una estructura metálica en la pared; guantes aparte, casco con funda beige | iss073e0865402, iss072e572297 | F, A |
| Medidas de guantes, botas, soporte y banco | — | [S] |

## 5. Paredes, pasamanos, luces, tubos
| Dato | Fuente | Lectura/Conf. |
|---|---|---|
| Isogrid: nervios a 60 grados que forman triángulos | https://en.wikipedia.org/wiki/Isogrid | R, A. En Quest/Destiny no se ve: lo tapan paneles |
| Pasamanos de carga alta: amarillos; sección "hueso de perro"; variante ovalada 1,38 × 0,75 pulg (3,5 × 1,9 cm) | https://ntrs.nasa.gov/api/citations/20230005832/downloads/NASA%20CR%202008%20214165.pdf | R, M |
| Lunar (HLS): pasamanos dorados o amarillos | https://ntrs.nasa.gov/api/citations/20230004284/downloads/EVA-EXP-0070_Rev%20D_Chg%201_Final_20230004284.pdf | R, M |
| Interior de la ISS: pasamanos anodizado **azul** semibrillante (se ve igual en las fotos) | SSP 50008 https://snebulos.mit.edu/projects/reference/International-Space-Station/SSP50008RC.pdf | R+F, A |
| Diámetro redondo de pasamanos interior; código de color de tubos | — | [S] |
| Paredes reales: paneles blanco hueso atornillados, bastidores celestes, marco de escotilla amarillo verdoso, manguera naranja corrugada, cables blancos con etiqueta | fotos | F, A |

## 6. Fotos de referencia (ficha: `https://images.nasa.gov/details/<ID>`)
| ID | Qué se ve (material, uniones, desgaste, color) |
|---|---|
| **s104e5206** (2001) | La mejor para la escotilla. Puerta gris metal mate, cuadrada de esquinas muy redondas, marco amarillo verdoso. Ventanilla redonda en aro atornillado, con arco verde/amarillo/rojo. Manivela metálica sobre un cubo con leva, puño cilíndrico gris; flechas amarillas. Cartel blanco "OPENING HATCH", etiqueta amarilla WARNING, tarjeta con borde rayado rojo. Cable de acero fino con grampas, palanca en U abajo, válvula redonda con tapa a un lado. Pasamanos azul bajo la puerta. |
| **s116e05863** (2006) | La misma puerta entera con una persona: sirve de escala. Carteles "OPENING" y "CLOSING HATCH", bisagras a los lados, manguera naranja arriba, correas y ganchos metálicos amontonados bajo la puerta. |
| **iss060e038558** (2019) | Quest con dos trajes a los lados de la escotilla abierta. Fundas beige en cascos, guantes colgados a la derecha, dial redondo, paneles con teclados negros, rejilla de ventilación, cintas rojas, parches pegados. |
| **iss072e572297** (2025) | Trajes en sus soportes (perfiles grises atornillados), puntos de pie azules en el piso, pasamanos azul, rayas rojas en una pierna, números grandes, mangueras blancas. Buena para el desorden real a 1 m. |
| **iss014e13499** (2007) | Casco en las manos: burbuja transparente, aro rojo anodizado con topes naranja, conector blanco, cubierta de tela beige acolchada. Atrás, intercomunicadores negros y manojos de cable. |
| **iss073e0865402** (2025) | Banco de trabajo de hecho: estructura metálica de colocación con traje sin guantes, caja negra, tableta, listas plastificadas con borde naranja, bolsas transparentes. |
| **AS17-145-22224** (1972) | Polvo real: traje blanco sucio de gris, más oscuro en pliegues y brazos; aro rojo; módulo color crema con remaches, chapa perforada y malla metálica. |
| **jsc2026e403181** y **jsc2026e403159** (CHAPEA, Marte simulado) | Esclusa de análogo, no de vuelo: puerta blanca "TO SURFACE", ventanilla redonda pequeña atornillada, palanca metálica con flecha amarilla "LATCH", franja amarilla y negra en el umbral, pared acolchada, panel de control. |

Otras: iss051e041018 (vista de ojo de pez de Quest), sl4-150-5074 (Skylab: tapa redonda con manija, mangueras de tela). No se halló foto de aspiradora ni de tablero de herramientas en images.nasa.gov; del cepillo, la ficha del Smithsonian.
