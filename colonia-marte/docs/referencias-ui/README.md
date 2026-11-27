# Mars Colony — revisión visual V2

Fecha: 2026-11-27. Se actualizó el mismo [archivo de Figma](https://www.figma.com/design/tyKdwd5i7nPg7Fsvtz12qn?node-id=9-26).

## Qué cambió

- **Relieve orbital de Marte**: superficie cálida sombreada, curvas de relieve, red geodésica, retícula de precisión, órbitas y destino seleccionado.
- **Instalación volumétrica**: cinco módulos con caras y cubiertas, cotas gráficas, conexiones y selección. Sustituye la sala esquemática anterior.
- **87 paneles refinados**: ensamblaje de contorno, línea interior, esquinas conectadas, guías laterales y superficies por capas.
- **15 maestros de botón refinados**: compartimento de icono, separador, borde interior, marcas de activación, materiales y profundidad controlada.
- **Fichas de comunicación**: placa técnica, doble anillo, señal de voz, rol e iniciales.
- **Mapas más informativos**: ruta al refugio destacada, detalles de planta en módulos, vista de refugio protegido y de invernadero.
- **Controles complementarios**: navegación segmentada, stepper de misión, ayuda contextual, chasis de slider, teclas dibujadas y selección con símbolo de confirmación.
- **Iconografía unificada**: engranaje reconocible, Iris como rover, equipo como grupo de personas y créditos como libro.
- **Marca de inicio**: tipografía inclinada, categoría de expedición y separación más clara del bloque de navegación.

Se conserva el enfoque gráfico: **cero rellenos de imagen**. No se reutilizaron los personajes o portadas descartados. Todos los elementos visuales de la UI permanecen editables.

## Referencias investigadas

- [Ash Thorp / Ender’s Game](https://www.altcinc.com/work/endersgame): estudios de forma, ensamblajes circulares y jerarquía de líneas.
- [Territory Studio / The Martian](https://sheldonhicks.artstation.com/projects/wrldZw): cartografía, estructura de instrumentación y datos vinculados al relato.
- [Territory / Technology as a lens](https://territorystudio.com/fantasy-to-fact-technology-as-a-lens/): relación entre diseño de pantalla, propósito y lectura.
- Se mantienen [Polar Sci-Fi Facility](https://camorimcontact.wixsite.com/ui-ux/polar-sci-fi-facility) y [Sci-fi UI Kit](https://www.figma.com/design/FH0MXUSpEi0wd9PBO0Oc63?node-id=1-21) como base.

Las referencias se estudiaron para orientar el lenguaje gráfico. No se copiaron sus pantallas ni imágenes dentro de la UI. Los gráficos nuevos se construyeron con vectores y geometría propia, sin usar generación de pago de Figma.

## Verificación

- **27 pantallas** actualizadas: 24 a 1280×720 y tres a 812×375.
- **54 componentes** y **247 instancias**.
- **110 enlaces de prototipo** conservados, con destinos válidos.
- Sin textos funcionales fuera del marco.
- Ningún botón auditado bajo 48 px.
- 27 capturas finales exportadas y revisadas en las tres hojas de contacto.
- Muestreo de contraste sobre píxeles reales del fondo:

| Pantalla / texto | Ratio |
|---|---:|
| start / ink | 9.34:1 |
| start / white | 10.23:1 |
| start / ink | 14.75:1 |
| hud / white | 14.21:1 |
| hud / muted | 9.75:1 |
| solar-alert / coral | 5.18:1 |
| hud / cyan | 9.23:1 |

Las muestras son comprobaciones puntuales de color, no una auditoría WCAG completa ni pruebas de uso con niños. El entorno y cartografía siguen siendo gráficos conceptuales; no son planos exactos del nivel 3D. El prototipo muestra navegación y estados de diseño, no un backend de acceso o guardado.

## Revisar

- [Figma editable](https://www.figma.com/design/tyKdwd5i7nPg7Fsvtz12qn?node-id=9-26)
- [Prototipo](https://www.figma.com/proto/tyKdwd5i7nPg7Fsvtz12qn/MARS-COLONY?node-id=9-26&starting-point-node-id=9%3A26)
- [Antes / después](antes-despues.jpg)
- [Resumen V2](resumen.jpg)
- [Pantallas 1–9](tablero-1.jpg), [10–18](tablero-2.jpg), [19–27](tablero-3.jpg)
- manifest.json: nodos, componentes, variables, auditoría y exportaciones.
- contraste-muestreado.json: coordenadas y colores de los puntos medidos.

Sin commits. Sin cambios de código del juego. Las capturas y metadatos V1 se conservaron para comparación.

