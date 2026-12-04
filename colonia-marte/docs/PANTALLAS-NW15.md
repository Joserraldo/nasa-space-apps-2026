# Pantallas físicas de NW15

Las pantallas se dibujan con Canvas 2D y se montan sobre los monitores existentes del puente. No son capturas del HUD ni reemplazan los controles de la misión. El diseño separa cuatro preguntas: ¿a dónde vamos?, ¿cómo está la nave?, ¿con quién hablamos?, ¿hay un aviso? Cada pantalla usa un título grande, una ilustración principal y palabras o símbolos que no dependen solo del color.

- [Subnautica · Steam](https://store.steampowered.com/app/264710/Subnautica/): referencia para los instrumentos luminosos integrados en el equipo y el contraste de cian sobre azul oscuro.
- [ASTRONEER · Steam](https://store.steampowered.com/app/361420/ASTRONEER/): referencia para el lenguaje de formas reconocibles y colores diferenciados. Los dibujos, la paleta ajustada y la composición de NW15 son propios; no se copiaron assets o logotipos.

Para revisar el Canvas de cerca: `/room/nw-15?pantallas=1&lang=es`. Ese panel identifica explícitamente sus valores de muestra y permite simular un aviso y cambiar de idioma. Para ver los monitores en el escenario sin datos de partida: `/room/nw-15?clean=1&lang=es`. En esa vista los medidores sin datos no muestran porcentajes.

Desde la partida, el contrato `updateBridgeScreens` admite idioma, recursos del motor, preferencia de mostrar números y estado de la tormenta; vuelve a dibujar solo las cuatro celdas del atlas cuando esos valores cambian. Las salas que reutilizan las mismas piezas mantienen sus pantallas y variantes originales.
