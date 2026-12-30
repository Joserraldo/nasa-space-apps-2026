# Apertura bilingüe de Jezero Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Elegir idioma, recuperar desde la Tierra la señal de Jezero y reconocer el delta al tomar el mando de la nave.

**Architecture:** Reutilizar `loadStartupSettings` y el selector inicial. Añadir una secuencia interactiva solo al iniciar una partida nueva. Entregar la decisión solar a `decidirEnIntro` y la entrada al puente a C1, sin crear una segunda partida.

**Tech Stack:** TypeScript, DOM, escena existente `nw-15`, Vitest, Playwright.

**Spec:** [Biblia Jezero, primeros tres minutos](../../biblia-jezero.md).

## Global Constraints

- Inglés y español desde el inicio. Inglés primero en los catálogos, español neutro después. Ningún texto incrustado en imágenes.
- Niños de 7 a 10 años. Una instrucción por vez, sin cuenta atrás. Subtítulos disponibles sin síntesis de voz.
- La Tierra y la exploración robótica son el contexto histórico; la expedición es una simulación futura.
- Preservar los guardados C1–C3. No alterar el comedor ni producir el tráiler independiente en esta entrega.

## Review Focus

1. La primera partida no debe hablar antes de elegir idioma.
2. Una preferencia guardada no debe perderse al recargar.
3. Un destino incorrecto debe permitir otro intento sin reiniciar.
4. Saltar o pulsar dos veces no debe duplicar la decisión ni el audio.
5. Sin voz o con movimiento reducido se debe poder llegar al puente.

---

### 1. Idioma antes de la primera señal

**Archivos:** `src/game/main.ts`, `data/story/i18n/en.json`, `data/story/i18n/es.json`, `tests/unit/game-i18n.test.ts`. Consumir `traducir` y `loadStartupSettings` sin cambiar su contrato.

- [ ] Agregar al test existente, importando `traducir` de `../../src/game/i18n`:

```ts
it("localiza la primera acción de la misión", () => {
  expect(traducir("en", "jezero.signal")).toBe("Recover the signal");
  expect(traducir("es", "jezero.signal")).toBe("Recupera la señal");
});
```

- [ ] Ejecutar `npx.cmd vitest run tests/unit/game-i18n.test.ts`. Confirmar que falla por la clave ausente.
- [ ] Añadir las dos traducciones del test y las parejas siguientes con prefijo `jezero.`. La pantalla consume `t("jezero.signal")` tras la elección, nunca el idioma detectado antes de confirmar.

| Clave | English | Español |
|---|---|---|
| training | Jezero training: a future mission simulation | Entrenamiento Jezero: simulación de una misión futura |
| route | Choose where the rover should go. | Elige adónde debe ir el vehículo explorador. |
| send | Send route | Envía la ruta |
| delay | Signals take time. Let's fast-forward. | La señal tarda en llegar. Adelantemos el tiempo. |
| moon | Artemis explores the Moon to help us prepare for Mars. | Con Artemis exploramos la Luna y nos preparamos para viajar a Marte. |
| future | Imagine a future mission to Mars. | Imagina una misión futura a Marte. |
| delta | Commander, do you recognize this place? | Comandante, ¿reconoces este lugar? |
| hint | Look for the fan shape. | Busca la forma de abanico. |
| found | It's Jezero. This time, we're on our way. | Es Jezero. Esta vez vamos nosotros. |

- [ ] Repetir el test y verificar en `/play` con almacenamiento vacío y sin `?lang`: selector antes del menú y de cualquier locución. Elegir español con navegador inglés y viceversa. Recargar y comprobar `document.documentElement.lang` y la primera acción.

### 2. Ruta autónoma y reconocimiento del delta

**Archivos nuevos:** `src/game/prologo.ts`, `tests/unit/prologo.test.ts`. Producir `avanzar(paso: Paso, accion: Accion): Paso`.

- [ ] Escribir el contrato y ejecutarlo con `npx.cmd vitest run tests/unit/prologo.test.ts`. Debe faltar el módulo.

```ts
import { expect, it } from "vitest";
import { avanzar } from "../../src/game/prologo";
it("exige marcar antes de enviar y permite corregir", () => {
  expect(avanzar("mapa", "enviar")).toBe("mapa");
  expect(avanzar("mapa", "marcar")).toBe("ruta");
  expect(avanzar("ruta", "enviar")).toBe("viaje");
  expect(avanzar("puente", "otro")).toBe("pista");
  expect(avanzar("pista", "delta")).toBe("alerta");
  expect(avanzar("alerta", "delta")).toBe("alerta");
});
```

- [ ] Implementar y volver a ejecutar el test:

```ts
export type Paso = "senal"|"mapa"|"ruta"|"viaje"|"puente"|"pista"|"alerta";
export type Accion = "recuperar"|"marcar"|"enviar"|"llegar"|"otro"|"delta"|"saltar";
const pasos: Record<Paso, Partial<Record<Accion, Paso>>> = {
  senal: { recuperar: "mapa" }, mapa: { marcar: "ruta" },
  ruta: { enviar: "viaje" }, viaje: { llegar: "puente", saltar: "puente" },
  puente: { otro: "pista", delta: "alerta" },
  pista: { delta: "alerta" }, alerta: {},
};
export function avanzar(paso: Paso, accion: Accion): Paso {
  return pasos[paso][accion] ?? paso;
}
```

### 3. Unir Tierra, viaje y puente

**Archivos:** `src/game/main.ts`, `src/ui/organisms/prologo-jezero.ts` y `src/ui/organisms/prologo-jezero.css` nuevos, `src/game/intro-ilustrada.ts`, `data/story/intro.json`, `data/shots/intro.json`. Consumir `avanzar`, `t`, la voz del mezclador y la escena `nw-15`. Conservar las opciones `refugio` y `escudo` de la alerta.

- [ ] En Playwright, tras elegir español y nueva partida, comprobar el fallo de `await page.getByRole("button",{name:"Recupera la señal"}).click()` con la intro anterior.
- [ ] Montar la consola con botones accesibles para señal, destinos y envío. Usar una vista esquemática del delta; dibujar la trayectoria pasando alrededor de una roca según el destino. Al enviar, mostrar la demora comprimida, Luna y futuro. La opción de saltar omite el viaje, no el reconocimiento ni la decisión.
- [ ] Compartir la silueta del delta entre consola y mesa del puente. Presentar una pista superpuesta al fallar. Al acertar, retirar la consola y continuar directamente con la alerta de Vera sin repetir la introducción anterior. Conservar los identificadores de tomas sincronizados y la decisión al final. Cancelar audio, eventos y transiciones al salir.

```ts
let paso: Paso = "senal";
function actuar(accion: Accion, pintar: (s: Paso) => void) {
  const siguiente = avanzar(paso, accion);
  if (siguiente === paso) return;
  paso = siguiente;
  pintar(paso);
}
```

- [ ] Verificar en `/play` en inglés con teclado y en español con pantalla táctil. Hacer doble pulsación en enviar, saltar el viaje, fallar el delta y corregir. Repetir sin síntesis y con reducción de movimiento: usar cortes estáticos, subtítulos y avance manual. Confirmar una única decisión solar, entrada a `c1-despertar` y continuación de una partida guardada sin repetir el prólogo.
- [ ] Ejecutar `npx.cmd tsc --noEmit`, `npm.cmd test` y `npm.cmd run build`. Comparar con los fallos previos C4, invernadero y MI-01. Registrar capturas, tiempo hasta control y fluidez a 1080p; separar observación técnica de comprensión infantil. Actualizar `docs/CHECKPOINT.md` y Engram.
