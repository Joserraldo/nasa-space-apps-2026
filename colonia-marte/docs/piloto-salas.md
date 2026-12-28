# Cómo comprobar una sala antes de replicar cambios

Medir primero la sala original y después la candidata en el mismo dispositivo, cámara y resolución interna. El criterio es mejorar la experiencia al entrar y jugar, sin perder detalles visibles. La cafetería C3 es el primer caso medido.

## Carga y rendimiento de entrada

Desde `colonia-marte`, ejecutar `npm.cmd run build`. Abrir dos terminales y mantener un servidor en cada una:

```powershell
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5246 --strictPort
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 5248 --strictPort
```

En una tercera terminal:

```powershell
node tools/medir-sala.mjs c3-despensa
node tools/medir-sala.mjs c3-despensa tableta
node tools/comedor/recorrido-lab.mjs juego movil
```

El primer comando crea una partida aislada en desarrollo y mide tres entradas al paquete compilado. Cambiar `c3-despensa` por el ID narrativo de otra escena alcanzable por la ruta `refugio` con marcador activo al entrar. Para rutas distintas, adaptar `tools/partida-sala.mjs`. `PLAYWRIGHT_BASE_URL` indica el servidor de desarrollo y `PREVIEW_URL` el destino de prueba.

Registrar tiempo desde «Continuar» hasta el primer marcador habilitado, bytes transferidos por modelo, GPU, tamaño del búfer y FPS de entrada durante cuatro segundos. El p95 es el tiempo que no supera el 95 % de los cuadros. Comparar también caminata y vista más costosa: una entrada fluida no garantiza 60 FPS sostenidos. Repetir en el alojamiento real antes de afirmar cómo funciona su caché.

### Perfiles de entrada, 14 de diciembre de 2026

Con perfil explícito se mide una entrada, no tres. Chromium local sobre la misma GPU Intel. Los perfiles táctiles y de CPU limitada simulan condiciones; la memoria y los núcleos son valores informados al juego, no límites físicos. Solo `movil` limita red (10 Mbps, 80 ms).

| Perfil | CPU ralentizada | Entrada (ms) | Búfer final | FPS | p95 (ms) |
|---|---:|---:|---|---:|---:|
| pc | No | 1418 | 1920×1080 | 62,8 | 24,8 |
| qhd | No | 921 | 2252×1267 | 53,1 | 25,1 |
| limitado | 4x | 1692 | 1366×768 | 86,4 | 21,6 |
| tableta | 2x | 1550 | 1475×1025 | 61,4 | 23,9 |
| movil | 6x | 9527 | 1055×487 | 142,1 | 11,4 |

En QHD, 41,6 FPS iniciales a resolución nativa. La muestra adaptativa incluye la transición a 0,88x. En tableta se redujo el techo inicial de 1,5x a 1,25x tras observar 38,5 FPS. En automático se baja tras dos ventanas de 45 cuadros por encima de 20,5 ms y se recupera tras cuatro por debajo de 17,5 ms. Verificar en hardware físico antes de extrapolar.

El tercer comando es específico de C3. Comprueba las siete estaciones y el diálogo, y mide la separación del mapa en 844×390 y 667×375. Para otra sala, definir su recorrido con controles normales, acción esperada y condición de salida. Revisar las capturas de cerca, en movimiento y con el idioma más largo.

## Regenerar Jezero Harvest v30

Desde `colonia-marte`, en una copia del laboratorio con la repisa v29 y sin el editable v30:

```powershell
python tools/comedor/repisa.py v30
& 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe' -b docs/capturas/comedor/laboratorio/Jezero-Comedor-juego-v29.blend --python-exit-code 1 -P tools/comedor/motor24.py
python tools/comedor/compactar24.py v30
node tools/comedor/entrega.mjs v30
```

Con Vite en 5246, `node tools/comedor/recorrido-lab.mjs juego movil despensa` captura las dos filas en `prueba30` y completa el recorrido.

## Regenerar Jezero Harvest v28

En una copia del laboratorio con el piloto v27 y sin un editable v28, ejecutar desde `colonia-marte`:

```powershell
python tools/comedor/despensa.py
& 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe' -b docs/capturas/comedor/laboratorio/Jezero-Comedor-juego-v27.blend --python-exit-code 1 -P tools/comedor/motor24.py
python tools/comedor/compactar24.py v28
node tools/comedor/entrega.mjs v28
```

Las capturas históricas de esta versión están en `prueba28`.

## Regenerar el comedor v26

Desde `colonia-marte`, usar los dos últimos comandos si ya existe `prueba26/lotes.glb`. Para reconstruir también la vajilla, trabajar en una copia del laboratorio con v25 y sin el editable v26: Blender evita sobrescribirlo.

```powershell
python tools/comedor/vajilla.py
& 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe' -b docs/capturas/comedor/laboratorio/Jezero-Comedor-juego-v25.blend --python-exit-code 1 -P tools/comedor/motor24.py
python tools/comedor/compactar24.py v26
node tools/comedor/entrega.mjs v26
```

Compilar y medir con `node tools/medir-sala.mjs c3-despensa movil`. En Chromium sobre Intel con red y CPU limitadas, la primera entrada pasó de 9527 a 6610 ms. El hábitat inicial bajó de 8.226.972 a 4.014.916 bytes; después se cargan 12 texturas de detalle (948.541 bytes en total). No equivale a una prueba en un teléfono físico.

## Si se vuelve a descargar un modelo grande

Conservar el editable de Blender y el GLB de referencia fuera de `public`. Solo dividir si las mediciones justifican las peticiones adicionales. Ejemplo de regeneración de C3 desde el GLB agrupado del laboratorio:

```powershell
python tools/comedor/compactar24.py v25
python tools/dividir-glb.py docs/capturas/comedor/laboratorio/prueba25/canteen-habitat.glb public/models/props/v25/bloques
```

El divisor acepta GLB 2.0 con un bloque binario y vistas sin extensiones. Mantiene cada vista completa, por lo que una vista individual puede superar 2 MiB. Publicar el `.gltf` junto a todos los `.bin` referenciados. Conservar los archivos de la versión anterior mientras haya clientes usándolos. Verificar que cada vista tenga los mismos bytes que su original.

## Evidencia del piloto, 14 de diciembre de 2026

Chromium local, Intel integrada, 1920×1080. Modelo único: 892/510/429 ms. Cuatro bloques: 865/469/454 ms. En recargas, el hábitat pasó de 8.226.972 a 1.500 bytes transferidos. La primera descarga sigue siendo de unos 8,23 MB. El beneficio demostrado es la reutilización, no un aumento de FPS. Entrada compilada: 68,7 FPS, p95 20,7 ms; la caminata en desarrollo antes de dividir rondó los 57 FPS.

Antes de replicar: contrastar con [restricciones visuales](restricciones-visuales.md), guardar evidencia y anotar la versión aprobada en [CHECKPOINT](CHECKPOINT.md).
