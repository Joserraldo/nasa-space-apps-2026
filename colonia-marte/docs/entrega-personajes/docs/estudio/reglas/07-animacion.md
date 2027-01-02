# Animación

**Lo más importante: el movimiento sale entero de una persona grabada.** El código solo lo acomoda al lugar. Dos rechazos por inventarlo con fórmulas.

## Orden
1. **¿De qué grabación sale?** Si no hay, se busca antes de empezar. Licencia leída.
2. **Mostrar la grabación al lado del personaje**, misma cámara y ritmo.
3. Revisar la grabación cruda: un salto del sensor se copia.
4. Pasarla al personaje: rodilla y codo como bisagras, cada pierna por su carril, brazos desde la postura propia.
5. Apoyar los pies y cerrar las manos sobre **la pieza dibujada**, no sobre su caja.
6. Entrada y salida de cada gesto.
7. Mirar de frente, de costado, de atrás y de cerca. Después, dentro del juego.

## Topes, cuadro por cuadro
| Qué | Tope |
|---|---|
| Mano | 8 cm por cuadro |
| Cambio de un cuadro al otro, mano o pie | 3 cm |
| Pie que apoya | no resbala |
| Pecho caminando / corriendo | hasta 5 / 10 grados |
| Cara contra el horizonte | menos de 5 grados |
| Entre tobillos, la niña | 10 cm o más |
| Cuerpo dentro de un objeto | 0 puntos a más de 1 cm |
| Zapato dentro del piso | 0,5 cm |
| Caída en el aire | 3,71 m/s² |

**Pasar los topes no quiere decir que esté bien.** Claude ve cuadros, no movimiento. El sí es de María Paula.

## Ya falló
La lista completa, con causa y comprobación, está en `docs/ERRORES-DE-MOVIMIENTO.md`. Es lectura obligatoria de este agente.

## Lo nuevo de Blender que sirve
- **5.1:** *Gaussian Smooth* limpia una curva sin destruirla. Va primero en la lista de modificadores. No usarlo para tapar un salto sin saber su causa.
- **5.3:** copiar y pegar animación en espacio del mundo, y convertir el modo de rotación.

## Fuentes
- 100STYLE: https://www.ianxmason.com/100style/
- https://developer.blender.org/docs/release_notes/5.1/animation_rigging/ · https://developer.blender.org/docs/release_notes/5.3/animation_rigging/
