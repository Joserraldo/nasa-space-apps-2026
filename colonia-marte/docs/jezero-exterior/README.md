# Exterior de Jezero: gris y luz

Estado: pasos 1 a 3 de `GUIA-ESCENARIOS.md` (fotos, volúmenes en gris, luz). Sin materiales finales, sin horneado y sin misiones. Pedido en el issue #471.

**Verlo:** `npm run dev` y abrir `/spikes/mundos/index.html?mundo=jezero`. Se camina con WASD, flechas o arrastrando.

| Archivo | Qué muestra |
|---|---|
| `inicio.jpg` | Los tres sitios desde el punto de partida |
| `llanura-desde-inicio.jpg`, `rover-desde-llanura.jpg`, `pared-desde-llanura.jpg` | Llegada a cada sitio |
| `estrecho-1.jpg` a `estrecho-3.jpg` | Teléfono en vertical: la vista pasa una vez por los sitios |
| `caminata.mp4` | Del inicio a la llanura y al rover, en tiempo real |

## Estilo, sol y cielo (24 dic 2026)
Primera entrega con acabado: `estilo-inicio.jpg` y `estilo.mp4` (13 s). Las demás capturas y `caminata.mp4` son de la etapa gris.
- **Acuarela:** la misma aguada, papel y tinta del hangar y la nave (`llegada/ilustracion.ts`), con los valores del issue #471. Va en cada superficie (`Tinta`) y no como pasada encima (`TintaSobre`): así el cielo no recibe manchas y la niña se dibuja después, limpia.
- **Sol:** 0,35° de ancho, a unos 10° de altura, con el azul solo a su alrededor. Se movió al oeste-suroeste para que se vea desde el inicio.
- **Tamaño del sol y color del cielo:** [NASA, tamaño](https://science.nasa.gov/photojournal/a-moment-frozen-in-time/) y [NASA, atardecer](https://science.nasa.gov/photojournal/mastcam-zs-first-martian-sunset/).
- El video se arma cuadro a cuadro: muestra el movimiento, no la fluidez.

## Paisaje (25 dic 2026)
Capturas `paisaje-inicio.jpg`, `paisaje-pared.jpg`, `paisaje-llanura.jpg` y `paisaje.mp4` (13 s).
- **Pared:** capas de grosor desigual que siguen la altura, con polvo en las repisas.
- **Borde del cráter:** crestas y quebradas **nuestras** sobre el relieve de NASA, que tiene un punto cada 289 m y no las muestra. Cambian la altura menos del 2 % de la distancia.
- **Suelo:** ondas de viento y polvo en lo hondo. Las ondas son dibujo, no relieve: no cambian la pendiente de cada sitio.
- **Losas** (`losas.ts`): un solo lecho partido en trozos desiguales, con arena en las grietas. Sobresalen unos 3 cm como mucho y algunas tienen un lado ya enterrado.
- **Arena al pisar** (`arena.ts`): cada grano hace un arco con 3,71 m/s² hasta tocar el suelo o la losa que tenga debajo, y ahí se queda. Sale del pie que acaba de apoyar. Se apaga con «reducir movimiento».
- **Fluidez:** 38 a 44 cuadros por segundo a 1280 × 720 en la AMD 610M, contra 38 a 41 antes del cambio, medido igual en cuatro puntos.
- **Falta:** ponerlo dentro del capítulo 2.

## Perseverance (26 dic 2026)
Modelo de NASA con sus seis ruedas apoyadas, huellas y cabeza que mira: [ROVER.md](ROVER.md).

## Escala
- Las distancias reales se dividen entre **530** y se conserva la orientación: rover 18,0 km → 34 m; pared sur 19,3 km → 36 m.
- El suelo de cada sitio conserva la pendiente de `data/terrain/jezero.json`: 1°, 2,5° y 6,1°. Sirve para la misión de la bolita.
- El borde lejano sale del relieve de NASA, visto desde la llanura, con el ángulo **exagerado 2,5 veces** (en realidad mide 1° a 2°).
- El suelo cercano, las rocas y las capas de la pared son nuestros, no datos.
- La pared sube 14 m. Desde el inicio se ve de unos 13°, como la real desde su pie.

| Tramo | Segundos caminando |
|---|---|
| Inicio a llanura (borde del claro) | 27 |
| Llanura a rover | 36 |
| Llanura a pared | 39 |
| Rover a pared | 62 |
| Inicio a rover / inicio a pared | 60 / 64 |

## Cinco cosas que no pueden faltar, y su foto
Las fotos no se copian al repositorio; se miran en su página. Crédito: NASA/JPL-Caltech/ASU/MSSS, salvo que la página diga otra cosa.

| Cosa | Referencia |
|---|---|
| Losas claras en el suelo | [Panorama del delta de Jezero](https://science.nasa.gov/photojournal/detailed-panorama-of-mars-jezero-crater-delta/) |
| Piedras redondeadas de muchos tamaños | [Campo de rocas de Jezero](https://science.nasa.gov/photojournal/perseverance-views-jezero-boulder-field/) |
| Ladera con capas duras | [Escarpes del delta](https://science.nasa.gov/photojournal/the-scarps-of-jezero-craters-delta/) |
| Borde del cráter en el horizonte, mirando al sur | [PIA26373](https://science.nasa.gov/photojournal/perseverance-rovers-view-up-crater/) |
| Perseverance (unos 3 × 2,7 × 2,2 m) | [Partes del rover](https://science.nasa.gov/mission/mars-2020-perseverance/rover-components/) |

Luz: [primer atardecer de Mastcam-Z](https://science.nasa.gov/photojournal/mastcam-zs-first-martian-sunset/). 

## Pendiente
- **Casco:** la niña lleva traje, pero no casco. Afuera lo necesita.
- **Salto apagado:** `personas/andar.ts` supone suelo a altura 0 al saltar (`setY(0)` al caer). En terreno con relieve, los pies irían a otra altura. No se tocó porque esa carpeta es de María Paula.
- **Rendimiento:** entre 30 y 54 cuadros por segundo a 1280 × 720 en una laptop con gráfica integrada (AMD 610M); el hangar dio 43 en la misma máquina. Sin probar en teléfono ni iPad.
