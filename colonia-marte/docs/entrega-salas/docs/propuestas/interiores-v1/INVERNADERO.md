# El invernadero: de dónde sale cada pieza

2 ene 2027. María Paula eligió esta sala: el invernadero. **Antes de modelar.** Actualización: las cinco fotos ya se consultaron. Falta adaptar la imagen a v11. Para qué sirve la sala y sus fuentes: `SALAS.md`, 2.7 y 4.1.

## La idea [D]
**Estar parada en el medio y que las plantas te rodeen.** Hoy es un pasillo gris con una bandeja de lechuga. En la cámara de cultivo de NASA Kennedy la gente trabaja agachada entre dos pisos de lechuga, con luz dorada. Nuestra bandeja ya salió de ahí: falta todo lo demás de esa foto.

## Las fotos, miradas el 2 ene 2027
| Foto | Qué se ve | Qué se toma |
|---|---|---|
| [KSC-391c6479-21](https://images.nasa.gov/details/KSC-391c6479-21), 1991 | Dos personas en el piso, lechuga alrededor, caño blanco grueso, filtros cuadrados en la pared | **El conjunto:** estar rodeada, la luz, el piso de metal gastado |
| [KSC-391c6479-10](https://images.nasa.gov/details/KSC-391c6479-10), 1991 | Levantan una tapa y cuelgan las raíces | Tapa blanca, raíz, llaves rojas, chapa con agujeros por donde pasa el aire |
| [KSC-388c2096-08](https://images.nasa.gov/details/KSC-388c2096-08), 1988 | Trigo en dos pisos | Una llave roja por bandeja, perfil perforado, tablero chico con números |
| [jsc2026e409148](https://images.nasa.gov/details/jsc2026e409148), CHAPEA, 2026 | Pimientos, estante de dos pisos, pared impresa | Regla amarilla en cada pata para medir las plantas, etiquetas escritas a mano, rejilla de desagüe |
| [jsc2026e403177](https://images.nasa.gov/details/jsc2026e403177), CHAPEA, 2026 | Pimientos rojos bajo la lámpara | Plantas que se salen de la bandeja, hilo que las sostiene, hojas comidas y viejas |

También miradas: `jsc2026e403169`, `jsc2026e409150`, `KSC-95pc1196` (papas, en un cajón blanco de mano). Son de NASA. Las caras no se usan. Las fotos de la huerta de la Antártida tienen permisos distintos en cada una: se miran con su enlace, no se copian.

**La luz sale de una foto real:** la cámara de Kennedy usaba lámparas doradas. Las LED de CHAPEA dan blanco y algo de rosa. Propongo la dorada como luz principal, que es la de las imágenes aprobadas, y blanco cálido junto a las hojas [D]. Nada de sala violeta.

## Piezas
| Pieza | Foto | Medida | Para qué | Qué hace ella | Estado |
|---|---|---|---|---|---|
| Bandeja blanca con tapa | -10 | 0,31 m² | La raíz a oscuras y con agua | Levanta la tapa | En el juego |
| Caño, llave roja y vaso del filtro | -10, -08 | Llave a su mano | Dar y cortar el agua | Abre, destapa | En el juego |
| Tanque, bomba y caja azul | -08 | | El agua vuelve | Mira las agujas | En el juego |
| Estantes de dos pisos a los dos lados | -21, 409148 | Pisos a 0,35 y 0,95 m [D] | Más planta en poco piso | Se agacha y se estira | Falta |
| Estante alto | 403177 | Más de 1,4 m | Tomate y pimiento; lo cuida un adulto | Mira | Falta |
| Chapa con agujeros y filtro cuadrado | -10, -21 | | Por ahí vuelve el aire | Cambia el filtro | Falta |
| Lámpara que sube y baja | 403177 | | Luz | La baja hasta la marca | Está; no se usa |
| Regla amarilla en la pata | 409148 | | Cuánto creció | Mide y lo cuenta | Falta |
| Etiqueta a mano | 409148 | | Qué hay y de quién es | La escribe | Falta |
| Hilo que sostiene | 403177 | | Que el fruto no quiebre la rama | | Falta |
| Mesa con pileta y balanza | EDEN ISS [16 de `SALAS.md`]; **falta foto** | Alto 0,60 [D] | Lavar y pesar | Lava y pesa | Falta |
| Banquito y cajón blanco | 95pc1196 | | Llegar arriba, llevar la cosecha | Los usa | Falta |

Todo pasa las tres preguntas. La mesa no se modela hasta tener su foto.

## Medidas
- **El edificio cambia.** María Paula, 2 ene 2027, sobre el tubo de tela de 6,5 × 11 m: revisión de diseño. Forma, medidas y materiales: los que pase Exterior (`../entornos-nasa-v10/` y `v11/`). `invernadero.py` todavía tiene la cáscara vieja: no se muestra.
- 13 m² de cultivo son 42 bandejas [C].
- Ella mide 1,12 m: la cámara va a esa altura.
- Cultivos: lechuga, rábano, tomate enano, frutilla y pimiento. **El pimiento no está en `cultivo-hidroponico.ts`**; si no se suma, queda fuera.

## Cuidado
- La bandeja de hoy tiene unos 85 mil triángulos y el tope por sala es 100 mil: para repetirla hace falta una versión liviana. Se decide después de su sí a la imagen.
- Ya se rechazó: salas grises, tubo metálico de estación, trama de puntos, tubos verdes brillantes, cosas encimadas, cables sueltos, y el pasillo impreso lila. **La pared impresa de CHAPEA no se copia.**
- El piso de rejilla: en la entrada la rechazó porque parecía dar afuera. Acá propongo **chapa cerrada con un desagüe chico**, como en la foto -21 y en 409148.

## Lo que sigue
1. Su sí para bajar cinco fotos (1,18 MB en total).
2. Lámina: foto real, lo de hoy y lo nuevo, con cada pieza señalada.
3. Una imagen a 1,12 m, con `revisar_escena.py` en PASA.
