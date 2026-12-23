# Jezero | Salas en Blender

15 de diciembre. `src/game/salas.ts` registra 29 destinos. Dos interiores y el pasaje tienen arte aprobado. Las versiones de trabajo bajo `capturas/escenarios/` son:

- `salas-v3/`: 18 interiores con mecanismos animados. Usar `salas-v3b/` para NW06 y NW13. Sus hojas `01-base.jpg` y `02-viaje.jpg` reúnen las 18 versiones finales de esta ronda.
- `distrito/Jezero-C3-v6b.blend`: caminos perimetrales, túneles huecos, cultivos, mantenimiento, tránsito, acumuladores, nueve mesas solares, depósitos de agua, antena y dos mástiles. Comparación `revision-v6b.jpg`. Las figuras de tripulación son provisionales.
- `v1/`: ocho exteriores restantes, solo maquetas. No replicar automáticamente la planta de C3.

Verificación en Blender 5.3: `tools/revisar_salas.py -- v3` y `-- v3b` comprobaron cruces de superficies en 48 cuadros por sala entre conjuntos móviles y entorno. Hay contactos en uniones, guías y ejes. No evalúa el interior de un conjunto, piezas fijas entre sí ni fuerzas físicas. `tools/distrito.py -- v5` contrastó seis cotas del terreno, no la transitabilidad. `python tools/contactos.py v3 v3b` reúne las imágenes.

Las maquetas interiores toman dimensiones y altura libre de `data/layouts/rooms/`. La colocación del mobiliario es provisional. Los exteriores parten de `data/layouts/colonies/` y usan volúmenes simplificados; no reproducen todavía todo el relieve, cotas ni conexiones. C4 y C5 requieren mayor diferenciación. No están montados en un mundo continuo ni exportados al juego.

Para generar los archivos ausentes desde `colonia-marte`: `blender -b --factory-startup --python-exit-code 1 -P tools/escenarios.py -- interiores`, después el mismo comando con `exteriores` y `python tools/contactos.py`. Requiere la copia local de C3 vidrio v3. Los editables existentes se omiten para proteger los retoques.

## Orden de trabajo propuesto

| Recorrido | Interiores y función | Estado Blender |
|---|---|---|
| Cosecha | NW-02 invernadero → pasaje → `canteen` comedor | Aprobado `capturas/comedor/laboratorio/Jezero-C3-vidrio-v3.blend`. |
| Soporte vital | NW-08 reciclador, NW-09 energía, NW-12 mando, NW-13 comunicaciones | Maquetas. Seguir el agua y la energía hasta la planta y localizar fallas. |
| Nave | NW-15 puente, NW-16 sala común, NW-17 refugio, NW-18 bahía de satélite | Maquetas. Distinguir la nave del mando de superficie. |
| Llegada y movilidad | NW-05 esclusa, NW-06 trajes, NW-03 garaje, NW-04 hangar | Maquetas. Revisar accesos a vehículos y cierre de esclusa. |
| Ciencia y mantenimiento | NW-10 laboratorio, NW-01 taller, NW-19 estación polar | Maquetas. NW-01 combina banco de taller y servidores. La estación polar está separada de Jezero. |
| Vida en la colonia | `ap` camarote, NW-07 enfermería, NW-14 refugio | Maquetas. Diferenciar descanso, atención y protección. |

## Primer encaje: NW-02

Referencias desde la raíz: `docs/referenciapau/referencias/estaciones/03-invernadero.png` y `03b-invernadero-cultivos.png`. Plano actual: 6 × 4 módulos de 2 m, altura libre de 2,98 m. Validar contra el pasaje antes de fijar la salida propuesta en `pasaje-cosecha.md`.

Desde la entrada, las lechugas maduras quedan al alcance del niño y junto al carro. Un retorno visible une las raíces con el depósito. Al fondo, cultivos verticales y semilleros permiten comparar etapas. La cubierta facetada enmarca el relieve real de la escena. El carro y su caja de presillas naranjas son los del pasaje.

El suelo comienza en Y = −14,18 m. El carro recorre 3,61 m desde Y = −16,40 hasta −12,79 antes de continuar la animación v6. Validación del tramo recto: 97 cuadros, cuatro apoyos y envolvente sin cruces. Falta revisar la variedad de los cultivos y comprobar el rendimiento después de exportar.
