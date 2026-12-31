# Panorama del proyecto al 2026-11-28

Lo más actual que tenemos, con la fuente de cada dato. Si algo de aquí choca con `ESTADO-PARA-JOSE.md` (rama `origin/feat/ui-colonia-marte`, carpeta `colonia-marte/docs/`), manda ese documento.

Marcas: **V** = comprobado por María Paula o su Claude contra el repo o la fuente. **D** = dicho por un documento o un agente, sin comprobación propia.

## 1. El reto

Fuente: `docs/referenciapau/RETO.md` y `PLAN.md` (rama `develop`).

1. Juego web donde **niños de 7 a 12 años** manejan una base en la Luna o en Marte. **V**
2. Decisiones reales sobre **soporte vital, blindaje contra radiación, presupuesto de energía, producción de comida y retraso de comunicaciones**, viendo sus consecuencias. **V**
3. **Ninguna decisión gratis**: cada una enseña algo verdadero del espacio profundo. **V**
4. **Datos abiertos reales de NASA** con la fuente visible y **sin presentar datos estáticos como en vivo**. **V**
5. Un prototipo que funcione y deje claro el compromiso (trade-off). **V**

Criterios que el propio `RETO.md` §5 subraya: la intro se puede saltar y el primer costo visible llega antes del minuto; la pantalla final sirve a padres y docentes («qué aprendimos hoy»); toda función que no apunte a un criterio es candidata a recorte. **V**

`PLAN.md` añade: «solo web, sin descargas ni cuentas», 3 recursos (energía, soporte vital, blindaje) y la regla de oro «cada acción mueve al menos dos medidores». **V**

## 2. Público

Fuente: `colonia-marte/docs/DISENO-JUEGO.md` §1 (rama `origin/feat/ui-colonia-marte`).

- Rango del reto: 7 a 12. **Núcleo de diseño: 7 a 10.** Los 11 y 12 se cubren con dificultades media, difícil y hardcore. **V**
- Etapa: operaciones concretas (razona con objetos e imágenes; le cuesta lo abstracto). Lectura muy desigual a los 7 u 8 años. **V** (citas de Piaget vía Simply Psychology y NN/G en ese documento)
- Juegan sobre todo Roblox y Minecraft; el documento traduce sus bucles (cultivar, cuidar, personalizar, recorrer, construir) sin copiar nada. **V**
- Reglas R1 a R10 de §1.3 (texto con voz y 12 palabras o menos, recursos como objetos, objetivo siempre visible, hacer en el lugar, fallar sin castigo, 2 o 3 opciones, capítulos de 10 a 15 minutos, historia al servicio de lo que se enseña, sin escribir, términos explicados en contexto). **V**

## 3. Qué existe y en qué estado

| Parte | Estado | Fuente |
| --- | --- | --- |
| Campaña | 5 capítulos más final en Marte (DV-01): El viaje, Llegada a Jezero, Comida para todos, La gran tormenta de polvo, Silencio con la Tierra, Llegan las familias | `DISENO-JUEGO.md` §4.1, `DECISIONES.md` **V** |
| Intro | Diseño de 7 tomas (60 a 90 s). La intro ilustrada 2D y la portada **no son finales**: la pantalla de inicio se rechazó 3 veces | `DISENO-JUEGO.md` §3.3; `ESTADO-PARA-JOSE.md` §3 **D** |
| C1 y C2 | En guion JSON (escenas, hablante, respuestas con costo). Versión publicada: `origin/feat/ui-conectar-colonia` (anterior; la historia cambió). La vigente está en copias locales | verificación propia **V** |
| C3 | Código hecho pero **mezclado con la interfaz** en la misma rama: no se publica | `ESTADO-PARA-JOSE.md` §3 **D** |
| C4, C5 y final | **Solo esquema aprobado**: `contexto/HISTORIA-C3-C5.md`. Nada programado | ese archivo; `ESTADO-PARA-JOSE.md` §5 **V** |
| Tripulación | Tess (ingeniera), Nia (doctora), Vera (meteoróloga), Teo (matemático), Iris (rover compañera, 4 niveles: guía, pistas, dañada, desconectada), Control de Misión | `DISENO-JUEGO.md` §3.2, DV-02 **V** |
| Jugador | Astronauta junior con **retrato 2D**; no hay modelo 3D ni personalización (CH-01 a CH-05 y CH-10 no existen) | `ESTADO-PARA-JOSE.md` §5 **D** |
| Voces | C3: 84 líneas con ElevenLabs que **nadie escuchó**. C4 a final: no existen. La voz de Teo no está aprobada. Si una grabación falla, suena la voz del navegador | `ESTADO-PARA-JOSE.md` §2 y §5 **D**; commit en `feat/ui-conectar-colonia` **V** |
| Interfaz | Rondas en curso y sin aprobar: **no se publica**. Sus reglas fijas están en `ACUERDO-DE-TRABAJO.md` §3 | `ESTADO-PARA-JOSE.md` §3 **D** |
| Salas | 21 planeadas (NW-01 a NW-19, AP, comedor). **20 construidas**; falta NW-11 (almacén, P3) | layouts en la copia de salas de María Paula **V** |
| Salas aprobadas | NW-08, NW-09, NW-12. Publicadas en versión anterior: comedor, NW-01, 02, 05, 13, 14, 15, 16, 17 | `ESTADO-PARA-JOSE.md` §2 **D**; rama de Santiago **V** |
| Salas sin aprobar | Segunda pasada: NW-03, 04, 06, 07, 10, 18, 19 y AP. Carbon (Antigravity) las integró en el juego **sin revisión** | `ESTADO-PARA-JOSE.md` §1 y §3 **D** |
| Salas sin uso | NW-03, 04, 06, 07, 10, 13, 18, 19 y AP existen pero **nada las llama** todavía | `ESTADO-PARA-JOSE.md` §5 **D** |
| Zonas exteriores | Distrito base, energía, comunicaciones, polo y refugio: **aprobadas**, pero en escenas propias, **no dentro** de los layouts de C4 y C5 | `ESTADO-PARA-JOSE.md` §2 y §5 **D** |
| Inventario | `INVENTARIO.md`: 201 elementos; 161 registrados en el kit. Faltan NW-11, CH-01 a CH-08, CH-10 y los preajustes de luz AMB | `ESTADO-PARA-JOSE.md` §5 **D** (María Paula volcó el registro real) |
| Movimiento del jugador | Por toques; **caminar por la colonia no está conectado** al juego | `ESTADO-PARA-JOSE.md` §5 **D** |
| Pruebas en dispositivos | Interrumpidas; falta una ronda nueva y un **iPad real** | `ESTADO-PARA-JOSE.md` §3 **D** |
| Misiones de la versión anterior | Ramas `feat/frente-e-misiones-*` (16 nov) | remoto **V** |

## 4. Stack

Fuente: `colonia-marte/docs/ESPECIFICACION-TECNICA.md` §1 y `colonia-marte/package.json` (rama `origin/feat/ui-colonia-marte`). **V**

| Capa | Qué |
| --- | --- |
| Plataforma | **Navegador** (PC, iPad y celular en horizontal). Sin app, sin descargas, sin cuentas |
| Lenguaje y build | TypeScript 7.0.2, Vite 8.3.8 |
| 3D | `three` **fijado en 0.187.0**, WebGL2, `postprocessing` 6.39.6, `n8ao` 2.1.0, `three-mesh-bvh` 0.10.0 |
| Escenas | Geometría **procedural** en Three.js (kit modular de piezas, salas como layouts JSON) |
| Personajes humanos | **Blender** (único uso), exportados a GLB y comprimidos |
| Interfaz | DOM y CSS sin framework, con i18n (inglés base, español) |
| Cámara | Sistema de tomas en JSON (`src/camera/player.ts`) |
| Sonido | Efectos sintetizados con Web Audio; voces grabadas o voz del navegador |
| IA de la tripulación | Solo desde serverless; clasifica en JSON estricto y el código responde; nunca inventa números (`CLAUDE.md` de la raíz) |
| Pruebas | Vitest, Playwright y axe |

## 5. Límites: qué no podemos incluir, o qué cuesta caro

| Límite | Consecuencia para tu diseño | Fuente |
| --- | --- | --- |
| Presupuesto por fotograma: 150 draw calls (máximo 300), 8 materiales, 1 luz con sombra; 40 draw calls por sala y 50 por zona | Nada de multitudes, partículas densas, fluidos realistas ni muchas luces. Escenas pequeñas y legibles | `ESPECIFICACION-TECNICA.md` §7.3; prompts de Carbon **V** |
| Descarga inicial: objetivo 25 MB, máximo 40 MB | **Nada de video** para las cinemáticas: tomas de cámara en tiempo real o ilustraciones 2D | `ESPECIFICACION-TECNICA.md` §7.3 **V** |
| El juego ya va justo: OpenCode midió p95 de 62 a 99 ms por fotograma con la CPU 4 veces más lenta, y la oclusión ambiental tarda de 7 a 18 s por sala | Cada efecto nuevo se mide antes de aceptarlo | informe de OpenCode y prompt de Carbon **D** |
| Caminar libre no está conectado; el juego avanza por toques | No diseñes misiones que dependan de recorrer libremente. Usa objetos tocables y la lista de lugares en 2D (R4 con respaldo 2D) | `ESTADO-PARA-JOSE.md` §5 **D** |
| Personajes humanos solo con Blender; el jugador es un retrato 2D | Un personaje 3D nuevo o la personalización es **muy caro**: propónlo solo con justificación fuerte (pregunta 2 del `PROMPT.md`) | `ESPECIFICACION-TECNICA.md` §1 **V** |
| Cada sala u objeto nuevo es trabajo de arte de María Paula | Prefiere **reutilizar** las 20 salas, las zonas aprobadas y las 161 piezas registradas | `PANORAMA` §3 |
| Cada línea de voz nueva es una grabación, con licencia por revisar (ElevenLabs de pago) | Pocas líneas, cortas; el texto siempre va también en pantalla | `ESTADO-PARA-JOSE.md` §6 **D** |
| Navegador: el audio solo arranca después de un gesto del usuario; la vibración no funciona en iOS Safari | La intro no puede depender de sonido antes del primer toque; la vibración es opcional | regla de la plataforma web; verificar en dispositivo **D** |
| Privacidad: sin cuentas, sin guardar audio de menores, sin datos personales ni claves en el navegador | Nada de perfiles en línea, rankings con nombre ni grabar la voz del niño | `CLAUDE.md` de la raíz y `PLAN.md` **V** |
| Datos de NASA estáticos | Se presentan como «datos reales, no en vivo», con fuente | `RETO.md` §1 **V** |
| Idioma | Inglés base y español neutro; ningún texto quemado en el código | `CLAUDE.md` de la raíz **V** |
| Franquicias | Nada de personajes, nombres ni estética de franquicias existentes | `CLAUDE.md` de la raíz **V** |

## 6. Lo que es barato y conviene usar

- Las **20 salas** construidas y las **zonas exteriores aprobadas**.
- Las **161 piezas** registradas del kit.
- **Tarjetas 2D**, íconos y textos con voz.
- Los **sonidos sintetizados** que ya existen (`boton`, `clic`, `aceptada`, `rechazada`, `gasto`, `beneficio`, `recursoBajo`, `alerta`, `iris`, `mapa`, `confirmar`, `paso`...).
- Los **estados de Iris** (anillo, pantalla) y los **ambientes** (día despejado, día con polvo, noche).
- **Tomas de cámara** sobre escenas que ya existen.
