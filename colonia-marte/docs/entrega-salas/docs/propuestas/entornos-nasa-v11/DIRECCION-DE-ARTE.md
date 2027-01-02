# Dirección de arte vigente (2 ene 2027)
**1. Qué manda:** v11. `exterior.jpg` (la colonia), `de-cerca.jpg`, `lamina.jpg`. La casa por dentro del alero y la puerta: `../entornos-nasa-v10/de-cerca.jpg`.
V11 orienta el conjunto. Cada edificio espera revisión.

**2. Lo que se repite**
- **Forma:** arcos anchos, todo curvo, nada plano que aguante aire. Borde crema grueso y redondeado en cada abertura, con una junta oscura fina detrás.
- **Ventanas y puertas:** rectángulo muy redondeado, marco crema con pernos y aro de metal. Casa: 0,92 m de ancho.
- **Materiales** (`../entornos-nasa-v10/anillo.py`, líneas 4 a 9): `ceram` crema #efe4d3; `cueva` arena impresa en capas de 7,5 cm #e9d3b6; `teja_m` y `PAL`, teja cocida #b5714b a #d8a67c (solo por fuera); `grafito` #3a3436 en juntas; `naranja` en barandas; `madera`, `teja`, `mostaza`, `ladrillo` y `crema` en los muebles que se ven por la ventana.
- **Por dentro, propuesta [D]:** paredes crema y arena impresa, piso de madera o arena, teja solo como recuerdo del exterior.
- **Luz:** una línea cálida que sigue el arco (`luz_l` #ffe2b4), sol bajo cálido, sombras violeta.
- **Código:** `familia.py` (torre, hangar, invernadero, pasillos; `ventana10`, `aro`, `contorno`, `tejado`), `../entornos-nasa-v10/seccion.py` (medidas de la casa).

**3. Invernadero: los dos, y son distintos**
- **Dos edificios aparte** (`_huerto10` en `familia.py`): ahí se cultiva la comida. Tubo de tela cerrado, acostado. Largo 27 m más dos puntas redondas de 1,9. Ancho máximo 8 m; en el piso, unos 6,9. Piso a 0,93 m del suelo; alto libre en el medio, 5,4 m. Techo de cojines claros que dejan pasar la luz, con correas cada 3 m; los costados bajos van tapados por tierra con teja, hasta 1,7 m sobre el piso.
- Entrada: cuello redondo de 2,4 m de ancho por dentro y puerta de 1,02 x 1,73 m, con rampa. Atrás, otro cuello que da al pasillo cubierto. Dos ventanas de luz rosa en cada punta, de 0,83 x 1,2 m.
- **Jardín de la casa:** redondo, unos 10,8 m de ancho, bajo el domo. Para estar, con plantas; no alcanza para la comida.
- Si el juego necesita uno más corto, se acorta el largo; no cambiar el ancho sin avisar.

**4. Evitar** bolsas de tierra sin función visible, entradas grises añadidas sin transición, uniones abiertas y el antiguo edificio de tela. Comprobar con huecos.py.

**5. Sin su sí:** cada edificio terminado, las puntas redondas de los invernaderos (las vio solo planas), el reparto de adentro, el refugio en la torre, si el hangar tiene aire, qué pasa con la colonia de metal que hoy se juega.
**Cambio que te toca:** la sala de arriba de la torre tiene que ser un tubo cerrado en anillo, como la casa; una sala redonda plana no aguanta el aire.
