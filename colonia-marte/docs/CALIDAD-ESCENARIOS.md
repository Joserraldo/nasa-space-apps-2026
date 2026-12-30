# Calidad de los escenarios

Pedido de María Paula (25 dic 2026): el juego tiene que sentirse **inmersivo y realista**. "Realista" quiere decir que las formas, los materiales, las sombras y la física salen de Marte y de máquinas de verdad. La acuarela va encima: nunca reemplaza el detalle.

Esta guía vale para todos los escenarios. La vara son la nave y el hangar.

![Suelo de Jezero, antes y ahora](calidad/suelo-antes-y-ahora.jpg)

## 1. Antes de modelar: una foto real
- Cada objeto parte de una foto o un modelo real. El enlace va en el PR.
- Se mira de cerca y se anota **de qué está hecho, cómo se une, qué se mueve y dónde se ensucia**.
- Las medidas son las reales, en metros. La niña mide 1,3 m: sirve para comprobar la escala.

| Para | Referencia |
|---|---|
| Suelo, grava, losas y rover | [Selfie del Perseverance en Jezero, PIA24542](https://science.nasa.gov/photojournal/perseverances-selfie-with-ingenuity/) |
| Capas y bloques de la pared | [Escarpes del delta de Jezero, PIA24815](https://science.nasa.gov/photojournal/the-scarps-of-jezero-craters-delta/) |
| Perseverance | [Modelo 3D de NASA](https://science.nasa.gov/resource/mars-perseverance-rover-3d-model/) y [sus partes y medidas](https://science.nasa.gov/mission/mars-2020-perseverance/rover-components/) |
| Otras máquinas y hábitats | [Buscador de fotos de NASA](https://images.nasa.gov/) |

## 2. Materiales
- Nada de un color liso. Cada material tiene al menos: variación de tono, bordes gastados, polvo en lo que mira hacia arriba y sombra en los rincones.
- Poco polvo en los rincones chicos: si se exagera, el metal parece oxidado.
- Las piezas se ven unidas: tornillos, bisagras, soldaduras, costuras, cables que salen de un lado y llegan a otro.
- **No se pintan manchas ni ondas oscuras en el suelo.** Parecen sombras de algo que no está y rompen la ilusión. Lo oscuro es sombra o es otra piedra.

## 3. Sombras y contacto
Cuatro cosas que tienen que cumplirse siempre:

| Qué | Cómo se comprueba |
|---|---|
| La sombra tiene la forma completa del objeto | Con la niña parada de costado se distinguen pelo, brazos y mochila |
| Nítida donde toca y suave lejos | En los pies el borde es fino; en la cabeza, ancho |
| Todo pesa | El suelo se oscurece donde algo se apoya, y la arena se junta contra la base |
| La niña también recibe sombra | Al entrar en la sombra de una roca o de un rover, se oscurece |

Con el Sol a 10° una sombra mide casi seis veces el alto del objeto. Un solo mapa para todo Jezero da escalones de 6 cm. Por eso hay dos: uno fino que sigue a la niña y otro quieto para lo lejano (`sombra.ts`).

## 4. Piedras
- Siete formas o más, hechas con planos rotos y bordes gastados. Nada de esferas con facetas grandes.
- Tamaños mezclados: muchas chicas y pocas grandes, agrupadas, no repartidas por igual.
- Entre un cuarto y la mitad enterradas, con arena contra la base.
- Tres o más tonos, con polvo claro arriba.

## 5. Máquinas con física
- Las ruedas giran lo que avanzan: ángulo = distancia / radio. Si no, patinan.
- Todas las ruedas tocan el suelo, también sobre piedras. La suspensión se inclina; el cuerpo toma el promedio.
- Pesa: tarda en arrancar y en frenar, y sube más despacio. El mástil se mueve un poco después que el cuerpo.
- Deja huellas con la forma de sus tacos, también si está quieta: las huellas cuentan por dónde llegó.
- La arena se apila a unos 33°. Más empinada, se cae.
- Todo cae a 3,71 m/s².

## 6. Vida
Siempre hay algo que se mueve sin que el niño haga nada: polvo bajo con el viento, un remolino lejano, un cable, una luz. Y cada lugar tiene algo para tocar, descubrir o hacer.

## 7. Fluidez
- Se mide en una PC con gráfica integrada, a 1280 × 720, en tres puntos, **antes y después** del cambio, alternando las dos versiones y con la PC libre: una sola medida engaña. El costo extra se declara. En la laptop de José, el piso son 38 cuadros por segundo.
- Lo que se repite se calcula una vez y se guarda en una textura.
- Lo que está quieto dibuja su sombra una sola vez.
- El detalle fino se apaga con la distancia.
- Un modelo para teléfono no pasa de 3 MB por texturas ni de unos 100 mil triángulos.

## 8. Cómo se entrega
1. Primero **una sola pieza** terminada, no el lugar completo.
2. Capturas a 1 y 2 m, desde la cámara del juego, no solo de lejos.
3. La foto real al lado de la captura.
4. Un video caminando alrededor, y la pieza moviéndose si se mueve.
5. Milisegundos por cuadro, antes y después.
6. Una lista honesta de lo provisorio.
7. Se espera el visto bueno de Paula antes de hacer la siguiente.

## 9. Lo que ya está hecho para Jezero
En `src/scenes/jezero/`, en la rama `feat/jezero-suelo-y-sombras`:

| Archivo | Qué hace |
|---|---|
| `grava.ts` | Arena, grava en tres tamaños, ondas finas y polvo. La grava se calcula una vez |
| `sombra.ts` | Los dos mapas de sombra y el borde que se abre con la distancia |
| `huellas.ts` | Marcas que quedan en la arena: `bota(x, z, rumbo)` y `rueda(x, z, rumbo)` |
| `ilustracion.ts` | `rincon`: sombra de contacto en los rincones y bajo los pies. Apagada en los lugares que ya la tienen pintada |

Costo medido en Intel integrada a 1280 × 720, alternando las dos versiones, en llanura, inicio y pared: antes 9,4 / 6,6 / 6,2 ms por cuadro; ahora 10,1 / 8,6 / 9,1. Son de 1 a 3 ms más. Falta medirlo en la laptop de José.

**Falta:** las huellas cubren 26 m alrededor de la llanura y no llegan al rover ni a la pared; no se probó en teléfono.
