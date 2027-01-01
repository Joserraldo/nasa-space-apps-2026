# El lugar donde aterrizan las naves

Propuesta para María Paula: **falta tu visto bueno.** Es el paso 3 de [ESTANDARES](ESTANDARES.md): planta, corte y pasos. No hay código del juego.

**[N]** NASA o estudio citado · **[C]** cuenta nuestra · **[D]** decisión nuestra · **[S]** sin fuente.

## El problema, en tres líneas
El motor de una nave dispara tierra y piedras, y puede romper la casa, los paneles o a una persona.
La niña prepara la pista, se aleja, autoriza, espera y recibe a las familias.
Aprende **por qué la pista está lejos**: lo ve, no lo lee.

## Fuentes y qué se tomó de cada una
| Fuente | Qué se tomó |
|---|---|
| Bussey y Hoffman 2016, [NTRS 20160002370](https://ntrs.nasa.gov/citations/20160002370), p. 20 | Sitio de llegada de 100 m de diámetro; escombros hasta un círculo de 700 m de **diámetro**; infraestructura segura fuera de uno de 1.000 m de **diámetro** |
| Igual, p. 21 | Zona de peligro de 1.000 m de **radio**, sitio de 100 m. Las dos láminas no coinciden: usamos la prudente |
| [NASA/SP-2009-566-ADD](https://www.nasa.gov/pdf/373667main_NASA-SP-2009-566-ADD.pdf) (DRA 5.0; páginas del PDF) | p. 254: una nave de 40 t lanza piedras de hasta 7 cm, zona de cerca de 1 km. p. 142 y 144: reactor a 1 km de la llegada. p. 256: pista sinterizada con microondas. p. 263: 3 mm marcan de 700 m a 1 km. p. 246 y 267: 10 m de ancho, patas a 5 m, 4 motores, ángulo de reposo cerca de 20° |
| Metzger y otros, [arXiv 2104.06248](https://arxiv.org/abs/2104.06248) | p. 5: con suelo plano los chorros salen a 1 a 3° (Luna), con hoyos a 7 a 11° o más de 22°; terraplén y suelo endurecido. p. 8: piedras de hasta 7 cm y cráter de más de 2 m. p. 10: 3 mm llegan a 700 m. p. 17: sin pista preparada, 1 km de radio debería bastar, **pero hay que sumarle un margen de seguridad** porque hay mucha incertidumbre; con las cosas protegidas puede ser menos |
| Ficha del rover [SEV](https://www.nasa.gov/wp-content/uploads/2015/08/464826main_sev_factsheet_508.pdf), p. 2 y 3 | 4,5 m de largo, 3 m de alto, 10 km/h, 2 personas (4 en emergencia), 1.000 kg de carga; puede haber dos |
| Maurice y otros, *Nature* 605, p. 653 a 658 ([PDF](https://authors.library.caltech.edu/records/yymhf-wyt75)) | Sonido a unos 240 m/s; en Marte llega mucho más débil |
| NASA, [sonidos de Perseverance](https://www.nasa.gov/feature/jpl/what-sounds-captured-by-nasa-s-perseverance-rover-reveal-about-mars) | Un sonido que en la Tierra se pierde a 65 m, en Marte se pierde a 8 m |
| Fotos miradas: `PIA23301` (InSight), `PIA10741` (Phoenix) | El motor de una sonda chica ya cava hoyos y barre la tierra hasta el hielo |
| `src/game/fisica-marte.ts` (rama de la física) | La cuenta de las piedras, para comparar |

## Los dibujos
[Planta](aterrizaje-planta.png) · [Corte](aterrizaje-corte.png) · [Pasos sin palabras](aterrizaje-pasos.png) (cada uno también en `.svg`).
Se hacen con `python docs/colonia-real/aterrizaje_plano.py docs/colonia-real`; si una comprobación falla, no dibuja.

## Piezas y presupuesto
Triángulos: tope propuesto [D], sin medir.

| Pieza | Medidas | Tope |
|---|---|---|
| 1 pista endurecida (losas o tierra fundida) | Ø 100 m | 500 |
| 1 terraplén grande, del lado de la colonia | 3,2 m de alto; 100 m a todo alto más las puntas; base 18,6 m; a 60 m del centro | 1.000 |
| 8 balizas iguales, en 4 pares | 1 m, del lado por donde llega la nave | 200 cada una |
| 1 refugio con sacos de tierra | adentro 2,60 × 1,60 m, 1,90 de alto; tierra 0,5 m [S] | 3.000 |
| 1 periscopio (dos espejos) y 1 palanca | tubo pegado a la pared de la pista; espejo de arriba a 2,65 m; ocular a 1,20 m, en el visor; mango a 0,75 m de alto y a menos de 0,60 m del hombro [S] | 500 |
| 1 tablero con 8 lucecitas verdes en dos filas | 36 × 16 cm, junto a la palanca; una por baliza | 300 |
| 1 nave | Ø 10 m [N]; alto 12 m [S] | 15.000 |
| 7 piedras sueltas y 11 banderines | repetidos | 100 cada uno |
| Remolque | nuevo | 5.000 |
| Rover | el que ya existe (43.400 de lejos, 78.808 de cerca) | 0 nuevos |

El terraplén son unos 3.400 m³ de tierra [C]: es la obra grande. Se muestra ya hecho.

## Por qué ahí
- **Distancia:** centro de la pista a 1.180 m de la sala común; lo más cercano (paneles) a 1.154 m, la casa a 1.165 m [C].
- **Rumbo:** oeste-suroeste, como la flecha de `planta.svg` [D]. El reactor queda del otro lado: a 1.659 m (Kilopower a 500 m) o 2.172 m (40 kW a 1 km).
- **Llegada:** por el oeste-suroeste; la nave nunca pasa sobre la casa [D]. El centro puede errar hasta 30 m [D]: las patas quedan sobre la pista y a más de 15 m del pie del terraplén [C].
- **Camino:** 1.229 m desde casa hasta la nave, al norte de los paneles, rodeando el terraplén. Un banderín cada 100 m de recorrido, ninguno sobre la pista. Rover 7,4 min; a pie 25 min (3 km/h [S]).
- **El refugio** está a 1.100 m: fuera de la zona y antes de la colonia.

## Qué hace ella con las manos
1. Recoge 7 piedras sueltas en un cesto. Cada una sería un proyectil. (100 m de pista: no la barre toda.)
2. Endereza la baliza caída y enciende las filas. La energía sale de su elección, **baterías o lámparas**. Si la opción **elegida** dejara un medidor en cero, no gasta nada: se aplaza y se recarga (`final-familias.ts`).
3. Vuelve al refugio por el camino largo, con un adulto.
4. Desde el refugio **las balizas no se ven** (las tapa el terraplén): mira el **tablero**, con sus 8 luces iguales a las balizas. La palanca se habilita solo con las luces confirmadas; entonces autoriza. El periscopio es para ver la nave. (Solo se describe: la lógica no cambia.)
5. Ve la luz y el polvo. Luego se van llenando cinco puntos: el sonido, **si se oye** por el micrófono, llegaría a los 4,6 s.
6. Espera 5 minutos a que caigan las piedras. El polvo fino no baja en ese rato.
7. No va en el rover. El adulto trae **una persona por viaje** (2 asientos) desde el encuentro junto a la nave apagada.
8. Ella las recibe en la esclusa de casa: **se iguala la presión** y recién entonces se abre la puerta interior, con la exterior cerrada (nunca las dos a la vez). Adentro, sin casco.

No hay reloj ni maniobra de aterrizaje. **Viajes:** 4 personas [D] son 4 viajes, unos 99 min con 5 min por parada; en el juego se muestra uno. La **carga** va en viajes aparte, con remolque: la ficha da 1.000 kg de carga al rover [N]; cuánto trae la nave y cómo es el remolque, sin dato [S].

## La física
- **Cuenta aparte** (Runge-Kutta, en el `.py`) contra `fisica-marte.ts`: cinco casos, diferencia menor que 0,1 % (tope 2 %). Es el mismo modelo de arrastre: prueba la programación, no la realidad.
- **3 mm** sale a 78 m/s para caer a 700 m [C]. **1 cm y 7 cm** salen a 50 y 40 m/s: **supuesto [S]**.
- **Tope:** si las de 1 cm y 7 cm salieran a 78 m/s caerían a 1.298 y 1.588 m, **más allá del refugio**. Nuestra cuenta no demuestra que 1 km alcance; lo dicen las fuentes, y Metzger pide sumar margen.
- **Terraplén grande**, piedra de 1 cm a 100 m/s [S], con gravedad y aire: frena hasta 6,4° si sale a 30 m de él, 3,7° a 60 m y 3,0° a 90 m. Los tiros más altos pasan, salvo los casi verticales, que caen antes de llegar. Por eso manda la distancia.
- **Refugio:** con ángulos de caída de 1° a 90°, ninguna recta que baje desde la pista toca a la niña ni al adulto. Lo que puede llegar según la cuenta cae a entre 3° y 83°. Por el lado abierto solo entraría algo que volviera hacia la pista. No se calculó si los sacos o los espejos aguantan un golpe [S].
- **Periscopio:** la comprobación usa las mismas posiciones que la planta y el corte: el traje no toca el tubo, el ocular llega al visor y los dos espejos llevan el rayo hasta el ojo (calculado con vectores).
- **Tiempos:** los arcos dibujados tardan como mucho 23,2 s; un tiro casi vertical (89°), 31,4 s; a 200 m/s, 100 s. Se esperan 5 min.
- **Ver:** el terraplén grande tapa hasta 3,2 m de la nave (de 12 m); la curva de Marte, 18 cm.

## Comprobaciones y roturas
El programa comprueba: edificios y reactor a más de 1.000 m, borde entre 1.100 y 1.200 m, patas sobre la pista, camino y ancho del rover contra los dos obstáculos, banderines sobre el camino, inventario (lo dibujado en la planta = la tabla), separación de balizas, refugio, periscopio, palanca y tablero, física, tiempos, rótulos que no se pisan y tira sin palabras.

| Rotura en una copia | Qué lo vio |
|---|---|
| Techo corto | la cabeza queda expuesta |
| Error de llegada de 50 m | una pata sale de la pista |
| Rodeo más corto / rover junto al refugio | el rover toca el terraplén / el refugio |
| Banderines a 8 m del camino | banderín fuera del camino |
| Sin balizas, camino de un punto, 8 piedras contra 7, sin periscopio | inventario y camino |
| Refugio angosto; periscopio bajo | no entran dos trajes; no asoma |
| Terraplén de 50 m o de 1,5 m | no tapa todo; frena solo 1,4° |
| Pista a 900 m; refugio a 950 m | dentro de la zona |
| Gravedad de la Tierra; salir a los 30 s | no coincide con `fisica-marte.ts`; hay piedras en el aire |
| Un espejo al revés (arriba o abajo) | la luz no llega al ojo |
| Niña adelantada contra el tubo | el traje se mete en el tubo |
| Palanca lejos; balizas encimadas | no la alcanza; balizas a 0 m |
| Un rótulo corrido | un rótulo pisa otro |

## Lo que NO se probó
- Nada en 3D ni en el juego: ni tiempos de cuadro, ni triángulos, ni cómo se ve desde sus ojos.
- La tira no se mostró a un niño ni a otra persona.
- **Si el aterrizaje se oye a 1,1 km** [S]. Las fuentes dicen que el sonido se apaga pronto; no hallamos cuánto suena una nave.
- Velocidad de las piedras con pista endurecida, y si una pista así aguanta una nave de 40 t.
- El encuentro se dibujó para una nave en el centro; si baja corrida, el último tramo cambia.
- Altura de la nave y cómo bajan las personas y la carga (¿ascensor, grúa?) [S].
- El plano supone suelo llano. No se calculó cómo se construyen la pista y el terraplén.

## Decisiones para María Paula
1. **El sonido:** ¿queda «escucha, a ver si llega», o quitamos los puntos y queda solo la luz y el polvo?
2. **¿Un terraplén de 100 m** o solo la distancia, que es lo que más protege?
3. **¿Pista entera endurecida de 100 m,** o más chica si la nave apunta mejor?
4. **¿Cuántos llegan?** Pusimos 4.
5. **¿Refugio a 1.100 m o más lejos?** Con el margen que pide Metzger y el tope de nuestra cuenta, alejarlo alarga el viaje.
