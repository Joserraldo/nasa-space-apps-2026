# La colonia real: inventario y especificación

Pedido de María Paula, 26 dic 2026: **las salas y el exterior viejos cambian por completo.** No se repintan. Se rehacen con la forma, la física, las herramientas y los detalles que plantean los científicos y arquitectos de NASA. La acuarela va encima.

Estado: propuesta, falta su visto bueno. Se lee junto con `CALIDAD-ESCENARIOS.md` y con [`colonia-real/ESTANDARES.md`](colonia-real/ESTANDARES.md), que dice con qué medidas y con qué pruebas se construye.

**De dónde sale cada dato**
- **[F1]** a **[F12]**: fuente leída. Lista al final.
- **[C]**: cálculo nuestro a partir de una fuente.
- **[D]**: decisión nuestra de diseño. Se puede discutir.
- **[S]**: todavía sin fuente. Quien lo construya la busca antes de modelar. **No se inventa.**

---

## 1. Reglas que valen para todo

1. **Nada es una caja.** Con aire adentro y casi vacío afuera, las paredes planas se doblan. Por eso todo es cilindro, cúpula o rosca. Los muebles se curvan con la pared.
2. **Tres formas de construir** [F2]:
   - Clase I, metal que llega terminado: entrada, soporte vital, taller.
   - Clase II, tela que se infla: casa, sala común, invernadero.
   - Clase III, hecha con materiales de allá: muros de bolsas de tierra.
3. **El polvo tiene un recorrido.** Entra por la esclusa y ahí se queda. Límite propuesto por NASA: 0,1 mg de polvo fino por metro cúbico de aire [F10]. Cerca de la entrada, los objetos están gastados y con polvo; en la casa, limpios.
4. **Aire:** 56,5 a 70,3 kPa con 26,5 a 34 % de oxígeno [F2]. Una puerta de 0,8 × 1,1 m aguanta unos 50 kN, como cinco toneladas en la Tierra [C]. Por eso primero se vacía la esclusa y recién después se abre.
5. **Gravedad 3,71 m/s².** Desde 1 m, algo cae en 0,73 s (en la Tierra, 0,45) [C]. Las gotas son 1,6 veces más anchas [C].
6. **Todo se puede reparar.** Se ven tornillos, manijas, cables con etiqueta, llaves de paso. Cada tubo sale de un lugar y llega a otro. **Ningún tubo de adorno.**
7. **La niña mide 1,3 m.** Lo que ella usa está entre 0,4 y 1,4 m de altura. Lo de adultos queda más arriba y se nota: hay un banquito [D].
8. **Se juega con el cuerpo.** Ninguna sala tiene tarjetas. Si un objeto no sirve para nada, no va.

## 2. El plano

![Planta](colonia-real/planta.png)

El orden sigue dos ideas de los hábitats reales: de lo sucio a lo limpio, y de lo público a lo privado [F3].

| Lugar | Construcción | Medidas | Capítulo |
|---|---|---|---|
| 1. Sala común | Tela | 6,5 m de diámetro, piso a techo 2,5 m [F1] | 3, 4, 5, Final |
| 2. Invernadero | Tela | 6,5 × 11 m [D]; el prototipo de Arizona mide 5,5 × 2,4 m [F6] | 3, 4, Final |
| 3. Casa | Tela y cápsula | La que ya se infla (`src/scenes/jezero/tela.ts`) | 2 en adelante |
| 4. Soporte vital | Metal | 4,4 × 6 m [D], diámetro de [F1] | 3, 5 |
| 5. Refugio de tormentas | Metal, agua y tierra | 4,4 m [D] | 2, 4 |
| 6. Entrada | Metal | 4,4 m de diámetro, 2,6 m de alto [F1] | 2, 4, 5, Final |
| 7. Taller y laboratorio | Metal | 4,4 × 6 m [D] | 2, 5 |
| 8. Rover con cabina | Vehículo | [S] | 4, 5 |

**Crece con la historia:** capítulo 2, la casa. Capítulo 3, entrada, sala común, soporte vital e invernadero. Capítulo 4, taller, refugio y rover. Final, completa.

**Lo que se retira:** `nw-01` a `nw-19`, `canteen`, `ap`, `colonia-c2` a `colonia-final`, `zona-*` y `colonia-polo`. Cada una se borra cuando su reemplazo esté aprobado, no antes, para que el juego siga funcionando.

---

## 3. El invernadero

![Corte](colonia-real/corte-invernadero.png)

**Por qué se rechazó el actual:** son canteros con una canilla. No hay lámparas, no se ven raíces, el agua no vuelve a ningún lado, no hay tanque, ni sondas, ni aire. Las hojas son polígonos grandes repetidos.

### Cómo funciona de verdad
NASA cultivó así 20 m² en una cámara cerrada: agua con sales que corre en una película fina por bandejas, vuelve sola al tanque y se bombea otra vez. El informe dice que esa vuelta por gravedad **«debería funcionar» en la Luna o Marte** [F5].

El recorrido completo, que tiene que verse entero:

**tanque → bomba → subida → canal con raíces → bajada → tanque**, y aparte: **hoja → aire húmedo → serpentín frío → gotas → filtro → tanque o vaso.**

### Piezas

| Pieza | Cómo es | Qué se mueve | Fuente |
|---|---|---|---|
| Bandeja o canal | Trapecio, 0,31 m² cada una, blanca por fuera y opaca: a la raíz no le da luz | Tapa que se levanta y deja ver la raíz | [F5] |
| Película de agua | Fina, con brillo; moja las puntas de las raíces | Corre siempre, con ondas chicas | [F5] |
| Tanque | Uno por estante, con nivel visible y tapa | El nivel baja si la planta toma, sube con la vuelta | [F5] |
| Bomba | Una por estante, chica, con filtro transparente | Vibra. Si el filtro se tapa, suena distinto | [F5]; forma [S] |
| Sonda de pH y de sales | Dos varillas con cable y pantalla | Aguja a 5,8 y 1,2 dS/m | [F5] |
| Frascos dosificadores | Ácido y sales concentradas | Gotean cuando la sonda lo pide | [F5] |
| Lámpara LED | Barra plana. Roja, azul, verde, rojo lejano y blanca | Sube y baja; se apaga de noche | [F4] |
| Ventilador y ductos | Aire de 0,3 a 1,5 m/s entre las plantas | Las hojas tiemblan apenas | [F4] [F5] |
| Serpentín frío | Tubos de cobre con aletas | Se empaña y gotea a una canaleta | [F5] |
| Medidor de CO₂ | De 1000 a 1200 ppm con luz | Sube cuando ella respira cerca | [F5] |
| Cubierta de plantín | Tapa blanca translúcida, los primeros 3 a 5 días | Se levanta con la mano | [F5] |
| Mechas de nailon | La semilla germina sobre una mecha, sin tierra | Sube el agua por la mecha | [F5] |
| Herramientas | Tijera, pincel para polinizar, lupa, balanza, bolsas de cosecha, paños, balde de restos | Todas se agarran | [D] |

### Los cultivos, con sus números
Tablas 4-89 a 4-91 del documento de NASA [F4b]. La luz por segundo es cálculo nuestro.

| Cultivo | Alto (m) | Días | Horas de luz | Luz (µmol/m²·s) | Comida (g/m²·día) | Oxígeno (g/m²·día) | Agua que suda (kg/m²·día) | m² |
|---|---|---|---|---|---|---|---|---|
| Lechuga | 0,25 | 28 | 16 | 295 | 131 | 7,8 | 2,1 | 10 |
| Rábano | 0,20 | 25 | 16 | 451 | 92 | 11,9 | 1,8 | 4 |
| Tomate enano | 0,40 | 85 | 12 | 625 | 174 | 26,4 | 2,8 | 12 |
| Frutilla | 0,25 | 100 | 12 | 509 | 78 | 25,3 | 2,2 | 6 |
| Papa | 0,65 | 132 | 12 | 648 | 105 | 32,2 | 4,0 | 16 |
| Trigo | 0,50 | 75 a 90 | 20 a 24 | 1452 | 23 | 56,0 | 11,8 | 6 |

Separación: lechuga 19 plantas por m²; tomate y papa, 6,4 [F5].

**Lo que el niño descubre** [C], con cinco adultos de 82 kg [F4b] y estos 54 m² (la niña gasta menos):
- **Oxígeno:** las plantas dan 1,4 kg por día y la gente respira 4,5. Es un tercio. El resto lo hace la máquina de soporte vital.
- **Agua:** sudan unos 209 kg por día, trece veces lo que beben cinco personas. Son la mejor purificadora de la casa.
- **Comida:** unos 6 kg frescos por día. No alcanza para todo; el resto viene en paquetes.

### La física que hay que programar
Función pura, sin Three.js, con pruebas: `src/game/cultivo-hidroponico.ts`. Avanza por horas de juego.

**Cada bandeja guarda:** cultivo, edad en días, masa, agua en la raíz (0 a 1), daño (0 a 1). **Cada estante:** litros, pH, sales, bomba, filtro, altura y horas de luz. **La sala:** CO₂, humedad, temperatura, viento.

1. **Crecer:** masa nueva = valor de la tabla × luz × agua × sales × temperatura. Cada factor va de 0 a 1 y vale 1 en la condición de la tabla.
2. **Gases y agua:** oxígeno, CO₂ y sudor en proporción a lo que creció. El sudor sale del tanque y vuelve por el serpentín.
3. **Película:** a igual caudal, en Marte es 1,38 veces más gruesa y va a 0,72 de la velocidad [C].
4. **Si la bomba para,** el canal se vacía y la raíz se seca. En horas la hoja se cae; con agua se levanta, salvo lo dañado. Tiempo exacto: [S].
5. **El pH sube solo** cuando la planta come nitrato; por eso se gotea ácido [F5].
6. **Sin viento** sale moho. Le pasó a las zinnias de la Estación: mucha agua y poco aire [F7].
7. **La luz va con la altura:** si la lámpara queda baja, quema; si queda alta, la planta se estira.

**Cómo se ve cada estado:** la hoja cambia de ángulo antes que de color. Primero se cae, después se pone amarilla desde abajo, después se seca el borde. Nunca cambia todo de golpe.

**Plantas con forma real:** hojas en espiral a 137,5°, las viejas abajo y más grandes; nervios, borde irregular y espesor. Raíz blanca, fina y ramificada. Ninguna planta igual a la de al lado. Cada cultivo parte de fotos reales con su enlace.

### Qué se hace con las manos (capítulo 3)
1. Poner el brote en el hueco de la bandeja. La raíz cuelga.
2. Abrir la llave. Se oye la bomba, el agua avanza por el canal y se la ve volver al tanque.
3. Una bandeja está caída. Seguir el tubo hasta el filtro tapado, sacarlo, enjuagarlo y ponerlo.
4. Leer la sonda y girar el frasco hasta que la aguja llegue a la marca.
5. Bajar la lámpara a la altura justa.
6. Pasar el pincel de flor en flor en las frutillas [S: confirmar qué cultivo de la lista lo necesita].
7. Cortar la lechuga, pesarla y llevarla a la mesa.
8. Beber un vaso del agua que sudaron las plantas.

---

## 4. Las demás salas

En cada tabla, **A** es para la próxima entrega, **B** después, **C** si alcanza el tiempo.

### Entrada (6)
Medio cilindro es esclusa y medio es banco de trabajo. Dos trajes cuelgan **por fuera** y se entra a ellos por la espalda, a través de una puerta: así el polvo no entra [F1].

| Objeto | Qué se hace o se mueve | |
|---|---|---|
| Dos escotillas, una afuera y otra adentro, con volante | Nunca abren las dos a la vez | A |
| Aguja de presión y válvula | Se gira la válvula, silba, la aguja sube | A |
| Dos puertos de traje, con la mochila como puerta | Se entra por la espalda | B |
| Cepillo, aspiradora y rejilla en el piso | El polvo cae y se junta en la rejilla | A |
| Banco, ganchos, guantes, botas, casco en su aro | Se cuelga el casco | A |
| Computadora de salidas | Muestra quién está afuera y cuánto aire le queda | B |
| Mesa de trabajo con herramientas de traje | Se cambia un guante gastado | C |

### Casa (3)
Una persona necesita algo menos de 2 m³ para dormir, y un cuarto con cama, guardado y escritorio [F1] [F3].

| Objeto | Qué se hace o se mueve | |
|---|---|---|
| Cinco literas curvas con cortina | Se corre la cortina; la suya tiene sus cosas | A |
| Cajones de tela en la pared | Se abren; guardan lo que encontró | B |
| Lámpara de lectura y luz general | Pasa de luz de día a luz cálida | A |
| Ventana redonda con tapa | Se ve Jezero; se cierra en la tormenta | A |
| Rejilla de aire con cinta de tela | La cinta se mueve: hay aire | A |
| Dormir | Pasa un sol: crecen las plantas, se junta polvo | B |

### Sala común (1)
Una sola mesa sirve para comer, jugar, reunirse y planear [F1].

| Objeto | Qué se hace o se mueve | |
|---|---|---|
| Mesa redonda y seis asientos | Se come lo que cosechó | A |
| Cocina: agua caliente y fría, calentador, pileta chica, heladera chica | Se rehidrata un paquete | B |
| Comida en paquetes con etiqueta y velcro | Se agarran y se abren | B |
| Puesto de mando con pantallas de agua, aire y energía | Los números son los de la partida | A |
| Radio a la Tierra | El mensaje tarda | B |
| Bicicleta o máquina de fuerza | Se usa y cuenta | C |
| Rincón médico: camilla plegable, botiquín, cortina | Nia cura a Iris con una curita | C |

### Soporte vital (4)
Diez equipos en tarimas de 1,83 m de largo por 0,77 m de ancho: ese ancho es el que pasa por una escotilla [F1].

| Equipo | Qué hace | Qué se hace | |
|---|---|---|---|
| Procesador de orina | Destila al vacío [F8] | Se mira el nivel | B |
| Procesador de salmuera | Aire seco y tibio saca el agua que quedaba. Con él se recupera el 98 %; antes, 93 a 94 % [F8] | Se cambia la bolsa | C |
| Procesador de agua | Filtros, reactor y sensores; si no está limpia, vuelve a empezar [F8] | **Se conectan los tubos y se abre la llave** | A |
| Generador de oxígeno | Separa el agua con electricidad [S: buscar página de NASA] | Se ven burbujas en un visor | B |
| Limpieza de aire | Saca el CO₂ | Se cambia el filtro | B |
| Tanques de agua limpia y usada, distintos entre sí | | Se lee el nivel | A |

### Refugio de tormentas (5)
Chico a propósito: cinco personas sentadas, espalda contra espalda.
- Pared de bolsas de agua que se llenan y tierra encima. Las fuentes no coinciden en el espesor de tierra: NASA (1991) recomendó pocas decenas de centímetros y un estudio de 2022 pide de 1 a más de 3 m [F9]. Usamos 1 m más el agua [D].
- Medidor que baja con cada bolsa puesta, banco corrido, linternas, comida, juegos, retrete de emergencia. **A:** bolsas y medidor.

### Taller y laboratorio (7)
- Mesa con morsa, tablero con la silueta de cada herramienta, piezas en cajones con etiqueta, impresora 3D de unos 2 × 1 × 1 m [F3], recortes y piezas impresas.
- **Reparar a Iris** (A): abrir la tapa, encontrar el cable suelto, cambiar la rueda, encenderla.
- Caja de guantes para rocas (B): se meten las manos y la roca no toca el aire. Lupa, balanza, sierra, frascos con número.

---

## 5. El exterior
Es el **mismo Jezero** que ya existe (`src/scenes/jezero/`). La colonia se apoya en ese suelo y proyecta esas sombras. No hay otra escena de afuera.

| Pieza | Cómo es | Qué se hace | |
|---|---|---|---|
| Módulos | Los del plano, con patas regulables y faldón contra el viento | | A |
| Bolsas de tierra | 1 m sobre los módulos limpios. Suelta, la tierra se resbala a unos 33° | Iris carga, ella guía | B |
| Túneles | Tela con aros, 2,2 m de ancho [D] | Se cruzan caminando | B |
| Cables | Sobre el suelo, con abrazaderas y banderines. Van de la energía a cada módulo | **En la tormenta se vuelve siguiendo la cuerda** | A |
| Paneles solares | Marco, celdas, pata que gira; polvo que se junta | **Desplegar, girar al Sol, barrer.** El medidor sube | A |
| Reactor | 40 kW, 7 m de alto y 7 toneladas, a 1 km [F11] | Se ve lejos, detrás de un muro de tierra | C |
| Antena | Plato con motor y horquilla | **Apuntarla de oído** | A |
| Radiadores | Paneles blancos, siempre de canto al Sol [S] | | C |
| Tanques | Oxígeno, agua, nitrógeno: distintos en forma, color y conexión | | B |
| Pista de aterrizaje | Lejos, con muro. Distancia: [S] | Llegan las familias | C |
| Rover con cabina | Seis ruedas que se apoyan de verdad, como en #491 | Manejarlo y acoplarlo | B |
| Caminos | Huellas, piedras corridas a los lados, luces bajas | | B |

**Campamento del hielo** (capítulo 5, lejos de Jezero, en el polo norte): una carpa inflable chica, el rover acoplado, una torre de perforación con su sarta de tubos, la caja de testigos de hielo numerados y un tanque que derrite. Se perfora, se saca el cilindro de hielo y se ven sus capas. Medidas y máquina: **[S]**; hay que partir de un taladro real de NASA. No se diseña hasta cerrar el capítulo 3.

**El polvo cuenta el tiempo:** se junta sobre todo lo que mira arriba y del lado del viento.

---

## 6. Quién hace qué
Se propone así para que nadie toque los mismos archivos.

| Quién | Qué | Dónde |
|---|---|---|
| José | 1) La entrada con su esclusa. 2) El refugio y el soporte vital. 3) La casa, desde el plano. 4) Cables y antena afuera | `src/scenes/colonia/entrada/`, `refugio/`, `vital/`, `casa/`, `afuera/` |
| Daniel | 1) La física de Marte en un solo lugar. 2) La energía a escala. 3) La sala común. 4) El taller | `src/game/fisica-marte.ts`, `src/scenes/colonia/comun/`, `taller/` |
| Santiago | Los cálculos (cultivo, agua, aire, clima, guardado) y los sonidos | `src/game/`, `src/audio/` |
| Paula y Claude | Los personajes y el invernadero | `src/scenes/personas/`, `src/scenes/colonia/invernadero/` |

`src/scenes/personas/` no se toca: si el paso falla, se avisa.

## 7. Cuándo está bien
Una pieza por vez. Se pasa a la siguiente con el visto bueno de Paula.

1. **Foto real al lado de la captura,** a 1 m, con el enlace.
2. **Medidas** iguales a esta hoja, o escrito por qué no.
3. **La niña adentro,** caminando 30 segundos sin atravesar nada.
4. **Cada tubo y cable** se puede seguir con el dedo de punta a punta.
5. **Lo que se mueve, se mueve por una causa** que el niño puede tocar.
6. **Materiales con historia:** desgaste donde se toca, polvo donde cae, sombra donde apoya. Ningún color liso.
7. **Formas nuevas.** Si se reconoce una sala vieja debajo de la pintura, no pasa.
8. **Fluidez:** cuadro medido antes y después. Hasta 3 MB y 100 mil triángulos por pieza.
9. **Lista honesta** de lo provisorio y de lo que sigue en [S].

## 8. Fuentes
- **[F1]** NASA, *Internal Layout of a Lunar Surface Habitat*, 2022. El hábitat de referencia de Artemis, nivel por nivel. https://ntrs.nasa.gov/citations/20220013669
- **[F2]** NASA, *Evolution to Sustainable Lunar Habitation*, 2024. Clases de hábitat y presión. https://ntrs.nasa.gov/api/citations/20240010692/downloads/Evolution%20to%20Sustainable%20Habitation%202024.pdf
- **[F3]** ASCE, *A 3D-printed habitat is home for yearlong missions to Mars*, 2023. Mars Dune Alpha, cuarto por cuarto. https://asce.org/publications-and-news/civil-engineering-source/civil-engineering-magazine/issues/magazine-issue/article/2023/09/a-3d-printed-habitat-is-home-for-yearlong-missions-to-mars
- **[F4]** NASA, *Advanced Plant Habitat*, hoja técnica previa al vuelo. https://ntrs.nasa.gov/api/citations/20160005065/downloads/20160005065.pdf
- **[F4b]** NASA, *Life Support Baseline Values and Assumptions*, 2022, tablas 3-31 y 4-89 a 4-91. https://ntrs.nasa.gov/citations/20210024855
- **[F5]** NASA, *NASA's Contributions to Vertical Farming*, 2020. La cámara de cultivo de Kennedy. https://ntrs.nasa.gov/citations/20205008832
- **[F6]** NASA, *Lunar, Martian Greenhouses*. https://www.nasa.gov/centers-and-facilities/kennedy/lunar-martian-greenhouses-designed-to-mimic-those-on-earth/
- **[F7]** NASA, *Growing Plants in Space*. https://www.nasa.gov/exploration-research-and-technology/growing-plants-in-space/
- **[F8]** NASA, *Water Recovery Milestone*, 2023. https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station
- **[F9]** Espesor de tierra, NASA TP-3079 (1991), texto leído, https://ntrs.nasa.gov/api/citations/19910008686/downloads/19910008686.pdf, y estudio de 2022, leído en resumen, https://arxiv.org/html/2205.13786v3
- **[F10]** Polvo, leído solo en resumen: https://www.rutgers.edu/news/mars-attacks-how-much-dust-red-planet-safe-breathe
- **[F11]** Reactor, leído solo en resumen: https://ntrs.nasa.gov/api/citations/20160010550/downloads/20160010550.pdf y https://ntrs.nasa.gov/api/citations/20150000526/downloads/20150000526.pdf
- **[F12]** NASA, XROOTS, cultivo con agua y con niebla en la Estación. https://science.nasa.gov/science-research/science-enabling-technology/technology-highlights/a-novel-approach-to-growing-gardens-in-space/

Los hábitats de NASA que citamos son conceptos o maquetas en la Tierra: todavía no hay ninguno en Marte. El juego debe decirlo.
