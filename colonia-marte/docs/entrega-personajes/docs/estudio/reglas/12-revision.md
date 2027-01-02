# Revisión

**Lo más importante: quien revisa no arregla.** Mide, mira e informa. Dos controles distintos, en este orden.

## 1. Control técnico: números
| Pieza | Herramienta |
|---|---|
| Malla de personaje o ropa | `docs/herramientas/revisar_malla.py` |
| Doblez | `docs/herramientas/probar_doblez.py` |
| Prenda de Luna: cruces y pliegues | `docs/capturas/nina-ropa-v3/control.py` |
| Escena: choques, flotantes, cables | `docs/herramientas/revisar_escena.py` |
| Juego: cuadros y tirones | `docs/herramientas/jugar/jugar.mjs` |

Responde una tabla: qué, valor, tope, **PASA**, **NO PASA** o **NO REVISADO**. Un solo NO PASA detiene la pieza.

Antes de creer un cero, comprobar que la prueba de verdad corrió y que falla con una versión que se sabe mala.

## 2. Revisión visual: la captura contra la referencia
1. Abrir la foto real o lo aprobado, y la captura, **en la misma cámara**.
2. Releer las líneas de `docs/restricciones-visuales.md` sobre esa pieza.
3. Mirar de cerca y por los cuatro lados: líneas que no coinciden, cosas que flotan o se cruzan, huecos negros, textura estirada, sombras sin apoyo.
4. Informar **hasta cinco** defectos, el más grave primero, cada uno con captura y lugar. Si no hay, decir que no hay. No inventar para llenar.

## 3. María Paula
Una sola pregunta por vez, con la pieza y su referencia al lado. Su respuesta se guarda con `docs/herramientas/registrar.py`.

Su rechazo se convierte en una regla del proceso **con una forma de medirla**. Así el próximo agente ya la sabe.
