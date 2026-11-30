# Registro de uso de IA

El formulario de entrega pide describir cómo se usaron herramientas de IA (texto exacto de la política: sin confirmar, ver [reglas.md](reglas.md)). Este registro es la fuente de esa descripción. Santiago lo revisa antes de enviar.

Cada persona añade una fila cuando empieza a usar una herramienta o un modelo para algo nuevo. Solo hechos: no se anota lo que no se sabe.

## Desarrollo (herramientas del equipo)

| Persona | Herramienta | Modelo | Para qué | Desde |
|---|---|---|---|---|
| Santiago (`kcitas`) | Claude Code | Fable 5.2 | Orquestación: leer el repo, documentos de coordinación de la víspera (roles, modelos, este registro, borrador de criterios del pitch) | 13 nov |
| Santiago (`kcitas`) | Claude Code | Fable 5.1 / 5.2 y Opus 5.5 (subagentes Haiku para lecturas) | Coordinación del 13 nov: roles y documentos, misión 1 de Jezero en `design/` y `missions/` (polvo, dilema, módulos, tarjetas de ciencia, prueba de parejas), textos en/es, revisión de PRs y resolución de conflictos | 13 nov |
| Santiago (`kcitas`) | Claude Code | Fable 5.1 / 5.2 y Opus 5.5 | 14 nov: infraestructura (Worker con pantalla y API, despliegue automático, login opcional y progreso en D1), arreglo del motor para que la ruta dorada se pueda ganar (#134), fuentes de las tarjetas de ciencia (#138), orquestación y simulaciones de los PRs antes de fusionarlos | 14 nov |
| Santiago (`kcitas`) | Claude Code | Opus 5.5 (subagente para leer páginas web) | 14 nov, noche: ciclos de orquestación (verificar develop y la semilla dorada, revisar PRs e issues, cerrar issues ya resueltos), ajustes de texto de #157 que pidió Santiago, precisiones de datos del pitch (#161) y segundos del video en `pitch/criterios.md`. | 14 nov |
| Santiago (`kcitas`) | Claude Code | Fable 5.2 | Prototipo 3D de Jezero fuera del repo (Blender, a partir del DEM de Mars Trek); no integrado | 13 nov |
| María Paula (`Paulasaah`) | Claude Code | Opus 5.5 | Reorganización de la dirección visual en `docs/referenciapau/`, D6 y D7, prompts por rol, verificación del enunciado del reto | 14 nov |
| María Paula (`Paulasaah`) | Codex | Modelo seleccionado en su sesión | Integración de modelos existentes de develop, pruebas y plan de trabajo para Santiago y María Paula. El plan asigna Haiku a lectura, Opus a implementación y Fable a auditoría futura; no afirma que hayan ejecutado este PR. | 15 nov |
| UI de Colonia Marte | OpenCode | GPT-6.2 Sol | Integración de ilustraciones de Codex ya entregadas en la intro y portada de `/play`; pruebas y capturas EN/ES. | 27 nov |
| UI de Colonia Marte | OpenCode | GPT-6.2 Sol | Restauración de la composición aprobada del menú y adaptación a la selección de idioma; ajuste de movimiento y verificación visual EN/ES. | 27 nov |
| Santiago (`kcitas`) | Claude Code con el conector de ElevenLabs | `eleven_v4`, `eleven_music_v2_5`, `eleven_text_to_sound_v3` | 26 y 27 nov: voces en inglés y español, música y efectos de `colonia-marte/` | 26 nov |
| _(por confirmar con su autor)_ | por confirmar | por confirmar | Investigación del 2 nov en `docs/reglas.md` y `docs/science/fuentes.md` | 2 nov |

## Dentro del juego

| Uso | Modelo | Qué hace y qué no |
|---|---|---|
| Clasificador de órdenes | por decidir (Qwen flash vs DeepSeek flash, D4) | Solo clasifica la frase del niño en JSON estricto. No ve el estado del juego, no inventa números y no redacta respuestas: los expertos son código con plantillas. El juego funciona sin él. |

## Assets generados con IA

| Pieza | Herramienta | Licencia registrada en `assets/LICENCIAS.md` |
|---|---|---|
| Voces de la colonia en inglés y español (`colonia-marte/public/audio/voz/`) | ElevenLabs, `eleven_v4`, voces de su biblioteca | Licencia comercial del plan Starter; no es abierta |
| Música de la colonia (`colonia-marte/public/audio/musica/`) | ElevenLabs, `eleven_music_v2_5` | Plan Starter; la música tiene términos propios |
| Efectos de la colonia (`colonia-marte/public/audio/efectos/`) | ElevenLabs, `eleven_text_to_sound_v3` | Plan Starter |

**POR VERIFICAR:** si estas licencias permiten tener los archivos en un repositorio público (ver `colonia-marte/docs/audio/PEDIDO-ELEVENLABS.md`).

## Lo que la IA no hace

- No presenta nada como "según NASA": los datos reales salen de las fuentes citadas en [science/fuentes.md](science/fuentes.md).
- Ningún agente hace merge: cada cambio lo revisa y lo fusiona un humano.
