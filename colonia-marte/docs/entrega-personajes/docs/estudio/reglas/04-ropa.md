# Ropa y física de la tela

**Lo más importante: la prenda se corta y se cose; los pliegues los hace la física.** No se infla el cuerpo ni se dibujan arrugas a mano.

## Orden
1. **El cuerpo ya tiene huesos.** El manual ata la prenda al esqueleto primero y calcula la tela después.
2. **Molde plano**, en metros, con margen y forma de prenda real. Un pantalón lleva tiro trasero más largo y rodilla con forma.
3. **Coser:** líneas sueltas entre bordes (*Sewing*), con *Max Sewing Force* mayor que 0. En 0 no tiene límite y el manual avisa que se vuelve inestable.
4. **Choques:** tabla de abajo. La prenda empieza **afuera** del cuerpo: si arranca cruzada, la simulación es inestable.
5. **Soltar** con la gravedad del lugar y mirar en gris, por los cuatro lados.
6. **Mover:** desde la pose de armado, de a poco. Los saltos rompen el cálculo.
7. **Malla liviana** del mismo molde, pesos aprendidos de la tela y formas correctivas.

## Ajustes que importan
| Ajuste | Valor | De dónde sale |
|---|---|---|
| *Collision* en el cuerpo | **último** modificador, después del esqueleto | manual |
| *Cloth* en la prenda | **debajo** de *Armature* | manual |
| *Object Collisions, Distance* | 1,8 a 2,2 mm | medido acá. De fábrica son 15 mm: la ropa flota |
| *Self-Collisions* | encendido. **De fábrica viene apagado** | manual y Blender 5.3 |
| *Quality* / *Collision Quality* | 7 / 3; de fábrica, 5 / 2 | medido acá |
| Gravedad | 3,71 m/s² | Marte |
| *Speed Multiplier* (`time_scale`) | `1 / (fps × 0,0319)` | medido: `docs/capturas/tripulacion-v2/prueba_gravedad.py` |
| Rigidez al doblado del pantalón | 3000. De 3 a 40 se arruga como papel | medido en `nina-ropa-v3` |

Si atraviesa: primero subir *Quality*, no la distancia. Más distancia da aspecto de tela en el aire.

## Topes
| Qué | Tope |
|---|---|
| Cruces con el cuerpo, las botas y consigo misma | 0, parada, agachada, subiendo y dando un paso |
| Ropa del juego contra la tela calculada | 5 mm en la mitad de los puntos, 15 mm en el 95 % |
| Estiramiento en el 95 % de las líneas | menos de 1,5 |
| Triángulos en el archivo de Blender | 0 |
| Caras por prenda | 1.500 a 5.000 |

**No se aprueba quieta.** Las cuatro poses son obligatorias.

## Ya falló
- Inflar el cuerpo: se ve como piel gruesa.
- Poner red nueva sobre pliegues viejos: no es diseñar la prenda.
- Copiar los pesos de la piel sin corregirlos: se deforma al moverse.
- Cambiar la malla mientras corre la tela: Blender empieza de nuevo en cada cuadro.
- El pantalón de Luna pasa parado y **falla doblado** (53 a 129 cruces). Lo próximo es el molde, no los números.

## Dos sistemas de tela en Blender 5.3
| | *Cloth* (el de siempre) | *Cloth Dynamics* (nuevo, 5.2) |
|---|---|---|
| Estado | estable | **experimental**, puede cambiar entre versiones |
| Cálculo | resortes | XPBD, con nodos |
| Choques | *Collision* | *Collider*, con cualquier malla cerrada |
| Trae | costura, presión, sujeción | sujeción, estirado, doblado, rasgado |
| Uso acá | **producción** | una prueba aparte, con la misma prenda |

Está instalado en esta computadora. **No se probó con ropa**, y sus notas no mencionan costura.

## En el juego
La tela no se calcula en vivo: va con huesos y formas guardadas. Lo que cuelga, con un péndulo a 3,71 m/s².

## Fuentes
- https://docs.blender.org/manual/en/latest/physics/cloth/introduction.html · https://docs.blender.org/manual/en/latest/physics/cloth/examples.html
- https://docs.blender.org/manual/en/latest/physics/cloth/settings/collisions.html · https://docs.blender.org/manual/en/latest/physics/cloth/settings/shape.html
- https://docs.blender.org/manual/en/latest/physics/collision.html
- https://developer.blender.org/docs/release_notes/5.2/physics/
- Propias: `docs/capturas/nina-ropa-v3/NOTAS.md`, `docs/capturas/tripulacion-v2/NOTAS.md`
