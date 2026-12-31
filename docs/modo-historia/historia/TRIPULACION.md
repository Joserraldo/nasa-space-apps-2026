# La tripulación de agents/ en el juego

Autor: José. Fecha: 2026-11-28.

Esta nota dice qué personaje del juego habla con la voz de cada experto del paquete `agents/`, cómo se conecta (`colonia-marte/src/game/tripulacion.ts`) y qué falta en interfaz y cableado. Rama: `feat/historia-mecanicas`.

## Correspondencia

| Personaje | Rol en el juego | Expert de agents | Color | Temas que cubre (según agents) | Ejemplo de clave |
|---|---|---|---|---|---|
| Tess | Ingeniera | `ingeniera` | #D9A04E | Energía, repartirla, reparar equipos; verifica y repara a Iris | `agentes.ingeniera.energia.baja` |
| Nia | Doctora | `doctora` | #75CEBA | Refugio, dosis y salud de la tripulación | `agentes.doctora.refugio.ok` |
| Vera | Experta solar | `meteorologa` | #CC5E58 | Tormenta, pronóstico, destello vs. nube, antena y telemetría | `agentes.escena6.meteorologa.llega` |
| Teo | Matemático | `matematico` | #6F8BC7 | «¿Y si...?»: compara opciones con los números del motor | `agentes.matematico.compara` |
| Iris | IA de la base | `ia_base` | #75CEBA | Guía, preguntas de nivel 2, fallas guionadas de nivel 3 | `agentes.iris.falla.numero` |
| Control | Control de Misión | `control_mision` | #6F8BC7 | Avisos desde la Tierra (voces de la Luna) | sin clave propia en los diálogos de estado |

La voz (audio) de cada personaje no está definida en este paquete; los colores salen de `crew-dialogue.samples.ts` y `hablantes.ts`.

## Teo y control_mision

Teo es `matematico`. En agents ese experto no decide ni aconseja una acción: calcula. `queSiMatematico` y `compararOpciones` leen el estado antes y después de una acción (que calcula el motor sobre una copia) y dicen cuánto sube o baja cada medidor, y qué llega tarde. Por eso en el juego Teo es quien dice «con esto, el escudo pasaría de X a Y» y cierra con «tú decides». Entra en «Pregúntale a la tripulación» como quien compara las opciones, sin defender ninguna. Tiene un tope de usos por misión, que agents ya avisa.

`control_mision` ya tiene su hablante propio (`control`, nombre en `juego.nombre.control`), así que se le asigna ese. Hoy solo aparece en las escenas de la Luna; el clasificador lo conoce, pero `responder` lo trata como `ia_base` cuando duda. No genera reacciones espontáneas por ahora.

## Cómo se conecta

`tripulacion.ts` es el único punto de entrada del juego hacia `agents/` (ruta relativa, como `motor.ts` con engine). Son funciones puras que devuelven claves i18n y una memoria nueva.

- `reaccionDeTripulacion(antes, despues, memoria, ahoraMs)`: una línea espontánea, o ninguna. Hoy cubre tormenta que llega (Vera), equipo averiado (Tess, con propuesta de reparar) y energía baja (Tess).
- Límite de 60 s entre líneas espontáneas. Las de prioridad `alerta` que no se hayan dicho antes se saltan el límite: la tormenta no puede esperar un minuto. Lo no dicho por el límite queda pendiente.
- Sin repetir: cada aviso se anota en `memoria.dichas` (clave, más el equipo si aplica) y no vuelve a salir en la sesión.
- Propone y no aplica: si el diálogo trae `accion`, sale como `propuesta`. Nada se aplica en este archivo; lo ofrece la pantalla y decide el niño.
- Sin red: no se importan ni `clasificarConModelo` ni `conversarConRed`. Todo es plantilla y reglas.
- Claves i18n: ningún texto va quemado. Las claves son de `agents/i18n`, que `game/i18n.ts` ya mezcla.
- La tripulación nunca presiona ni se pone triste: solo se usan las frases de agents, que ya van en ese tono.
- `opinionesTripulacion(estado, dilema?)`: Nia defiende el refugio, Tess el escudo, Vera da el dato y Teo compara. Sin tormenta visible devuelve lista vacía.
- Iris: `fallaDeIris` (solo si está dañada; la 1.ª vez es el número falso), `reparacionDeIris` (Tess compara con el medidor y propone reparar), `preguntaDeIris` y `respuestaDeIris` (nivel 2, siempre saltable).
- Memoria corta: `recordarDecision` guarda las últimas 3 decisiones; `lineaDeMemoria` hace que Nia, Tess o Vera la mencionen una vez con `lineaDeRecuerdo`.

### Claves que faltan en agents/i18n (no se crearon)

- Recurso bajo de escudo o soporte vital: no hay frase propia (solo energía baja). Sugeridas: `agentes.ingeniera.escudo.bajo`, `agentes.doctora.aire.bajo`.
- Recuerdo del sitio elegido: no existe `agentes.recuerdo.*.sitio`; hoy el sitio se guarda pero nadie lo menciona.
- Línea de Control de Misión para estados del juego: ninguna.

## Pendiente de interfaz (para María Paula)

Describo lo que hace falta, no cómo se ve.

- Un botón «Ask the crew» (Pregúntale a la tripulación) en los momentos de decisión (tarjeta de plan, dilema de la tormenta). Al pulsarlo se muestra una opinión por personaje, cada una con su retrato, y las propuestas pueden ser botones que lleven a la misma acción de la escena.
- Un lugar donde pintar una línea espontánea sin cortar el juego: la radio de Iris o un diálogo aprobado de una sola línea con el retrato de quien habla. Las de prioridad `alerta` deberían poder pausar; las de consejo y charla, no.
- Para las fallas de Iris: cómo marcar que el número de Iris no coincide con el medidor (la línea de Tess pone los dos valores en `vars`: `dicho` y `real`).
- Para la pregunta de Iris: tres opciones y un «saltar» visible.

## Cableado pendiente

Nada de esto está hecho: `tripulacion.ts` aún no lo importa ningún archivo del juego. Diff propuesto (no aplicado):

```diff
--- a/colonia-marte/src/game/flujo.ts
+++ b/colonia-marte/src/game/flujo.ts
+import { MEMORIA_TRIPULACION_INICIAL, decisionDePlan, recordarDecision, reaccionDeTripulacion, type MemoriaTripulacion, type Reaccion } from "./tripulacion";
 export interface Juego {
   ...
+  /** Memoria de la tripulación (JSON plano, se guarda con la partida). */
+  tripulacion: MemoriaTripulacion;
 }
 // nuevoJuego: tripulacion: MEMORIA_TRIPULACION_INICIAL
 // decidirEnIntro: tripulacion: recordarDecision(juego.tripulacion, decisionDePlan(plan))
 export interface Paso {
   ...
+  /** Línea espontánea de la tripulación tras este paso, si toca. */
+  reaccion: Reaccion | null;
 }
 // en responder(juego, id, ahoraMs = Date.now()), tras calcular la partida nueva:
+  const { reaccion, memoria } = reaccionDeTripulacion(juego.partida, nueva.partida, nueva.tripulacion, ahoraMs, misionDe(nueva));
+  return { juego: { ...nueva, tripulacion: memoria }, sonidos, rechazada: false, reaccion };
```

```diff
--- a/colonia-marte/src/game/main.ts
+++ b/colonia-marte/src/game/main.ts
+import { opinionesTripulacion } from "./tripulacion";
 // tras cada responder(...):
+  if (paso.reaccion) mostrarLineaDeTripulacion(paso.reaccion.voz); // hablante + lineas -> traducir(idioma, clave, vars)
 // botón «Ask the crew»:
+  const voces = opinionesTripulacion(juego.partida, undefined, misionDe(juego));
+  if (voces.length) mostrarOpiniones(voces);
```

Al cargar una partida guardada sin `tripulacion`, usar `MEMORIA_TRIPULACION_INICIAL` (versión del guardado). `flujo.ts` lo está editando otra pieza ("costo visible"): hay que coordinar antes de aplicar.

## Cómo probarlo

En `colonia-marte/`: `npx vitest run tests/unit/game-tripulacion.test.ts` (16 pruebas), luego `npm test` y `npm run build`. Cubren estado a experto a clave traducida en inglés y español, límite de 60 s, sin repetir, propuesta sin aplicar, fallas de Iris, opiniones con opciones distintas y memoria corta.
