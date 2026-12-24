# Guía de escenarios

Para Santiago y quien trabaje con él. Explica cómo se ven los lugares de Little Giant Leap y cómo llevar los escenarios viejos a ese acabado. No hace falta haber visto el proyecto antes.

**En una frase:** un lugar 3D real y creíble, con la luz ya calculada, terminado como una ilustración de acuarela sobre papel. El personaje lleva el mismo lenguaje en una versión más suave, con su cara siempre limpia.

![Referencia de escenarios](escenarios.jpg)

## 1. La prueba rápida

Pon tu captura al lado de esta lámina. Si desentona, falta algo. Revisa en este orden: luz, sombras, color, detalle real, acabado. El acabado va al final: no arregla una escena mal iluminada.

## 2. Reglas que ya están decididas

| Regla | Por qué |
|---|---|
| Cámara en tercera persona | Es un juego de explorar: el niño se ve a sí mismo |
| Una luz principal clara (ventana, lámpara o sol bajo) y una de relleno fría | Sin una luz principal el lugar se ve plano |
| Sombras violetas o cobrizas, nunca negras ni grises | Da el aire de ilustración |
| Colonia impresa en 3D, con capas a la vista, y escotillas redondas | Nunca un pasillo de aeropuerto |
| Cada lugar tiene un solo uso | El hangar es para máquinas; las plantas van en el invernadero |
| Todo objeto tiene apoyo, unión y desgaste | Nada flota ni se atraviesa, salvo en la nave sin peso |
| Lo que se puede usar se reconoce por su forma y su luz, no por una flecha | El niño decide adónde ir |
| Las misiones se hacen con el cuerpo | No se eligen tarjetas |

## 3. Cómo se logra el acabado ilustrado

La idea viene de *Wish* (Disney, 2023): el 3D manda y la acuarela lo acompaña. No es un filtro encima de la pantalla.

![Qué agrega cada capa](capas.jpg)

La lámina es un esquema hecho sobre una captura. En el juego, las capas 1 a 3 se calculan en cada pared, y por eso no resbalan cuando se mueve la cámara.

| Capa | Qué hace | Valor en el código |
|---|---|---|
| 0. Luz horneada | Blender calcula luz y sombra y las guarda en una textura | Cycles, 96 muestras o más, y limpieza de ruido |
| 1. Aguada | Corta el tono en 8 pasos de borde blando, corridos por manchas grandes | mezcla 0,62; límite entre 0,80 y 1,25 |
| 2. Sombra con color | Tiñe solo lo oscuro; lo claro queda igual | `tinte` de cada lugar |
| 3. Papel | Fibra fina, más visible en la sombra | 0,30 |
| 4. Tinta | Línea violeta en los bordes, cortada, que desaparece a lo lejos | se saca de la profundidad |
| 5. Personaje | Se dibuja después y trae su propio acabado (`src/scenes/personas/piel.ts`): lavados limpios, sombra violeta y línea fina. No se le suman las capas del escenario | otra capa de cámara |

El papel mide lo mismo cerca y lejos. Se usan dos tamaños de fibra, elegidos por la distancia, y se mezclan. Si se omite, las paredes lejanas parpadean.

```glsl
// v: color en pantalla; plano: metros sobre la pared; hasta: de la cámara al punto; uGrano: ruido que se repite
float e = log2(max(length(hasta), 0.05)), k = floor(e), f = uTrama * exp2(-k), entre = e - k;
float mancha = mix(texture2D(uGrano, plano * f * 0.030).r, texture2D(uGrano, plano * f * 0.015).r, entre) - 0.5;
float papel  = mix(texture2D(uGrano, plano * f).r,         texture2D(uGrano, plano * f * 0.5).r,   entre) - 0.5;
v = pow(max(v, 0.0), vec3(uLuz));                                   // exposición del lugar
float g = dot(v, vec3(0.299, 0.587, 0.114));
v = max(mix(vec3(g), v, uSat), 0.0);
float q = (g + mancha * 0.10) * 8.0, paso = (floor(q) + smoothstep(0.22, 0.78, fract(q))) / 8.0;
v *= mix(1.0, clamp(paso / max(g, 0.03), 0.80, 1.25), 0.62);        // aguada
v *= 1.0 + mancha * 0.15;
v *= mix(uTinte, vec3(1.0), g);                                     // sombra con color
v *= 1.0 + papel * 0.30 * uPapel * (1.25 - g);                      // papel
```

Valores que ya funcionan. Cada lugar necesita los suyos: empieza por el más parecido.

| Lugar | `tinte` | `saturacion` | `luz` (menor aclara) | Dónde se apaga la tinta (m) |
|---|---|---|---|---|
| Hangar | 0,98 / 0,97 / 1,30 | 0,84 | 0,74 | 14 a 90 |
| Invernadero | 1,06 / 1,00 / 1,24 | 1,02 | 0,64 | 3 a 14 |
| Nave | 0,98 / 0,98 / 1,22 | 0,96 | 0,80 | 5 a 30 |

![Antes y después](antes-despues.jpg)

## 4. Pasos para reformar un escenario

1. **Mira fotos reales** del lugar equivalente (sección 6). Anota cinco objetos que no pueden faltar.
2. **Forma en gris.** Volúmenes, altura de un niño (1,10 m) y recorrido. Una captura, y se revisa.
3. **Luz.** Una principal y una de relleno. Todavía en gris. Otra captura.
4. **Materiales y desgaste.** Polvo, uniones, tornillos, cables con recorrido.
5. **Hornear** la luz en Blender a una textura por lugar.
6. **Acabado ilustrado** con los valores del lugar más parecido, y después ajustar.
7. **Personaje adentro**, con choques: nadie atraviesa un mueble.
8. **Comparar** con la lámina y entregar una captura y un video corto en movimiento.

Se entrega **un escenario** y se espera la aprobación de Paula antes de seguir con el resto.

## 5. Qué escenario parte de cuál

| Escenario actual | Partir de | Luz | Qué hace el niño ahí |
|---|---|---|---|
| Puente de la nave (nw-15) | Hecho | Techo frío y Tierra por la ventana | Mueve la palanca, mira |
| Sala común y refugio de la nave (nw-16, nw-17) | Hecho: módulo de vida | Lámpara rosa, borde cian | Carga bolsas de agua, arma el refugio |
| Garaje, hangar, taller (nw-03, nw-04, nw-01) | Hangar | Sol bajo por el ventanal | Repara, carga piezas |
| Invernadero, despensa (nw-02, canteen) | Invernadero | Pareja, algo rosada | Planta, riega, guarda |
| Refugio, búnker (nw-14, zona-refugio) | Módulo de vida | Baja, una lámpara cálida | Refuerza las paredes |
| Trajes, esclusa (nw-06, nw-05) | Nave | Techo frío y luz de aviso | Se viste, abre la esclusa |
| Laboratorio, enfermería (nw-10, nw-07) | Invernadero, menos verde | Pareja, clara | Mira muestras |
| Reciclador, energía, comunicaciones (nw-08, nw-09, nw-13) | Hangar en chico | Lámpara puntual y pantallas | Conecta y prueba |
| Camarote (ap) | Cuarto del sueño | Noche, luz pequeña y cálida | Descansa, recuerda |
| Exteriores de Jezero (colonia-c2 a c5, final) | Llegada | Atardecer con bruma | Camina, conduce, arma |
| Polo y hielo (colonia-polo, nw-19) | Llegada, más azul | Sol muy bajo, sombras largas | Perfora, junta hielo |

La columna "partir de" es una propuesta de Paula y su equipo. Si un lugar pide otra cosa, muéstralo con una captura.

## 6. Referencias: qué mirar en cada una

No se copian imágenes de películas en este repositorio, que es público. Se miran en su sitio.

| Referencia | Qué mirar |
|---|---|
| [Wish, texturas de papel (Disney)](https://disneyanimation.com/publications/dynamic-screen-space-textures-for-coherent-stylization) | Cómo el papel no cambia de tamaño ni resbala |
| [Wish, contado por quien hizo la luz](https://blog.yiningkarlli.com/2023/11/wish.html) | Fondos suaves, luz con volumen |
| [Wish, entrevista sobre el estilo](https://www.indiewire.com/features/animation/wish-movie-disney-2d-animation-1234928066/) | Por qué acuarela y no contorno |
| [NASA, CHAPEA](https://www.nasa.gov/humans-in-space/chapea/) | Un hábitat impreso en 3D de verdad: capas en las paredes, muebles, orden |
| [NASA, Cupola](https://www.nasa.gov/international-space-station/cupola/) | Ventana de la nave: marcos, tornillos, cables |
| [NASA, plantas en el espacio](https://www.nasa.gov/exploration-research-and-technology/growing-plants-in-space/) | Lámparas de cultivo y bandejas |
| [NASA, refugio de Orion](https://www.nasa.gov/missions/artemis/orion/scientists-and-engineers-evaluate-orion-radiation-protection-plan/) | Protegerse de la radiación con lo que hay a bordo |
| [NASA, Perseverance en Jezero](https://science.nasa.gov/mission/mars-2020-perseverance/) | Suelo, rocas y color reales del cráter |

## 7. Lista para aprobar un escenario

- [ ] Se entiende para qué sirve el lugar en tres segundos.
- [ ] Hay una luz principal y se ve de dónde viene.
- [ ] No hay sombras negras.
- [ ] Los objetos se apoyan, se unen y muestran uso.
- [ ] El papel no parpadea ni resbala al mover la cámara.
- [ ] El personaje conserva solo su propio acabado: no recibe la tinta ni el papel del escenario, y no tiene sombras duras en la cara.
- [ ] Nada atraviesa a nadie, probado en movimiento.
- [ ] Al lado de la lámina, parece del mismo juego.
- [ ] Cada modelo externo tiene su licencia y su autor anotados.

## 8. Qué está disponible hoy

El código completo (`src/scenes/llegada/ilustracion.ts`, `superficie.ts`) está en `feat/little-giant-leap`, que ya está subida. No se probó el rendimiento en teléfonos reales.

Créditos de las capturas: el personaje de la nave usa cabeza, pelo, ojos y botas de "Space Adventure", y el cuarto del sueño usa ese mismo kit, de LowPolyBoy, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), con cambios. Cuerpo: MakeHuman, CC0.
