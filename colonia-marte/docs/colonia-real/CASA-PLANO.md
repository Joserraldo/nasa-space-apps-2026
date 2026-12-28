# La casa nueva: solo el plano

Propuesta para que María Paula la apruebe o la cambie. **No hay nada modelado.** Sigue los pasos 1 a 3 de `ESTANDARES.md` (#523) y reemplaza la idea de #506.

**Qué hace la niña ahí:** duerme, guarda lo que encontró y mira Jezero por la ventana. Aprende que en Marte también hace falta un lugar propio, callado y oscuro, y que lo guardado contra la pared protege.

![Planta](casa-planta.png)

![Corte](casa-corte.png)

## Los cuartos no entran en la casa de hoy

| | Casa de hoy | Propuesta |
|---|---|---|
| Diámetro por dentro | 3,44 m | 5,20 m |
| Largo por dentro | 4,20 m rectos más la cúpula | 8,50 m |
| Cuartos de 5,4 m³ que entran | 2 de 5 | 5, de 6,9 m³ |

En la de hoy, cada cuarto necesitaría 2,78 m de largo. La cuenta la favorece: pasillo de 0,80 m, techo a 2,00 m y nada guardado en la pared. La cúpula no entra en esa cuenta: mide 1,45 m de fondo. Aunque fuera tan ancha y alta como el resto (5,65 m en total), entrarían 4, no 5.

La casa crece hacia el oeste, donde el plano de la colonia no tiene nada. La casa que se infla en el capítulo 2 cambia de tamaño, o se queda como la primera y esta llega después. **Eso lo decide María Paula.**

## Cómo cumple cada punto

| Lo que se pidió | En el plano | Origen |
|---|---|---|
| Un cuarto por persona, de 5,4 m³ | 6,9 m³ libres, ya descontados los bolsos y lo que está bajo la cama. La mesa plegable no se descuenta | [N1], [C] |
| Agrupados y lejos del ruido | Los cinco juntos. El rincón compartido ocupa un lugar junto a la escotilla | [N1], [D] |
| Camas horizontales | 2,00 × 0,80 m, a 45 cm del piso | [N2] V2 7073, [D] |
| Casi sin luz para dormir | Techo y puerta opacos; ningún cuarto da a la ventana. Falta medir los 0,02 lux cuando exista la luz | [N2] tabla 8.7-1 |
| Carga contra las paredes | Bolsos de 25 cm de fondo; 1,1 m³ por cuarto | [N1], [D] |
| Ningún cable cruza una puerta | El aire entra por encima de la escotilla; la electricidad va bajo el piso | [N2] V2 8030 y 8101 |
| Cada tubo con principio y final | Aire: del muro de la escotilla a seis rejillas; el usado vuelve bajo el piso desde otras seis. Electricidad: del tablero a un enchufe por cuarto | [D] |

## Cómo se une con la sala común (#531)

| Qué | Sala común | Casa |
|---|---|---|
| Aire limpio | Sale a 2,25 m de alto, 0,40 m al sur del centro (A3) | Entra ahí mismo y sigue a esa altura, sobre el pasillo |
| Aire usado | Vuelve bajo el piso, a −0,22 m, al centro (A4) | Una rejilla en el piso de cada cuarto; el ducto sale a −0,22 m, al centro |
| Escotilla | Hueco de 1,44 m, con el borde de abajo a 0,15 m | La de #497, redonda, con el borde a 0,03 m. **Hay que elegir una** |
| Electricidad | **No hay línea hacia la casa.** Solo la luz de la escotilla (E7c) | El tablero necesita una |
| Pared | Tierra encima | Tierra impresa. Falta dibujar cómo se juntan |

## De dónde sale

Fotos de NASA, en `https://images.nasa.gov/details/<código>`:

| Código | Qué se tomó |
|---|---|
| `201102040003HQ` | Tela clara y acolchada, curva desde el piso, con costuras. Los equipos van en el centro y no pegados a la tela |
| `iss048e069952` | La boca redonda y rígida por donde se entra a un módulo de tela |
| `jsc2026e403168` | Mesa de madera y vida común contra la pared impresa por capas |
| `jsc2026e403173` | Puerta blanca con ventana; estantes hasta arriba y gente arreglando algo en el piso |
| `iss058e011974` | Cables a la vista y enredados: lo que aquí va bajo el piso |

## Lo que falta confirmar

- **Cinco personas o seis.** `COLONIA-REAL.md` tiene cinco literas; el plano de la sala común (#531) cuenta cinco adultos y ella. **Con seis, la casa no cambia de tamaño:** el rincón compartido mide lo mismo que un cuarto y pasa a ser el sexto. Lo que se pierde es ese rincón, y ese cuarto queda junto a la escotilla.
- **Pared de 60 cm:** serían 90 g/cm² si la tierra pesa 1,5 g/cm³. La densidad está sin confirmar **[S]**, y los rayos cósmicos pueden pedir más.
- **Escotilla de 1,44 m:** es la de #497. Un adulto pasa agachado. Daniel propone 1,90 m de alto en #531: aquí cabe, porque el pasillo tiene 3,50 m y el aire entra a 2,25.
- **Otra salida:** la casa tiene una sola puerta. No busqué todavía si la norma pide dos **[S]**.
- **La ventana** es un hueco en la protección. No está calculado cuánto deja pasar **[S]**.
- **Ruido:** no está calculado.
- **Apoyos:** falta dibujar en qué se apoya la tela, que tiene 20 cm de hueco alrededor, también abajo **[S]**.
- **Baño:** la casa no tiene. `COLONIA-REAL.md` tampoco dice dónde va.

## Qué encontró el otro agente

Un segundo agente rehízo las cuentas de volumen: dieron lo mismo. Encontró diez fallos de dibujo, ya corregidos. Los más graves: el corte estaba al revés que la planta, los enchufes flotaban en medio del cuarto y el aire usado no salía de ninguna rejilla. No volvió a revisar después de la corrección.

## Volver a dibujarlo

Los dibujos y la cuenta salen de los mismos números. Desde `colonia-marte/`:

```
python herramientas/casa_plano.py docs/colonia-real
```

Escribe los `.svg`; los `.png` se sacan abriéndolos en un navegador. [N1], [N2]: NASA, citados en `ESTANDARES.md`. [C] cálculo, [D] decisión de diseño, [S] sin fuente.
