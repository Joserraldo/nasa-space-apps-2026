# Cómo una sala mueve la historia

La sala avisa lo que la niña hizo. La historia responde la tarjeta que corresponde, con las mismas
consecuencias en energía, aire y protección que si la tocara. Código: `src/game/hechos-sala.ts`.

```ts
const r = avisar(juego, { tipo: "panel-abierto" });
juego = r.juego;                 // guardar como siempre
r.sonidos.forEach(...);          // los mismos efectos que una tarjeta
r.dichas;                        // diálogo que se pasó, para decirlo en la sala
r.reacciones;                    // comentarios de la tripulación
r.estado;                        // "aplicado" | "guardado" | "no-alcanza" | "tarde"
```

| Aviso | Capítulo | Equivale a |
| --- | --- | --- |
| `sitio-elegido` (`sitio`) | 2 | Dónde plantar la colonia |
| `panel-abierto`, `agua-conectada`, `escudo-puesto` | 2 | Primer módulo (el panel vale también de segundo) |
| `invernadero-armado`, `antena-apuntada` | 2 | Segundo módulo |
| `iris-revisada`, `iris-reparada` | 2 | Qué hizo con Iris |
| `refugio-cerrado`, `escudo-reforzado`, `tormenta-aguantada` | 2 | La decisión de la tormenta |
| `informe-enviado` | 2 | Enviar el informe (sin recursos, espera un turno) |
| `sello-revisado` (`donde`: `puerta` o `tubos`) | 2 | La tarea mientras llega la respuesta |
| `respuesta-leida` | 2 | Leer la respuesta: cierra el capítulo |
| `agua-conectada` | 3 | Reciclar o conectar el agua |
| `semillas-sembradas`, `plantas-regadas` | 3 | Sembrar y regar |
| `luz-encendida` (`intensidad`: `intensa` o `suave`) | 3 | La luz; con `suave` falta `plantas-cuidadas` |
| `otro-ciclo-de-luz` | 3 | Más luz a una planta ya madura |
| `cosecha-recogida`, `cosecha-guardada` | 3 | Cosechar y guardar: cierra el capítulo |

## Para tener en cuenta

- **Un aviso por cosa que la historia cuenta.** Si en la sala hay tres paneles, abrir los tres y avisar
  tres veces ocupa el primer módulo y el segundo. Decide quien hace la sala.
- **Antes de tiempo no se pierde:** queda en `juego.hechos`, se guarda con la partida y se aplica solo.
  El informe es la excepción: hay que enviarlo cuando toca.
- **Las escenas de solo diálogo se pasan** cuando llega un aviso que las deja atrás. Vienen en `dichas`.
- **El «¿seguro?» se confirma solo.** Para advertirla antes: `riesgoDe(juego, aviso)` da el medidor que
  quedaría en cero.
- **Qué falta:** `esperando(juego)` dice qué avisos moverían la historia ahora (para una luz o una pista).
- Si el capítulo 2 o 3 necesita que ella decida algo sin sala (Iris, por ejemplo), sigue en la tarjeta
  hasta que alguna sala avise.
