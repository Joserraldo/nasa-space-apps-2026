# Colonia Marte | Galería panorámica C03

22 dic | Evidencia Travesía v2: `demostracion.py` aisló temporalmente el rover. `docs/identidad/travesia-v2/maniobra.mp4`, ffprobe 800×450, 72 cuadros, 6 s. Se abrieron el video y `vistas.jpg`. Pendiente valorar el diseño; la escotilla sale parcialmente del encuadre lateral al final de su apertura.

22 dic | `docs/identidad/travesia-v2/Guardia.blend` y `vistas.jpg`. Blender 5.3 `patio.py -- travesia-v2` desde `colonia-v3/Jezero.blend` con `travesia.py`, `mirador_muelle.py`, `ensayo.py`. Nueva dirección y escotilla con escalón, galería ensanchada con banco. Tras ajustar yugo, bisagras, correderas y arcos: 6 apoyos; sin cruces detectados en mallas móviles frente a fijas y entre grupos móviles del rover en 72 cuadros. Ocupación de escotilla 130/130 → 0/130 y paso 0/300 en 1 y 48. 48 638 tris de malla en Guardia. Cinemática, no simulación ni versión de juego. Pendiente revisión visual.

22 dic | Travesía v1, copia de prueba. Nuevo tren, escotilla y peldaño; ensanche con banco frente al rover. 6 apoyos, 45 406 tris de malla en Guardia. `ensayo.py`: 2/300 rayos interceptados por arcos; cruces en guías, bisagra y dirección, 6 rayos alcanzan el cojín. Corregir antes de presentar.

22 dic | «los detalles todo»: auditoría visual `docs/identidad/explorador-v2/lectura.jpg`. Peldaño inferior centrado a 434 mm, sin hueco de escotilla ni articulación de ruedas. Giro hipotético de una banda delantera ±35° cada 5° sin cruces con escalón y carrocería muestreados. No es dirección funcional. Pendiente rediseño de acceso y rodaje.

22 dic | Rover v2 también rechazado. `docs/identidad/explorador-v2/contraste.jpg` compara Deliver Us Mars en espejo y el muelle. Cabina dominante, ruedas recogidas, interior del cubo plano, suspensión poco legible. Sin cruces estáticos de neumáticos con las piezas de carrocería y escalón muestreadas. Sin cambios al modelo. Siguiente: validar silueta en gris con tren ancho y cabina compacta antes de detallar.

22 dic | Explorador v2: «un poco pero ese pasillo...». No aprobado. Pausa antes de volver a modelar. Siguiente: contrastar la perspectiva longitudinal con el usuario.

22 dic | Explorador v2 pendiente de revisión visual. `docs/identidad/explorador-v2/Guardia.blend`, `vistas.jpg` y cinco PNG. Blender 5.3: `tools/comedor/patio.py -- explorador-v2` desde colonia-v3/Jezero.blend carga `explorador.py`. Cabina inclinada, seis ruedas con espigas, acceso lateral, galería con pórticos y luz de cornisa. Copia reabierta con imágenes empaquetadas, 6 apoyos a −0,12 m, 0 obstáculos en 300 rayos longitudinales, colección Guardia 39 918 triángulos de malla. Sin simulación ni exportación. Siguiente: revisar cabina y ritmo del pasillo con el usuario.

22 dic | «el de la ultima imagen»: se interpreta como el rover de cabina facetada de Deliver Us Mars en la selección del usuario. Revisar en copia, desde el muelle y desde el pasillo.

22 dic | Guardia v3: mejor valoración general, pasillo y vehículo rechazados. `patio.py` usa cabina, espejos, limpiaparabrisas y ejes rígidos. `colonia.py` repite ocho vanos. Referencia NASA Perseverance para suspensión y mástil. Pendiente definir transporte autónomo o tripulado.

22 dic | `docs/identidad/guardia-v3/Guardia.blend`, copia local desde `colonia-v3/Jezero.blend` con `tools/comedor/patio.py -- guardia-v3`. Patio de carga con rover, grúa y muelle; interior con seguimiento de brotes, libreta y rótulos. Cámara correcta del pasaje (Ramal era malla). Blender 5.3 reabrió recursos empaquetados; 6/6 ruedas a cota del muelle, 0/300 obstrucciones en ramal al cuadro 10. Mallas añadidas 43 520→16 208 triángulos desde guardia-v2, sin textos. Abiertas `comparacion.jpg` y `vistas.jpg`. Sin simulación de izado ni exportación. Pendiente revisión visual de este tramo; juego aún v32.

21 dic | Selección explícita «pero ilustrado»: Mars 2030 (accesos), Deliver Us Mars (exterior), Moons of Madness (vida cotidiana). Mantener 3D ilustrado NW02 v3b. Propuesta para validar: una vista a altura infantil desde el interior hacia el patio. Ver `docs/identidad/steam-marte.jpg`.

21 dic | Confirmada dirección previa #4001 y #3912: Passengers, The Martian y 3D ilustrado infantil de NW02 v3b. Steam solo aporta detalles. `docs/identidad/steam-marte.jpg`: Mars 2030 (510850), Moons of Madness (1012840), Deliver Us Mars (1345890), Mars First Logistics (1532200). Ningún juego confirmado como sustituto.

21 dic | «hay otros en steam busca». 40 capturas de Steam, 8 juegos adicionales. Selección abierta en `docs/identidad/steam-interiores.jpg` (343860, 1601570, 361420, 1658040) y `steam-paisaje.jpg` (1582650, 1677110, 1284190, 848450). URL: https://store.steampowered.com/app/ seguida del ID. Pendiente elegir referencia para la ventana.

21 dic | Colonia v3: «pues los detalles, no se no te estas guiando si esta mejor que antes pero falta». Comparación `docs/identidad/colonia-v3/lectura.jpg` abierta. Propuesta: trabajar desde la ventana oeste con detalles de uso, profundidad y luz localizada. Sin nueva versión de Blender.

21 dic | `docs/identidad/colonia-v3/Jezero.blend` desde Alba v6c y Distrito v7c con `tools/comedor/colonia.py -- colonia-v3`. Blender 5.3 guardó y reabrió 7367 objetos, imágenes empaquetadas. 300 rayos libres en el fotograma 10 (X=2,80 a -14,62, no desde la cuba); terreno alcanzado en los cinco cimientos. Revisadas y abiertas distrito, union, interior y ventana. `paso.png` inválida: probable colisión de nombre Ramal con tubería; siguiente acción: seleccionar por referencia la cámara nueva y verificar la vista longitudinal. Comando filtrado terminó con código 1, `Material.use_nodes` obsoleto, Blender quit. No se probó tránsito dinámico ni se exportó al juego (v32). Pendiente valoración visual. Sin commit.

21 dic | «Unifica eso en blender». Integrar Alba v6c con Distrito v7c, conservando originales. Se revisaron los tres pines y capturas de siete juegos en Steam. La ventana oeste mira al pleno de ventilación del comedor. Hueco candidato en el huerto: Y=-15,18 m entre costillas.

21 dic | #4047. Piloto local `public/models/props/v32` desde Alba v6c con `tools/comedor/alba_motor.py`, `compactar24.py v32` y `entrega.mjs v32`. Distrito v6b como vecino al oeste, sin enlace transitable. Puerta exportada cerrada y animada en `delivery.ts`. Hábitat: 766 319 triángulos, 13 763 032 B iniciales. `node tools/comedor/piloto.mjs` en /play (5246), partida desde c3-cosecha, decisión, carro, recarga, guardar y victoria OK. NATIVO=1 sin capturas 1920×1080: 2732 ms decisión a carro, 37,18 FPS, p95 45,7 ms, heap JS 152,8→153,8 MiB. FOTOS=1 adaptativo: 43,88 FPS, termina a 1632×918. `docs/capturas/comedor/laboratorio/prueba32/vistas.jpg`. `npx tsc --noEmit` OK, `npm test -- --maxWorkers=2`: 414/417; persisten cobertura C4, greenhouse y MI-01. Sin commit. Siguiente: aislar qué fachada tapa la ventana oeste y medir la carga del huerto por zonas antes de extenderlo.

21 dic | #4044. Prueba de motor autorizada. Exterior detallado en `docs/capturas/escenarios/distrito/Jezero-C3-v6b.blend`, separado de Alba v6c. No se aprobó el conjunto ni son coincidentes los planos.

21 dic | Valoración de v6c: «mejor». Mantener como base de revisión. Próximo paso propuesto: evaluar la versión para juego desde el recorrido del niño.

21 dic | Actual `docs/identidad/alba-v6c/Alba.blend` desde v5b vía `tools/comedor/delta.py -- alba-v6c`. Relieve continuo, rocas, antena y tendido al bus solar. Blender 5.3 reabierto, recursos empaquetados. BVH: tres zapatas penetran el suelo, tramo horizontal enterrado sin cruzar superficie. 698 361 → 693 485 triángulos de malla renderizable. `comparacion.jpg` izquierda v5b, derecha v6c. Revisar `ventana.png`: en Umbral el plato queda parcialmente fuera de cuadro. Sin simulación eléctrica ni medición en juego. Pendiente valoración.

21 dic | El usuario confirma que Alba v5b se acerca a la ilustración 3D buscada. Usar como referencia visual. Siguiente propuesta: paisaje exterior desde las mismas ventanas, conservando el interior.

21 dic | Actual `docs/identidad/alba-v5b/Alba.blend`, copia de v4b. Reproducir con `tools/comedor/tinta.py` y `luz_tinta.py` (Blender 5.3, destino nuevo). Luz sobre hojas y asa, sombras índigo, relieve coloreado por vértice y lámina compartida de 47 740 bytes en carro y estiba. v5 inicial sobreexpuesta descartada. Reapertura con imágenes empaquetadas; 698 361 triángulos de malla en ambas versiones, `ciclo.py -- paso` mínimo 429 mm. `comparacion.jpg` izquierda v4b/derecha v5b, `mueble.png` y `entrada.png`. Revisar el acabado con el usuario antes de extender. Sin hornear ni medir FPS en motor.

21 dic | Alba v4b mejora, falta acabado de ilustración 3D. En `entrada.png` el arco luminoso domina y las hojas del carro se pierden. Propuesta para revisar: luz sobre cosecha, sombras índigo y marca de destino compartida, sin recuperar texturas descartadas. Comparar con `docs/identidad/jezero.jpg`. Sin cambio de modelo en esta revisión.

21 dic | Base `docs/identidad/alba-v4b/Alba.blend` desde v3b vía `tools/comedor/horizonte.py -- alba-v4b`. Techo marfil sin canal visible, difusores suaves, fachada con lamas y laderas continuas. Reabierto en Blender 5.3; `ciclo.py -- prueba` solo contactos de junta, `-- paso` 429 mm mínimos.

21 dic | Respaldo `docs/identidad/alba-v3b/Alba.blend`, `tools/comedor/alba.py`. Hojas lisas, sensores, SOS, estiba y contramarco. 714 161 triángulos.

21 dic | Diagnóstico Alba v2: pilar hasta 250 mm y frente izquierdo desde 43 mm en el mismo lateral; interferencia en planta. Conservar curva del cristal y revisar remates, materiales y puerta más limpia en copia.

21 dic | Alba v2 mejora visual, no aprobada. `entrada.png`: vetas en porcelana, acabado moteado en estiba y transición de pilares a bóveda por revisar. Pendiente identificar qué detalle señala el usuario antes de la próxima intervención.

21 dic | Propuesta Alba v2: `docs/identidad/alba-v2/Alba.blend`, `vistas.jpg` (abajo Mirador v3 frente a Alba), `tools/comedor/alba.py` y `ciclo.py`. Copia de Mirador v3. Pilares diagonales, óptica y SOS, conchas de luz, repisa y frentes de estiba. v1 rechazada internamente por esquina de SOS. Blender 5.3 v2: 152/152 rayos a perímetro de tapa y tomas; sin cruces BVH entre marco y paneles comprobados. 150 cuadros, 429 mm de margen, contactos previstos de junta. Escena 713 209 triángulos (+9700). Sin exportación ni simulación de estiba o emergencia. Siguiente: revisión visual del usuario antes de extender.

21 dic | Mirador v3 no aprobado. Desde Mirador (1,28 m), `scene.ray_cast` a píxeles de lateral.png identifica Puerto de presión.003 parcialmente oculto por Embocadura.002; el cerco y el arco también ocultan bordes de la tapa SOS. Pendiente aprobar rediseño arquitectónico antes de modelar.

21 dic | Actual: `docs/identidad/mirador-v3/Mirador.blend`, `tools/comedor/mirador.py` desde Semilla v3c. Revisados lateral, paso, apertura y patio. Vidrio, marcos, agarres y seis paneles reposicionados. Blender 5.3 reabrió con imágenes empaquetadas; cuatro bancadas sin solape entre sí. `ciclo.py -- prueba` y `-- paso`: 150 cuadros, contactos de junta, margen mínimo 429 mm. 703 509 triángulos totales, 19 104 de Mirador. Al salir del render Blender avisó de 0.000023 MB sin liberar. Sin prueba de cargas, circuito eléctrico o juego. Pendiente: revisar con el usuario el encuentro superior y la lectura del vidrio desde el interior.

21 dic | Usuario aprueba reconstruir el patio con prioridad absoluta al interior. Comparar con `semilla-v3c/lateral.png` desde la cámara Mirador, sin cambiar el encuadre. Referencia funcional: https://www.nasa.gov/international-space-station/cupola/

21 dic | Patio v3c rechazado. Blender: solape entre cimientos 003/009 y 013/019 (42 × 158 × 138/150 mm). Las comprobaciones de movimiento no cubrían bases fijas. Pausa antes de otra versión; proponer corte de bancada y canalización protegida desde paneles al módulo.

21 dic | `docs/identidad/semilla-v3c/Semilla.blend` desde Galería v2, `tools/comedor/semilla.py`. Mirillas con junta y vidrio de 16 mm, paños curvos refractivos, conducción por cubierta y patio con faldón y 20 apoyos ajustados por rayos al terreno. v3b descartada por contornos incompatibles y luz de estudio. Revisados cinco renders v3c. Blender 5.3 `ciclo.py -- prueba` y `-- paso`: 150 cuadros, margen 429 mm, contactos previstos de junta. Semilla 75 484 → 18 496 triángulos, escena 811 961 → 726 997. Sin simulación de cargas ni pruebas en motor. Siguiente: revisar con el usuario el reflejo lateral y la fachada exterior.

21 dic | Revisar Semilla v2. Material del vidrio metálico con brillos simulados, derivación exterior expuesta. Base evaluada en Blender: 811 961 triángulos de escena sin ocultos de render, 11 592 solo marcas de mirilla. Próxima prueba en copia.

21 dic | Semilla v2: `docs/identidad/semilla-v2/Semilla.blend`, desde Galería v2 con `tools/comedor/semilla.py`. Revisados espera.png, apertura.png y paso.png. Blender 5.3 `ciclo.py -- prueba` y `-- paso`: 150 cuadros, apertura 1,734 m, margen mínimo 429 mm, solo contactos de cierre con junta entre hojas y elementos fijos comprobados. Señal sincronizada por animación, sin simulación ni integración. Revisar con el usuario el umbral y el remate superior derecho aún visible antes de extenderlo.

21 dic | Dirección elegida tras ver el tablero: puertas y controles de Passengers, funcionalidad de The Martian, reinterpretación 3D ilustrada para niños. Siguiente: acordar una prueba original del umbral con el carrito en Blender.

21 dic | Tablero local `docs/identidad/referencias-c03/01.jpg` a `03.jpg`, 12 imágenes comparadas y revisadas; fuentes en `referencias-pasillo.md`. Próximo: revisar con el usuario la prioridad visual del paso. Sin modelado nuevo.

21 dic | Investigación de Passengers, The Martian, ESA y NASA en `docs/identidad/referencias-pasillo.md`. Próximo: acordar prueba a altura infantil de aproximación, cruce y entrega. Sin cambios en Blender ni en el juego.

21 dic | Corrección: «los botones se sienten sin proposito tambien lo que hay alredor, hay que guiarnos por referencias». Sin aprobación de puente elevado ni longitud. Revisadas `docs/referenciapau/referencias/{exterior/01-corredores-conexiones,estaciones/01-esclusa}.png` desde raíz del repo. Próximo: validar el paso del carrito sin controles ficticios.

21 dic | Galería v2 rechazada en conjunto. Próximo paso: acordar una nueva sección longitudinal y probar la escala desde la entrada antes de detallar. No hay aprobación de la rotulación ni de los controles.

21 dic | Usuario pide letra bonita a lápiz. `tools/comedor/lapiz.py` dibuja Galley y el cuenco con brote. `galeria.py` deriva de `aislamiento-v3/Mamparo.blend`; `docs/identidad/galeria-v2/Galeria.blend` reabierto con texturas empacadas, rótulo anterior oculto, paños curvos y campo solar con seccionador independiente. Vistas revisadas: Llegada, Mirador y Patio. Blender 5.3 `ciclo.py -- paso`: 150 cuadros, margen lateral mínimo 0,429 m en el umbral. Sin simulación eléctrica ni exportación al juego. Siguiente: recoger opinión sobre la letra y el pasillo antes de extenderlos.

21 dic | Propuesta de arte `docs/identidad/jezero.md` y lámina `jezero.jpg` con El primer brote y tres vistas previas de Blender. «Una casa lejos de la Tierra». Siguiente: validar con el usuario la ventana de la cosecha antes de remodelar C03. Sin cambios de escena.

21 dic | Usuario rechazó aislamiento v3 por genérico. Conservarlo como prueba mecánica. Referencia aprobada `docs/identidad/brote.png`. Siguiente: acordar qué debería reconocer el niño al llegar al comedor antes de remodelar en Blender.

21 dic | C03 `docs/identidad/aislamiento-v3{,-bloqueo}/Mamparo.blend` e `interior.png`, comparación `aislamiento-v3/estados.jpg`. `tools/comedor/{aislamiento,prueba_aislamiento,mamparo,cierre,ciclo}.py`. 11 casos de permiso inicial con valores simbólicos; 150 cuadros por archivo, bloqueo sin apertura y ciclo normal con liberación previa. Corregidos cruce de zapata con guía y desnivel de 1 mm con panel. BVH solo contactos con junta en los tres tipos de pieza previstos. Blender al salir de una vista: `Error: Not freed memory blocks: 1, total unfreed memory 0.000023 MB`. Sin simulación de fugas ni juego. Siguiente: revisar posible derivación de aire por ventilación y respuesta a falla durante tránsito; mando manual solo representado.

21 dic | Aprobado piloto de aislamiento C03. Verificar negativa de apertura por diferencia de presión y fallo de sensor, además del paso normal. Aplicar el criterio de hábitat presurizado al revisar otros interiores.

21 dic | Vigente `docs/identidad/mecanismo-v3/Mamparo.blend`. Rechazo de huecos en v2: `tools/comedor/mamparo.py` ajusta los dos frentes a la directriz de bóveda y baja brillo. Blender 5.3 reabrió la copia; 2172/2172 rayos en curvas superiores alcanzan los frentes, `ciclo.py -- prueba` sin cruces hojas/fijos nuevos en 150 cuadros. `interior.png` mismo encuadre, `ciclo.mp4` corte sin cubierta delantera, 75 cuadros/6,25 s por ffprobe, abiertos en Windows. Pendiente valoración visual. No exportado al juego.

21 dic | `ciclo.py -- paso`: el carro ocupa el marco entre los cuadros 18 y 39, con 429 mm libres por lado incluyendo el ribete interior del arco (826 mm de semiancho). Revisados `cerrado.png`, `abierto.png` e `interior.png`. El corte y la vista interior se abrieron en Windows.

21 dic | Piloto mecánico autorizado. `docs/identidad/mecanismo-v2/Mamparo.blend` derivado de Órbita v4, reabierto con imágenes empacadas. `tools/comedor/mamparo.py` y `ciclo.py -- prueba|rodadura|corte|interior|video`. V1 interfería con motor, tensor, alimentación, distribuidor y patín. V2: cero cruces de superficies entre hojas móviles y fijos de la nueva colección en 150 cuadros (-45 a 104), 600 muestras de las ruedas respecto al piso entre -0,248 y +0,327 mm. Disparo por trayectoria en -33, despeje en 47. No simula presión ni par motor. Corte con prolongaciones esquemáticas de pista. Blender al cerrar corte: `Error: Not freed memory blocks: 1, total unfreed memory 0.000023 MB`. Pendiente comprobar vídeo.

21 dic | Órbita v4 rechazada de nuevo por superposiciones y falta de lógica física. Auditoría Blender: contactos entre nichos, latón y porcelana y entre faja y bóveda; no todos indican penetración. Ningún objeto de la colección nueva tiene animación propia ni cuerpo rígido. No generar otro lote. Propuesta pendiente: corte del umbral y prueba de un ciclo con carro antes de acabados.

21 dic | `docs/identidad/orbita-v4/Orbita.blend` desde brote3d-v2; `tools/comedor/orbita.py`, `auditar_orbita.py`. V2→v4: contactos BVH del vidrio 98 (incluidas 54 marcas)→0; pasamanos 30→12, solo apoyos. Luz libre en 14 260 rayos al letrero y margen estimado 447 mm. Revisadas y abiertas `pasaje.png` y `lateral.png`. La fachada C03 se ve detrás del vidrio. Al salir Blender: `Not freed memory blocks: 3, total unfreed memory 0.000053 MB`. Pendiente: revisar sentido de flechas y lectura de la fachada. Sin simulación física ni cambios de juego.

21 dic | Órbita v2, piloto espacial 3D tras el rechazo de pasaje-v4. `tools/comedor/orbita.py` desde brote3d-v2 → `docs/identidad/orbita-v2/Orbita.blend`, `pasaje.png`, `lateral.png`. Blender 5.3: copia reabierta, imágenes empacadas, 14 260 rayos a letras sin bloqueo en 20 posiciones centrales; margen lateral mínimo estimado 447 mm por envolventes del carro en tramo de paso (cuadros 1–149). No simulación, sin exportar al juego. Siguiente: valoración visual del acceso antes de extenderlo.

21 dic | Pasaje v4 rechazado como diseño. Nueva dirección: arquitectura espacial inspirada en Passengers con acabado ilustrado 3D de Jezero. Siguiente: acordar un encuadre piloto desde el carro.

21 dic | `docs/identidad/pasaje-v4/Primera-cosecha.blend` desde brote3d-v2, `tools/comedor/pasaje_brote.py`. Dos luces laterales: 20 → 0 intercepciones en 14 260 rayos a «Galley» desde 20 posiciones centrales. Marcas de Leo y Luna, recuerdo de Nia, registro, manómetro y diario. Revisar `pasaje.png`, `detalle.png` y `revision.jpg`; descartar `diario.png` (malla homónima, vista corregida con cámara Diario.001). Maqueta en Blender, pendiente valoración.

21 dic | Piloto ilustrado **3D**: `docs/identidad/brote3d-v2/Primera-cosecha.blend` desde C3 vidrio v3. `tools/comedor/brote3d.py` y `interfaz_brote.py`. Blender 5.3 reabrió la copia con imágenes empacadas; cuencos solidarios a caja y gaveta verificados en 1, 392 y 480. `revision.jpg`: dos cámaras del mismo instante y acceso desde el huerto. PNG originales sin interfaz; HUD superpuesto para evaluación visual, no implementado. Pendiente visto bueno.

21 dic | Corrección: el piloto debe ser ilustración **3D**. Descartado el fondo plano de entrega.svg. Retomar `Jezero-C3-vidrio-v3.blend` en copia.

21 dic | «La primera cosecha»: [x] Referencias y objetivo C3. [x] Comedor hacia el huerto. [x] UI, señalización y pista visual cuenco en caja/cajón. [x] `docs/identidad/entrega.svg` grupos escena e interfaz capturados por separado en Chromium; `python tools/brote.py escena.png interfaz.png` → `docs/identidad/entrega.png` 3200 × 1800, revisado a 1120 × 630 y abierto. Maqueta estática ES/PC; sin integración ni pruebas de interacción. Siguiente: valoración visual antes de Blender.

21 dic | Aprobada la dirección artística de `docs/identidad/brote.png`. Próximo paso propuesto: una vista de la entrega de la cosecha para validar juntos interfaz, señalética, caja, cajón y pared antes de integrar.

21 dic | «El primer brote». [x] Referencias NW02 y cafetería. [x] Ilustración local `docs/identidad/brote.svg` tras `Invalid credential`. [x] Chromium 2880 × 1800 → `python tools/brote.py <captura.png>` → `docs/identidad/brote.png` 2160 × 1350; revisión visual a 864 × 540. [ ] Valoración antes de integrar. Una niña y una lata de tomate reutilizada, sin tipografía. No se modificó Blender.

21 dic | Raíz v1 devuelta. No integrar. Siguiente: centrar la revisión en una sola ilustración del huerto con la luz de NW02 v3b y la sensibilidad de One Small Step.

21 dic | Identidad «Raíz», propuesta sin integrar. [x] Comparar cafetería y luz NW02. [x] Crear `docs/identidad/raiz.svg`. [x] Exportar `raiz.png` con Chromium a 3200 × 2000 y revisar a 1040 × 650. [ ] Visto bueno antes de Blender. El dibujo de la lechuga es de Luna (`tools/comedor/crayola.py`); DH y Sol 127 son ejemplos gráficos, no datos del juego.

21 dic | v7c rechazada por señalización y detalles genéricos. Conservar como base mecánica. Siguiente: acordar una composición gráfica propia del huerto, vista de cerca y desde el pasillo, antes de extender.

21 dic 2026 | Engram #3945. Piloto del acceso al huerto: `docs/capturas/escenarios/distrito/Jezero-C3-v7c.blend` y `revision-v7c.jpg`. Blender 5.3 sobre v6b con `tools/umbral.py -- v7c`: 198/198 rayos bloqueados al cerrar, 0 al abrir. BVH 48 cuadros, 48 pares en v7b → 0 contra los fijos seleccionados. Cuatro vistas abiertas. Pendiente: revisar etiqueta junto a la rejilla izquierda y validar la lectura del cristal con la usuaria antes de replicar. Sin simulación de aire ni integración al juego.

21 dic | Rechazo v6b: priorizar unión física al huerto desde dentro, vidrio y señalización. Los rayos anteriores terminaban antes de la pared maciza.

21 dic | C3 v5 rechazado. Nueva copia `docs/capturas/escenarios/distrito/Jezero-C3-v6b.blend`, `revision-v6b.jpg` (v5 izquierda, v6b derecha). Blender 5.3 `tools/distrito.py -- v6b`: seis cotas, 27 rayos libres entre compuertas, reapertura 3350 objetos y seis renders. Costillas huecas, bridas, canalizaciones, dársena, recarga y accesos. No prueba conexión transitable a través de puertas cerradas. Sin exportar. Siguiente: revisar con la usuaria antes de extender.

15 dic 2026 | Engram #3935. Blender local, sin commit ni exportación al juego. Mantener C3 vidrio v3 para NW02, comedor y pasaje. En `docs/capturas/escenarios/` usar `salas-v3` salvo NW06 y NW13 de `salas-v3b` (allí también ambas hojas finales). 18 reabiertos, 48 cuadros por sala: piso y BVH entre grupos móviles y entorno. Rover y barrena libres de lámparas; visera solo Pivote/Casco; antena sin cruces detectados. No valida piezas fijas entre sí ni simula física.

Exterior: `distrito/Jezero-C3-v5.blend` reabierto, 3100 objetos, seis cotas de suelo y cuatro vistas (`red-v5.jpg`). Pendiente revisión visual del usuario antes de extender el distrito a los ocho exteriores v1. Ver `docs/salas-blender.md`. Ningún proceso de Blender en lote pendiente.

15 dic: prioridad exterior C3 habitable con energía, comunicaciones, caminos y conexiones. `tools/salas.py -- base` reabrió AP, NW01, 07, 08, 09, 10, 12 y 13, 48 cuadros por mecanismo con control del piso; falta revisión visual. Salida `docs/capturas/escenarios/salas-v2`.

15 dic: el usuario solicita todas las salas con detalle propio, física y objetos interactivos y decorativos. [x] Cruzar 20 interiores con `src/game/salas.ts`. [ ] Preparar mecanismos independientes y ambientación en los 18 pendientes. [ ] Reabrir, medir recorrido, revisar imágenes y documentar límites. Conservar NW02, pasaje y comedor aprobados.

15 dic: aprobada la dirección del paisaje C3-v3 («Mejor si»). Siguiente: suavizar las facetas de la cornisa sin cambiar la silueta. La aprobación no incluye NW08 ni las construcciones.

15 dic: `tools/jezero.py -- v3` con `tools/escenarios.py`. Solo C3: relieve continuo inspirado en Kodiak (NASA), sin escala topográfica. Blender 5.3 guardó y reabrió `docs/capturas/escenarios/relieve/C3-v3.blend` (636 objetos). Revisados `C3-v3.png` y `C3-v3-valle.png`; cornisa aún facetada. Esperar revisión antes de adaptar otros exteriores. Sin exportar al juego.

15 dic: NW08-v2 en `docs/capturas/escenarios/agua/`, `tools/agua.py`: Blender reabrió 535 objetos, APOYOS OK, revisadas vista y detalle. No simula caudal. Exterior rechazado por repetir montañas: revisar solo C3.

15 dic: lote v1 rechazado, solo maquetas. Corregir NW-08 de forma individual, sin extender al resto antes de revisión.

15 dic: vidrio v3 aprobado. [x] Cosecha, [x] 18 maquetas interiores, [x] 9 exteriores. Blender 5.3 reabrió y renderizó 27/27; comprobados 27 pares blend/PNG y revisadas tres hojas. `tools/escenarios.py`, `tools/contactos.py`, `docs/capturas/escenarios/v1`. Inventario en `salas-blender.md`. Siguiente: afinar NW-08 con conducciones y soportes hasta NW-02. No hay validación de colisiones, integración ni rendimiento de estas maquetas.

15 dic: continuidad C3 amanecer v3 aprobada. Actual: `capturas/comedor/laboratorio/Jezero-C3-vidrio-v3.blend` desde esa base con `tools/comedor/vidrio.py`. Nueve paños NW-02, tinte según ángulo y brillos ilustrados. Descartar vidrio v1 (cámara al origen). V3 reabierta y render revisado con cámara original 16 mm, cuadro -95. Pendiente visto bueno del vidrio; solo Blender.

15 dic: revisar con el usuario `capturas/comedor/laboratorio/Jezero-C3-amanecer-v3.blend` y PNG `-pasaje`, `-comedor`, `-entrega`. `tools/comedor/luz_recorrido.py` desde NW02 v3b; v2 sobreexponía la caja. V3: 25 W en entrega, 3,5 W por balda. Blender 5.3 reabrió, verificó imágenes y dibujos; caja en mismas posiciones que v1 en 1/190/318. Tres renders revisados y abiertos. Pendiente aprobación; juego sin actualizar.

15 dic: NW-02 v3b aprobada. `tools/comedor/luz_recorrido.py` produjo `capturas/comedor/laboratorio/Jezero-C3-amanecer-v1.blend`. Reapertura, imágenes empacadas, dibujos y posiciones de caja en 1/190/318 comprobados. La encimera quedó oscura (Area.001 desactivada). Siguiente: revisar luz de entrega y baldas. Solo Blender.

15 dic: dirección ilustrativa solicitada con referencia One Small Step (TAIKO). `tools/comedor/amanecer.py` sobre v2 → `docs/capturas/comedor/laboratorio/Jezero-NW02-v3b.blend`. Reabierto, recursos empaquetados, render PNG homónimo revisado y abierto. Misma cámara, cielo degradado, sombras índigo, luz sobre la caja, hojas suavizadas. Pendiente visto bueno antes de extender a otras salas. Solo Blender.

15 dic: NW-02 conectado en Blender. `tools/comedor/invernadero.py` desde pasaje v6 crea `docs/capturas/comedor/laboratorio/Jezero-NW02-v2.blend`. Reabierto en 5.3; 97 cuadros (−95 a 1), cuatro ruedas apoyadas y envolvente libre, renders `Jezero-NW02-v2.png` y `Jezero-NW02-v2-pasaje.png` revisados y abiertos. Pendiente valoración del follaje y composición antes de optimizar/exportar. Sin cambios en el juego ni commit.

15 dic: pausa de la apertura hasta recibir el arte. Objetivo: todas las salas en Blender. [Inventario y propuesta](salas-blender.md): 20 interiores y 9 destinos exteriores; 49 `.blend` locales concentrados en comedor/pasaje. Revisadas referencias 03 y 03b. Siguiente: confirmar NW-02 contra el pasaje v6 antes de modelar. Sin cambios de escena en este hito.

15 dic: señal v4 sustituye v3 por rechazo de boca y dedos. Sonrisa cerrada y mano recogida que señala Marte en `tools/senal.py`, `senal-v4.{mp4,webp}` en `/play`. Revisados cuadros 7, 84 y 107 en `docs/capturas/apertura/manos-v4.png`; abierto `iris-v4-es.mp4`. Playwright EN, ES reducido y salto hasta mapa con voz OK. Pendiente valoración.

15 dic: portada en pausa por indicación del usuario. Señal v3 integrada en `/play`: `tools/senal.py`, `public/ui/illustrations/senal-v3.{mp4,webp}`, `src/ui/organisms/prologo-jezero.{ts,css}`. Mirada y párpados, sonrisa gradual, mano, señal y reflejos. `playwright-test-gestos.cjs` EN completo, ES reducido táctil y salto OK hasta mapa con grabación de Iris. `docs/capturas/apertura/gestos-v3.jpg` revisado, `iris-v3-es.mp4` abierto (13 s con voz). Pendiente valoración de esta toma. Sin commit.

15 dic: primera portada rechazada («nope»). Aclarar qué no conecta antes de redibujar. Nombre sin confirmar.

15 dic: primera portada de «Little Giant Leap» para valoración. `python tools/portada.py` genera `docs/capturas/apertura/little-giant-leap.png` (1600 × 900). Boceto local, sin cambiar el título del juego.

15 dic: título por decidir. El usuario rescata «Little Giant Leap» como referencia. Buscar algo breve con ese contraste y guiño espacial. Señal v2: dirección aproximada, detalles pendientes; sin aprobación final del niño ni de la voz.

15 dic: señal v2. `tools/senal.py` suaviza contornos sin cambiar los gestos. MP4 anterior bloqueado por Windows; `prologo-jezero.ts` carga `senal-v2.mp4`. Solo `jezero.call` grabada en ElevenLabs Jessica v4 ES/EN, `public/audio/voz/{es,en}/jezero-call.mp3`, `src/audio/archivos.json`. Playwright verificó petición e inicio de audio real en EN, ES reducido y salto. TypeScript OK, suite 413/416 (C4, invernadero y MI-01 previos). Se abrieron `docs/capturas/apertura/{bordes-v2.png,iris-v2-es.mp4}`. Revisar voz y bordes antes de grabar el resto del prólogo. Sin commit.

15 dic: piloto de actuación en `/play` → Nueva partida, pendiente de revisión. `python tools/senal.py` → `public/ui/illustrations/senal.{mp4,webp}` (9 s, 108 cuadros, vídeo sin sonido 2 980 115 bytes). `src/game/main.ts` y `src/ui/organisms/prologo-jezero.{ts,css}` usan el diálogo de tripulación al finalizar, saltar o reducir movimiento. Playwright `playwright-test-gestos.cjs`: EN completo, ES táctil simulado con movimiento reducido y salto EN llegan al mapa. TypeScript OK. Suite 413/416 (mismos fallos C4, invernadero y MI-01). Capturas en `docs/capturas/apertura/gestos-9s.jpg`, `es-gestos.png`, `en-gestos.png`. Se abrió el MP4. Siguiente: recibir valoración de gestos y diálogo. Sin commit.

15 dic: referencia local en `C:\Users\mpaul\Videos\Captures\*17-10-43.mp4` (105,68 s). Muestreo general y a 4 imágenes/s en 00:20–26 y 00:30–37: poses sostenidas, ojos antes del giro, manos y reacción escalonada. Propuesta pendiente: probar la llegada de la señal con el niño e Iris en un plano corto y usar el diálogo aprobado al dar el control.

15 dic: `control-tierra.webp` y la barra propia rechazados (#3886). Referencias: tres capturas del usuario, vídeo 2BzzL39yxYU 13:30–15:00 y `docs/diseno-ui/pantallas/{pc,cel}-dialogo.png`. Reutilizar `src/ui/organisms/crew-dialogue.ts` y probar un plano original con gestos expresivos y textura de pincel antes de extenderlo. La primera versión sigue en el juego local.

15 dic: primera escena ilustrada integrada localmente, pendiente de aprobación visual. `python tools/control-tierra.py` combina intro-02 e Iris con observatorio y consola en `public/ui/illustrations/control-tierra.webp`; `src/ui/organisms/prologo-jezero.css` ajusta solo señal. Playwright /play: ES 844×390 táctil simulado y EN 1440×810 ratón llegan al mapa por el botón. Capturas abiertas `docs/capturas/apertura/{es,en}-senal.png`. Próximo: validar esta pieza antes de extender la estética o grabar voces.

15 dic: prototipo bilingüe local en `src/game/main.ts`, `src/game/prologo.ts`, `src/ui/organisms/prologo-jezero.{ts,css}`, `data/story/i18n/{en,es}.json`. Desde Nueva partida: señal → destino → ruta ilustrada → Luna y Marte → mapa sobre puente nw-15 → alerta de Vera. `opencode mcp list`: elevenlabs connected, catálogo consultado en esta sesión; sin generar voces. Próximo paso: validar la apertura con el usuario y grabar el guion aprobado. Vite 5246, PID 66284. Sin commit.

Playwright `playwright-test-inicio.cjs` temporal: ES táctil simulado 844×390 sin síntesis y con salto, EN ratón 1440×810 viaje manual, error y pista, decisión y recarga conservando idioma. Capturas `docs/capturas/comedor/laboratorio/{es,en}-{senal,ruta,puente}.png`. TypeScript y build OK; 413/416, mismos 3 fallos previos. Pendiente probar continuidad tras pulsar Continuar, teclado, rendimiento y comprensión infantil.

15 dic: plan aprobado para ejecución directa. OpenCode global: 14 skills de ElevenLabs instaladas y MCP remoto en `opencode.jsonc`, autenticación iniciada; verificar en sesión nueva. Hay 131 entradas de voz por idioma con archivo local. Base antes del prólogo: 410 pruebas correctas y 3 fallos conocidos.

15 dic: apertura Tierra → puente aprobada. Inglés/español desde la selección inicial; reutilizar `src/ui/state/settings.ts` y `src/game/main.ts`. [Plan del prototipo](superpowers/plans/2026-12-15-apertura-jezero.md) listo para revisión y elección de ejecución. No implementado todavía.

15 dic: prioridad del usuario: historia completa, propósito de la tripulación, exterior, mando, cinemática y mecánicas antes de más decoración. `src/game/historia.ts` registra C1–C3, `data/story/intro.json` ya contiene tomas, `src/game/salas.ts` distingue puente, exterior y mapa. No confundir escenarios registrados con recorrido terminado.

15 dic #3874: premisa aprobada: comandante en entrenamiento inmerso en el futuro. [Biblia Jezero v0.1](biblia-jezero.md) sin commit, rama `feat/integracion-ninos` en `3e0b6b7`. Próximo paso: revisar con el usuario la apertura jugable Tierra → puente y el recorrido hasta la llegada de las familias antes de implementar. El control lateral del carrito sigue pendiente. Sin procesos propios.

15 dic #3871: v31 local `motor24.py` desde pasaje v6 → `compactar24.py v31` → `entrega.mjs v31` (4 814 432 B). Carro automático sin dirección manual. Chromium táctil simulado 1080p desde c3-despensa: 1679 ms, 7,14 s a 65,7 FPS p95 20,9 ms; recarga 1364 ms en mesa, guardar → éxito. `prueba31/piloto.png`. tsc OK, 410/413 (fallos previos C4, invernadero y MI-01). `node tools/comedor/piloto.mjs`: Timeout 30000ms en answer; las tarjetas de Iris no son crew-reply. Pendiente probar transición completa con selector `.ui-crew-dialogue__replies button`. Vite detenido, sin commit.

15 dic #3870: piloto aprobado. `node tools/comedor/piloto.mjs` en rojo: baliza oculta 45 s al retomar cosecha. Exportación v6 → v31 78 mallas, 7 523 720 B iniciales. Reservas al cortar, sin duplicar al guardar.

15 dic #3866: animación v6 valorada favorablemente. Prioridad: guía infantil, jugabilidad y rendimiento. `data/story/c3.json` pasos 6–7: cosechar y guardar. Propuesta pendiente: probar ese flujo en el juego con una indicación por vez y descarga breve al guardar. V6 sigue en Blender.

15 dic #3864: [x] Descarga. Blender 5.3 `-b docs/capturas/comedor/laboratorio/Jezero-pasaje-C3-v5c.blend --python-exit-code 1 -P tools/comedor/descarga.py`: v6 reabierta, 225 cuadros (256–480) con pruebas de intersección y cinco comprobaciones de altura. Una caja, carro retrocede 1,63 m y gaveta con guías y visor. Renders `Jezero-pasaje-C3-v6-{encimera,abierta,guardada}.png` y `descarga-v6.gif` (57 imágenes). Siguiente: revisar movimiento con la usuaria antes de implementar controles. Juego en v30.

15 dic #3861: [x] Desde v4b, Blender 5.3 `-P tools/comedor/encimera.py` guarda y reabre `docs/capturas/comedor/laboratorio/Jezero-pasaje-C3-v5c.blend`. 18 losas niveladas, cuatro horquillas orientables, 10,157 m. En 256 cuadros: 1024 apoyos (error máximo 0,25 mm), envolvente sin cruces detectados. Render de llegada abierto. Descartar ensayos v5 (junta) y v5b (marco). Siguiente: transferir la única caja desde el carro a la encimera y despejar el cajón. Juego aún v30.

15 dic #3859: [x] Umbral de 18 mm enrasado y junta de 45 mm cubierta. Blender 5.3 desde v30 con `-P tools/comedor/pasaje.py -- v4`: `docs/capturas/comedor/laboratorio/Jezero-pasaje-C3-v4b.blend` reabierta, 12 rayos libres, 384 apoyos y giros en 96 fotogramas, 3,80 m hasta primera losa interior. `pasaje-v4b-piso.png` revisada y abierta. Animación, juego aún v30. Siguiente: resolver junta interior y=-8,74 antes de extender a encimera (v4 falló en cuadro 84, penetración 2,4 mm; descartar ese ensayo).

15 dic #3854 y #3856: v2b aprobada visualmente. [x] Mirilla en registro izquierdo, copia `docs/capturas/comedor/laboratorio/Jezero-pasaje-C3-v3.blend` desde v30 con `tools/comedor/pasaje.py -- v3`. Render PNG comparado con v2b y abierto. Blender 5.3: 12 rayos libres, rodadura 2,14 m en 1/24/48 antes del umbral. Siguiente: resolver desnivel de 18 mm antes de probar el cruce. Juego en v30.

14 dic #3850 y #3851: [x] Corregir hojas y rodadura. [x] Losas, alimentación y sujeciones. [x] Rematar entradas en cornisa. Blender 5.3 `-b docs/capturas/comedor/laboratorio/Jezero-Comedor-juego-v30.blend --python-exit-code 1 -P tools/comedor/pasaje.py` desde colonia-marte: guardada y reabierta `Jezero-pasaje-C3-v2b.blend`, 12 rayos libres, cuatro apoyos y giro en 1/24/48 (2,14 m). Vistas `Jezero-pasaje-C3-v2b.png` y `pasaje-v2b-piso.png` revisadas y abiertas. No sobrescribir el editable.

14 dic #3846: [x] Medir portales y revisar referencias. [x] Maqueta Blender y diseño `docs/pasaje-cosecha.md`. [x] Revisar imagen. [ ] Paso libre. `docs/capturas/comedor/laboratorio/Jezero-pasaje-C3-v1.blend` y `Jezero-pasaje-C3-v1.png0001.png` son un estudio, no el juego. V30 sigue activa.

Siguiente: revisar v2b con la usuaria y resolver desnivel de 18 mm del umbral antes de cruzarlo. Animación geométrica, no simulación física. Falta NW02 y motor. Sin procesos propios ni commit.

14 dic #3842: `Jezero-Comedor-juego-v30.blend` desde v29, reapertura Blender `CHECK Harvest_Shelf 17`, seis alimentos, tapas satinadas. `public/models/props/v30` 57 mallas, 4131060 bytes iniciales y 948541 diferidos. `npm.cmd run build` a directorio temporal OK. `node tools/comedor/recorrido-lab.mjs juego movil despensa`: 7/7 y diálogo OK. Revisadas `prueba30/reservas.png`, `juego-food.png` y `juego-store.png`. Vite cerrado. Sin commit.

Siguiente propuesta, sin implementar: conectar invernadero y comedor con la misma caja de lechuga. `data/story/c3.json` ya enlaza cosechar y guardar; `src/scenes/bespoke/canteen-hall.ts` oculta la caja al guardar. Dar continuidad física al traslado y al almacenamiento antes de extender a otras salas.

14 dic #3840: aprobada la repisa v29. Aplicar a toda la despensa en v30. Rediseñar poco a poco las salas junto con sus mecánicas y conexiones.

14 dic: `tools/comedor/repisa.py` generó `docs/capturas/comedor/laboratorio/Jezero-Comedor-juego-v29.blend`. Reabierta: 3 envases nuevos y 14 anteriores, textura empacada; SHA256 v28 intacto. Vite 5246 + `node tools/comedor/recorrido-lab.mjs juego movil repisa` cargó la copia aislada y completó tomate, hojas y menú. Capturas `prueba29/comparacion.png`, `juego-food.png`, `tomate-4x.png`. Vite cerrado, sin commit. Siguiente: revisar la repisa con el usuario antes de extenderla.

14 dic #3836: aprobada la prueba minimalista solo en la repisa superior junto al dibujo del huerto. Usar copia v29 y comparar con v28.

14 dic: v28 no aprobada como conjunto: demasiada repetición y detalle. La lata de tomate v27 sí gustó individualmente. Siguiente: acordar una repisa más minimalista y evaluarla a escala de juego.

14 dic: `Jezero-Comedor-juego-v28.blend`, `public/models/props/v28` y `props-loader.ts`. Build OK; `node tools/comedor/recorrido-lab.mjs juego movil despensa` completó 7 estaciones y diálogo. Revisar `docs/capturas/comedor/laboratorio/prueba28/{juego-food,tomate-4x,reservas}.png`. Hábitat 109.187 triángulos y 4.265.190 bytes iniciales en disco frente a 108.747 y 4.014.016 en v26. Sin medición nueva de FPS. Sin commit. Siguiente: valoración del conjunto por el usuario.

14 dic: v28 reabierta en Blender. 17 envases, 5244 triángulos, seis etiquetas en `prueba28/Harvest.png`. `tools/comedor/despensa.py` usa el perfil de v27.

14 dic #3830: aprobada la dirección de v27. Extender a 12 latas y 5 conservas en copia v28 y comparar dentro de C3.

14 dic #3827: `Jezero-Comedor-juego-v27.blend` y `prueba27/piloto.glb` en `docs/capturas/comedor/laboratorio/`. Con Vite 5246, `node tools/comedor/recorrido-lab.mjs juego movil harvest` pasó por tomate, hojas y menú con la copia interceptada solo en la prueba. Comparar `prueba27/juego-food.png` y `tomate-4x.png`. En el juego normal sigue v26. Siguiente: pedir opinión de la lata central antes de ampliar; rendimiento sin medir en este piloto. Sin commit.

14 dic #3826: aprobada la prueba de una lata de tomate Jezero Harvest. `tools/comedor/harvest.py` generó `prueba27/Jezero-Harvest.png` y el editable v27 desde v26. Reapertura: textura empacada, 11 latas anteriores y una nueva cerrada (418 caras). Pendiente comparar en juego.

14 dic: revisión de `prueba26/juego-food.png`. `tools/comedor/vajilla.py` repite círculo, bandas y pictograma en las cuatro etiquetas del atlas. Siguiente: acordar una prueba de la lata de tomate, comparar en la misma vista del juego. Sin cambios al modelo en esta revisión.

14 dic: `docs/capturas/comedor/laboratorio/Jezero-Comedor-juego-v26.blend` reabierto y exportado. Latas y vajilla con esmalte e ilustraciones propias. Juego: `public/models/props/v26`, 57 mallas verificadas, 4.014.916 bytes + 948.541 diferidos. Entrada móvil simulada 6610 ms frente a 9527; PC 1161/374/414 ms. Build y tipos OK, recorrido 7/7 y diálogo; 410 pruebas pasan y persisten tres fallos previos. Sin commit ni servidores activos propios. Siguiente: revisar `prueba26/juego-food.png` y `juego-water.png` con el usuario y validar en Android físico.

14 dic: v26 intermedia antes de cambiar la vajilla: móvil 10 Mbps 6878 ms, 4.039.097 bytes de hábitat y 12 detalles. PC 919/435/513 ms; 900 bytes de revalidación. Recorrido 7/7 y diálogo.

14 dic #3817: `tools/comedor/entrega.mjs` comprime el respaldo v25. Intermedio v26: 4.038.236 bytes + 948.541 diferidos. 55 mallas verificadas tras decodificar (atributos, índices con rotación cíclica, orientación y nombres). Pendiente medir la integración.

14 dic #3811: modo automático de campaña en `src/game/escenario3d.ts` y `src/navigation/mobile-optimizer.ts`. Techo de tableta 1,25x: 61,4 FPS en la simulación. [Resultados y límites](piloto-salas.md). Build y tipos OK, 410 pruebas pasan; siguen los 3 fallos previos. Sin commit. Siguiente: medir entrada y caminata en un Android físico y reducir descarga inicial.

14 dic #3810: cinco perfiles en `tools/medir-sala.mjs c3-despensa <perfil>` sobre la misma Intel. Auto QHD 41,6 → 53,1 FPS bajando a 2252×1267. Móvil simulado 10 Mbps: 9527 ms. Tableta 38,5 FPS al partir de 1,5x: revisar techo inicial.

14 dic: [guía del piloto](piloto-salas.md). GLB de respaldo trasladado a `docs/capturas/comedor/laboratorio/prueba25/canteen-habitat.glb`; `compactar24.py v25` regenera allí. Verificación final sin GLB monolítico público: `npm run build` OK y recorrido táctil 7/7 con los cuatro bloques. `tsc --noEmit` OK, 408 pruebas OK y los 3 fallos previos. Sin commit. Siguiente: validar caché y caminata en el alojamiento real antes de extender a otra sala.

14 dic #3806: `tools/dividir-glb.py` y `props-loader.ts`, manifiesto `public/models/props/v25/bloques/canteen-habitat.gltf` y cuatro binarios con hash. 258 vistas idénticas, 29 imágenes. `node tools/medir-sala.mjs c3-despensa`, preview local 1080p Intel: 865/469/454 ms; hábitat repetido 8.226.972 → 1.500 bytes; entrada 68,7 FPS p95 20,7 ms. Sin despliegue.

14 dic #3805: `node tools/comedor/recorrido-lab.mjs juego movil` 7/7 y diálogo. `juego.css` y `paseo.ts`: [agua](capturas/comedor/laboratorio/prueba25/cycle-844.png) y [menú](capturas/comedor/laboratorio/prueba25/food-667.png) a 16 px del mapa, antes se cruzaban 15 px. Intel v25 en desarrollo a 1080p: entrada 65,2 y sala 60,4 FPS (p95 21,1 ms), paseo 56,9. Siguiente: contrastar con paquete compilado.

14 dic: [antes y después en C3](capturas/comedor/laboratorio/prueba24/conservas-antes-despues.png). `main.ts`, `escenario3d.ts`, `props-loader.ts` anticipan modelos y comparten descargas; `tests/unit/canteen-loading.test.ts` cubre reintento. `%TEMP%/opencode/playwright-test-load.cjs v25`, Chromium local 1280×720: Continuar a primer marcador 1004/379/417 ms; etiquetas completas. `npx tsc --noEmit` OK; `npm test -- --maxWorkers=2` 408 OK, mismos tres fallos: escenario3d-coverage, mars-greenhouse, validate-pieces. Sin commit. Vite detenido. Siguiente: comprobar caché HTTP en producción; Vite transfirió el hábitat en cada recarga.

14 dic #3802: `tools/comedor/reservas.py`, `motor24.py` sobre v24 y `compactar24.py v25`: `docs/capturas/comedor/laboratorio/Jezero-Comedor-juego-v25.blend` reabierto, cinco conservas cerradas con etiquetas integradas, bandeja preservada (corte 11,86), sin Arte_Control. `public/models/props/v25/canteen-habitat.glb` 8.226.672 bytes, cosecha v24. Precarga con v24 1020/420/423 ms.

14 dic: v24 `Reserva_Titanio` comparte material con `Mamparo_Titanio`; etiquetas independientes fragmentadas en [reservas-v24](capturas/comedor/laboratorio/prueba24/reservas-v24.png). `%TEMP%/opencode/playwright-test-load.cjs pre` Continuar a primer marcador 1524/602/629 ms. Hábitat 10.283.664 bytes solicitado a +392/287/350 ms. Siguiente: rehacer cinco conservas, adelantar carga y comprobar en C3.

14 dic #3798: [cuaderno](capturas/comedor/laboratorio/prueba24/cuaderno-food.png), [regreso PC](capturas/comedor/laboratorio/prueba24/regreso-food.png), [táctil](capturas/comedor/laboratorio/prueba24/regreso-cycle.png). `canteen/crayons.ts` y CSS, `screens.ts`, `lab.ts`, i18n, `canteen-hall.ts`, `paseo.ts`, mock jezero-dining. Una hoja local por cartel junto al original. `%TEMP%/opencode/playwright-test-crayon.cjs` mouse y táctil emulado, deshacer y recarga idéntica OK. tsc OK, i18n 3/3, Vitest 407 OK y tres fallos previos. Vite detenido. Sin commit. Pendiente: medir altura real de etiqueta «Seguir el agua», todavía roza mapa 844×390.

14 dic #3795: [jugabilidad C3](capturas/comedor/laboratorio/prueba24/jugabilidad.png). `/play` Chromium 1280×720, `%TEMP%/opencode/playwright-test-c3play.cjs`: guardar directo o tras explorar da el mismo cierre. Seis acciones reversibles; E lejos, en pausa y mapa sin diálogo. Vitest canteen-lab + room-walking 13/13. Vite detenido. Pendiente: decidir cómo conectar cosecha y despensa y ofrecer dibujo personal opcional. Revisar etiquetas sobre mapa y «Ver las raíces» en cartel del agua. Sin cambios al juego.

14 dic #3793: [PC con mouse](capturas/comedor/laboratorio/prueba24/finalJoyMouse-hud1920.png) y [táctil](capturas/comedor/laboratorio/prueba24/finalJoyTouch-hud844.png). `hasTouch:true` activaba el joystick en capturas PC. `src/game/juego.css` separa recursos del joystick izquierdo en paseo. Chromium /play 1920×1080 y 844×390: mouse sin joystick y táctil sin intersección. Usar captura con mouse para PC. Vite detenido.

14 dic #3791: [frente sin cartel](capturas/comedor/laboratorio/prueba24/sin-cartel.png), `finalPanel-*` sustituye las capturas anteriores. `screens.ts` oculta `Arte_Control` y ya no llama `drawMeter`. Queda el frente negro con mandos. Excluir la lámina en la próxima exportación: todavía existe en GLB y Blender. Prueba C3 7/7, tsc OK, Vitest 407 OK y los mismos 3 fallos. Vite detenido.

14 dic 2026 #3788–3789. [Captura real C3](capturas/comedor/laboratorio/prueba24/C3-v24.png), `finalLimpia-*` y `mediciones.jsonl`. v24 en `public/models/props/v24/`, Blender reimportó 108.159 + 1.476 tris, SHA v23 intacto. `props-loader.ts`, `screens.ts`, `canteen-hall.ts`, `escenario3d.ts`: crayola original y pie al activar, una sombra, MSAA directo Intel auto. Sin mapa de luz: `finalAuto` tenía manchas. Sin commit.

`/play` Chromium Intel 1920×1080 automático, 4 s/vista: sala 62,1 FPS p95 21,1 ms, 43 llamadas, 103.943 tris; paseo 67,5; entrada 44,5 y 48,8 caliente. 7 acciones y diálogo OK. `tsc --noEmit` OK; Vitest --maxWorkers=2 406 OK, 3 fallos previos (escenario3d-coverage, mars-greenhouse, validate-pieces). Vite necesitó reinicio por HTML en vez de GLB. Siguiente: separar lotes por zona y medir entrada con `%TEMP%/opencode/playwright-test-jezero.cjs finalLimpia`.

14 dic: usuario rechaza volver a cargar pósteres. Pruebas intermedias con código viejo: 1080p sala latas 143 llamadas, lotes 43 pero 103.943 tris frente a 77.294. FPS muy variables (15,7–49,2), no atribuir ganancias. GLB compactos 10.632.724 bytes. `screens.ts` conserva crayola, en interacción solo añade pie localizado. Pendiente comprobar juego.

14 dic 2026 · #3780, #3782: prefiere v23. Juego publicado localmente con assets v4; prueba aislada en Vite /play C3 con Playwright sustituyendo solo las dos respuestas GLB. [Capturas](capturas/comedor/laboratorio/prueba23/C3.png). Blender 5.3 reimportó 106.485 + 1.476 tris con estados ocultos, 18.747.724 bytes. Sin commit.

**Siguiente acción:** #3785 autorizó v24 (v4 ocupada). Mantener v23 SHA256 `942D2C6F3AD8F15B3FD5B238C974B9F900E3949C7D45A152E918A1B53E7A8A43`.
- [x] #3786 Blender v24 reabierta, SHA v23 idéntico; `tools/comedor/motor24.py`, 12 latas con franjas integradas. `prueba24/lotes.glb` 55 nodos antes de compresión.
- [x] Pantallas y peso. [x] Medir luz y FPS nativos por etapa. [x] Comparar capturas y siete acciones.
- 14 dic #3784: captura `prueba23/v23-juego-food.png`. BVH lateral (abs(normal.z)<0,5) aluminio contra lona/cobre: 0/0 pares en v17 y 186/90 en v23. `screens.ts:22-43` reemplaza los dibujos de crayola intactos en Blender. Diagnóstico, sin corregir.
- [x] Chromium Intel integrada, 4 s/vista: sala 1080p v4 47,6 FPS/152.224 tris/53 llamadas; v23 45–45,2/75.620/142, p95 29,3 ms; sin Jezero 45,9; ventana 900p 65,8 p95 18,7 ms. Entrada 47 vs 50,5. Tramo caminando v23 49,94, pico 161 llamadas. Primer arrastre fallido corregido fuera de la interfaz; 7/7 acciones y diálogo OK. Dos sombras, sin EXR. Prueba temporal en %TEMP%/opencode/playwright-test-jezero.cjs v4 v23. No prueba de producción ni móvil.
- [x] #3778 [v23 editable](capturas/comedor/laboratorio/Jezero-Comedor-juego-v23.blend): perfiles de v17 y nervaduras, reabierta con 107.159 triángulos evaluados con textos y exterior; comparada con v22.
- [x] #3774: v22 reabierta, 102.743 triángulos evaluados con textos y exterior. Las hojas y montañas se ven más angulosas. EXR recalculado y empaquetado en Blender sin conectar. Pendientes integración y FPS.
- [x] #3772: copia intermedia v18, 197.803 con textos, sin luz horneada. Raíces originales por caras duplicadas al reducirlas.
- [x] #3773: v19 estructura 129.345; v20 con estratos reconstruidos 101.373. No entregar v20: BVH detectó cruce del mando de lavado y pérdida de dos contactos de puerta. Corregido en v21.
- #3768: Blender v17, solo lectura, 332.290 con textos. Exterior y sonda 46.214, hidroponía y jardín 78.512, primera cosecha 23.580, móviles 9.472. Si cambia la geometría de los 52 receptores (77.580 triángulos), revisar UV y recalcular la luz.
- [x] #3766: v17 reabierta con 330.838 triángulos evaluados sin textos. En la caja se pierde sombra fina. [Sala](capturas/comedor/laboratorio/comparativa-sala.png) y [exterior](capturas/comedor/laboratorio/exterior-v11-v12.png).
- [x] #3764: v16 reabierta, 372.138 triángulos evaluados sin textos, 52 mallas con UV2 `Jezero_Luz` y propiedad `lightmap`. Archivo EXR empaquetado; sin conectar a materiales ni juego.
- [x] #3763: `acabados.py` v14, 372.138 triángulos evaluados (387.846 antes del modificador de terreno); 7 gavetas, 2 mallas compartidas. BVH 48 fotogramas: solo los tres contactos previstos.
- [x] #3762: v13 reabierta con 404.490 triángulos evaluados. `laminas.py` conserva contornos y tallos. Comparación con v11 pendiente de aprobación.
- [x] #3760: jardín v11 aprobado. #3761: v12 reabierta, 449.802 triángulos de malla evaluados con modificadores; cuatro apoyos en contacto.
- [x] #3757: autorizada la prueba en copia. Recuento corregido: 280 hojas con nervaduras entre 472 hojas y 48 tallos.
- [x] #3758: reemplazar los tubos del jardín con textura y reabrir la copia. 465.510 triángulos de malla, sin textos.
- [x] Comparar mesa y acercamiento al cultivo. De cerca se pierde relieve y sombra.
- [x] Revisar la captura y registrar la devolución sobre v7b.
- [x] #3749: trabajar directamente en Blender; evaluar críticamente qué aporta cada detalle.
- [x] Revisar monitores v8b desde la mesa y de cerca. Se conservaron mallas y marcos.
- [x] Resolver hueco de puerta, alojamiento lateral y ramales de riego. Prueba v7 (#3741): corregir cruces en cajones y mando; no entregar esta copia.
- [x] Preparar cocina, lavado, frío y separación de residuos con piezas independientes.
- [x] Añadir detalles de vida y revisar la escena reabierta desde la mesa y de cerca.

14 dic 2026 · Engram #3738: aprobada la iluminación estática precalculada, pendiente de hacer. Recontar UV tras cerrar geometría (medición anterior en v6b). Excluir partes móviles y pantallas cambiantes. `canteen-hall.ts` crea siete luces y puede activar dos sombras; objetivo: una. `canteen/lab.ts` define siete estaciones; la caja de C3 depende de la historia.

### Revisión del 14 dic 2026 · Engram #3730
- [x] Contrastar las dos capturas con las referencias 07 y 07b y registrar el rechazo.
- [x] Identificar las dos vistas necesarias: desde la mesa y lateral hacia los remates superiores.
- [x] Presentar la propuesta de servicio de la primera cosecha.
- [x] Obtener visto bueno de la dirección.
- [x] Producir la escena y revisar tres vistas del remate izquierdo en Cycles.
- [ ] Verificar en movimiento en visor aislado antes de actualizar el juego.

- **Objetivo:** conservar la [estética aprobada](restricciones-visuales.md) y confirmar que no parpadee la junta al moverse. Juego todavía v4. No retomar la demo de noviembre.
- **Repositorio:** `C:/tmp/colonia-puente-revision` · `feat/integracion-ninos` · `3e0b6b7`. Al retomar, comparar `git status -sb` y `git log -1 --oneline` con este estado. Si hay diferencias, revisar solo lo afectado.
- **Editable local:** [v22 juego](capturas/comedor/laboratorio/Jezero-Comedor-juego-v22.blend). Conservar [maestro v17](capturas/comedor/laboratorio/Jezero-Comedor-cultivo-v17.blend) y originales.
- **Diagnóstico previo:** [verificación del laboratorio](capturas/comedor/laboratorio/verificacion.md#diagnóstico-del-techo). Se superponían pletinas y cerámica. Al retranquear el cierre, los pares expuestos medidos pasaron de 32 a 0. Quedan contactos ocultos; la prueba no cubre todos los ángulos.
- **Sin commit:** ya había cambios en `assets/`, `colonia-marte/`, `ui/` y `.atl/`. Este traspaso solo añade este archivo, `colonia-marte/AGENTS.md` y una regla en `C:/Users/mpaul/AGENTS.md`. Procesos propios: ninguno.
- **Verificación local, 13 dic 2026:** `git status -sb`, `git rev-parse --short HEAD` y `Get-ChildItem` confirmaron rama, revisión, archivos y fecha del editable. No se repitieron las pruebas de Blender ni del juego.
- **Engram** (`nasa-space-apps-2026`): #3724 `colonia-marte/continuidad` guardada, releída y fijada desde el repositorio correcto; #3721 resumen del 12 dic; #3719 techo. Sin sincronización pendiente para estas tres memorias.
- **Persistencia:** tras cada avance significativo, actualizar y verificar este archivo y Engram sin esperar al cierre. Registrar fallos pendientes en el soporte disponible. Si falla la escritura desde un perfil ambiguo, abrir la sesión en `C:/tmp/colonia-puente-revision` y verificar el proyecto antes de reintentar. Nunca asociarla a otro proyecto.

## Historial
- 2026-12-14: #3778 `-b` v22 `-P tools/comedor/follaje.py` generó v23. 472 hojas del jardín y 396 hidropónicas, pigmento y normales empaquetados, EXR heredado de v22. BVH 48 fotogramas: solo tres contactos esperados entre grupos. `juego.py -- vistas`: comparadas hoja, huerto y mesa. Sin commit ni procesos propios.
- 2026-12-14: #3774 Blender 5.3 `-b` con `-P tools/comedor/juego.py` v17 a v21 por etapas y `luz_fija.py` v21 a v22. Se reutilizó `cultivos.py`. Reapertura: 101.291 malla evaluada + 1.452 texto, 253 mallas sin correcciones de validate, EXR de 7.501.604 bytes y 52 receptores UV2. `vida.py` BVH 1–48 solo tres apoyos previstos entre grupos; no cubre pares estáticos. Cinco vistas iguales v17/v22 con luz de escena. Sin commit ni procesos propios.

- 2026-12-14: Blender 5.3 sobre v16 `-P colonia-marte/tools/comedor/cultivos.py`. Atlas en 175 hojas de Caja, Rabanos, Semillas, Raices, Reserva y Hojas. Quedan 7.788 triángulos de nervaduras en Primera cosecha. Cuatro renders caja y raíces; atlas de luz empaquetado. Sin exportación ni commit.

- 2026-12-14: Blender 5.3 `laminas.py`, `acabados.py`, `luz_fija.py`, `compactar_luz.py` sobre v12 a v15. EXR 2048² de 50.364.815 a 7.208.508 bytes, error absoluto dividido por max(0,001; |original|) < 0,000488. A/B con iluminación original; falta evaluar ruido, fugas, rendimiento y sombras en visor. Sin commit.

- 2026-12-14: Blender 5.3 sobre v11 `-P colonia-marte/tools/comedor/regolito.py`. Fijar diagonales antes de simplificar corrigió un desvío de 9,8 mm. Suelo 20.400 → 4.692. Alturas idénticas en los cuatro centros y contacto BVH de `Sonda_Manta` en las cuatro bases. Revisados cuatro renders a 1440×720. Sin exportar ni medir FPS. Sin commit.

- 2026-12-14: Blender 5.3 sobre v10 `-P colonia-marte/tools/comedor/nervaduras.py`. Corregida identificación de tallos por orden de vértices. v11 reabierta con atlas empaquetado; 531.590 → 465.510. Cuatro renders `ab-{mesa,hoja}-{v10,v11}.png` 1440×720. Sin exportación ni medición de FPS. Sin commit.

- 2026-12-14: auditoría de solo lectura Blender 5.3 `-b` v10. 531.590 triángulos de malla + 1.452 de texto, 261 mallas únicas sin modificadores, 31 materiales, 141 mallas sin UV, 120 con una. Desde mesa a 1920×1080, los 66.080 triángulos de `Jardín comestible_Nervio` proyectan individualmente menos de 1 px²; `Primera cosecha_Nervio` solo 2.191 de 7.788. Sin oclusión. Objetivo de 250–300 mil no acordado. Pendiente medir fotogramas, materiales y sombras reales en juego; aún v4.

- 2026-12-14: `python colonia-marte/tools/comedor/crayola.py -- english` y Blender 5.3 sobre v9 `-P colonia-marte/tools/comedor/crayola.py -- english`. v10 reabierta, ambas texturas EN empaquetadas, 531.590 triángulos. Revisados y abiertos mesa, Huerto y Agua. Sin exportación.

- 2026-12-14: piloto de crayola en Arte_Huerto. Generador externo: `Insufficient credits`. Textura creada localmente con `python colonia-marte/tools/comedor/crayola.py`; Blender 5.3 `-b` sobre v8b `-P colonia-marte/tools/comedor/crayola.py`: v9 reabierta, textura empaquetada, 531.590 triángulos. Dos renders revisados y abiertos. Figura y cultivo visibles desde mesa, firma para leer de cerca. Sin commit ni exportación.

- 2026-12-14: segunda devolución sobre pantallas. Cambiar ilustración vectorial por dibujo de crayola. Pendiente piloto desde la mesa y de cerca.

- 2026-12-14: `python colonia-marte/tools/comedor/terminales.py` y Blender 5.3 `-b` sobre v7b `-P colonia-marte/tools/comedor/terminales.py`. v8b reabierta, dos texturas empaquetadas y 531.590 triángulos antes y después. v8 recortaba la cosecha desde la mesa; v8b corrige el margen. Revisados y abiertos `mesa-v8b.png`, `Huerto-detalle-v8b.png`, `Agua-detalle-v8b.png`. Textos secundarios para ver de cerca. Sin commit ni exportación.

- 2026-12-14: #3747 prioridad explícita: acabado visual antes de optimización. No se ha elegido un presupuesto de triángulos.

- 2026-12-14: Blender 5.3 `-b --python-expr`, suma de `loop_triangles` de mallas evaluadas con `hide_render=False` sin textos: v6b 494.542, v7b 531.590 (+37.048; 7,49 %). Jardín Nervio y Salvia suman 105.344 en ambas. Optimización pendiente.

- 2026-12-14: v7b gusta más, pantallas pendientes de revisión. Comentario literal en `restricciones-visuales.md`. Sin cambios en Blender.

- 2026-12-14: #3740 fases 1–3 autorizadas. Blender 5.3 `-b` desde v6b `-P colonia-marte/tools/comedor/vida.py -- v7b`: reabierta, imágenes empaquetadas, 14 grupos móviles. BVH cuadros 1–48: corregidos cruces de v7; solo tres contactos previstos de puerta. No cubre fijos entre sí ni piezas del mismo grupo. Cinco vistas revisadas y abiertas: `{mesa,paso,lavado,cocina,bitacora}-v7b.png`. Sin commit: `vida.py`, checkpoint y archivos locales de laboratorio.

- 2026-12-14: #3734 v5b rechazada (invasión de 445,5 mm, mural, conexiones). #3725 actualizado y releído. Blender 5.3 `-b` desde v4 `-P tools/comedor/revision_cosecha.py`: v6b reabierta, 215 objetos, imágenes empaquetadas, 3 renders revisados. Separación lateral mínima medida de 69,5 mm entre seis grupos y la envolvente del jardín. No certifica todas las intersecciones. Cambios sin commit en ese generador, `techo.py`, restricciones y checkpoint.

- 2026-12-14: #3725 actualizado y releído. Sin commit: `tools/comedor/revision_cosecha.py` y `techo.py`. Blender 5.3 en segundo plano desde v4 con `-P tools/comedor/revision_cosecha.py` reabrió v5b (192 objetos, imágenes empaquetadas). Cocina, jardines, puerta, rincones, bandeja y perfiles nuevos. Sin rayas en `remate-v5b-0..2.png`; no prueba el visor. El generador impide sobrescritura.

- 2026-12-14: v4 rechazada por vacío visual. Remates superiores señalados por la usuaria; causa aún sin confirmar. Solo se actualizaron documentos de continuidad y restricciones.

- 2026-12-13: `node tools/comedor/recorrido-lab.mjs visor pared-v4` y `visor aislar-v4` (base local 5267). Al subir solo en memoria los pies de 100/112 mm a 439 mm (zócalo de 450 mm), desaparecen las líneas inferiores en la [prueba](capturas/comedor/laboratorio/pared-v4-prueba-pies.png) respecto al [control](capturas/comedor/laboratorio/pared-v4-control.png). Persisten líneas superiores. GLB SHA256 B28A7B48 sin cambios. Servidor detenido. Avisos de fuentes bloqueadas, sombras y `ResizeObserver loop completed with undelivered notifications.` al redimensionar. Se añadieron modos de diagnóstico y capturas locales.
- 2026-12-13: #3728 `colonia-marte/comedor/paredes`. Líneas finas sobre el zócalo [izquierdo](capturas/comedor/laboratorio/pared-v4-izq.png) y [derecho](capturas/comedor/laboratorio/pared-v4-der.png). Auditoría ampliada del GLB: 0 duplicados en la muestra y 29 pares coplanares expuestos en el módulo de raíces.

- 2026-12-13: hito vigente `colonia-marte/comedor/estado` (#3725). La búsqueda «cafetería Colonia Marte» recuperó #3725 y #3724. `Get-FileHash` confirmó que los dos GLB de `capturas/comedor/laboratorio/v4/` coinciden con los de `public/models/props/`.
- 2026-12-13: localizado el laboratorio v4 y documentado el punto de revisión visual.
