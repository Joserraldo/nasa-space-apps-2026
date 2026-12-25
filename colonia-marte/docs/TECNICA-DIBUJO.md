# Cómo se logra que un 3D se vea dibujado

**La receta de abajo se veía "demasiado dibujada".** Lo ilustrado sigue, aplicado como en Wish: ver `ESTILO.md`.

Referencia de María Paula: *Paperman* (Disney, 2012), `referencias-ui/paperman-*.webp`.

## Disney: la línea se dibuja a mano y el 3D la mueve
1. Se anima en 3D, con modelos simples, porque ese render no se ve al final.
2. De esa animación sale un mapa de movimiento por cada fotograma.
3. Un artista dibuja las líneas en algunos fotogramas clave (programa Meander).
4. El sistema arrastra esas líneas siguiendo el movimiento y mezcla las de dos dibujos clave.
5. La textura de papel se mueve igual, para que no "nade".

Los autores aclaran que no es un filtro automático: el resultado queda en manos del artista.
Fuente: https://media.disneyanimation.com/uploads/production/publication_asset/122/asset/pman.pdf
No sirve tal cual en un juego: la cámara y los movimientos los decide quien juega, así que no se puede dibujar cada toma.

## Videojuegos
| Técnica | Quién | Qué hace |
|---|---|---|
| Casco invertido | Guilty Gear, desde Xrd | Copia del modelo dada vuelta y un poco más grande: lo que asoma es la línea. El grosor se pinta por zona |
| Segundas normales | Guilty Gear | Unas para la luz, simplificadas a mano, y otras para la línea: sombras limpias |
| Todo el mundo en toon | Hi-Fi Rush | Personajes y escenarios con el mismo dibujo, a 60 cuadros por segundo |
| Pintura real proyectada | Dordogne | Acuarelas en papel proyectadas sobre modelos simples, sin luz 3D en los escenarios |
| Filtro de pincel (Kuwahara) | web, "What the Rain Saw" | Convierte la pantalla en pinceladas. Parpadea con objetos en movimiento y es pesado |
| Líneas aprendidas | Spider-Verse (cine) | Un modelo predice dónde van las líneas que dibujaron los artistas |

Fuentes: Guilty Gear, clase de su autor https://www.docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng ; Hi-Fi Rush https://gdcvault.com/play/1034330/3D-Toon-Rendering-in-Hi ; Dordogne https://automaton-media.com/en/interviews/20230621-19630/ ; filtro https://tympanus.net/codrops/2026/12/02/what-the-rain-saw/ ; Spider-Verse https://www.fxguide.com/?p=246246

## Nuestra receta (prueba en `spikes/dibujo` del juego)
1. **Líneas sobre el modelo.** Ojos, cejas, nariz, boca, rulos y costuras son trazos que viven en la malla: se mueven con ella, como en Disney, sin dibujar cada fotograma. El contorno es un casco invertido con presión variable.
2. **Luz pintada.** Tres tonos por color y borde de pincel. La cara usa segundas normales.
3. **Escenarios pintados en la textura.** Ya horneamos la luz ahí; falta repintarla con pinceladas.
4. **Personajes a 12 dibujos por segundo**, cámara a 60.
5. **Sin filtro de pantalla completa**, por el parpadeo y el peso en teléfonos.

Medido: 60 cuadros por segundo a 1920 x 1080 en esta PC (tope de la pantalla), 268 mil triángulos. Sin probar en teléfono ni tableta.
Pendiente: el archivo pesa 7,6 MB y hay que comprimirlo; parpadeo y gestos; un escenario con el mismo acabado.
