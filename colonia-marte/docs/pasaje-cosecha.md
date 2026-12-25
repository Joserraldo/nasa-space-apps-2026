# De la planta a la despensa | Diseño C3

El niño reconoce la caja por las dos presillas naranjas. La llena en el invernadero, empuja un carro y ve dónde queda la lechuga al guardar. La primera maqueta muestra solo el último tramo, desde el carro hacia el comedor.

## Recorrido propuesto

1. **Cosecha.** Aprovechar la decisión `cosechar` de `data/story/c3.json`. Colocar las hojas en la caja del carro y mostrar la acción de empujar sobre el asa. Una pulsación basta; no exigir mantenerla mientras se camina.
2. **Traslado.** Conservar los controles de paseo. El carro avanza delante del niño, con dirección asistida en los umbrales. El cuenco identifica el comedor incluso sin distinguir los colores. Las puertas se abren por proximidad y esperan hasta que pasen el carro y el niño. Se puede retroceder.
3. **Entrega.** Junto a la encimera, encajar la caja en el punto de recepción. Nia ofrece la acción `guardar`. El cajón recibe la caja, se cierra y quedan visibles las dos presillas a través de una ventanilla. Solo entonces mostrar la confirmación de reservas. Lavado y cocina quedan para otro ciclo.

## Encaje espacial

Coordenadas propuestas de planta en metros, con el comedor como referencia. Mantener cada sala en su sistema local. Girar el invernadero media vuelta alrededor del centro de su salida: `(x,z) → (13−x,22.15−z)`. Este encaje es para el piloto; verificar el mapa general antes de fijarlo.

```text
  NW-02  salida local (5,7.99) → (8,14.16)
    │    adaptar puerta estática y salvar umbral
    │    carro 0,794 m; caja 0,70 m
    │    pasamanos y guía cian
    │    cuenco ámbar (8,11.92)
    │    vestíbulo existente
    ▼    hojas correderas (8,10.164)
  Jezero 07 → encimera (9.48,2.12)
```

Una conexión corta mantiene visible el destino. Si tener ambos interiores activos supera el presupuesto gráfico, usar las puertas cerradas para cambiar de sala detrás del niño. No cerrar sobre el carro ni avanzar el objetivo mientras se carga el destino.

## Qué falta antes de jugar

- `Jezero-pasaje-C3-v6.blend` cruza el umbral y llega a (9,48; −2,88). La misma caja pasa del carro (256) a la encimera (318); el carro retrocede (362), la gaveta recibe la caja (447) y se cierra (480). Falta trasladar estas acciones al juego. En `nw02-greenhouse.ts` preparar una puerta transitable local: `bridge/airlock.ts` conserva la hoja en el grupo estático compartido. Comprobar también la pared detrás y el desnivel del marco.
- En `paseo.ts` y `canteen/dining.ts`, abrir solo los dos umbrales con puerta abierta. Validar el volumen barrido del carro, incluidos giros y marcha atrás. Los rayos de la maqueta solo detectan obstáculos puntuales.
- En `escenario3d.ts` sustituir la llegada frente a la caja por la entrada desde el pasillo para esta ruta. Mantener una sola caja. Al reanudar una partida antigua de despensa, conservar la caja sobre la encimera.
- Guardar la etapa del traslado. Recargar antes y después de entregar: no duplicar la cosecha ni otorgar reservas dos veces. Comprobar teclado y táctil, siete estaciones, diálogo y rendimiento a 1080p.
