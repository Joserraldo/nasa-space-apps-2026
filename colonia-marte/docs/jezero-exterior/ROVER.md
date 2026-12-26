# Perseverance en Jezero

Primera pieza del pedido de Paula en el issue #471 (25 dic 2026). Solo el rover y su entorno inmediato; piedras, pared y remolino van después de su visto bueno.
Base: `feat/c2-primera-casa` (`2aef7f2`), que trae las huellas y el suelo más nuevos.

![Antes y ahora](rover-antes-y-ahora.jpg)

**Verlo:** `npm run dev` y abrir `/spikes/mundos/index.html?mundo=jezero`. Desde el inicio, el rover está al fondo a la derecha.
**Repetir capturas:** `node tools/jezero-capturas.mjs <url> <carpeta> rover` (o `rover-video`).

| Archivo | Qué muestra |
|---|---|
| `rover-1m-rueda.jpg`, `rover-1m-cabeza.jpg` | A un metro |
| `rover-2m-frente.jpg`, `rover-2m-lado.jpg`, `rover-2m-atras.jpg` | A dos o tres metros |
| `rover-juego.jpg`, `rover-huellas.jpg` | Cámara del juego y rodada |
| `rover.mp4` (22 s) | La niña sigue las huellas hasta el rover y él gira la cabeza |

Foto real para comparar: [selfie de Perseverance, PIA24542](https://science.nasa.gov/photojournal/perseverances-selfie-with-ingenuity/).

## Qué hace
- **Modelo:** el [3D gratis de NASA](https://science.nasa.gov/resource/mars-perseverance-rover-3d-model/), de 199 309 a 90 616 triángulos. Primero se quitan las caras que quedan dentro y no se ven.
- **Pintura:** colores del modelo, bordes gastados, sombra en rincones y polvo donde cae. La acuarela es la misma del resto de la escena.
- **Seis ruedas apoyadas:** se resuelve la suspensión real (barra, dos balancines y dos bogies) con la altura del suelo bajo cada rueda. Hundidas 1,8 cm, con arena contra ellas.
- **Huellas:** 27 m con dos curvas y 48 tacos por vuelta. Las más viejas están medio borradas por el viento. Lejos de la niña se ven como un tono, porque las huellas con relieve solo existen a 13 m de ella.
- **Cabeza:** a menos de 9 m mira a la niña, a 0,38 rad/s como máximo. Sola, mira a un lado y a otro; con «reducir movimiento» se queda quieta hasta que ella se acerca.
- **Choque:** el brazo tiene su propia caja; antes solo chocaba el cuerpo.

## Decisiones
- **Sin logotipos de NASA ni JPL:** se taparon para que no parezca que respaldan el juego. Quedan el nombre «PERSEVERANCE» y la bandera del rover real.
- **Sin mapa de relieve:** el del modelo casi no tenía nada, y así se ahorra memoria.
- Se quitaron las rocas y piedras de más de 3,5 cm que quedaban bajo las ruedas o en la rodada.

## Peso y fluidez
| | |
|---|---|
| `perseverance.glb` | 2,9 MB |
| `perseverance-color.webp` (4096 × 4096) | 1,2 MB |

Milisegundos por cuadro a 1280 × 720 en la gráfica integrada AMD de un Ryzen 5 7600X, tres rondas alternando versiones:

| Punto | Antes | Ahora |
|---|---|---|
| Junto al rover | 18,8 | 23,6 (42 cuadros por segundo) |
| A 6 m del rover | 18,8 | 22,4 |
| Llanura | 19,4 | 20,4 |
| Inicio | 20,2 | 22,6 |

## Rehacer el modelo
```bash
blender -b --factory-startup -P tools/perseverance.py -- 25042_Perseverance.glb salida
npx gltf-transform quantize salida/perseverance.glb public/models/jezero/perseverance.glb --pattern "{NORMAL,TEXCOORD_0}"
```
Usado: Blender 5.1. El original (11,7 MB) no se guarda en el repo. SHA-256 `484f00aa5d3739b127b6d413e77149a2d74ae87b76ae57463c4b91965ffb4990`.

## Provisorio o sin probar
- Sin probar en teléfono ni iPad, ni en la laptop con AMD 610M donde se midió antes.
- La textura de 4096 ocupa mucha memoria de video; si un teléfono no puede, se hornea a 2048 (`COLOR` en `tools/perseverance.py`).
- El rover está quieto. Las ruedas ya son piezas sueltas, pero no hay movimiento.
- Las rocas grandes del fondo siguen siendo las viejas: son la pieza siguiente.
