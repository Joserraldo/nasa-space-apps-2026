# Lo que se mueve en Jezero

Aunque la niña esté quieta, hay viento: un remolino de polvo a lo lejos y polvo bajo que corre pegado al suelo.

![Antes y ahora](vida-antes-y-ahora.jpg)

| Archivo | Qué hace |
|---|---|
| `src/scenes/jezero/viento.ts` | El viento compartido (`VIENTO`, `velocidad`, `corrido`, `rafaga`) y el polvo bajo: 80 velos y 3000 granos en 100 chorros |
| `src/scenes/jezero/remolino.ts` | El remolino: cuándo sale (`remolinoEn`) y cómo se dibuja |

## Qué hace
- **Viento:** una sola dirección, del oeste-noroeste, cruzada a las ondas de arena de `grava.ts`. Las ráfagas salen del tiempo, sin azar.
- **Polvo bajo:** arena que corre en las ráfagas y casi desaparece en la calma. Velos largos a ras de suelo (3 a 6 cm, apenas por encima de las losas) y granos finos agrupados que saltan hasta 16 cm. En sombra se oscurecen: cada vértice consulta una vez los mapas de `sombra.ts`.
- **Sin nieve:** los granos que vendrían de frente hacia la cámara no se dibujan; ahí solo quedan los velos.
- **Remolino:** el primero nace a los 4 s. Cada uno dura 72 s y hay 33 s sin ninguno. Está entre unos 130 y 320 m, mide de 46 a 66 m, avanza a 1,7 m/s y se deshace en jirones.
- **Movimiento reducido:** no se crea ni el remolino ni el polvo.

## Decisiones
- Todo se dibuja después de la tinta (capa 0), sin escribir profundidad: no queda contorneado.
- El polvo es más claro que el suelo, para que no parezca mancha ni sombra.
- El remolino es una cinta que mira a la cámara, sombreada como un tubo que gira: sin cono ni bordes duros.
- Los remolinos reales llegan a cientos de metros; aquí son más bajos para que entren en la vista. La frecuencia también está acelerada: en Jezero pasan unos cuatro al día cerca del rover ([Newman y otros, 2022](https://pubmed.ncbi.nlm.nih.gov/35613267/)).

## Medidas
- 3 llamadas de dibujo y 20.212 triángulos más (vista de inicio, primer cuadro: 2.779.592 y 234 antes; 2.799.804 y 237 ahora), y una o dos lecturas del mapa de sombra por vértice del polvo.
- Los milisegundos por cuadro **no se midieron**.

## Cómo verlo
`/spikes/mundos/index.html?mundo=jezero` y esperar unos segundos mirando al oeste. Video: [vida.mp4](vida.mp4). Una ráfaga en la llanura, cada 0,3 s: [vida-tira.jpg](vida-tira.jpg).

Capturas: [remolino](vida-remolino.jpg), [llanura](vida-llanura.jpg), [rover](vida-rover.jpg), [una ráfaga a 1 m del suelo](vida-rafaga.jpg).

## Provisorio
- La sombra del polvo es de una muestra por vértice: el borde es más blando que el del suelo.
- Los velos pasan a través de las piedras grandes solo por profundidad; el viento no las rodea.
- El remolino no tiene sombra en el suelo ni se ve desde todos los rumbos: sale siempre hacia el oeste.
- Falta probarlo en la laptop de José y en teléfono.
