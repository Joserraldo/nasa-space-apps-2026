# Catálogo: todo lo que existe para construir el juego

Actualizado: 2026-11-28, sobre `feat/colonia-base-actual`.

Este catálogo es para **diseñar con lo que ya hay**. Muchas piezas existen pero
todavía no tienen lugar en la historia. Darles sentido es trabajo de Jose
(ver `EQUIPO.md`). Integrarlas es trabajo de Jaime.

Estados usados:

- **En el juego**: se ve en `/play` hoy.
- **Registrada sin capítulo**: el juego la puede cargar, pero ninguna escena la usa.
- **Existe sin registrar**: está construida, pero el juego todavía no la conoce.
- **Maqueta**: diseño aprobado o en revisión, todavía fuera del juego.

## 1. Interfaz (UI v2 "Solar Shield")

Referencia visual: `docs/diseno-ui-v2/`. Cada carpeta tiene un `index.html`
que se abre en el navegador. El inventario completo de las 21 piezas, con las
microanimaciones, está en `docs/diseno-ui-v2/INVENTARIO-UI-V2.md`. El estilo
está en `docs/diseno-ui-v2/ESTILO.md`.

| Carpeta | Pantalla | Estado |
| --- | --- | --- |
| `titulo/` | Portada con logo, Jugar, Continuar y credencial del explorador | Maqueta |
| `perfil/` | Acceso: invitado, iniciar sesión o crear cuenta. Elegir y crear explorador | Maqueta |
| `menu-capitulos/` | Carrusel de pósteres por capítulo | Maqueta aprobada |
| `mapa-sw/` | Mapa con lugares, banners y panel | Maqueta aprobada; pasándose al juego |
| `hud-sw/` | HUD: misión, mapa, pausa, vitales, Iris, radio | Pasándose al juego |
| `dialogo-sw/` | Diálogo con retrato y decisiones en píldoras | Pasándose al juego |
| `avisos/` | Bien hecho, dato aprendido, alerta | Maqueta |
| `pausa/` | Pausa, ajustes, accesibilidad, salir | Maqueta; pasándose al juego |
| `carga-resultado/` | Pantalla de carga y resultado del capítulo con parche | Maqueta; pasándose al juego |
| `llegada/` | Llegada del personaje y tutorial en consola | Maqueta |
| `sala-3d/` | Calcomanías y monitores dentro de las salas | Maqueta |
| `movil/` | HUD y diálogo en celular horizontal | Maqueta |

"Pasándose al juego" significa que el código existe en la base pero está
incompleto. Lo informa la sesión de UI; no está revisado en `/play`.

**Regla para mecánicas nuevas:** si una mecánica necesita mostrar algo, primero
se elige una de estas pantallas. Si ninguna sirve, se pide una pieza nueva a
Paula con un boceto o una referencia. No se diseñan pantallas con la UI vieja.

## 2. Salas interiores

Definición en el juego: `src/game/salas.ts`. Layouts: `data/layouts/rooms/`.

| Layout | Sala | Id en `salas.ts` | Uso en la historia | Estado |
| --- | --- | --- | --- | --- |
| `nw-15` | Puente de la nave de tránsito | `nave-puente` | C1 | En el juego |
| `nw-16` | Sala común de la nave | `nave-comun` | C1 | En el juego |
| `nw-17` | Refugio de tormenta de la nave | `nave-refugio` | C1 | En el juego |
| `canteen` | Comedor de la estación | `colonia-despensa` | C3 | En el juego |
| `nw-02` | Invernadero hidropónico | `colonia-invernadero` | C3 | En el juego |
| `nw-12` | Centro de mando de la colonia | `colonia-mapa` | C3 | En el juego |
| `nw-08` | Soporte vital (oxígeno y agua) | `colonia-reciclador` | C3 | En el juego |
| `nw-14` | Refugio contra radiación de la colonia | `colonia-refugio` | Ninguno | Registrada sin capítulo |
| `nw-03` | Garaje de vehículos | `colonia-garaje` | Ninguno | Registrada sin capítulo |
| `nw-04` | Hangar de aterrizaje | `colonia-hangar` | Ninguno | Registrada sin capítulo |
| `nw-06` | Sala de trajes EVA | `colonia-trajes` | Ninguno | Registrada sin capítulo |
| `nw-07` | Enfermería | `colonia-enfermeria` | Ninguno | Registrada sin capítulo |
| `nw-10` | Laboratorio de ciencias | `colonia-laboratorio` | Ninguno | Registrada sin capítulo |
| `nw-18` | Bahía de despliegue de satélites | `nave-satelite` | Ninguno | Registrada sin capítulo |
| `nw-19` | Estación de hielo polar | `colonia-hielo` | Ninguno | Registrada sin capítulo |
| `ap` | Camarote propio | `colonia-camarote` | Ninguno | Registrada sin capítulo |
| `nw-01` | Sala de servidores y cómputo | — | Ninguno | Existe sin registrar |
| `nw-05` | Esclusa y descontaminación | — | Ninguno | Existe sin registrar |
| `nw-09` | Energía y escudo de la colonia | — | Ninguno | Existe sin registrar |
| `nw-13` | Comunicaciones de espacio profundo | — | Ninguno | Existe sin registrar |

Exterior: la colonia en el cráter Jezero (`colonia-exterior`, layout
`data/layouts/colonies/exterior-pilot.json`), usada en C2.

Los layouts con cambios recientes (`ap`, `canteen`,
`nw-03`, `nw-04`, `nw-06`, `nw-07`, `nw-10`, `nw-12`, `nw-13`, `nw-15`,
`nw-16`, `nw-18`, `nw-19`) no tienen revisión final de Paula.

## 3. Personajes

| Personaje | Archivo |
| --- | --- |
| Eva, Nia, Teo, Tess, Vera | `public/models/characters/<nombre>.glb` |
| Cuerpo base | `public/models/characters/base-a.glb` |
| Iris (asistente) | Construida por código: `src/kit/pieces/crew/iris.ts` |

Retratos 2D para los diálogos: `public/ui/portraits/`.

## 4. Piezas 3D del kit

Construidas por código, en `src/kit/pieces/`. Sirven para armar salas nuevas
o para que una mecánica use un objeto concreto.

- **Exterior de Marte** (`mars/`): rover blindado, buggy de reconocimiento,
  camión rover, rover varado, huellas de rover, taladro de hielo, reactor
  Kilopower, banco de baterías, granja solar, conducto de energía, antena de
  comunicaciones, relé, antena de espacio profundo, invernadero, biodomo,
  domo abierto, hábitats, bloque residencial, refugio de regolito, almacén con
  claraboya, módulo polar, torre de mando, torre de entrada, esclusa, hangar,
  garaje, plataforma de aterrizaje, baliza de pista, módulo familiar de
  aterrizaje, tanque de combustible, plaza, calle, faroles, corredor circular,
  rocas, la Tierra.
- **Estación y nave** (`station/`): paredes, losas, portales, arco de esclusa,
  equipo EVA, mobiliario de control, piezas de puente, de hangar, de garaje,
  de laboratorio, de invernadero, de hidroponía, polares, de refugio, del
  comedor, gimnasio y entretenimiento, sistemas de la colonia, sala de
  comunicaciones, salas técnicas.

Inventario de objetos con referencias reales: `docs/INVENTARIO.md`.

## 5. Historia

| Parte | Archivo | Estado |
| --- | --- | --- |
| Intro | `data/story/intro.json` | En el juego |
| C1 El viaje | `data/story/c1.json` | En el juego |
| C2 Llegada a Jezero | `data/story/c2.json` | En el juego |
| C3 Comida para todos | `data/story/c3.json` | En el juego |
| C4, C5 y el final | `docs/HISTORIA-C3-C5.md` | Solo esbozo, sin escenas |

Textos traducibles: `data/story/i18n/es.json` y `en.json`. Diseño general:
`docs/DISENO-JUEGO.md`. Decisiones tomadas: `docs/DECISIONES.md`.

## 6. Audio

| Tipo | Cantidad | Dónde |
| --- | --- | --- |
| Voces | 131 en ES y 131 en EN | `public/audio/voz/` |
| Música | 5: apertura, calma, curiosa, tensión, final | `public/audio/musica/` |
| Efectos | 74, en carpetas por área | `public/audio/efectos/<área>/` (catálogo: `docs/SONIDOS.md`) |

Guion: `docs/GUION-AUDIO.md`. Licencias: `CREDITS.md`.

## 7. Datos reales y agentes

El dataset normalizado (`data/`), el motor (`engine/`), las misiones (`missions/`) y los agentes de la tripulación (`agents/`) tienen mucho más de lo que el juego usa hoy. El inventario detallado y la misión para aprovecharlos están en `DATOS-Y-VARIEDAD.md`.
