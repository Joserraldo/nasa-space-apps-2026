# Inventario de la UI v2 (estilo Star Wars impreso retro)

Fecha: 2026-11-28. Estilo aprobado en el mapa (`mapa-sw/`) y el menú de capítulos (`menu-capitulos/`).

Lenguaje de cada superficie:
- **Menús**: póster impreso.
- **Juego**: instrumentos de línea de un solo color, con brillo leve.
- **Mundo 3D**: calcomanías impresas.

Regla de producción: una pieza, aprobación y después el lote. Los prompts para Codex están en `PROMPTS-CODEX.md` §L2.

Nombre del juego: **Solar Shield**, verificado en `develop` (`.claude/skills/solar-shield-*`, `design/HANDOFF-CAMILO.md`).

## 1. Pantallas y piezas

| # | Pieza | Qué tiene | Lenguaje | Código o Codex | Estado |
| --- | --- | --- | --- | --- | --- |
| 1 | Logo Solar Shield | Emblema (Codex) y nombre compuesto en código con Unbounded 900 | Impreso | Emblema: Codex. Nombre: código | Prompt listo |
| 2 | Pantalla de título | Logo, fondo, «Jugar», «Continuar» y «Ajustes» | Impreso | Fondo: Codex. Resto: código | Prompt listo |
| 3 | Perfil del explorador («login») | Elegir o crear explorador con nombre y retrato, **sin contraseña** (para niños de 7 a 10 no hay datos personales) | Impreso | Código y retratos existentes | Por maquetar |
| 4 | Menú de capítulos | Carrusel de pósteres | Impreso | Hecho | **Aprobado** |
| 5 | Mapa | Foto NASA, nodos y panel | Impreso sobre foto | Hecho | **Aprobado** |
| 6 | HUD | Franja de misión, mapa, pausa, vitales, marcador e Iris | Línea | Código | Maqueta lista, sin aprobar |
| 7 | Diálogo con la tripulación | Retrato grande, nombre en su color, texto de 1 o 2 líneas, seguir | Línea y panel | Código | Por maquetar |
| 8 | Radio | Aviso corto mientras se juega: retrato chico en holograma, píldora de subtítulo y onda de voz (ya está en el HUD) | Línea | Código | En la maqueta del HUD |
| 9 | Decidir | Pregunta y 2 o 3 píldoras grandes (Astro Bot) | Línea y panel | Código | Por maquetar |
| 10 | Avisos al hacer algo bien | «¡Bien hecho!», recurso que sube o baja, objetivo cumplido | Línea | Código | Por maquetar |
| 11 | Dato aprendido | Tarjeta con ilustración y un dato de NASA («Marte tuvo agua»), coleccionable | Impreso | Ilustración: Codex | Por maquetar |
| 12 | Alerta | Recurso bajo o tormenta, en mostaza, sin asustar | Línea | Código | Por maquetar |
| 13 | Pausa | «Seguir» (principal), «Ajustes», «Mapa», «Salir» y resumen de la misión | Impreso | Código | Por maquetar |
| 14 | Ajustes | Sonido, música, voz, idioma, texto grande, subtítulos, movimiento reducido, controles | Impreso | Código | Por maquetar |
| 15 | Accesibilidad | Texto grande, alto contraste, menos movimiento, «ayuda visual» (Astro Bot), subtítulos siempre | Impreso | Código | Dentro de Ajustes |
| 16 | Confirmar salir | «¿Salir de la misión?», con «Seguir jugando» como principal y «Salir» | Impreso | Código | Por maquetar |
| 17 | Carga o presentación de etapa | El nombre del lugar enorme sobre la panorámica | Foto e impreso | Panorámica: hecha | Por maquetar |
| 18 | Resultado del capítulo | Parche ganado, lo aprendido y siguiente capítulo | Impreso | Código y parches | Por maquetar |
| 19 | Llegada y tutorial en consola | Llegada de menos de 4 s que se puede saltar; consola «Primer encendido» con 5 verbos | Línea | Código | Definido en `vida-y-primera-experiencia.md` |
| 20 | Calcomanías del mundo 3D | Puertas, monitores, módulos, suelo y cajas | Impreso | Codex | Prompt listo |
| 21 | Pantallas de los monitores 3D | Lo que muestran los monitores de las salas: gráficas, radar, planeta, estado | Línea | Codex (fondos) y código (animado) | Prompt listo |

## 2. Microanimaciones (consolidado de `vida-y-primera-experiencia.md` y del mapa)

| Momento | Animación | Duración |
| --- | --- | --- |
| Pasar el cursor | Botón o tarjeta sube 3 a 4 px o `scale(1.06)` | 160 ms |
| Presionar | `scale(.97)` y sonido `clic` | 100 a 160 ms |
| Soltar en un botón principal | Rebote de 1 a 1,04 y vuelta a 1 | 180 ms |
| Abrir un panel | Aparece de arriba abajo con `clip-path` (una vez) | 240 ms |
| Cerrar | Fundido | 160 ms |
| Paso cumplido | El segmento o punto se llena con un destello y suena `aceptada` | 240 ms |
| Recurso que sube o baja | Los segmentos se llenan o vacían uno por uno, con «+» o «−» flotante | 60 ms por segmento |
| Recurso bajo | Segmento mostaza que parpadea despacio | 1,6 s, en bucle |
| Habla un personaje | Barras de voz | En bucle mientras habla |
| Marcador del mundo | Onda en el suelo | 2 s, en bucle |
| Mapa | Disco, nodos escalonados 60 ms, camino que se dibuja y panel | 700 ms en total, una vez |
| ¡Bien hecho! | Sello que entra con un solo rebote y se va solo | 600 ms y 1,8 s visible |
| Parche ganado | El parche cae, rebota una vez y brilla | 600 ms |

Límites:
- como máximo 2 animaciones en bucle a la vez;
- con movimiento reducido, solo fundidos;
- nada animado al abrir con la tecla M.

## 3. Orden de maquetas propuesto

1. Título con el logo.
2. Diálogo, radio y decidir.
3. Avisos (bien hecho, dato aprendido y alerta).
4. Pausa, ajustes y accesibilidad, y confirmar salir.
5. Carga y resultado.
6. Perfil del explorador.
7. Calcomanías y monitores en una sala 3D real.

Las referencias de calcomanías que pasó María Paula (2026-11-28) son paquetes de stock con marca de agua: solo sirven como referencia de estilo, no se usan. Su contenido es ciberpunk y bélico («weapon systems», «engaging hostiles», «cyber security»), así que se adapta a una colonia científica para niños: pictogramas, números de módulo, franjas de seguridad y nada de armas.
