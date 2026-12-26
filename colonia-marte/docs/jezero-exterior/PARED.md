# La pared sur de Jezero

Referencia: [escarpes del delta de Jezero, PIA24815](https://science.nasa.gov/photojournal/the-scarps-of-jezero-craters-delta/).

![Antes y ahora](pared-antes-y-ahora.jpg)

## Qué hace
- `pared.ts`: dos escarpes de roca con malla propia (un campo de alturas no puede tener voladizos). Capas duras que sobresalen sobre blandas
  hundidas y comidas. Cada límite sube y baja por su cuenta: las capas se hinchan, se adelgazan y a veces desaparecen. Juntas muy desiguales
  (tramos largos sin ninguna; unas cortan solo parte de la capa), rajaduras que cruzan varias capas, esquinas caídas y huecos. El escarpe de
  arriba y las capas altas son más calmos, para que de lejos no se apelmacen las líneas. La cresta tiene muescas.
- Bloques caídos al pie (7 formas cortadas por planos, hasta 1,5 m, recostados sobre la pendiente y enterrados alrededor de un tercio). La arena contra los grandes está
  en la misma rejilla del suelo (`arrimar`): no tiene borde y ella camina sobre lo que se ve.
- `terreno.ts`: bajo la roca, un talud de arena a unos 33° y el terreno de atrás, escondido dentro de la roca. `frente(x)` dice dónde empieza
  la roca y queda siempre más allá de donde ella puede caminar.
- Material `pared` en `acuarela.ts`: ocres, gris pardo, crema y rojizo (el violeta sale solo de la sombra); unas capas con láminas finas,
  otras macizas y otras de conglomerado con cantos; polvo en las repisas y sombra bajo los voladizos.
- Las rayas pintadas del suelo (`CAPAS`) ya no se dibujan sobre el talud. En pendientes, la grava se proyecta en un plano inclinado 35°
  (y de costado si es muy empinada) para que no se estire.
- Ella choca con los bloques grandes. La cámara e Iris no entran en la roca: cuando ella da la espalda a la pared, la cámara se acerca y
  mira hacia abajo.

## Sol y horizonte (medido sobre las alturas; Sol a 9,9°, rumbo 255°)
| Desde | Hacia el Sol, todo | Hacia el Sol, solo terreno cercano y pared | Hacia el sur |
|---|---|---|---|
| Llanura (0, 0) | 4,3° (borde del cráter) | 0,3° | 12,8° (antes 10,4°) |
| Pie de la pared (5,5; 36) | 5,7° (borde del cráter) | 0,8° | 28,2° (antes 23,7°) |
| Junto a la pared (5,5; 44) | 14,8° | 14,8° (antes 3,7°) | 47,8° (antes 32°) |

La pared corre de este a oeste y el Sol está al oeste-suroeste: **desde el centro del sitio no puede taparlo sin falsear el relieve**, y no se
falseó. Ahí el Sol se esconde antes que en la llanura por el borde lejano (5,7° contra 4,3°). Pegada a la pared, sí la tapa la roca.

## Costo
Vista `poner(5.5,36,Math.PI)`: de 1,66 millones de triángulos y 122 llamadas antes de la pared a 1,86 millones y 136 (con las sombras). Los milisegundos no se midieron.

## Cómo verlo
`/spikes/mundos/index.html?mundo=jezero`, caminar al sur. Video: [pared.mp4](pared.mp4). Vistas: `jezero.poner(5.5,40,Math.PI)` y, desde lejos, `jezero.poner(0,0,Math.PI)`.

## Frente a la foto
En PIA24815 el escarpe asoma en tramos cortos entre mucho escombro, con capas delgadas y desgarradas. Aquí la roca está continua y a la
vista en toda la pared, con capas más gruesas: es una decisión para que de cerca haya algo que mirar, y queda para que Paula la juzgue.

## Provisorio
- La cara mira al norte y está casi toda en sombra: de cerca el relieve se lee más por el color que por la luz.
- Los cantos del conglomerado son de color y relieve simulado, no sobresalen en la silueta.
- En algunos bloques y voladizos se notan las facetas triangulares.
- La pendiente del borde de la zona caminable cambia muy poco: las líneas diagonales de tinta en los taludes ya estaban y siguen.
