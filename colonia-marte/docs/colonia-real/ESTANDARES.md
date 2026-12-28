# Estándares para construir la colonia

Para José, Daniel y sus agentes. Pedido de María Paula, 27 dic 2026: «que ellos trabajen las físicas el escenario la arquitectura... que sea algo muy aterrizado y de acuerdo con documentos científicos [...] No vamos a aceptar algo que no tenga los estándares de calidad».

Se lee junto con [`COLONIA-REAL.md`](../COLONIA-REAL.md), que tiene el plano y qué lleva cada sala. Este documento dice **cómo se trabaja, con qué medidas y cómo se prueba**.

Cada dato lleva su origen: **[N]** NASA, con código o página · **[C]** cálculo nuestro · **[D]** decisión de diseño, se puede discutir · **[S]** sin fuente todavía: se busca antes de construir.

---

## 1. Los principios

1. **Todo tiene un porqué que se entiende mirando.** Si hace falta un cartel para explicar un objeto, el objeto está mal pensado o no va.
2. **Se parte de fotos reales**, no de la imaginación ni de ciencia ficción genérica. Nada de pasillos con luces azules.
3. **Nada de adorno.** Cada tubo sale de una máquina y llega a otra. Cada cable va de un enchufe a otro.
4. **La física es de Marte.** Se cae, se cuelga y se levanta polvo como allá, con números.
5. **Se juega con el cuerpo.** Ella camina, carga, gira, conecta. No hay tarjetas para elegir.
6. **Las personas viven ahí.** Una sala terminada tiene señales de uso: algo a medio arreglar, una taza, ropa secándose. Con sentido, no desparramado.
7. **Una sola pieza por vez, y su visto bueno.** Nadie sigue con la segunda sala si María Paula no aprobó la primera.
8. **Lo que no se probó se dice.** «No lo medí» es una respuesta correcta. «Funciona» sin una prueba, no.

### Lo que ya se rechazó, para no repetirlo
| Qué | Sus palabras |
|---|---|
| Casa por dentro (#506) | «No me gusta esa habitacion debemos diseñar algo mejor» |
| Entrada con trajes | «No me gusta oara nada ese diseño wtf esta terrible» |
| Sala con objetos encimados | «hay cables que ni siquiera están bien conectados», «elementos que se solapan» |
| Diseños que ilustran cada idea con un objeto | «No se entiende muy bien ese diseño [...] es muy literal» |
| Personajes viejos y trajes oscuros ajustados | «Esto es lo que no debes hacer, me gusta que te guíes de refeeencias reales y que todo tenga un sentido» |

---

## 2. Medidas que se cumplen

### Espacio
| Regla | Valor | Origen |
|---|---|---|
| Volumen libre mínimo por persona, sin contar equipos | 25 m³. Para seis personas, 150 m³ | [N1] |
| Cuarto privado de cada uno | 5,4 m³ | [N1] |
| Cuartos agrupados, lejos del ruido | sí | [N1] |
| Mesa donde entren todos a la vez, y que se pueda guardar | sí | [N1] |
| Ventana en la zona común y otra donde se hace ejercicio | sí | [N1] |
| Planta creciendo en la zona común | sí | [N1] |
| Trabajo separado de la comida | sí | [N1] |
| Baños: al menos dos, lejos de cuartos y cocina | sí | [N1] |
| Carga guardada contra las paredes, para frenar radiación | sí | [N1] |

Ese volumen se pensó **sin peso**, usando también las paredes y el techo, y **sin contar la esclusa ni un refugio** [N1]. En Marte hay piso: nos va a hacer falta más [C].

**Comparación real:** el hábitat CHAPEA, para cuatro personas, mide 1.700 pies cuadrados (158 m²): cuartos privados, cocina, zonas médica, de descanso, de ejercicio, de trabajo y de cultivo, un taller y dos baños [N4].

### Puertas y esclusas
| Regla | Origen |
|---|---|
| Se abren y cierran **desde los dos lados**, sin herramientas, por una sola persona | [N2] V2 8022 |
| En no más de **60 segundos** | [N2] V2 8024 |
| **Dos movimientos distintos** para destrabar | [N2] V2 8023 |
| Se iguala la presión **a mano**, desde los dos lados | [N2] V2 8028 |
| Tienen **ventana**, para ver del otro lado sin cámaras | [N2] V2 8029 |
| Se ve si está cerrada y trabada, de los dos lados | [N2] V2 8031 |
| Abiertas, no estorban el paso, y **ningún cable las cruza** | [N2] V2 8030 y 8101 |
| Pasa una persona con traje presurizado, y alguien que ayuda a otra | [N2] V2 8027 y 8020 |

### Aire, luz, ruido y seguridad
| Regla | Valor | Origen |
|---|---|---|
| Presión | más de 34,5 y hasta 103 kPa | [N2] V2 6006 |
| CO₂ | hasta 3 mmHg, promedio de una hora | [N2] V2 6004 |
| Temperatura y humedad, como guía | entre 18 °C con 75 % y 27 °C con 25 % | [N2] V2 6012, figura 6.2-2 |
| Polvo de Marte menor a 10 micras en el aire | 0,1 mg/m³ | [N2] V2 6253 |
| Luz general | 350 lux en horizontal, 200 en vertical | [N2] tabla 8.7-1 |
| Luz para reparar o curar | 750 lux | [N2] tabla 8.7-1 |
| Pasillos y depósito | 108 lux | [N2] tabla 8.7-1 |
| Para dormir | 0,02 lux o menos | [N2] tabla 8.7-1 |
| Ruido | curva NC-50; para dormir, NC-40 | [N2] V2 6078 y 6079 |
| Esquinas y bordes expuestos, en piezas de más de 6,5 mm | radio de 13 mm y 3 mm | [N2] tabla 9.3-1 |
| Camas | horizontales, porque hay peso | [N2] V2 7073 |

### Radiación
Para una estadía larga en Marte, NASA toma como supuesto **20 g/cm²** de protección [N3, sección 3.2]. Con agua son **20 cm** [C]. Con tierra suelta, si pesara 1,5 g/cm³ (**[S]: confirmar la densidad**), unos 13 cm. Es un piso para el cálculo, no una garantía: el mismo documento avisa que los materiales pesados generan radiación secundaria. Contra los rayos cósmicos hay estudios que piden varios metros **[S]: buscar y citar antes de fijar el espesor de los muros.**

### Agua y oxígeno por persona y por día
Base que recién empieza: 2,5 kg para tomar y preparar comida. Base madura: 6,62 kg de higiene, 9,12 kg en total [N3, tabla 4-20]. Oxígeno que respira: 0,90 kg; CO₂ que suelta: 1,08 kg [N3, sección 3.3]. Santiago ya lo calcula en `src/game/soporte-vital.ts`: **usen sus valores, no otros.**

### Física
| Regla | Valor |
|---|---|
| Gravedad | 3,71 m/s² |
| Caer desde 1 m | 0,73 s; en la Tierra, 0,45 [C] |
| Un péndulo o un cable que cuelga va | 1,63 veces más lento que en la Tierra [C] |
| Lo que se tira a la misma velocidad llega | 2,6 veces más lejos [C] |
| Arena que levanta una rueda o un pie | sale en arco y cae: el aire es muy fino para sostenerla. El polvo fino sí queda flotando |

---

## 3. Referencias, por lugar

El exterior al que apuntamos, hecho por nosotros y todavía sin unir: [llegando](exterior-1-llegando.jpg), [desde arriba](exterior-2-desde-arriba.jpg), [refugio](exterior-3-refugio.jpg).

Las fotos se buscan por su código en `https://images.nasa.gov/details/<código>`. Son de uso público. **Se mira la foto antes de modelar, y se pone al lado del resultado.**

| Lugar | Qué mirar | Foto o enlace |
|---|---|---|
| Vida diaria | Cómo se visten, dónde se sientan, qué queda en el piso cuando arreglan algo | `jsc2026e403173`, `jsc2026e403168` |
| Pared impresa y puerta con ventana | Puerta blanca de presión, tela clara arriba, luz de trabajo | `jsc2026e403153` |
| Cultivo | Estantes con luz, plantas que se salen de la bandeja | `jsc2026e403169`, `jsc2026e409150`, `jsc2026e409148` |
| Trabajo y ciencia | Caja de guantes, cajas de repuestos | `jsc2026e403162` |
| Salir al exterior | Panel, máquina y persona a escala | `jsc2026e403180`, `jsc2026e403159` |
| Hábitat de tela | Cómo se ve por dentro algo inflado | `201102040003HQ`, `iss048e069952` |
| Equipos en la pared | Estantes llenos, asas, cables con etiqueta | `iss058e011974` |
| Distribución | La página oficial de CHAPEA | [N4] |

Las obras de estudios de arquitectura (AENARA, MARSHA) se miran para aprender, **no se copian**: tienen dueño.

---

## 4. Cómo se trabaja una sala o un sistema

Cada paso se entrega y se aprueba antes del siguiente. Así nadie pierde un día en algo que no va.

1. **El problema.** Tres líneas: qué hace la niña ahí y qué aprende.
2. **Las fuentes.** Fotos y documentos, con lo que se tomó de cada uno.
3. **La planta y un corte**, con medidas y la niña (1,30 m) y un adulto (1,70 m) dibujados. **Acá se espera el visto bueno.**
4. **Volúmenes grises**, sin color. Se camina por adentro. **Acá se espera el visto bueno.**
5. **Detalle, materiales y luz.**
6. **Física y uso.**
7. **Pruebas**, las de la sección 5.

---

## 5. Cómo se prueba

Una sola clase de prueba no alcanza: las pruebas de código no ven que una silla atraviesa la mesa, y una foto no ve un tirón de un cuadro. **Van las seis capas.**

### Capa 1. Contra la teoría
La física se compara con una fórmula **escrita aparte**, no con el mismo código. Si la caída desde 1 m no da 0,73 s con menos de 2 % de error, está mal.

### Capa 2. Muchos casos, no uno
- Doscientas semillas distintas, con posiciones y velocidades al azar.
- **Lo mismo a 30, 60 y 144 cuadros por segundo**, con menos de 2 % de diferencia.
- Un cuadro larguísimo, de medio segundo: nada explota ni atraviesa el piso.
- Lo que entra es igual a lo que sale más lo que queda: masa, energía, agua.

### Capa 3. Romperlo a propósito
Cambia un número en el código y corre las pruebas. **Si siguen pasando, no están probando nada.** Hazlo al menos con tres cosas y anótalo.

### Capa 4. En el lugar, con números
```
node tests/visual/revisar-mundo.mjs 5190 <mundo> 30 2 <carpeta>
node tests/visual/saltos-mano.mjs 5190 <mundo> <uso>
blender -b sala.blend -P herramientas/blender/revisar_escena.py
```
El primero camina solo y mide cámara, cuerpo, manos, errores y tiempo, en computadora y en teléfono. El mundo tiene que aceptar `?paso`, como `afuera`, `entrada`, `casa`, `refugio` y `vital`. El último dice qué se encima, qué flota y qué cable quedó suelto.

| Qué | Tope |
|---|---|
| Mano, de un cuadro a otro | 8 cm |
| Cámara | 25 cm y 9 grados |
| Tiempo por cuadro, el 5 % peor | 26,3 ms en una gráfica integrada |
| Objetos encimados | 4 mm |
| Objetos que flotan | 6 mm |
| Punta de cable sin enchufe | 1 cm |
| Errores en la consola | 0 |
| Entrar y salir 20 veces | la memoria no crece |

### Capa 5. Mirarlo de verdad
- Seis fotos: los cuatro lados, desde arriba y **desde los ojos de la niña**, a 1,20 m.
- Tres de cerca, a medio metro, donde algo toca otra cosa.
- Un video de 20 segundos usándolo.
- **La foto real al lado.** Si no se parecen en nada, algo falló.

### Capa 6. Otro par de ojos
Un agente **que no lo escribió** recibe solo este documento y el resultado, con un encargo: encontrar qué está mal. Lo que encuentre se arregla o se declara. El que construye no se aprueba a sí mismo.

### Lo que lleva cada PR
```
## Qué hace, en dos líneas
## De dónde sale       (foto o documento, y qué se tomó de cada uno)
## Qué medí            (comando, resultado y tope)
## Qué rompí a propósito y qué prueba lo encontró
## Qué encontró el otro agente
## Qué NO probé
Fotos, video y la foto real al lado
```
Un PR por pieza. Sin alguno de estos puntos, vuelve.

---

## 6. Antes de unir

`feat/c2-primera-casa` se publica sola en el sitio. **Todo lo que se ve necesita el visto bueno de María Paula antes de unirse.** Lo que no se ve (cálculos, pruebas, documentos) se une con los controles en verde.

---

## Fuentes

- **[N1]** NASA, *Minimum Acceptable Net Habitable Volume for Long-Duration Exploration Missions*, 2014. https://ntrs.nasa.gov/citations/20140016951. Leído el texto; los dibujos no.
- **[N2]** NASA-STD-3001, volumen 2, revisión F. https://standards.nasa.gov/system/files/tmp/NASA-STD-3001%20Vol%202%20Rev%20F.pdf. Leídas las secciones citadas.
- **[N3]** NASA/TP-2015-218570/REV2, *Life Support Baseline Values and Assumptions Document*, 2022. https://ntrs.nasa.gov/citations/20210024855. Leídas las tablas citadas.
- **[N4]** NASA, *About CHAPEA*. https://www.nasa.gov/humans-in-space/chapea/about-chapea/

_Escrito por Claude para María Paula. Los principios y los rechazos salen de sus palabras. Los topes de la capa 4 y la división en pasos son propuesta de Claude._
