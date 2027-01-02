# Por qué se deforma Luna

2 ene 2027. Diagnóstico inicial. Lámina: `lamina.jpg`. Fotos: `fotos/`. Programas: `banco/`.

**Respuesta corta.** Los huesos de piernas y brazos están bien ubicados. Fallan tres cosas: faltan huesos de torsión en muslo y brazo, el hueso del omóplato casi no mueve la ropa, y el juego le pide poses que una persona no hace. Este diagnóstico precede al ensayo de 68 huesos. Ver la actualización en README.md.

## Cada defecto que ella señaló

| Síntoma | Causa | Prueba | Qué corregir |
|---|---|---|---|
| Giro a la izquierda | **Movimiento:** el cuerpo entero gira a 150°/s desde el primer cuadro y el pie que carga queda clavado hasta 34°; después gira apoyado. **Esqueleto:** toda esa torsión cae en la ingle | El muslo se tuerce 42° y se desenrosca en 0,3 s. Una persona grabada girando a más de 100°/s: 7° normalmente, 23° como máximo. Repartiendo el giro, la tela estirada baja a la mitad (49 a 24 cm², muslo torcido más de 25°) | Girar con pasos de una persona grabada, mirando primero. Huesos de torsión en el muslo |
| Brazo deformado | **Esqueleto:** sin torsión en el brazo. **Pesos:** el omóplato carga como máximo 31 % de un punto de la campera | Brazo solo, girado 90°: el 1 % peor se estira 2,45 veces; repartido, 1,25. Omóplato solo, 30°: 90 cm² de axila desgarrada | Huesos de torsión en el brazo y pesos nuevos en el hombro |
| Cepillado rígido | **Movimiento:** `acciones.ts` lleva la mano a un punto y al cuerpo solo le pasa inclinarse y bajar | Mientras se cepilla brazos y torso: brazo derecho 30°, tronco 1,1°, cadera 0,6°, hombro izquierdo 1,6° | El gesto entero desde una persona grabada |
| Mano a través del tubo | **Movimiento:** la palma va a un punto de la hoja sin mirar las varillas | La midió Personajes: 19,9 mm adentro (`../personaje-pruebas/NOTAS.md`). Acá no se repitió | El camino de la mano, cuando la compuerta tenga su forma nueva |

### Cuánto pesa cada causa
Centímetros cuadrados de tela estirada más de 1,3 veces, en cuadros del juego:

| | Hoy | Con torsión repartida | Con la ropa v2 | Con las dos |
|---|---|---|---|---|
| Ingle, muslo torcido más de 25° | 49 | 24 | 48 | 23 |
| Ingle, toda la jugada de girar | 39 | 32 | 34 | 28 |
| Hombro, brazo torcido más de 25° | 72 | 64 | 72 | 65 |

En la ingle muy torcida, la mitad es la torsión. En el hombro la torsión es la parte chica (11 %). Lo que queda es doblarse: cuánto de eso es de los pesos y cuánto es normal en una tela **no se separó**.

## Capa 1. Huesos
- **El esqueleto del juego sale del modelo, no de `nina.json`.** Ese archivo es uno viejo, con el brazo unos 6 cm más largo. Lo usan `cruza`, `entrada-empuja`, `entrada-pies` y `puertas-cuerpo`: esas cuatro pruebas dan verde midiendo otro cuerpo.
- Distancia de cada articulación al centro del cuerpo sin ropa: cadera 1,1 cm; rodilla 0,2; tobillo 1,1; hombro 0,5; codo 0,8; muñeca 0,3.
- Columna: cintura y pecho están a 3,5 cm una de otra, y después hay 19 cm rígidos hasta el cuello. En Rain esos tramos son parejos. No se demostró que cause un defecto que ella haya señalado.
- Proporciones, en parte de la altura sin pelo, Luna y Rain: muslo 21,2 y 23,3; pierna 23,2 y 23,5; brazo 12,3 y 12,3; antebrazo 12,5 y 12,8. Rain es adulta. No se encontró una tabla de niñas de esta altura con números abiertos.

## Capa 2. Ejes y límites
- Rodilla: bisagra correcta, 0 a 2° fuera de su eje. Codo: hasta 7° al andar y 17° con el casco.
- Torsión: repartida en el antebrazo (hueso `giro`). **No** en muslo ni en brazo; Rain tiene dos huesos en cada uno.
- Omóplato: en niños de 4 a 9 años hace 1 de cada 2,3 grados al levantar el brazo ([Dayanidhi y otros, 2005](https://pages.uoregon.edu/biomech/obl/articles/2005_dayanidhi_clinbiomech.pdf)). En el juego solo ayuda cuando el alcance es largo o alto.

## Capa 3. Pesos y deformación
- **La deformación propia no es la culpable.** Con la común de three el resultado es igual en la ingle y peor al doblar: codo a 125°, la manga pierde 57 % de su corte contra 9 %. Blender, con la misma malla y pose, se rompe en los mismos lugares.
- Ningún punto sin hueso ni pegado al lado contrario.
- Contra la ropa de Tess en Blender, el 1 % peor: muslo a 80°, 3,45 y 2,34; brazo adelante 90°, 3,05 y 2,20; rodilla a 100°, 2,98 y 1,79.
- **Mover el omóplato hoy empeora:** brazo al costado 75°, de 46 a 106 cm².

### Transfer Weights
María Paula pidió cruzarlo con Personajes. El método sirve, pero copia los pesos del cuerpo, y el cuerpo ya trae los dos defectos:

| Cuerpo sin ropa | Hoy, 1 % peor | Con torsión |
|---|---|---|
| Muslo girado 42° | 2,94 | 1,28 |
| Brazo girado 90° | 2,26 | 1,11 |

Corrección posterior: comparar 0,47 con 0,48 en superficie. El 1,0 corresponde a un punto interno. Orden propuesto: corregir el cuerpo, después transferir. Consultado a Personajes; **falta su respuesta**. Con el pantalón nuevo no se probó: sus archivos no estaban.

## Capa 4. Movimiento
| Caminando, grados que recorre | Persona | Luna |
|---|---|---|
| Hombros, giro | 34 | 10 |
| Cadera, giro | 29 | 13 |
| Brazo | 13 | 7 |
| Codo | 16 | 3 |
| Muslo | 35 | 38 |
| Rodilla | 61 | 66 |

La persona camina en curva: parte de sus giros puede venir de ahí. Ella aprobó el ritmo y la postura de #560, y eso se conserva.

- Una persona girando 90° de golpe: cadera 23° como máximo ([Steingrebe y otros, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11396374)).
- **Defecto nuevo:** al quitarse el casco, la mano derecha da vuelta 101° en un cuadro (`fotos/casco101.jpg`, `casco102.jpg`). Causa sin demostrar.
- Peso: parada y agachada cae dentro de las suelas, 4,8 cm en el peor caso, con masas de adulto.
- Pie que carga y gira apoyado: 45 a 48° por cada giro a los costados.

## Qué no se probó
- Pelo, mochila y correas en movimiento; correr, escalones, agacharse y cargar.
- La misma grabación pasada por Blender y por el juego. Se comparó a la persona con el resultado del juego.
- Cepillarse contra una persona: no hay grabación en esta computadora.
- El giro repartido se calculó en el banco: todavía no existe en el modelo ni en el juego.
- El banco se comparó con el juego mirando seis cuadros del giro, no punto por punto.

## Cómo repetirlo
`node banco/sirve.mjs 5281` en una ventana. Después `node banco/graba.mjs juego.json`, `python banco/mide.py juego.json`, `python banco/persona.py juego.json`, `node banco/corre.mjs banco/aislado.js <carpeta>`. Blender: `banco/en_blender.py`. Transfer Weights: `banco/transferidos.py`.

Persona: The 100STYLE Dataset, Ian Mason, CC BY 4.0. Cuerpo: MakeHuman, CC0. Rain: Blender Foundation, CC BY 4.0.
