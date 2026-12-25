# Guía de estilo

Cada corrección de María Paula se convierte en una regla. Antes de mostrar una pieza se revisa contra esta lista.
Estado: **aprobada** (lo dijo ella), **pedida** (sale de una corrección; falta su visto bueno del resultado).

## Acabado: escenarios ilustrados como Wish, y la niña en la misma línea, más suave

| Regla | Sale de | Estado |
|---|---|---|
| Base: 3D con volumen, piel suave, rulos con detalle y ojos con brillo | "Me gustaba más como la primera versión [...] tiene más detalles, podríamos dejar eso" | pedida |
| El acabado fuerte (papel, tinta, pigmento) va en los escenarios. La niña lleva una versión suave: lavados limpios, sombra violeta y línea fina; la cara, sin sombras duras | "Ahora falta que la niña luzca con la estética dibujada de Wish", y aprobó el resultado el 23 dic 2026 | aprobada |
| En el escenario, acabado ilustrado sutil: aguada, papel, pigmento en los bordes y línea fina de color solo donde hace falta | "Sí me gustaba la anterior estética ilustrada, pero aplicada de mejor manera, como en Wish" | aprobada |
| Nada de pinceladas encima, trama, contorno parejo ni rulos garabateados | "Ya demasiado dibujado" | pedida |

Prueba: `capturas/invernadero-v1/invernadero-ilustrado-con-nino.jpg` y `capturas/hangar-v1/hangar-ilustrado-con-nino.jpg`. Cada lugar lleva su propia exposición: el invernadero se aclara, el hangar no.

En el juego: `src/scenes/llegada/ilustracion.ts`. Prueba: `capturas/juego-ilustrado/recorrido.mp4` y `antes-despues.jpg`.

## Personajes: rostro

| Regla | Cómo se comprueba | Sale de | Estado |
|---|---|---|---|
| La cara es la de un modelo humano real. No se arma con esferas | Base: Human Base Meshes | "Usa la cara de un modelo real" | aprobada |
| El modelo no se deforma: solo se abre el ojo y se marcan labios y nariz | Diferencia contra el original: menos de 0,3 mm de media por zona y menos de 2 mm en cualquier punto | "Deformaste muchísimo la cara" | aprobada |
| La piel entre nariz y ojo es continua, sin surcos ni escalones | Tres cuartos de cerca, junto al original | "La parte de la nariz hacia el ojo quedó terrible" | aprobada |
| El globo va donde el modelo tiene el párpado cerrado. El párpado lo envuelve y tiene grosor | Borde inferior sobre la línea de pestañas; medidas de `capturas/cara-v1/ANATOMIA.md` | "El problema es cómo pones los ojos" | aprobada |
| Cero ojeras: nada se hunde ni se abulta debajo del ojo | Surco medido: 0 mm | "Las ojeras se ven súper pronunciadas" | aprobada |
| Proporciones de niño | Comparar con Real_Kid y Toon_Anime_Kid | "No respeta la geometría de la cara de un niño" | aprobada |
| El cuello sale de un modelo real: fino, inclinado hacia adelante, con nuca, y se une a la mandíbula con una curva, sin corte | Perfil y vista desde abajo, en gris. Prueba: `capturas/cara-v1/cuello-antes-despues.jpg` | "Ahora mira el cuello" | pedida |
| El niño no lleva pestañas largas ni línea gruesa en el párpado | "El niño tiene muchas pestañas" | pedida |
| Identidad: rulos cortos, ojos grandes con pupila grande, sonrisa chica | `dibujos-maria-paula/` | sus dibujos | pedida |

Forma aprobada: `capturas/cara-v1/aprobada/cara-gris.jpg`. La geometría queda congelada; color y pelo van encima.

Prueba: `capturas/cara-v1/antes-despues.jpg`

## Movimiento y física

| Regla | Sale de | Estado |
|---|---|---|
| Se camina con peso: pie apoyado, talón y punta, vuelo lento por la gravedad de Marte | "Camina muy raro" | pedida |
| El cuello se tuerce vértebra por vértebra con la base quieta; miran primero los ojos, después la cabeza y al final el torso | "El cuello no tiene las físicas adecuadas" | pedida |
| La mano acompaña al objeto hasta su apoyo y no cambia de forma. Ninguna llave se mueve sola | "La mano se deforma" | pedida |
| Todo objeto tiene apoyo, unión y respuesta | "Lo importante es que hayan físicas" | pedida |

## Lugares, luz y materiales

| Regla | Sale de | Estado |
|---|---|---|
| Ilustrado, pero con elementos reales mirados en fotos | "Tiene que ser ilustrado, pero no perder ese realismo" | pedida |
| Cada lugar tiene un uso: hangar para máquinas, invernadero aparte | "¿Por qué habría un invernadero dentro de ese lugar?" | pedida |
| Colonia impresa, con escotillas; nunca pasillo de aeropuerto | "Impreso con escotilla" | aprobada |
| Ancla de color y luz: la llegada, Sol 1 | "Me gusta mucho" | aprobada |
| Sombras con color, nunca negras; materiales con desgaste y polvo | "Las texturas y sombras no me convencen" | pedida |

## Interfaz

| Regla | Sale de | Estado |
|---|---|---|
| Cámara en tercera persona | "Este tipo de juegos siempre se hace como en tercera persona" | pedida |
| Letra dibujada, texto sobre pincelada, sin cajas | sus referencias de UI | pedida |

## Forma de trabajo

1. Un avance chico por vez, con antes y después y misma cámara y luz.
2. Primero la forma en gris; después el color.
3. Si una corrección se repite, se cambia el método.
4. El registro completo, con sus palabras, está en `docs/restricciones-visuales.md` del juego.

## Cuerpo del niño (2026-12-22)
- Cuello, manos y ropa salen de mallas reales: anillos del busto real para el cuello, mano realista con uñas y nudillos, tela simulada con costuras.
- El cuello se compara en arcilla, sin pelo ni ropa, a la misma altura de cabeza que el modelo real.
- Proporción de niño: cabeza de un cuarto de la altura, hombros angostos, torso de tubo, brazos finos, manos chicas.
- Ninguna pantalla nueva desemboca en la estética vieja.
