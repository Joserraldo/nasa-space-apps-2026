# La colonia entera, una sola familia (2 ene 2027)
## Qué se tomó de Mars X-House
[ArchDaily](https://www.archdaily.com/914177/search-plus-and-apis-cor-win-latest-nasa-competition-for-3d-printed-habitats-on-mars), miradas tres imágenes; [Metropolis](https://metropolismag.com/projects/nasa-mars-habitat-3dprinting-search-apiscor/), leída por un subagente. Es un diseño ganador, no está construido. Los 20 m son estimados a ojo.
| De ellos | Su razón | En la nuestra |
|---|---|---|
| Cintura angosta | Aguanta el empuje del aire | La torre se angosta a 12,7 m de ancho |
| Red de basalto | Toma el tirón del muro | Bandas cruzadas solo en la cintura |
| Ventanas hondas, hasta 30 grados | Vista sin el cielo de arriba | Galería con alero |
| Agua en lo más alto | Escudo y baja sola | Tanque bajo el domo de la torre, unas 150 t |
| **No se tomó** | | La rampa en espiral y la torre lisa: es lo que la identifica |
Nuestro: los ocho pies, las tejas, el borde crema y las ventanas de `../entornos-nasa-v10/`.

## Los edificios (lámina: a favor y en contra). Reparto [D]
| Edificio | Medida | Por qué | Duda |
|---|---|---|---|
| Casa | 31 m, 13 de alto | `../entornos-nasa-v10/NOTAS.md` | |
| Torre de ciencia | 21 m de alto | Laboratorio y control. En la galería, 159 mSv si nunca se saliera; 6 horas por día son 40 por año [C] | Pisa 60 kPa: no sirve en el suelo más blando medido en Marte (21). Es para trabajar, no para dormir |
| Hangar | 29 x 50 m; el del juego mide 26 x 80 por dentro | Sin aire, la cáscara solo se carga a sí misma. Con aire tiraría 734 kN/m, cuatro veces el anillo [C] | En el juego ella lo camina: falta decidir si con traje. Alargarlo a 80 |
| Dos invernaderos | 8 x 27 m cada uno | Toda la comida pide 40 a 50 m2 de cultivo por persona (NASA, Wheeler, resumen de búsqueda): 240 a 300 para los seis. Hay 432 de piso; cuánto queda para cultivo, sin calcular | Radiación y Sol en el techo de cojines, sin calcular |
| Planta de aire | Tanque de 14 m, planta de 37 | De la v3. El combustible se guarda junto a la pista [D] | Distancia segura entre el tanque y los invernaderos, sin fuente |
| Calor | Aletas de 3,5 m | De la v6 | Cuántas, sin calcular |
| Reactor | A 1 km, con un anillo de tierra | NASA eligió fisión (`../entornos-nasa-v5/NOTAS.md`). Un estudio de 2015 lo pone a más de 1 km, resumen de búsqueda | No se ve en la imagen |
| Próximo anillo | Cinco arcos, impresora y grúa | Muestra cómo crece | |
| Pista | A 1,3 km | Para que el chorro no tire piedras: 1 km sin pista hecha ([arXiv 2104.06248](https://arxiv.org/pdf/2104.06248), resumen de búsqueda) | Casi no se ve |
Todo lo habitado se une por pasillos cubiertos. Radiación y cargas de la torre: `torre_cuentas.py`.

## Verificación (2 ene 2027)
**Huecos:** `huecos.py` pinta de magenta toda pared vista por su cara de atrás, desde ocho lados. `revisar_escena.py` no los ve: el borrador pasaba la compuerta con huecos. Encontrados y cerrados: fondo del hangar, costados de los invernaderos, esquinas y ventanas de los pasillos, costados bajos de la torre, aro entre cada domo y su tapa, rendija del piso del hangar. También nervios del hangar que atravesaban el techo. Lo que marque el número final está en `verificacion.txt`.

**Fuerzas** (`fuerzas.py`, `fuerzas.txt`, cuentas gruesas):
| Qué | Resultado |
|---|---|
| Puntas planas de los invernaderos | **No aguantaban.** Ahora tubo cerrado con puntas redondas |
| Cojines apoyados en la tierra | **No:** el aire los levanta 6,6 veces más de lo que pesa la tierra. Por eso el tubo se cierra por abajo |
| Cuarto de arriba de la torre, como sala plana | **No.** Tiene que ser un tubo cerrado en anillo, como la casa. Por fuera no cambia; **avisar a Interiores** |
| Casa (23 kPa) y torre (60 kPa) sobre arena blanda (21) | **No.** Sobre suelo medio (132), sí. Hay que apoyarlas en suelo firme |
| Domo de la casa, sujetado por el anillo | Sí, 1,6 veces. Margen chico |
| Si la casa pierde el aire | Una bóveda impresa de 20 cm sostiene la tierra apretada. **No se revisó si se raja** |
| Hangar sin aire | Sí. Con aire, no |
| Viento de 30 m/s | No voltea nada |

**No verificado:** temblores (no hay un número para Jezero), fugas, uniones, calor de los invernaderos, años de vida.

## Lo que falta adentro, según Interiores (`../interiores-v1/SALAS.md`)
Son seis personas y el plano v10 tiene cinco cuartos; faltan soporte vital, taller, refugio y depósito. Propuesta: refugio, depósito y soporte vital en la planta baja de la torre (55 mSv, el lugar más protegido [C]); taller en el hangar o pegado a él, con aire.

## Falta
- No está en el juego: son unos 10 millones de triángulos. Versión liviana pendiente.
- La colonia de metal que hoy se juega no aparece. Falta decidir si se reemplaza o queda como la primera base.
- Dónde va en Jezero, comunicaciones con la Tierra a escala y depósito de hielo (no está confirmado que haya cerca).
- Lo de adentro es de la sesión de Interiores.
