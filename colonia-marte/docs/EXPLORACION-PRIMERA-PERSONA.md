# Primera persona en la campaña

La exploración es una forma de llegar a las decisiones existentes del juego, no otro sistema de misiones. Caminar, mirar o inspeccionar no pasa turnos. El consumo de energía, agua y demás consecuencias sigue a cargo del motor, y solo cambia cuando el niño confirma la acción correspondiente. No se cambió la intro ni se incorporaron ramas de arte.

## Probar

1. Instalar dependencias con `npm ci` en la raíz y en `colonia-marte`.
2. Ejecutar `npm run dev` en `colonia-marte`.
3. Abrir `/play?explorar=1&lang=es`. Sin el parámetro se conserva el recorrido habitual.
4. Moverse con WASD/flechas; mirar arrastrando o con Q/R; interactuar con E o con el marcador al estar cerca. En táctil, arrastrar del lado configurado para el joystick para moverse y del lado opuesto para mirar.

## Qué se conecta en la base

| Tramo | Interacciones de esta iteración | Qué comprueba el niño |
| --- | --- | --- |
| C1, nave | Mandos, mesa y reservas del refugio | Inspecciona qué hay entre la tripulación y la pared y contrasta esa evidencia con Iris. |
| C2, Jezero | Estación exterior y refugio cuando corresponde según la ruta existente | Mantiene la lectura real del escudo y los efectos de la decisión sobre los recursos. |
| C3, cultivos | Mapa, reciclador, bandeja y despensa | Relaciona agua, luz y reservas con el cultivo y conserva las decisiones de cosecha. |

La locomoción usa aceleración, frenado, paso fijo y colisión de un cuerpo de radio fijo con volúmenes del corredor. En Jezero, la altura sale del mismo terreno que ya usa el render. Las colisiones no son por triángulo y no se simulan gravedad ni objetos sueltos. Al acercarse, el marcador hace una transición corta; el balanceo de pasos es leve y se desactiva junto con la animación con movimiento reducido.

## Cambiar una sala sin rehacer la misión

`src/game/zonas-explorables.ts` define por sala el punto de entrada, orientación, límites, volúmenes sólidos y ancla del objeto. Al recibir el layout definitivo se actualizan esos datos y se verifica que el punto se alcanza sin atravesar muebles. El ID de sala, las claves de UI y los eventos del motor se conservan.

Los capítulos C4, C5, final y extras siguen en ramas separadas; no se dan por integrados ni se mezclan aquí. Primero entra el flujo de cada capítulo y su layout; luego se configura su recorrido y se prueba desde su preparación hasta el efecto de la decisión. No basta con que el jugador pueda caminar en esa sala.

## Verificación automatizada

- `npx vitest run tests/unit/game-exploracion.test.ts`: verifica alcance y entradas para todas las salas que usa la campaña actual, colisiones, frenado, consistencia a distintas tasas y altura del terreno.
- `npx playwright test campana-primera-persona` con el servidor de `colonia-marte` en marcha: abre partidas reproducibles en el refugio, Jezero y el invernadero para comprobar interacción por proximidad y que el motor no cobre turnos al caminar.
- Falta prueba en dispositivo táctil físico y una sesión con niños para validar si el acompañamiento les permite explicar qué observaron y por qué eligieron.

## Salidas físicas

Dentro de un capítulo, una decisión que cambia de sala activa un traslado. Se mantiene la sala de origen y el HUD señala el acceso al destino; la pista puede doblar alrededor de los muebles. La interacción de puerta requiere proximidad y no ejecuta otra acción del motor. El traslado se conserva al pausar o continuar una partida. Entre capítulos se conserva la transición de historia con su propia tarjeta.

`src/game/recorrido-salas.ts` define las puertas con su punto de interacción y resuelve la guía local usando los mismos límites y colisiones que caminar. Esos puntos se revisan junto al layout de Antigravity; no forman un mapa continuo único. La vista original sigue disponible sin `explorar=1`.
