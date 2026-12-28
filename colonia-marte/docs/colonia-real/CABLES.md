# Cables y cuerda guía

Los cables llevan la energía de los paneles a la casa, y la cuerda sirve para volver en una tormenta (`COLONIA-REAL.md` §5). Se ven en la misma página que los [paneles](PANELES.md).

[Video: sigue la cuerda con la mano, y el cable de la casa de punta a punta](cables.mp4) (22 s).

![La central, la toma de la casa y la cuerda](cables.jpg)

## Qué hay
- **De cada panel a la central, y de la central a la casa.** Cada cable sale de una clavija y llega a otra, apoyado en el suelo, con abrazaderas y banderines. Hay una prueba de que va entero, sin saltos.
- **La central** muestra en diez luces cuánta energía llega: es la suma de `vistaEnergia` sobre lo máximo posible.
- **La cuerda guía:** la niña la sigue con la mano. Tiene un hueco para pasar; ahí suelta y vuelve a agarrar al otro lado. Está a 0,62 m, a la altura de su mano.

## Medidas
- **Mano sobre la cuerda:** a 0,5 cm o menos mientras camina, y 5,5 cm un instante, al llegar al hueco. En una esquina la niña se trababa con una caja de choque; ya no pasa.
- **La mano no salta** al tomarla ni al soltarla: entre dos cuadros la palma se mueve 4,1 cm como mucho, vista desde su cuerpo, en tres recorridos (`tests/visual/saltos-mano.mjs`; antes 10,8 cm). Usa el mismo `manos.ts` que los paneles.
- **La cámara no entra en la casa:** al acercarse a la pared viene hacia la niña por la misma línea, sube y la mira, o rodea. Antes cambiaba de pared de golpe y cruzaba la casa por dentro: 40,4 cm en un cuadro; ahora 15,0 como mucho (tope 25), con `revisar-mundo.mjs` de #523 y seis caminatas más junto a la casa. En las esquinas roza hasta 17 cm el contorno de choque. Prueba: `tests/unit/camara-casa.test.ts`.
- **Cambiar de rumbo casi detenida:** la niña suelta la cuerda, se da la vuelta y la toma de nuevo. La palma se mueve 5,3 cm como mucho entre dos cuadros, en seis comienzos (antes 20,8 cm). Uso `rumbo` del mismo medidor.
- **Desde 20 sitios al azar:** nunca se queda atascada, de ida ni de vuelta.
- `npx vitest run tests/unit/afuera`: 14 de 14.

**Sin probar:** celular, iPad, la laptop de Jose y dentro del capítulo 2.

## Provisorio
- Solo hay cable hasta la casa: es el único módulo que existe afuera. Los demás se conectan cuando estén.
- La medida de los cables, la central y la cuerda es nuestra [D].
- No tengo una foto real buena para comparar los cables.
- La niña no conecta los cables: ya están puestos.
