# Prompts para Codex: imágenes que el código no puede lograr

Fecha: 2026-11-28. Úsalos **solo después** de que María Paula apruebe la dirección de `estilo/index.html`. Se pide una imagen, se revisa y después se piden las demás (una pieza antes del lote).

## Reglas para todas las imágenes

- **Sin texto, letras ni números dentro de la imagen.** Los textos los pone el juego con i18n.
- **Sin logos, sin personajes ni estética de franquicias, sin personas reales.**
- Solo la paleta: noche `#141c33`, casco `#2f456f`, acero `#5474ac`, bruma `#8db0d0`, nube `#eef4fa`, holo `#7fe3ff`, holo 2 `#4cc4ff`. El ámbar `#f2b544` solo como acento puntual de alerta.
- **Zonas seguras**: el borde izquierdo inferior (vitales) y la franja superior (misión y botones) quedan limpios o muy oscuros.
- Entrega en **PNG** a la resolución pedida. Nosotros la convertimos a WebP o AVIF de 960 y 1600 px y 300 KB o menos.
- Se adjunta como referencia de estilo `estilo/index.html` renderizado (o su captura), y lo que pida cada prompt.

## Preámbulo común (pegar al inicio de cada prompt)

```
Style: "Mission hologram" for a children's (7 to 10) science-fiction game about building the first colony on Mars.
Clean, premium, readable. Holographic light on deep navy: thin glowing cyan lines (#7FE3FF, #4CC4FF), soft bloom,
subtle 32 px grid, faint scanlines, chamfered corners. Base colors only: #141C33, #2F456F, #5474AC, #8DB0D0, #EEF4FA.
No text, letters or numbers anywhere. No logos, no franchise characters or styles, no real people.
Friendly and wondrous, never scary. Flat-shaded, stylized, consistent with a low-poly 3D game.
```

## A0. Corrección (2026-11-28): la sección A queda anulada

La miniatura del invernadero se rechazó. Revisando la galería de Star Wars (025 a 029, 033, 002, 084, 095), el mapa de Star Wars es así:
- un **plano impreso retro** de fondo crema, con órbitas en línea discontinua y franjas horizontales de color;
- o un **grafo de nodos** sobre una **foto real del planeta** en duotono con líneas de escaneo;
- nodos en círculos oscuros con un ícono simple;
- el camino actual en mostaza y el resto en línea crema fina;
- un panel de detalle a la derecha y el nombre del lugar enorme abajo.

Así cambia el plan:
- **La foto del planeta y del cráter sale de NASA, no de Codex.** Por ejemplo, el mosaico de Marte de Viking y Jezero visto desde órbita. Antes hay que verificar la licencia en la política de medios de NASA.
- **La vista de la colonia** se hace renderizando nuestra escena 3D desde arriba y procesándola en código (duotono y líneas de escaneo). Así coincide con el mundo sin ayuda de Codex.
- **Codex** solo hace los pósteres en duotono de las tarjetas de capítulo (como la 002) y la textura de papel con grano.

Los prompts nuevos van en la sección C2, al final. El texto de la sección A sigue abajo solo como historial.

## A. (ANULADA) Mapa de la colonia: piezas ilustradas

**Cambio de estrategia (2026-11-28).** El mapa se rechazó dos veces por lo mismo: era esquemático y le faltaba la parte gráfica. Por eso Codex **no** dibuja el mapa entero, porque no puede acertar la distribución real. Dibuja **piezas sueltas**, y el código las coloca con las posiciones de `src/game/salas.ts` y `data/layouts/colonies/*.json`. Así el mapa es vistoso y a la vez correcto, y sirve para todas las colonias y capítulos.

Las capas son:
1. un suelo ilustrado (A1);
2. una miniatura por lugar (A2);
3. caminos, «Tú», objetivo, etiquetas y columna de objetivos, todo en código.

**Se pide primero UNA pieza: el invernadero (A2).** Si se aprueba, se piden las demás con el mismo prompt.

### Preámbulo de piezas del mapa (reemplaza al común en A1 y A2)

```
Style: premium illustrated game map assets for a children's (7 to 10) science-fiction game about the first
colony on Mars. Look: hand-painted stylized miniature, like a collectible diorama seen from a 3/4 top-down
isometric camera (about 35 degrees), soft global light from the upper left, gentle ambient occlusion,
clean readable silhouettes, chunky friendly proportions, low-poly facets visible but smooth.
Materials: white and light-grey colony modules with steel-blue panels (#5474AC, #2F456F), small cyan lights
(#7FE3FF), warm rust-red Mars ground. A thin glowing cyan rim (#7FE3FF) outlines each building.
No text, letters, numbers, logos, franchise styles or people. Friendly and wondrous, never scary.
```

### A1. Suelo de Jezero (1 imagen)

```
[preámbulo de piezas]
A top-down 3/4 painted ground tile of the Jezero crater floor on Mars: soft rust-red and ochre sand, a few
flat rocks, gentle dunes and faint dry riverbed channels, slightly darkened and desaturated toward the edges
(vignette into deep navy #141C33) so buildings placed on top stand out. Empty: no buildings, no paths,
no craters in the central 70 %. Seamless-looking, calm, low detail in the center.
Output: 2048 x 1280 PNG.
```

**Se acepta si:**
- el centro queda tranquilo para poner las miniaturas;
- los bordes se funden en el azul noche;
- no tiene caminos ni edificios.

### A2. Miniaturas de lugares (16 imágenes, una por lugar)

```
[preámbulo de piezas]
One single isolated building miniature: {LUGAR}. Centered, standing on a small round dark navy (#141C33) base
plate with a thin glowing cyan ring at its edge. Same camera angle, scale and light as the other pieces
of the set. Plain flat background in solid #FF00FF (for removal), no shadow outside the base plate.
Output: 1024 x 1024 PNG, the miniature fills about 70 % of the frame.
```

**`{LUGAR}`** (de `src/game/salas.ts`):
- **invernadero (primero):** a small greenhouse dome with green lettuce rows visible through translucent panels and soft pink-white grow lights;
- **habitáculo y camarote:** a cozy cylindrical habitat module with round windows;
- **laboratorio:** a module with a small sample-analysis arm and a scanner dish;
- **enfermería:** a white module with a soft cross-shaped light panel (no red cross symbol);
- **reciclador de agua:** a module with tanks and clear pipes with blue water;
- **despensa:** a storage module with stacked crates under a canopy;
- **garaje:** a wide garage with a small six-wheeled rover peeking out;
- **trajes:** an airlock module with two spacesuits visible through a window;
- **hangar y pista:** a landing pad with edge lights and a small lander;
- **sala del mapa:** a module with a round holographic table glowing on the roof;
- **refugio:** a half-buried armored shelter with a thick round door;
- **antena:** a large dish antenna on a lattice tower;
- **campo de energía:** a cluster of tilted solar panels and a battery block;
- **estación de hielo (polo):** a drill rig on white frosty ground;
- **Iris (marcador):** the small friendly rover companion, attached portrait reference, same miniature style;
- **nave (para el capítulo 1):** the colony spaceship seen from above, small, sleek.

**Se acepta si:**
- se ve la misma mano, el mismo ángulo y la misma escala en todas;
- la silueta se reconoce en 48 px (se prueba achicándola);
- el fondo magenta se recorta limpio;
- no tiene texto.

### Qué hace el código con esto

- Recorta el magenta, y convierte a WebP de 256 y 512 px, de 60 KB o menos cada pieza.
- Pone cada miniatura en su posición real. Los caminos son trazos SVG luminosos entre módulos.
- Animaciones:
  - el lugar actual sube 4 px y su aro brilla;
  - el objetivo tiene una onda en el aro;
  - lo bloqueado se ve en gris acero;
  - al pasar el cursor, la miniatura se agranda a `scale(1.06)`;
  - al abrir el mapa, las piezas aparecen escalonadas 30 ms (una sola vez, nunca con la tecla M).
- Las etiquetas son texto real con i18n, debajo de cada base.

## B. Mapa regional de Jezero (prioridad 1)

**Para qué:** el mapa del capítulo 2 (elegir sitio de aterrizaje) y la vista regional.
**Referencia:** imagen de NASA del cráter Jezero y su delta. Primero hay que verificar su licencia en la política de uso de medios de NASA y anotarla.

```
[preámbulo]
Create a stylized holographic topographic map of a large impact crater with a fan-shaped river delta on its western
inner rim, based on the attached reference image (keep the real shapes of the crater rim and the delta).
Show the crater as glowing contour lines over a dark navy ground, the delta as finer brighter branching lines,
and a few softly highlighted flat areas that could be landing sites (no markers, no text).
Output: 2048 x 1280 PNG.
```

**Se acepta si:**
- el borde y el delta se reconocen respecto a la referencia;
- no tiene texto;
- deja espacio para 3 o 4 marcadores nuestros.

## C. Tarjetas de capítulo (carrusel, 6 imágenes)

**Para qué:** las tarjetas altas del menú de capítulos (estilo carrusel de Star Wars).
**Referencia:** `public/ui/illustrations/intro-01-1600.webp` y los retratos de `public/ui/portraits/` para mantener el estilo de dibujo existente.

```
[preámbulo]
Portrait illustration card, 3:4, painted in the same flat, friendly illustration style as the attached reference
images. Scene: {ESCENA}. Strong silhouette, one clear focal point, cinematic light, our palette with a single warm
accent from the scene's own light. Keep the bottom 35 % calmer and darker (title area). No text.
Output: 1200 x 1600 PNG.
```

**`{ESCENA}` por capítulo:**
- **C1, El viaje:** a small spaceship travelling from a tiny blue Earth toward a growing red Mars, seen from a window.
- **C2, Llegada a Jezero:** a lander descending toward a huge crater with a delta at sunrise.
- **C3, Comida para todos:** green lettuce growing under soft lamps inside a small greenhouse dome on Mars.
- **C4, La gran tormenta de polvo:** a wall of red dust rolling toward the colony, panels dimming, a rover's headlights.
- **C5, Silencio con la Tierra:** a large antenna pointing at the sky, the Sun between two small planets, a calm night.
- **Final:** families' lander touching down at night on a lit landing pad, the colony glowing.

**Se acepta si:**
- se ve la misma mano en las 6;
- no tienen texto;
- la franja inferior queda tranquila;
- sin miedo (la tormenta es asombro, no peligro).

## D. Fondos de carga por lugar (estilo «presentación de etapa»)

**Para qué:** pantalla de carga con el nombre del lugar enorme encima (lo pone el juego).

```
[preámbulo]
Wide cinematic establishing shot of {LUGAR} on Mars, stylized low-poly look matching the attached game screenshot.
Calm composition with a large empty area in the center-left for a huge title. Our palette, soft atmospheric depth.
No text. Output: 1920 x 1080 PNG.
```

**`{LUGAR}`**:
- la cabina de la nave con Marte por la ventana;
- la llanura de Jezero con la colonia pequeña;
- el invernadero;
- el garaje durante la tormenta;
- la estación de hielo del polo norte.

## E. Portada y título (cuando María Paula decida la portada)

La portada se rechazó 3 veces. Antes de pedirla:
- leer sus rechazos en `restricciones-visuales.md`;
- hacer primero una maqueta en código con el título en Exo 2 900 itálica;
- pedir a Codex solo el fondo.

```
[preámbulo]
Hero background for the title screen: the young astronaut and the small rover companion Iris on a ridge overlooking
the Mars colony at dawn, Earth as a tiny point in the sky. Match the attached character portraits' style.
Keep the left 45 % calm for the game title. No text. Output: 2560 x 1440 PNG.
```

## C2. Pósteres de capítulo en estilo impreso retro (reemplaza a C)

**Una sola primero: C3, Comida para todos.** Las otras cinco se piden solo si esta se aprueba.

```
Retro 1970s space-program screen-print poster, used as a menu card in a children's (7 to 10) game about
the first colony on Mars. Duotone/tritone print look: deep teal-blue (#2F456F, #5474AC), pale sage-blue
(#8DB0D0), off-white paper (#EEF4FA) and one warm mustard accent (#F2B544). Visible paper grain,
slight halftone, subtle misregistration, a few bold horizontal racing stripes crossing the image.
Realistic but graphic subject, shot like a cinematic photo then printed in two inks.
Scene: {ESCENA}. Strong silhouette, big shapes, calm lower third for a title.
No text, letters, numbers, logos, franchise characters or people's faces. Not cartoon, not glossy,
not isometric, no neon glow.
Output: 1200 x 1600 PNG.
```

**`{ESCENA}` de la primera:** a small greenhouse dome on Mars at dusk, rows of lettuce glowing softly inside, a planetary horizon behind.

**Se acepta si:**
- parece un póster impreso, no una ilustración de juego móvil;
- usa 3 tintas y nada más;
- la franja inferior queda tranquila para el título;
- no tiene texto.

## M. Elementos del mapa (estilo impreso retro aprobado, 2026-11-28)

Las fotos del planeta y de Jezero salen de NASA, y los nodos, las líneas y los íconos se hacen en código. A Codex se le piden estos elementos:

### M1. Parches de misión (6, uno por capítulo; primero el C2)
Son la insignia del capítulo junto a «/MAPA» y el premio al completar el capítulo. Siguen la tradición real de los parches de misión de NASA.
```
Round embroidered-and-printed space mission patch for a children's game about the first colony on Mars,
in the style of 1970s NASA mission patches reinterpreted as a two-ink screen print. Colors only:
deep teal-blue #2F456F, steel blue #5474AC, pale blue #8DB0D0, off-white #EEF4FA, mustard #F2B544.
Thick stitched border ring, bold simple central emblem: {EMBLEMA}. Flat, iconic, readable at 64 px.
No text, letters, numbers or logos. Plain flat #FF00FF background for removal.
Output: 1024 x 1024 PNG.
```
`{EMBLEMA}`:
- **C1**, a small ship arcing from a tiny Earth to Mars;
- **C2**, a lander above a crater with a fan-shaped delta;
- **C3**, a lettuce leaf inside a dome;
- **C4**, a dust swirl and a solar panel;
- **C5**, a dish antenna with signal arcs;
- **Final**, a lander touching down on a lit pad.

### M2. Miniaturas de lugar para el panel del mapa (una por nodo; primero «delta»)
Son la imagen pequeña arriba del panel derecho, para que el niño reconozca adónde va.
```
Square retro 1970s space-program screen-print vignette, same look as the attached greenhouse poster:
two or three inks (#2F456F, #8DB0D0, #EEF4FA, accent #F2B544), paper grain, halftone, one horizontal stripe.
Subject: {LUGAR}, scientifically plausible Mars (no big planets or moons in the sky; Phobos only as a tiny dot).
Simple composition, one focal point, readable at 160 px. No text, logos or faces.
Output: 1024 x 1024 PNG.
```
`{LUGAR}`:
- the dry river delta of Jezero seen from a low hill;
- a lander on a flat plain;
- a small habitat module being unfolded;
- an orbit view of Mars from a ship window;
- the greenhouse;
- the ice drill at the north pole;
- the antenna;
- the garage with the rover.

### M3. Corrección del póster del invernadero
```
Same image, but remove the large planet from the sky: replace it with a clear butterscotch-to-teal
Martian sky and a tiny distant moon (Phobos) as a small dot. Keep everything else identical.
```

## L1. Lote de recursos (aprobado el estilo el 2026-11-28)

Hay que adjuntar siempre como referencia de estilo: `jezero-delta-lake` (el banner del delta con lago), el póster del invernadero con Fobos y el parche plano del C2. Se pide una imagen, se revisa y se sigue.

**Regla de contenido:** la imagen muestra lo mismo que dice el texto, con formas concretas que un niño reconozca. Sin robots ni personas, salvo que se adjunte el retrato y se pida conservar la cara.

**Rigor científico (en todas):**
- en el cielo de Marte no hay planetas ni lunas grandes; Fobos se ve como un punto;
- las tormentas de polvo **oscurecen el sol**, pero no tienen vientos que derriben cosas;
- el hielo está en los polos y bajo el suelo.

### L1-A. Parches de misión (plantilla del parche C2 aprobado)
```
Flat two-ink screen-print space mission patch, exactly the same style, border rings, palette and
line weight as the attached Chapter 2 patch. Central emblem: {EMBLEMA}. Big simple shapes, readable
at 64 px. Colors only #2F456F, #5474AC, #8DB0D0, #EEF4FA, #F2B544. No text, letters or numbers.
Plain flat #FF00FF background for removal. Output: 1024 x 1024 PNG.
```
| Capítulo | `{EMBLEMA}` |
| --- | --- |
| C1 El viaje | a small ship on a curved dotted path from a small blue Earth to a red-orange Mars |
| C3 Comida para todos | a lettuce plant growing inside a small glass dome |
| C4 La gran tormenta | a solar panel with a dust cloud partly covering the Sun |
| C5 Silencio con la Tierra | a dish antenna with signal arcs, the Sun between two small planets |
| Final | a lander touching down on a landing pad with lights |

### L1-B. Imágenes de lugar para el panel del mapa (plantilla del delta aprobado)
```
Same retro screen-print style, palette, dusk light and wide framing as the attached Jezero delta banner.
Wide banner showing: {ESCENA}. One clear focal point in the center, big simple shapes, readable at
350 x 150 px. Crater rim or Martian horizon behind, tiny Phobos dot allowed. Flat ink shapes, light
paper grain. No text, logos, people or robots. Output: 1600 x 700 PNG.
```
| Lugar (`salas.ts`) | `{ESCENA}` |
| --- | --- |
| Órbita | Mars seen from orbit through a round ship window, the planet filling the lower half |
| Elegir sitio | the crater seen from high above, three flat landing zones marked by soft circles of light |
| Aterrizar | a lander with its legs out, a short engine plume, dust blowing outward over flat ground |
| Hábitat | a small white habitat module unfolding on the plain, lights on in its round windows |
| Invernadero | the greenhouse dome glowing at dusk, lettuce rows visible inside |
| Reciclador de agua | a module with clear tanks and pipes full of blue water |
| Despensa | a storage module with stacked crates under a canopy |
| Garaje | an open garage door with a six-wheeled rover parked inside, lights on |
| Refugio | a half-buried shelter with a thick round door, dust in the air |
| Energía | rows of solar panels with a battery block, the Sun low on the horizon |
| Antena | a large dish antenna on a lattice tower pointing at the sky |
| Estación de hielo (polo) | a drill rig on white frosty ground near layered polar ice cliffs |
| Laboratorio | a module with a big window showing a rock sample under a lamp |
| Hangar y pista | a landing pad with edge lights and a small lander waiting |

### L1-C. Pósteres de capítulo (plantilla del póster del invernadero aprobado)
```
Retro 1970s space-program screen-print poster, exactly the same style, palette, stripes and grain as
the attached greenhouse poster. Scene: {ESCENA}. Strong silhouette, one focal point, calm dark lower
third for a title. Scientifically plausible Mars sky (no large planets or moons; Phobos only as a tiny dot).
No text, logos, people or robots. Output: 1200 x 1600 PNG.
```
| Capítulo | `{ESCENA}` |
| --- | --- |
| C1 El viaje | a small ship crossing dark space, a tiny blue Earth behind and a growing red Mars ahead |
| C2 Llegada a Jezero | a lander descending over a huge crater with a fan-shaped delta |
| C4 La gran tormenta | a tall wall of dust approaching the colony, the Sun dimmed to a pale disk, panels in shadow |
| C5 Silencio con la Tierra | a large antenna under a calm night sky, the Sun glowing near the horizon |
| Final | a lander touching down at night on a lit pad, the colony glowing behind |

### L1-D. Fondos de presentación de etapa (opcional, después)
Se usa la panorámica de Jezero ya hecha. Más adelante se pide una por lugar grande (polo, tormenta), con el prompt D de este archivo.

## L2. Logo, título, calcomanías y monitores (2026-11-28)

**L2-1. Emblema de Solar Shield**: un sol protegido por un escudo sobre Marte. El nombre se compone en código con Unbounded 900, porque Codex deforma las letras y el nombre tiene que poder corregirse.
```
Flat two-ink screen-print emblem for a children's science game called Solar Shield, about protecting the
first Mars colony from solar storms. Same style, palette and line weight as the attached mission patch.
A bold rounded shield shape; inside it, the curved horizon of a rust-red Mars (#C96A3C) with a tiny
white dome colony, and above it a mustard Sun (#F2B544) whose rays are deflected around the shield by
two arcs of pale blue (#8DB0D0) like a magnetic field. Iconic, symmetric, readable at 48 px and at
600 px. Colors only #141C33, #2F456F, #8DB0D0, #EEF4FA, #F2B544, #C96A3C. No text, letters or numbers.
Plain flat #FF00FF background for removal. Output: 1024 x 1024 PNG.
```

**L2-2. Fondo de la pantalla de título**
```
Retro 1970s space-program screen-print poster, exactly the same style, palette, stripes and grain as the
attached greenhouse poster, but wide. Scene: the small Mars colony at dawn seen from a low ridge, the same
capsule lander from the attached Chapter 2 poster resting on its pad, a faint glowing arc of a protective
field over the domes, the Sun rising on the right. Keep the left 45 % calm and dark for the game logo
and buttons. Scientifically plausible Mars sky (no large planets or moons; Phobos only as a tiny dot).
No text, logos, people. Output: 2560 x 1440 PNG.
```

**L2-3. Calcomanías del mundo 3D (hoja 1: puertas y señalética)**: van como textura sobre puertas, paredes y suelos de las salas.
```
Sticker sheet of flat two-ink screen-print decals for the interior of a friendly Mars colony, in a 1970s
NASA signage style. 12 separate decals on a plain flat #FF00FF background with generous spacing:
airlock door sign with a door-and-arrows pictogram, oxygen pictogram, power/battery pictogram, water drop,
greenhouse leaf, medical (a heart, not a red cross), lab flask, garage rover silhouette, yellow-and-navy
safety stripes panel, floor arrow, "keep clear" circle with a slash over a box, and a round module badge
with a big number-free geometric symbol. No words or letters; pictograms only. Colors #141C33, #2F456F,
#8DB0D0, #EEF4FA, #F2B544, with slight print wear. Output: 2048 x 2048 PNG.
```

**L2-4. Calcomanías (hoja 2: etiquetas técnicas y franjas)**, inspiradas en las referencias de María Paula, adaptadas para niños:
```
Sticker sheet of flat screen-print technical label decals for a friendly science colony on Mars, retro
1970s NASA style. 14 separate pieces on a plain flat #FF00FF background: chamfered label frames of
several sizes (empty, for text added later), corner brackets, chevron arrow strips, checkerboard strip,
barcode-like stripe strip, small gauge dial with no numbers, a dotted radar circle, a simple globe-of-Mars
badge, hazard diagonal stripes, a row of four round knobs, a segmented level meter, a sine-wave grid
panel. No words, no letters, no numbers, nothing military. Colors #141C33, #2F456F, #EEF4FA, #F2B544.
Output: 2048 x 2048 PNG.
```

**L2-5. Pantallas de monitores de las salas**: son fondos y el código anima encima.
```
Set of 4 flat retro monitor screen graphics for a friendly Mars colony, single ink pale blue (#D6E8FB)
and mustard accents (#F2B544) on deep navy (#141C33), thin glowing lines, scanlines, chamfered screen
frame, 1970s NASA control-room look. Separate screens in a 2 x 2 grid on #FF00FF: (1) a line graph with a
grid, (2) a dotted radar circle with a sweep line, (3) a wireframe globe of Mars with a small marker,
(4) a status panel with three segmented bars and three round lights. No words, letters or numbers.
Output: 2048 x 1280 PNG.
```

## L3. Fondos de carga (rotan cada 5 s, uno por dato)

Se adjunta siempre el póster del C2 y el banner del delta con lago. Plantilla:
```
Same retro screen-print style, palette, paper grain, halftone and dusk light as the attached posters.
Wide 16:9 scene: {ESCENA}. Keep the lower-left 40 % calmer (a big title goes there) and the bottom 70 px
plain. One clear focal point on the right half. Scientifically plausible Mars (no big planets or moons;
Phobos only as a tiny dot). No text, logos, people or robots. Output: 1920 x 1080 PNG.
```
| Capítulo | Escenas (una por imagen) |
| --- | --- |
| C1 | La cápsula del C2 con paneles solares cruzando el espacio, la Tierra azul pequeña detrás · La ventana del puente con Marte creciendo · Una llamarada solar lejana y la nave girando su escudo hacia el Sol |
| C2 | Jezero visto desde órbita con el delta en abanico · Piedras redondas pulidas en primer plano y el delta seco detrás · Un remolino de polvo cruzando la llanura del cráter a lo lejos |
| C3 | El invernadero de noche con lechugas iluminadas · Brotes verdes en bandejas bajo luces rosadas · El reciclador de agua con tanques de agua azul |
| C4 | La pared de polvo acercándose y el sol como disco pálido · Paneles solares cubiertos de polvo rojo · Después de la tormenta: un remolino limpiando los paneles |
| C5 | La gran antena apuntando al cielo de noche · El Sol entre la Tierra y Marte, vistos pequeños desde lejos · Un atardecer azul en Marte junto a la colonia |
| Final | La nave de pasajeros (cápsula grande) bajando sobre la plataforma iluminada · La colonia de noche con todas las ventanas encendidas |

## Qué no se pide a Codex

Íconos, marcos, botones, instrumentos, brillo, rejilla, textos y animaciones: se hacen con código para que sean nítidos, livianos y traducibles.
