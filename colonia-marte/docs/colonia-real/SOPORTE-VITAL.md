# El soporte vital

Un cilindro de metal acostado, de 4,4 × 6 m, con cinco muebles de máquinas a cada lado (lugar 4 de [`COLONIA-REAL.md`](../COLONIA-REAL.md)). Todavía no está conectado a ningún capítulo.

Para verlo: `npm run dev` y abrir `/spikes/mundos/index.html?mundo=vital`. **E** o un toque usa lo que está a mano.

[Video con sonido de la manguera y la llave, 19 s](soporte-vital.mp4)

![Las manos y los lados](soporte-vital.jpg)

## Qué hace la niña
Las dos cosas que la ficha marca **A** en esta sala: conectar y abrir el procesador de agua, y leer el nivel de los tanques.

1. **La manguera.** Saca el enchufe de su gancho con las dos manos, lo mete en la boca del procesador y gira el acople. Otra vez lo suelta y lo devuelve al gancho.
2. **La llave de paso.** La gira con la derecha. El agua avanza por el tramo transparente. Con la manguera puesta sigue hasta el visor del procesador, con burbujas, y se enciende una luz verde. Sin manguera se para en la unión, que se cierra sola [D]. Al cerrar la llave, el agua se va.

El orden es libre: el agua solo corre con las dos cosas hechas. La ficha dice "los tubos"; ella conecta **una** manguera y el resto ya viene puesto [D].

## Las máquinas
| Lado izquierdo (agua) | Lado derecho (aire y luz) |
|---|---|
| Procesador de orina, con su nivel | Generador de oxígeno, con burbujas |
| Procesador de salmuera, con su bolsa | Limpieza de CO₂, con la ventana del filtro |
| Tanque de agua usada, bajo, ocre y con costillas | Filtro de carbón, horno chico y ventilador |
| Procesador de agua: tres filtros, reactor, sensores y boca | Tablero de energía |
| Tanque de agua limpia, alto, blanco y con franjas azules | Repuestos atados |

La ficha nombra seis equipos y dice que son diez tarimas. El filtro de carbón, el tablero y los repuestos los pusimos nosotros [D].

## Tubos y cables
Hay 23: 16 tubos y 7 cables. Cada uno sale de una máquina o de una pared y llega a otra. La prueba mide cada punta contra las piezas de su máquina, sin contar el mueble: 1,2 cm como máximo. También exige que ninguno se meta dentro de otro.

![Las conexiones de cerca](soporte-vital-conexiones.jpg)

**Se rehízo tras una revisión independiente.** La prueba vieja solo miraba que la punta cayera cerca del mueble, y dejaba pasar 24 puntas al aire o escondidas y 14 cruces. Con las posiciones viejas, la prueba nueva falla. Ahora cada mueble tiene su toma de luz en el techo y un collar donde lo cruza un tubo.

| Color | Qué lleva | De dónde a dónde |
|---|---|---|
| Amarillo | orina | sala común → procesador de orina |
| Marrón | salmuera | procesador de orina → procesador de salmuera |
| Verde oliva | agua usada | orina, salmuera y sala → tanque usado → llave → manguera → procesador de agua |
| Azul | agua limpia | procesador → tanque limpio → sala, refugio y generador de oxígeno |
| Verde | oxígeno | generador → salida en el techo |
| Rosado | hidrógeno | generador → afuera |
| Gris | CO₂ | limpieza → afuera |
| Celeste, grueso | aire | limpieza → filtro de carbón → salida en el techo |
| Negro | electricidad | entrada → tablero → cada máquina |

Las etiquetas son dibujos, sin palabras. Los colores son nuestros [D]: no son los de NASA.

## De dónde salen los números y las máquinas
- **4,4 m de diámetro** y **tarimas de 1,83 × 0,77 m**: [F1] de la ficha. **6 m de largo** [D].
- Eje a 0,55 m del piso: techo a 2,75 m y piso de 4,26 m de ancho [C]. Las tapas curvas de las puntas y el frente de los muebles a 1,30 m del medio son [D]. La espalda de cada mueble sigue la curva de la pared.
- **Agua:** la orina se destila al vacío, la salmuera se seca con aire tibio, y el procesador usa filtros, un reactor y sensores. [NASA, 2023](https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station) ([F8]).
- **Generador de oxígeno** (la ficha lo tenía en **[S]**): una pila de celdas parte el agua con electricidad, el oxígeno va a la cabina y el hidrógeno se tira al espacio o se usa para recuperar agua. [NASA, hoja del sistema de soporte vital](https://www.nasa.gov/wp-content/uploads/2020/10/g-281237_eclss_0.pdf). Aquí lo tiramos afuera [D]. El visor con burbujas es [D].
- **Limpieza de aire:** la misma hoja nombra tamices que atrapan el CO₂ y un lecho de carbón con un oxidante. La forma de cada equipo es [D].

## Contra una foto real
| Foto | Parecido | Diferencia |
|---|---|---|
| [Cambio del destilador de orina en la estación](https://www.nasa.gov/wp-content/uploads/2020/10/g-281237_eclss_0.pdf) (página 1) | tapa redonda de metal con muchas uniones alrededor | el real se saca entero con las manos; el nuestro está fijo |
| [Mueble de recuperación de agua](https://images.nasa.gov/details/iss067e099373) | piezas que se sacan para arreglarlas | no la comparamos a la vista |
| [Mueble del generador de oxígeno](https://images.nasa.gov/details/iss026e025142) | un mueble para el generador | no la comparamos a la vista |

La estación flota: sus muebles son rectos y están llenos de cables. Los nuestros son un concepto para Marte y el juego debe decirlo.

## Los datos del juego
La escena tiene un tipo `Vista` con los mismos nombres que `vistaVital` de `src/game/soporte-vital.ts` (rama de Santiago, sin unir). Cuando se una: `vital.mostrar(vistaVital(estado))`.

- **Hoy son valores de muestra**, no de la partida: limpia 0,72, usada 0,55, orina 0,40, salmuera 0,35, filtro 0,45, burbujas 0,7.
- Sin el juego, mientras el agua corre baja el tanque usado y sube el limpio, muy despacio [D].
- La escena avisa `toma`, `conecta`, `desconecta`, `abre` y `cierra`. Falta que el juego llame `conectarTubos` y `abrirLlave` con esos avisos.
- Si `mostrar` llega con `tubosConAgua`, la manguera y la llave aparecen puestas. Con `false` no las desarma.

## Medidas
- **Manos:** 10 usos de cada cosa desde sitios al azar. Con la llave, a 0,4 cm o menos. Con la manguera, mediana 0,1 cm y peor 1,9 cm.
- **Saltos:** `node tests/visual/saltos-mano.mjs <puerto> vital tubo,llave` da 0 saltos; el peor es 6,9 cm por cuadro. Caminando sin usar nada llegamos a ver 9,5 cm: es el paso de la niña (`personas/`, no se tocó), y el refugio da 9,4 cm igual.
- **Codos:** doblados entre 59° y 142°.
- **Atascos:** 0 en 20 usos y en 55 usos soltados a la mitad. Manguera: mediana 8 s; llave: 9 s, contando la caminata.
- **Caminando 30 s:** no entra en los muebles.
- **Lo que ella usa:** entre 0,5 y 0,8 m del piso. Las mirillas van de 0,34 a 1,52 m.
- **Lo fijo:** 93 mil triángulos.
- `npx vitest run tests/unit/vital.test.ts`: 12 de 12. En la suite completa fallan 3 de `audio-carpetas`, que ya fallaban en Windows.

- **Fluidez** (gráfica integrada AMD, 1280 × 720, dos rondas, con un juego abierto a la vez): de 19,2 a 21,0 ms en cinco lugares. El máximo es 26,3 ms.

**Sin probar:** celular, iPad, la laptop de Jose, con un niño de verdad, y la pantalla vertical.

## Provisorio
- Los números de los niveles son de muestra.
- El visor reproduce los pasos, el agarre de la manguera, el acople y la llave tras una tecla o un toque. Usa grabaciones existentes. Falta conectarlo al mezclador del juego.
- **Escotillas:** no tienen ventana, señal de trabada ni válvula para igualar la presión, y `ESTANDARES.md` las pide. Van iguales a la entrada (#497), que María Paula quiere rediseñar.
- La foto de las manos y el video son anteriores al cambio de los tubos.
- La luz no está medida en lux. Falta algo que se vea usado o a medio arreglar.
- La bolsa de salmuera y el filtro de aire se ven, pero no se cambian (**B** y **C** en la ficha).
- El procesador de orina no se mueve. El ventilador tampoco gira.
- Los tableros y los cajones no se abren.
- La ficha pone el paso al refugio por un costado; los costados están llenos de muebles, así que las dos escotillas están en las puntas [D]. Están cerradas.
