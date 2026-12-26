# La pared sur de Jezero

Referencia: [escarpes del delta de Jezero, PIA24815](https://science.nasa.gov/photojournal/the-scarps-of-jezero-craters-delta/).

![Antes y ahora](pared-antes-y-ahora.jpg)

## Qué hace
- `pared.ts`: dos escarpes de roca con malla propia (un campo de alturas no puede tener voladizos). Capas duras que sobresalen sobre blandas
  hundidas, de grosor muy distinto, dos inclinadas; bloques con juntas, grandes rajaduras que cruzan capas y huecos donde cayó un pedazo.
- Bloques caídos al pie (7 formas cortadas por planos, hasta 1,5 m, enterrados alrededor de un tercio) con arena contra los grandes.
- `terreno.ts`: bajo la roca, un talud de arena a unos 33° y el terreno de atrás, escondido dentro de la roca. `frente(x)` dice dónde empieza
  la roca y queda siempre más allá de donde ella puede caminar.
- Material `pared` en `acuarela.ts`: tono por capa, láminas finas, grano, polvo en las repisas y sombra bajo los voladizos.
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
Vista `poner(5.5,36,Math.PI)`: de 1,66 a 1,88 millones de triángulos y de 122 a 137 llamadas (con las sombras). La malla nueva tiene unos
128 mil triángulos. Los milisegundos no se midieron.

## Cómo verlo
`/spikes/mundos/index.html?mundo=jezero`, caminar al sur. Vistas: `jezero.poner(5.5,40,Math.PI)` y, desde lejos, `jezero.poner(0,0,Math.PI)`.

## Provisorio
- La cara mira al norte y está casi toda en sombra: de cerca el relieve se lee más por el color que por la luz.
- Las juntas todavía se ven algo regulares en las capas gruesas y las capas inclinadas se notan poco.
- El grano de la roca a menos de 1,5 m es ruido, sin piedritas ni conglomerado como en la foto.
- La pendiente del borde de la zona caminable cambia muy poco: las líneas diagonales de tinta en los taludes ya estaban y siguen.
