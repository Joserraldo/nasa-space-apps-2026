# Voces pendientes de grabar

**Por qué existe:** la voz grabada se busca por el **texto exacto** (`colonia-marte/src/audio/archivos.json`), no por la clave. Toda línea nueva o cambiada queda sin grabación y suena con la voz del navegador hasta que se regrabe (hallazgo H7 de la Parada 1).

**Rama:** `feat/historia-mecanicas`. **Autor:** José. **Actualizado:** 2026-11-28.

## Claves nuevas (no se cambió ninguna existente)

| Clave | Inglés | Español | Pieza | Commit |
| --- | --- | --- | --- | --- |
| `juego.costo.sube.energia` | Power up | Sube la energía | 1, costo visible | 65c2c94 |
| `juego.costo.baja.energia` | Power down | Baja la energía | 1 | 65c2c94 |
| `juego.costo.sube.aire` | Air up | Sube el aire | 1 | 65c2c94 |
| `juego.costo.baja.aire` | Air down | Baja el aire | 1 | 65c2c94 |
| `juego.costo.sube.escudo` | Shield up | Sube el escudo | 1 | 65c2c94 |
| `juego.costo.baja.escudo` | Shield down | Baja el escudo | 1 | 65c2c94 |

## Líneas compuestas

Con la pieza 1, la voz de cada tarjeta pasa a ser «texto de la respuesta + costo» (por ejemplo, «Use the shelter. Power down, Air down, Shield up.»). Ese texto completo no coincide con ninguna grabación existente. Dos caminos, a decidir con Santiago:

1. Grabar solo las 6 frases de costo y que el reproductor encadene «respuesta» + «costo» (requiere cambio en el audio, fuera de mi carpeta).
2. Grabar cada combinación (unas 20 por capítulo): caro y frágil.

Recomendado: el 1.

## Claves que faltan en `agents/i18n` (para la tripulación viva)

Detectadas al conectar `tripulacion.ts`; no se crearon todavía:
- una línea de Tess o Nia para **escudo bajo** y para **aire bajo** (hoy solo existe la de energía baja);
- una línea de recuerdo para **el sitio elegido** (`agentes.recuerdo.*`);
- una línea de Control de Misión ligada al estado del juego.
