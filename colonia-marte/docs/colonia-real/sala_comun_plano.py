"""Sala común: una sola tabla de medidas; de ella salen las dos plantas, el corte, las escotillas, las cuentas y las comprobaciones.
Desde colonia-marte/:  python docs/colonia-real/sala_comun_plano.py docs/colonia-real   (solo biblioteca estándar)
Metros. Origen en el centro del piso. x = este, y = norte, z = altura. Ángulos: 0 = este, 90 = norte.
Origen de las medidas: [N] NASA · [C] cuenta · [D] decisión de diseño · [S] sin fuente.
Si una comprobación falla, el programa lo dice y sale con error sin dibujar."""
import sys
from math import sqrt, pi, cos, sin, radians, hypot
from heapq import heappush, heappop

# ---------- tabla de medidas ----------
D, ALTO = 6.50, 2.50                          # [D] por dentro (NTRS 20220013669 p. 3 da 6,5 por fuera)
PANZA = 0.60                                  # [D] cuánto se mete la tela abajo y arriba
PISO_HUECO, BALDOSA = 0.30, 0.03              # [D] hueco bajo el piso y grueso de la baldosa
RM = D / 2
def R(z): u = max(-1, min(1, (z - ALTO / 2) / (ALTO / 2))); return RM - PANZA * (1 - sqrt(1 - u * u))
MARCO_D, MARCO_W, MARCO_H = 2.70, 1.70, 2.40  # [D] marco rígido: distancia al centro, ancho, alto
# escotillas: (ancho, alto, umbral, radio de esquina). La actual es la entregada; la alternativa NO está decidida
PULGADA = 0.0254
ESC_ACTUAL = (1.44, 1.44, 0.15, 0.0)          # la de esta sala [D] (la casa dibuja otra: redonda, Ø 1,44, borde 0,03)
ESC_ALT = (40 * PULGADA, 60 * PULGADA, 12 * PULGADA, 0.25)   # ancho, alto y escalón [N7] (borde a 72"); radio de esquina [D]
ESC_W, ESC_H, UMBRAL, ESC_RADIO = ESC_ACTUAL  # la que se está comprobando: la cambia armar()
UMBRAL_MAX = 12 * PULGADA                     # escalón máximo [N7]
LUZ_SOBRE = 0.20                              # [D] la luz de salida va esto por encima del borde de arriba
MESA_X = 0.0                                  # corrimiento de la mesa al este: lo cambia armar()
MESA_X_PROPUESTA = 0.25                       # [D] propuesta: mesa, taburetes y lámpara 25 cm al este
HOJA_E = 0.06                                 # [D] grueso de la hoja de la escotilla
MESA_D, MESA_H, TAPA_E = 1.40, 0.74, 0.03     # [D]
TAB_D, TAB_H, TAB_H_ELLA, TAB_R = 0.34, 0.45, 0.55, 0.90   # [D]
SENT_R, SENT_ANCHO, SENT_FONDO = 0.93, 0.66, 0.45          # ancho: STD p. 333 [N]; resto [D]
ELLA_ANCHO, ELLA_FONDO = 0.46, 0.34           # [D]
TRAJE_D = 1.09                                # cilindro de cálculo para una persona con traje [N8]
ALTO_PERSONA = 1.90                           # [D] hasta esta altura un mueble estorba el paso
GRILLA = 0.01                                 # [C] paso de la grilla con la que se busca el mejor recorrido
AYUDANTE = 0.66                               # [N] STD p. 333
ALCANCE_Z, ALCANCE_H = (0.40, 1.40), 0.45     # [D] de ella: altura desde sus pies y distancia en planta
MANDO_A_PIEZA, PIE_LIBRE = 0.05, 0.12         # [D] mando a su pieza, como mucho; centro de los pies a un mueble, como poco
DUCTO, CABLE = 0.15, 0.03                     # [D] diámetros dibujados; el caudal no está calculado [S]
Z_AIRE_ALTO, Z_AIRE_BAJO, Z_RIEL = 2.25, -0.22, 2.43   # [D]
Z_AGUA, Z_LUZ, Z_DATOS = -0.045, -0.085, -0.125          # [D] una capa bajo el piso para cada clase de línea fina
CASA_LADO = "norte"                           # [D] de qué lado del centro del marco oeste se entrega la electricidad a la casa
CASA_E8 = (-2.70, 0.30, -0.085)               # [D] punto de entrega (x, y, z): es la interfaz, no la punta del cable
E8_FIN = (0.30, -0.085)                       # [D] dónde termina hoy el cable E8: cuánto al norte y a qué altura
R_DUCTO_ALTO = 2.30                           # [D] distancia al centro del ducto de arriba
PIE_D, BASE_D, BASE_H = 0.10, 0.50, 0.04      # [D] columna y base del pie de la mesa
LAMP_D, LAMP_Z0, LAMP_Z1 = 0.90, 2.40, 2.46   # [D] lámpara, sobre el centro de la mesa
VENT_D, VENT_Z = 0.60, 1.15                   # [D] ventana
PLAT_R0 = 2.45                                # [D] las plataformas de umbral van de aquí al marco
ASIENTOS = [30, 90, 150, 210, 270, 330]; ELLA = 330
ESCOTILLAS = [(0, "al invernadero"), (90, "a soporte vital"), (180, "a la casa"), (270, "a la entrada")]
CORTE = (135, 303)                            # los dos brazos del corte quebrado A-A

def pol(a, r): return (r * cos(radians(a)), r * sin(radians(a)))
def fuera(w): return sqrt(R(0) ** 2 - (w / 2) ** 2) - 0.004      # cara de atrás de un mueble apoyado en el piso
def caja(a, w, f, e, t=0.0):
    """rectángulo: centrado en el ángulo a, ancho w, fondo f, cara exterior a distancia e, corrido t de costado"""
    u, v = pol(a, 1), (-sin(radians(a)), cos(radians(a)))
    return [(u[0] * r + v[0] * s, u[1] * r + v[1] * s) for r, s in ((e, t - w / 2), (e, t + w / 2), (e - f, t + w / 2), (e - f, t - w / 2))]
def ovalo(c, a, fondo, ancho, n=24):
    u, v = pol(a, 1), (-sin(radians(a)), cos(radians(a)))
    return [(c[0] + u[0] * fondo / 2 * cos(2 * pi * i / n) + v[0] * ancho / 2 * sin(2 * pi * i / n),
             c[1] + u[1] * fondo / 2 * cos(2 * pi * i / n) + v[1] * ancho / 2 * sin(2 * pi * i / n)) for i in range(n)]
def circulo(c, d): return ovalo(c, 0, d, d)
def pm(a, t, r=MARCO_D): u, v = pol(a, 1), (-sin(radians(a)), cos(radians(a))); return (u[0] * r + v[0] * t, u[1] * r + v[1] * t)

# muebles y piezas fijas: nombre -> (polígono, z0, z1). Todas [D].
EC, EM, EB, EG, EP, ER = fuera(1.50), fuera(1.40), fuera(1.00), fuera(1.45), fuera(0.60), fuera(0.30)
MUEBLES = {
    "cocina": (caja(45, 1.50, .55, EC), .16, .90),
    "llave": (caja(50, .10, .10, 2.14), .90, 1.10),
    "estante de comida": (caja(45, 1.20, .22, EC), 1.30, 1.62),
    "retorno NE": (caja(67, .30, .25, ER), -PISO_HUECO, .65),
    "retorno NO": (caja(113, .30, .25, ER), -PISO_HUECO, .65),
    "mesa del mando": (caja(135, 1.40, .45, EM), .71, .75),
    "perilla": (caja(131, .10, .08, 2.20), .75, .82),
    "radio": (caja(122, .20, .15, 2.40), .75, .90),
    "pantallas": (caja(135, 1.36, .08, EM), .92, 1.40),
    "tablero": (caja(135, .50, .12, EM), 1.50, 1.90),
    "percha de la mesa": (caja(225, 1.45, .20, EG), 0, 1.55),
    "botiquín": (caja(225, .40, .20, EG), 1.65, 1.95),
    "extintor": (circulo(pol(247, 2.47), .18), .80, 1.35),
    "banco de la ventana": (caja(303, 1.00, .40, EB), 0, .40),
    "poste de la manivela": (caja(319, .08, .08, 2.45), 0, 1.00),
    "estante de la planta": (caja(332, .60, .35, EP), 0, 1.35),
    "lámpara de la mesa": (circulo((0, 0), LAMP_D), LAMP_Z0, LAMP_Z1),
}
PLATAFORMAS = {f"umbral {'ENOS'[a // 90]}": (caja(a, MARCO_W, MARCO_D - PLAT_R0, MARCO_D), -BALDOSA, 0) for a in (0, 90, 180, 270)}
BANQUITO_GUARDADO = {"banquito": (caja(45, .40, .28, EC - .10, -.35), 0, .15)}
BANQUITO_ABIERTO = {"banquito": (caja(50, .40, .28, 1.97), 0, .15)}
ALTO_BANQUITO = .15
def pila(t): return circulo(((EM - .23) * cos(radians(135)) - sin(radians(135)) * t, (EM - .23) * sin(radians(135)) + cos(radians(135)) * t), TAB_D)
GUARDADOS = {   # mesa desarmada y colgada en la percha; dos pilas de tres taburetes bajo el mando
    "pila de taburetes 1": (pila(-.30), 0, .69), "pila de taburetes 2": (pila(.30), 0, .69),
    "media tapa de abajo": (caja(225, 1.40, TAPA_E, EG - .16), .05, .75),
    "media tapa de arriba": (caja(225, 1.40, TAPA_E, EG - .16), .78, 1.48),
    "columna del pie": (caja(225, MESA_H - TAPA_E - BASE_H, PIE_D, EG - .05), 1.00, 1.00 + PIE_D),
    "base del pie": (caja(225, BASE_D, BASE_H, EG), .15, .15 + BASE_D),
}
MESA = {"tapa de la mesa": (circulo((0, 0), MESA_D), MESA_H - TAPA_E, MESA_H), "columna de la mesa": (circulo((0, 0), PIE_D), BASE_H, MESA_H - TAPA_E), "base de la mesa": (circulo((0, 0), BASE_D), 0, BASE_H)}
def asiento(a): return TAB_H_ELLA if a == ELLA else TAB_H
TABURETES = {f"taburete {a}": (circulo(pol(a, TAB_R), TAB_D), 0, asiento(a)) for a in ASIENTOS}
SENTADOS = {}
for a in ASIENTOS:
    SENTADOS[f"tronco {a}"] = (ovalo(pol(a, SENT_R), a, ELLA_FONDO if a == ELLA else SENT_FONDO, ELLA_ANCHO if a == ELLA else SENT_ANCHO), asiento(a), 1.35)
    SENTADOS[f"muslos {a}"] = (caja(a, .30 if a == ELLA else .36, .30, .76), asiento(a), asiento(a) + .15)

# equipos donde empiezan y terminan los tubos y cables (además de los muebles)
EQUIPOS = dict(MUEBLES)
def pasamuro(a, t, z):
    n = f"marco {'ENOS'[a // 90]} t={t:+.2f} z={z:.3f}"; d = DUCTO if z in (Z_AIRE_ALTO, Z_AIRE_BAJO) else CABLE; EQUIPOS[n] = (caja(a, d, .04, MARCO_D + .02, t), z - d / 2, z + d / 2); return n, (*pm(a, t), z)
def equipo(nombre, a, r, z, w=.20, f=.20, h=.05):
    EQUIPOS[nombre] = (caja(a, w, f, r + f / 2), z - h / 2, z + h / 2); return nombre
def interfaz_casa():
    x, y, z = CASA_E8; n = f"marco O t={-y:+.2f} entrega a la casa"
    EQUIPOS[n] = ([(x - .02, y - CABLE / 2), (x + .02, y - CABLE / 2), (x + .02, y + CABLE / 2), (x - .02, y + CABLE / 2)], z - CABLE / 2, z + CABLE / 2); return n
def z_luz_salida(): return UMBRAL + ESC_H + LUZ_SOBRE
def luces():
    for a, n in enumerate("ENOS"): equipo(f"luz de salida {n}", a * 90, MARCO_D - .02, z_luz_salida(), .25, .04, .08)
luces()

def base_equipos():
    equipo("rejilla SO", 225, 1.92, 2.18); equipo("rejilla S", 270, 1.92, 2.18); equipo("rejilla de la ventana", 303, 1.92, 2.18)
    EQUIPOS["calentador"] = (caja(53, .30, .30, 2.40), .16, .50)
    EQUIPOS["heladera"] = (caja(37, .40, .40, 2.45), .16, .60)
    EQUIPOS["pileta"] = (caja(44, .35, .30, 2.35), .70, .90)
base_equipos()

def at(a, r, z): return (*pol(a, r), z)
def aro(a0, a1, r, z): n = max(2, int(abs(a1 - a0) / 6)); return [at(a0 + (a1 - a0) * i / n, r, z) for i in range(n + 1)]
# (código, qué, de, a, clase, puntos 3D)
LINEAS = []
def linea3(cod, que, de, ha, cl, pts): LINEAS.append((cod, que, de, ha, cl, pts))
def aire():
    za, zb = Z_AIRE_ALTO, Z_AIRE_BAJO
    n, p = pasamuro(90, .45, za); linea3("A1", "Aire limpio", n, "rejilla S", "limpio", [p, *aro(100, 270, R_DUCTO_ALTO, za), at(270, 1.95, 2.18)])
    linea3("A1c", "Aire limpio", "ramal de A1", "rejilla SO", "limpio", [at(225, R_DUCTO_ALTO, za), at(225, 1.95, 2.18)])
    n, p = pasamuro(90, -.45, za); linea3("A1b", "Aire limpio", n, "rejilla de la ventana", "limpio", [p, *aro(80, -57, R_DUCTO_ALTO, za), at(-57, 1.95, 2.18)])
    n, p = pasamuro(180, .40, za); linea3("A3", "Aire limpio a la casa", "ramal de A1", n, "limpio", [at(180, R_DUCTO_ALTO, za), p])
    n, p = pasamuro(0, .40, za); linea3("A5", "Aire limpio al invernadero", "ramal de A1b", n, "limpio", [at(0, R_DUCTO_ALTO, za), p])
    n, p = pasamuro(90, .35, zb); linea3("A2", "Aire usado", "retorno NO", n, "usado", [at(113, 2.50, zb), p])
    n, p = pasamuro(90, -.35, zb); linea3("A2b", "Aire usado", "retorno NE", n, "usado", [at(67, 2.50, zb), p])
    n, p = pasamuro(180, 0, zb); linea3("A4", "Aire usado de la casa", n, "retorno NO", "usado", [p, *aro(178, 113, 2.48, zb)])
    n, p = pasamuro(0, 0, zb); linea3("A6", "Aire usado del invernadero", n, "retorno NE", "usado", [p, *aro(2, 67, 2.48, zb)])
def resto():
    ag, lu, da = Z_AGUA, Z_LUZ, Z_DATOS
    def sube(a, r, z0, z1): return [at(a, r, z0), at(a, r, z1)]
    n, p = pasamuro(90, -.15, ag); linea3("W1", "Agua fría", n, "llave", "agua", [p, at(78, 2.00, ag), at(62, 1.98, ag), *sube(49.2, 2.09, ag, .95)])
    n, p = pasamuro(90, -.70, ag); linea3("W1b", "Agua al calentador", n, "calentador", "agua", [p, at(74, 2.40, ag), *sube(56, 2.34, ag, .20)])
    linea3("W1c", "Agua caliente", "calentador", "llave", "agua", [at(53, 2.15, .45), at(51.6, 2.09, .65), at(50.8, 2.09, .95)])
    n, p = pasamuro(90, -.55, ag); linea3("W2", "Agua usada", "pileta", n, "gris", [*sube(44, 2.20, .75, ag), at(45, 2.20, ag), at(60, 2.20, ag), at(74, 2.20, ag), p])
    # al mando: los muebles son rectos y la pared curva; cada cable sube por el hueco de atrás y entra por el fondo
    def tras(a, z, d=2.575): return at(a, d / cos(radians(a - 135)), z)
    def fondo(a, z): return tras(a, z, 2.52)
    n, p = pasamuro(90, .15, lu); linea3("E1", "Electricidad", n, "tablero", "luz", [p, at(104, 2.30, lu), tras(129.6, lu), tras(129.6, 1.55), fondo(129.6, 1.55)])
    def del_tablero(a, z): return [fondo(a, z), tras(a, z), tras(a, lu)]
    linea3("E2", "Electricidad", "tablero", "calentador", "luz", [*del_tablero(133, 1.55), at(128, 1.85, lu), at(100, 1.75, lu), at(70, 1.85, lu), *sube(51, 2.22, lu, .25)])
    linea3("E3", "Electricidad", "tablero", "heladera", "luz", [*del_tablero(137, 1.55), at(132, 1.66, lu), at(100, 1.55, lu), at(60, 1.60, lu), at(39, 2.50, lu), at(39, 2.50, .30), at(39, 2.40, .30)])
    linea3("E4", "Electricidad", "tablero", "pantallas", "luz", [fondo(131.7, 1.55), tras(131.7, 1.55), tras(131.7, 1.30), fondo(131.7, 1.30)])
    linea3("E4b", "Electricidad", "tablero", "radio", "luz", [fondo(130.7, 1.62), tras(130.7, 1.62), at(118.8, 2.60, 1.62), at(118.8, 2.60, .86), at(121, 2.39, .86)])
    q = tras(135, Z_RIEL); d = hypot(q[0] - MESA_X, q[1]); e = (LAMP_D / 2 - .005) / d   # entra al borde de la lámpara, esté donde esté
    linea3("E5", "Electricidad", "tablero", "lámpara de la mesa", "luz", [fondo(135, 1.70), tras(135, 1.70), q, (MESA_X + (q[0] - MESA_X) * e, q[1] * e, Z_RIEL)])
    linea3("E6", "Electricidad", "tablero", "estante de la planta", "luz", [*del_tablero(139, 1.55), *aro(152, 322, 1.98, lu), at(332, 2.45, lu), at(332, 2.45, .70)])
    zl = z_luz_salida() + .01
    def luz(n, da_=0): a = "ENOS".index(n) * 90; return at(a + da_, MARCO_D - .02, zl)
    def riel(a0, a1): return aro(a0, a1, 2.60, Z_RIEL)
    def baja(a): return [at(a, 2.68, Z_RIEL), at(a, 2.68, zl)]
    linea3("E7a", "Luz de salida", "tablero", "luz de salida N", "luz", [fondo(130, 1.80), tras(130, 1.80), *riel(130, 92), *baja(91), luz("N", 1)])
    linea3("E7b", "Luz de salida", "luz de salida N", "luz de salida E", "luz", [luz("N", -1), *baja(89)[::-1], *riel(88, 2), *baja(1), luz("E", 1)])
    linea3("E7c", "Luz de salida", "tablero", "luz de salida O", "luz", [fondo(140.2, 1.80), tras(140.2, 1.80), *riel(140, 178), *baja(179), luz("O", -1)])
    linea3("E7d", "Luz de salida", "luz de salida O", "luz de salida S", "luz", [luz("O", 1), *baja(181)[::-1], *riel(182, 268), *baja(269), luz("S", -1)])
    linea3("E8", "Electricidad a la casa", "tablero", interfaz_casa(), "luz", [*del_tablero(140.4, 1.55), at(152, 2.45, lu), at(170, 2.45, lu), (-MARCO_D, *E8_FIN)])
    n, p = pasamuro(90, .55, da); linea3("D1", "Datos de sensores", n, "pantallas", "datos", [p, at(103, 2.15, da), at(120, 2.12, da), at(126.5, 2.30, da), tras(126.5, da), tras(126.5, 1.10), fondo(126.5, 1.10)])
    n, p = pasamuro(90, .70, da); linea3("D2", "Radio a la antena", "radio", n, "datos", [at(120.5, 2.39, .78), at(118, 2.61, .78), at(118, 2.61, da), at(118, 2.30, da), at(108, 2.33, da), p])
aire(); resto()
JUNTAS = {("A1", "A1c"): at(225, R_DUCTO_ALTO, Z_AIRE_ALTO), ("A1", "A3"): at(180, R_DUCTO_ALTO, Z_AIRE_ALTO), ("A1b", "A5"): at(0, R_DUCTO_ALTO, Z_AIRE_ALTO),
          ("A2", "A4"): at(113, 2.50, Z_AIRE_BAJO), ("A2b", "A6"): at(67, 2.50, Z_AIRE_BAJO)}

# lo que ella toca: (letra, qué, punto, dónde pone los pies, sube a algo, pieza que toca, con la mesa en qué estado)
DOS = ("puesta", "guardada")
MANDOS = [
    ("a", "Trabas de la mesa", at(0, .55, .68), pol(0, .92), 0, "tapa de la mesa", ("puesta",)),
    ("b", "Llave de agua", at(50, 2.09, 1.05), pol(50, 1.83), ALTO_BANQUITO, "llave", DOS),
    ("c", "Perilla de las pantallas", at(131, 2.16, .80), pol(131, 1.88), 0, "perilla", DOS),
    ("d", "Filtro del retorno NO", at(113, ER - .25, .50), pol(113, 2.10), 0, "retorno NO", DOS),
    ("e", "Manivela de la ventana", at(319, 2.39, .95), pol(319, 2.12), 0, "poste de la manivela", DOS),
    ("f", "Hojas de la planta", at(332, 2.32, .90), pol(332, 2.00), 0, "estante de la planta", DOS),
    ("g", "Taburete de arriba de la pila", at(143, 2.20, .60), pol(143, 1.85), 0, "pila de taburetes 2", ("guardada",)),
]
CAMINO_TRAJE = [(0, -3.60), (0, -2.0), *[pol(262 - (262 - 98) * i / 24, 1.63) for i in range(25)], (0, 2.0), (0, 3.60)]
CAMINO_GUARDADA = [(0, -3.60), (0, 3.60)]
CAMINO_PROPUESTA = [(0, -3.60), (0, -2.0), *[pol(245 - (245 - 115) * i / 24, 1.525) for i in range(25)], (0, 2.0), (0, 3.60)]   # [C] con la mesa corrida
CAMINOS = {"actual": CAMINO_TRAJE, "verde": CAMINO_PROPUESTA, "central": CAMINO_GUARDADA}
def escotillas_abiertas():
    """jambas y hojas abiertas a 90 grados hacia el túnel, en las dos escotillas del camino"""
    o = {}
    for a in (90, 270):
        for l in (-1, 1): o[f"jamba {a} {l}"] = (caja(a, (MARCO_W - ESC_W) / 2, .08, MARCO_D + .04, l * (MARCO_W + ESC_W) / 4), 0, MARCO_H)
        o[f"hoja {a}"] = (caja(a, HOJA_E, ESC_W, MARCO_D + .04 + ESC_W, ESC_W / 2 + HOJA_E / 2), UMBRAL, UMBRAL + ESC_H)
    return o

# ---------- comprobaciones ----------
def ejes(p): return [(-(p[(i + 1) % len(p)][1] - p[i][1]), p[(i + 1) % len(p)][0] - p[i][0]) for i in range(len(p))]
def penetra(a, b):
    m = 1e9
    for x, y in ejes(a) + ejes(b):
        n = hypot(x, y); x, y = x / n, y / n
        pa = [x * q[0] + y * q[1] for q in a]; pb = [x * q[0] + y * q[1] for q in b]
        m = min(m, min(max(pa), max(pb)) - max(min(pa), min(pb)))
        if m <= 0: return 0
    return m
def choques(grupo, permitidos=()):
    n = list(grupo); mal = []
    for i, a in enumerate(n):
        for b in n[i + 1:]:
            if {a, b} in permitidos: continue
            pa, a0, a1 = grupo[a]; pb, b0, b1 = grupo[b]
            h = min(a1, b1) - max(a0, b0); p = penetra(pa, pb)
            if h > .004 and p > .004: mal.append(f"{a} / {b}: {min(h, p)*1000:.0f} mm")
    return mal
def salidos(grupo): return [f"{n}: {(max(hypot(*q) for q in p) - min(R(max(z0, 0)), R(z1)))*1000:.0f} mm" for n, (p, z0, z1) in grupo.items() if max(hypot(*q) for q in p) - min(R(max(z0, 0)), R(z1)) > .004]
def dist_seg(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1)))
    return hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
def dentro(p, q):
    c = False
    for i in range(len(p)):
        a, b = p[i], p[i - 1]
        if (a[1] > q[1]) != (b[1] > q[1]) and q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c
def dist_pieza(q, pieza):
    p, z0, z1 = pieza
    h = 0 if dentro(p, q[:2]) else min(dist_seg(q[:2], p[i - 1], p[i]) for i in range(len(p)))
    return hypot(h, max(z0 - q[2], 0, q[2] - z1))
def muestras(pts, paso=.015):
    for a, b in zip(pts, pts[1:]):
        L = sqrt(sum((b[i] - a[i]) ** 2 for i in range(len(a)))); n = max(1, int(L / paso) + 1)
        for k in range(n + 1): yield tuple(a[i] + (b[i] - a[i]) * k / n for i in range(len(a)))
def radio(cl): return (DUCTO if cl in ("limpio", "usado") else CABLE) / 2
EN_COCINA = ("calentador", "heladera", "pileta", "llave")
def puntas(lineas):
    mal = []
    for cod, que, de, ha, cl, pts in lineas:
        for nombre, q in ((de, pts[0]), (ha, pts[-1])):
            if nombre.startswith("ramal de "):
                otra = next(l for l in lineas if l[0] == nombre[9:]); d = min(sqrt(sum((q[i] - m[i]) ** 2 for i in range(3))) for m in muestras(otra[5], .004))
            else: d = dist_pieza(q, EQUIPOS[nombre])
            if d > .010: mal.append(f"{cod}: punta a {d*1000:.0f} mm de {nombre}")
    return mal
def por_el_hueco(lineas):
    mal = []
    for cod, que, de, ha, cl, pts in lineas:
        rr = radio(cl)
        for x, y, z in muestras(pts):
            for a, _ in ESCOTILLAS:
                u = pol(a, 1); r = x * u[0] + y * u[1]; t = -x * u[1] + y * u[0]
                if r > MARCO_D - .12 and abs(t) < ESC_W / 2 + rr and UMBRAL - rr < z < UMBRAL + ESC_H + rr: mal.append(f"{cod} cruza la escotilla {a}")
    return sorted(set(mal))
def fuera_de_sitio(lineas):
    mal = []
    for cod, que, de, ha, cl, pts in lineas:
        rr = radio(cl)
        planos = [q for a, b in zip(pts, pts[1:]) if hypot(a[0] - b[0], a[1] - b[1]) > .001 for q in muestras([a, b])]   # las subidas verticales atraviesan la baldosa
        for x, y, z in planos:
            if z < 0 and (z - rr < -PISO_HUECO - 1e-9 or z + rr > -BALDOSA + 1e-9) and not any(dist_pieza((x, y, z), MUEBLES[n]) < .01 for n in MUEBLES): mal.append(f"{cod}: no cabe bajo el piso (z {z:.2f})"); break
            if z >= 0 and hypot(x, y) + rr > R(z) + .004 and hypot(x, y) < MARCO_D - .05: mal.append(f"{cod}: atraviesa la tela"); break
    return mal
def se_encimen(lineas):
    """TODAS las parejas de líneas, en 3D y con sus diámetros. Solo se saltan la unión de un ramal y el interior de un equipo común."""
    pts = {l[0]: list(muestras(l[5], .008)) for l in lineas}; mal = []
    cajas = {k: [(min(q[i] for q in v), max(q[i] for q in v)) for i in range(3)] for k, v in pts.items()}
    for i, a in enumerate(lineas):
        for b in lineas[i + 1:]:
            minimo = radio(a[4]) + radio(b[4]) - .001
            if any(cajas[a[0]][k][0] > cajas[b[0]][k][1] + minimo or cajas[b[0]][k][0] > cajas[a[0]][k][1] + minimo for k in range(3)): continue
            junta = JUNTAS.get((a[0], b[0])); comunes = [EQUIPOS[n] for n in {a[2], a[3]} & {b[2], b[3]}]
            def fuera_de_union(q): return not (junta and sum((q[k] - junta[k]) ** 2 for k in range(3)) < .09) and not any(dist_pieza(q, e) < .001 for e in comunes)
            lo = [cajas[b[0]][k][0] - minimo for k in range(3)]; hi = [cajas[b[0]][k][1] + minimo for k in range(3)]
            A = [p for p in pts[a[0]] if all(lo[k] <= p[k] <= hi[k] for k in range(3))]
            if not A: continue
            celdas = {}
            for q in pts[b[0]]:
                if fuera_de_union(q): celdas.setdefault(tuple(int(q[k] // minimo) for k in range(3)), []).append(q)
            peor = 9
            for p in A:
                c = tuple(int(p[k] // minimo) for k in range(3))
                vecinos = [q for dx in (-1, 0, 1) for dy in (-1, 0, 1) for dz in (-1, 0, 1) for q in celdas.get((c[0] + dx, c[1] + dy, c[2] + dz), ())]
                if not vecinos or not fuera_de_union(p): continue
                d = min((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 for q in vecinos)
                if d < minimo * minimo: peor = min(peor, sqrt(d))
            if peor < 9: mal.append(f"{a[0]} y {b[0]} a {peor*1000:.0f} mm (mínimo {minimo*1000:.0f})")
    return mal
def atraviesan(lineas, grupo):
    """líneas contra muebles y equipos; cada una solo puede entrar en lo que conecta (y en la cocina si su equipo está dentro)"""
    mal = []
    for cod, que, de, ha, cl, pts in lineas:
        propios = {de, ha} | ({"cocina"} if {de, ha} & set(EN_COCINA) else set()); rr = radio(cl) - .001
        cerca = [(n, v, min(q[0] for q in v[0]) - rr, max(q[0] for q in v[0]) + rr, min(q[1] for q in v[0]) - rr, max(q[1] for q in v[0]) + rr) for n, v in grupo.items() if n not in propios]
        malas = {}
        for q in muestras(pts, .01):
            for n, v, x0, x1, y0, y1 in cerca:
                if x0 < q[0] < x1 and y0 < q[1] < y1 and v[1] - rr < q[2] < v[2] + rr and dist_pieza(q, v) < rr: malas[n] = True
        mal += [f"{cod} atraviesa {n}" for n in malas]
    return mal
def estados(banquito_g=None, banquito_a=None):
    base_ = {**EQUIPOS}
    return {"mesa puesta, banquito guardado": {**base_, **MESA, **TABURETES, **(banquito_g or BANQUITO_GUARDADO)},
            "mesa puesta, banquito abierto": {**base_, **MESA, **TABURETES, **(banquito_a or BANQUITO_ABIERTO)},
            "mesa guardada, banquito guardado": {**base_, **GUARDADOS, **(banquito_g or BANQUITO_GUARDADO)},
            "mesa guardada, banquito abierto": {**base_, **GUARDADOS, **(banquito_a or BANQUITO_ABIERTO)}}
def sin_piso(plataformas):
    """puntos sin suelo entre la sala y cada escotilla"""
    def hay(q): return hypot(*q) <= R(0) + 1e-9 or any(dentro(p, q) for p, *_ in plataformas.values())
    mal = []
    for a, _ in ESCOTILLAS:
        peor = 0
        medio = int(ESC_W * 50) - 1
        for i in range(-medio, medio + 1):
            n = sum(not hay(pm(a, i / 100, 2.30 + k * .005)) for k in range(80))   # de 2,30 a 2,695
            peor = max(peor, n * 5)
        if peor: mal.append(f"escotilla {a}: faltan {peor} mm de piso")
    return mal
def huella_sin_piso(plataformas):
    """barre el círculo entero del traje por cada recorrido. Más allá de un marco se supone piso de túnel [D]"""
    def hay(x, y):
        if hypot(x, y) <= R(0) + 1e-9 or any(dentro(p, (x, y)) for p, *_ in plataformas.values()): return True
        return any(x * u[0] + y * u[1] >= MARCO_D - 1e-9 and abs(-x * u[1] + y * u[0]) <= MARCO_W / 2 for u in (pol(a, 1) for a, _ in ESCOTILLAS))
    huella = [(rad * cos(2 * pi * i / 90), rad * sin(2 * pi * i / 90)) for rad in (TRAJE_D / 2 - .001, .40, .27, .13) for i in range(90)] + [(0, 0)]
    mal = []
    for nombre, camino in CAMINOS.items():
        for px, py in muestras(camino, .03):
            if not all(hay(px + dx, py + dy) for dx, dy in huella): mal.append(f"recorrido {nombre}: falta piso en ({px:.2f}, {py:.2f})"); break
    return mal
def alcance(mandos, estados_):
    """cada mando toca una pieza que existe en su estado; los pies no chocan con nada de ese estado"""
    mal = []
    for k, que, p, pie, sube, pieza, en in mandos:
        h = hypot(p[0] - pie[0], p[1] - pie[1]); z = p[2] - sube
        if h > ALCANCE_H + 1e-9 or not ALCANCE_Z[0] <= z <= ALCANCE_Z[1]: mal.append(f"{k} {que}: a {h:.2f} en planta y {z:.2f} de alto")
        for estado in en:
            grupo = estados_[estado]
            if pieza not in grupo: mal.append(f"{k} {que}: con la mesa {estado} no existe «{pieza}»"); continue
            d = dist_pieza(p, grupo[pieza])
            if d > MANDO_A_PIEZA: mal.append(f"{k} {que}: a {d * 1000:.0f} mm de «{pieza}»")
            if sube and not ("banquito" in grupo and dentro(grupo["banquito"][0], pie)): mal.append(f"{k} {que}: no hay banquito bajo los pies")
            for n, (pl, z0, z1) in grupo.items():
                if n not in ("banquito", "lámpara de la mesa") and z1 > .16 and z0 < 1.0 and (dentro(pl, pie) or min(dist_seg(pie, pl[i - 1], pl[i]) for i in range(len(pl))) < PIE_LIBRE): mal.append(f"{k} {que}: los pies no caben, {n}")
    return mal
def paso(cam, grupo):
    """ancho libre = 2 x la menor distancia del eje del camino a algo de más de 0,16 m de alto"""
    m = (9, "")
    for p in muestras(cam, .02):
        for n, (pl, z0, z1) in grupo.items():
            if z1 <= .16 or z0 >= ALTO_PERSONA: continue
            for i in range(len(pl)):
                d = dist_seg(p, pl[i - 1], pl[i])
                if d < m[0]: m = (d, n)
    return 2 * m[0], m[1]

def ancho_mayor(grupo):
    """el cilindro más ancho que puede ir de la escotilla sur a la norte por CUALQUIER recorrido (grilla de GRILLA)"""
    obst = [(p, min(q[0] for q in p), max(q[0] for q in p), min(q[1] for q in p), max(q[1] for q in p)) for p, z0, z1 in grupo.values() if z1 > .16 and z0 < ALTO_PERSONA]
    n = int(3.0 / GRILLA); fin = int(MARCO_D / GRILLA) - 5; memo = {}
    def libre(c):
        if c not in memo:
            x, y = c[0] * GRILLA, c[1] * GRILLA; corredor = abs(x) < MARCO_W / 2 and abs(y) > 1.8
            d = 9 if corredor else R(0) - hypot(x, y)
            for p, x0, x1, y0, y1 in obst:
                if d < 0 or x < x0 - d or x > x1 + d or y < y0 - d or y > y1 + d: continue
                d = -1 if dentro(p, (x, y)) else min(d, min(dist_seg((x, y), p[i - 1], p[i]) for i in range(len(p))))
            memo[c] = d
        return memo[c]
    ini = (0, -fin); cola = [(-libre(ini), ini)]; visto = {ini}
    while cola:   # siempre se avanza por el punto más holgado: el peor por el que hubo que pasar es el ancho
        d, c = heappop(cola)
        if c == ini: peor = -d
        peor = min(peor, -d)
        if c[1] >= fin and abs(c[0] * GRILLA) < .8: return 2 * peor
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            v = (c[0] + di, c[1] + dj)
            if abs(v[0]) <= n and abs(v[1]) <= n and v not in visto: visto.add(v); heappush(cola, (-libre(v), v))
    return 0

def armar(mesa_x=0.0, esc=ESC_ACTUAL):
    """rehace todo lo que depende de dónde va la mesa y de qué escotilla se usa"""
    global MESA_X, ESC_W, ESC_H, UMBRAL, ESC_RADIO
    MESA_X = mesa_x; ESC_W, ESC_H, UMBRAL, ESC_RADIO = esc
    def corre(p): return [(x + mesa_x, y) for x, y in p]
    MUEBLES["lámpara de la mesa"] = (circulo((mesa_x, 0), LAMP_D), LAMP_Z0, LAMP_Z1)
    MESA.clear(); MESA.update({"tapa de la mesa": (circulo((mesa_x, 0), MESA_D), MESA_H - TAPA_E, MESA_H), "columna de la mesa": (circulo((mesa_x, 0), PIE_D), BASE_H, MESA_H - TAPA_E), "base de la mesa": (circulo((mesa_x, 0), BASE_D), 0, BASE_H)})
    TABURETES.clear(); SENTADOS.clear()
    for a in ASIENTOS:
        ella = a == ELLA
        TABURETES[f"taburete {a}"] = (corre(circulo(pol(a, TAB_R), TAB_D)), 0, asiento(a))
        SENTADOS[f"tronco {a}"] = (corre(ovalo(pol(a, SENT_R), a, ELLA_FONDO if ella else SENT_FONDO, ELLA_ANCHO if ella else SENT_ANCHO)), asiento(a), 1.35)
        SENTADOS[f"muslos {a}"] = (corre(caja(a, .30 if ella else .36, .30, .76)), asiento(a), asiento(a) + .15)
    MANDOS[0] = ("a", "Trabas de la mesa", (.55 + mesa_x, 0, .68), (.92 + mesa_x, 0), 0, "tapa de la mesa", ("puesta",))
    EQUIPOS.clear(); EQUIPOS.update(MUEBLES); base_equipos(); luces(); LINEAS.clear(); aire(); resto()

def entrega_a_la_casa():
    """la interfaz por sí sola: en el marco oeste, entera (con el radio del cable), del lado dicho y con E8 llegando a ella"""
    x, y, z = CASA_E8; rr = CABLE / 2; mal = []
    if abs(x + MARCO_D) > .001: mal.append("no está en el plano del marco oeste")
    if abs(y) + rr > MARCO_W / 2 or z - rr < -PISO_HUECO or z + rr > MARCO_H: mal.append(f"fuera del marco (a {abs(y):.2f} del centro, medio marco {MARCO_W / 2:.2f})")
    if y * {"norte": 1, "sur": -1}[CASA_LADO] <= 0: mal.append(f"no está al {CASA_LADO} del centro")
    fin = next(l for l in LINEAS if l[0] == "E8")[5][-1]; d = sqrt(sum((fin[i] - CASA_E8[i]) ** 2 for i in range(3)))
    if d > .010: mal.append(f"E8 se corta a {d * 1000:.0f} mm de la entrega")
    return mal

def estados_de_paso():
    puertas = escotillas_abiertas()
    abierta = {**MUEBLES, **BANQUITO_GUARDADO, **MESA, **TABURETES, **puertas}
    return (("seis sentados", {**abierta, **SENTADOS}, CAMINO_TRAJE), ("mesa puesta, nadie", abierta, CAMINO_TRAJE),
            ("mesa guardada", {**MUEBLES, **BANQUITO_GUARDADO, **GUARDADOS, **puertas}, CAMINO_GUARDADA))

def escotilla_en_marco():
    mal = []
    if ESC_W >= MARCO_W or UMBRAL + ESC_H >= MARCO_H: mal.append("el hueco no cabe en el marco")
    if UMBRAL > UMBRAL_MAX + 1e-9: mal.append(f"umbral {UMBRAL:.2f} mayor que {UMBRAL_MAX:.2f}")
    if 2 * ESC_RADIO > min(ESC_W, ESC_H): mal.append("las esquinas no caben")
    if z_luz_salida() + .04 >= MARCO_H: mal.append("la luz de salida no cabe en el marco")
    return mal

# ---------- volumen y piso ----------
def area_poli(p): return abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2
def franja(r, medio, e, n=60):
    """área entre la recta a distancia e del centro y el círculo de radio r, en un ancho de 2*medio"""
    h = 2 * medio / n
    return sum(max(0, sqrt(max(0, r * r - (-medio + (i + .5) * h) ** 2)) - e) for i in range(n)) * h
COLGADO = ("media tapa de abajo", "media tapa de arriba", "columna del pie", "base del pie")
def volumen(grupo, nz=500):
    """(bruto, libre, libre sobre piso que se pisa). Libre descuenta los muebles y el hueco que queda detrás de cada uno."""
    atras = ("cocina", "estante de comida", "mesa del mando", "pantallas", "tablero", "percha de la mesa", "botiquín", "banco de la ventana", "estante de la planta")
    fondo = []   # (distancia, medio ancho, z0, z1) de lo que está contra la pared
    for n, (p, z0, z1) in grupo.items():
        if n in atras: fondo.append((hypot((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2), hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / 2, z0, z1))
    bruto = libre = piso = 0.0; dz = ALTO / nz
    for k in range(nz):
        z = (k + .5) * dz; r = R(z)
        a = pi * r * r - (4 * franja(r, MARCO_W / 2, MARCO_D) if z < MARCO_H else 0); ap = pi * min(r, R(0)) ** 2
        bruto += a * dz
        for n, (p, z0, z1) in grupo.items():
            if z0 <= z < z1 and not ("percha de la mesa" in grupo and n in COLGADO): a -= area_poli(p); ap -= area_poli(p)
        for e, medio, z0, z1 in fondo:
            if z0 <= z < z1:
                a -= franja(r, medio, e); ap -= franja(min(r, R(0)), medio, e)
        libre += a * dz; piso += ap * dz
    return bruto, libre, piso

f2 = lambda v, d=2: f"{v:.{d}f}".replace(".", ",")
def comprobar():
    abierta = {**MUEBLES, **BANQUITO_GUARDADO, **MESA, **TABURETES}
    guardada = {**MUEBLES, **BANQUITO_GUARDADO, **GUARDADOS}
    comiendo = {**abierta, **SENTADOS}
    percha = [{"percha de la mesa", n} for n in GUARDADOS]
    contactos = [{f"tronco {a}", f"muslos {a}"} for a in ASIENTOS] + [{"llave", "cocina"}]
    fallas = {
        "choques, mesa puesta y gente sentada": choques(comiendo, contactos),
        "choques, mesa guardada": choques(guardada, percha),
        "choques, banquito abierto": choques({**MUEBLES, **BANQUITO_ABIERTO, **MESA, **TABURETES, **SENTADOS}, contactos),
        "fuera de la tela": salidos({**comiendo, **GUARDADOS}),
        "puntas sueltas (más de 10 mm)": puntas(LINEAS),
        "líneas por el hueco de una escotilla": por_el_hueco(LINEAS),
        "líneas que no caben": fuera_de_sitio(LINEAS),
        "líneas que se cruzan o se enciman": se_encimen(LINEAS),
        "líneas que atraviesan muebles": sorted({f"{m} ({k})" for k, g in estados().items() for m in atraviesan(LINEAS, g)}),
        "entrega de electricidad a la casa": entrega_a_la_casa(),
        "piso que falta": sin_piso(PLATAFORMAS),
        "piso bajo la huella del traje": huella_sin_piso(PLATAFORMAS),
        "fuera del alcance de ella": alcance(MANDOS, {"puesta": {**MUEBLES, **BANQUITO_ABIERTO, **MESA, **TABURETES}, "guardada": {**MUEBLES, **BANQUITO_ABIERTO, **GUARDADOS}}),
        "escotilla en su marco": escotilla_en_marco(),
    }
    return fallas

def cuenta():
    anchos = {}
    for nombre, mx, esc in (("entregado", 0, ESC_ACTUAL), ("propuesta mesa corrida", MESA_X_PROPUESTA, ESC_ACTUAL),
                            ("alternativa de escotilla", 0, ESC_ALT), ("las dos propuestas", MESA_X_PROPUESTA, ESC_ALT)):
        armar(mx, esc); fallas = comprobar()
        print(f"--- {nombre}: mesa corrida {f2(mx)}; escotilla {f2(ESC_W)} x {f2(ESC_H)}, umbral {f2(UMBRAL)}, borde de arriba {f2(UMBRAL+ESC_H)}; {len(LINEAS)} líneas")
        for k, v in fallas.items(): print(f"{k}: {'; '.join(v) if v else 'ninguno'}")
        if any(fallas.values()): sys.exit("HAY FALLAS: no se dibuja")
        veredicto = lambda v: "PASA" if v >= TRAJE_D else "NO PASA"
        for n, g, _ in estados_de_paso():
            for cn, camino in CAMINOS.items():
                w, q = paso(camino, g); anchos[nombre, n, cn] = w
                print(f"PASO {n}, recorrido {cn}: {f2(w)} m -> {veredicto(w)} (limita: {q})")
            m = ancho_mayor(g); anchos[nombre, n, "mejor"] = m
            print(f"PASO {n}, mejor recorrido posible: {f2(m)} m -> {veredicto(m)}")
        if nombre == "propuesta mesa corrida" and any(anchos[nombre, n, "central" if n == "mesa guardada" else "verde"] < TRAJE_D for n, *_ in estados_de_paso()):
            sys.exit("HAY FALLAS: con la mesa corrida el cilindro no pasa; no se dibuja")
    armar()
    abierta = {**MUEBLES, **BANQUITO_GUARDADO, **MESA, **TABURETES}
    guardada = {**MUEBLES, **BANQUITO_GUARDADO, **GUARDADOS}
    print(f"cilindro del traje: {f2(TRAJE_D)} m")
    print(f"dos a la par piden {f2(TRAJE_D)} + {f2(AYUDANTE)} = {f2(TRAJE_D+AYUDANTE)} m")
    print(f"mesa: {f2(pi*MESA_D/6)} m de borde por persona; {f2(SENT_R)} m en línea recta entre centros")
    disco_m2 = lambda d: pi * d * d / 4
    h_puesta = disco_m2(MESA_D) + len(ASIENTOS) * disco_m2(TAB_D)
    h_guardada = 2 * disco_m2(TAB_D)   # dos pilas
    print(f"huella en el piso: puesta {f2(h_puesta)} m2, guardada {f2(h_guardada)} m2 (fuera de la percha, que está siempre), libera {f2(h_puesta-h_guardada)} m2; círculo comiendo {f2(pi*(SENT_R+SENT_FONDO/2)**2)} m2; piso {f2(pi*R(0)**2)} m2")
    for n, g in (("puesta", abierta), ("guardada", guardada)):
        b, l, lp = volumen(g); print(f"volumen mesa {n}: bruto {f2(b,1)}; libre {f2(l,1)}; sobre piso {f2(lp,1)} m3; por persona {f2(l/6,1)}; {f2(100*l/150,0)} % de 150")
    for r in (R(0), 2.90, 3.10, 3.20):
        zs = [k / 1000 for k in range(2501) if R(k / 1000) >= r - 1e-9]; print(f"alto a {f2(r)} m del centro: {f2(zs[-1]-zs[0])} m")

# ---------- dibujo ----------
T, G, TIERRA, BORDE, AZUL, NAR, GRIS, FONDO, MAD, ROSA, VER = "#1f2a44", "#566072", "#ecd2bc", "#a9714b", "#2d7fb8", "#c85a38", "#8b8f9e", "#f5f1e6", "#e2a26f", "#c01870", "#2e7d4f"
CLASE = {"limpio": (AZUL, 6, "16 8"), "usado": (GRIS, 6, "12 8"), "agua": ("#1b5e8a", 4, ""), "gris": ("#7a6a52", 4, ""), "luz": (NAR, 3, "4 6"), "datos": ("#7a4a9a", 3, "14 5 3 5")}
K = 190
def txt(x, y, s, t=22, c=T, w=400, a="start", halo=None): return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{t}" fill="{c}" font-weight="{w}" text-anchor="{a}"' + (f' stroke="{halo}" stroke-width="6" paint-order="stroke"' if halo else "") + f'>{s}</text>'
def rect(x, y, w, h, f="#fff", b=T, g=3, r=6, mas=""): return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{f}" stroke="{b}" stroke-width="{g}" {mas}/>'
def linea(p, c=T, g=3, dash="", mas=""): return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="none" stroke="{c}" stroke-width="{g}" stroke-linejoin="round" stroke-dasharray="{dash}" {mas}/>'
def poli(p, f, b=T, g=3, mas=""): return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="{f}" stroke="{b}" stroke-width="{g}" stroke-linejoin="round" {mas}/>'
def disco(x, y, r, f, b=T, g=3, dash=""): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{f}" stroke="{b}" stroke-width="{g}" stroke-dasharray="{dash}"/>'
def num(x, y, n, c=T): return disco(x, y, 19, c, "#fff", 2) + txt(x, y + 7.5, n, 20, "#fff", 700, "middle")
def cota(x1, y1, x2, y2, s, t=20):
    v = abs(x2 - x1) < 1; e = 9; m = ((x1 + x2) / 2, (y1 + y2) / 2)
    o = linea([(x1, y1), (x2, y2)], T, 2)
    for x, y in ((x1, y1), (x2, y2)): o += linea([(x - e, y), (x + e, y)] if v else [(x, y - e), (x, y + e)], T, 2)
    return o + (f'<g transform="rotate(-90 {m[0]:.1f} {m[1]:.1f})">' if v else "<g>") + txt(m[0], m[1] - 7, s, t, T, 700, "middle", "#fffef8") + "</g>"
def hoja(w, h, titulo, sub, cuerpo): return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="Segoe UI, Arial, sans-serif">
<defs><pattern id="t" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="{TIERRA}"/><circle cx="6" cy="6" r="2.6" fill="#bf7c5b"/><circle cx="19" cy="18" r="2" fill="#cf9676"/></pattern></defs>
<rect width="{w}" height="{h}" fill="{FONDO}"/>{txt(60, 72, titulo, 42, T, 700)}{txt(60, 112, sub, 22, G)}{cuerpo}</svg>'''
def leyenda(x, y, titulo, filas, salto=76):
    o = txt(x, y, titulo, 28, T, 700)
    for i, (n, c, a, b) in enumerate(filas):
        yy = y + 58 + i * salto; o += num(x + 19, yy - 7, n, c) + txt(x + 52, yy, a, 22, T, 700) + txt(x + 52, yy + 27, b, 19, G)
    return o
def escala(x, y): return linea([(x, y), (x + K, y)], T, 5) + linea([(x, y - 13), (x, y + 13)], T, 5) + linea([(x + K, y - 13), (x + K, y + 13)], T, 5) + txt(x + K / 2, y - 14, "1 m", 22, T, 700, "middle")

CX, CY = 840, 950
def P(q): return (CX + q[0] * K, CY - q[1] * K)
COLOR = {"cocina": "#cfe0ee", "llave": "#1b5e8a", "retorno NE": "#e6e7ec", "retorno NO": "#e6e7ec", "mesa del mando": "#dcd3ee", "perilla": NAR, "radio": "#bba9d8", "pantallas": T,
         "percha de la mesa": "#efe2c4", "extintor": "#d8452e", "banco de la ventana": MAD, "poste de la manivela": NAR, "estante de la planta": "#9fc98f"}
def base():
    o = disco(CX, CY, (RM + .45) * K, "url(#t)", BORDE, 3) + disco(CX, CY, RM * K, "#eef4ee", T, 8) + disco(CX, CY, R(0) * K, "#fffef8", GRIS, 2, "8 7")
    for a, nombre in ESCOTILLAS:
        m = [pm(a, -MARCO_W / 2), pm(a, MARCO_W / 2), pm(a, MARCO_W / 2, RM + .50), pm(a, -MARCO_W / 2, RM + .50)]
        o += poli([P(q) for q in m], "#fffaf0", T, 3) + linea([P(pm(a, -ESC_W / 2)), P(pm(a, ESC_W / 2))], NAR, 9, "14 6")
        o += poli([P(q) for q in caja(a, HOJA_E, ESC_W, MARCO_D + .04 + ESC_W, ESC_W / 2 + HOJA_E / 2)], NAR, T, 1.5)
        x, y = P(pm(a, {90: -.40, 270: .40}.get(a, 0), RM + .28)); giro = {0: 90, 180: -90, 90: 0, 270: 0}[a]   # los nombres van a un lado del camino
        o += f'<g transform="rotate({giro} {x:.1f} {y:.1f})">' + txt(x, y + 7, nombre, 21, T, 700, "middle") + "</g>"
    for p, z0, z1 in PLATAFORMAS.values(): o += poli([P(q) for q in p], "#e6e7ec", T, 2)
    for n, (p, z0, z1) in MUEBLES.items():
        o += poli([P(q) for q in p], COLOR.get(n, "none"), T, 2.2, 'stroke-dasharray="7 5"' if n not in COLOR else "")
    return o
def rejillas():
    o = ""
    for n in ("rejilla SO", "rejilla S", "rejilla de la ventana"):
        o += poli([P(q) for q in EQUIPOS[n][0]], "#dcebf6", AZUL, 3, 'stroke-dasharray="6 4"')
    return o
def cotas_planta():
    o = cota(CX - RM * K, 1825, CX + RM * K, 1825, f"{f2(D)} m en lo más ancho [D]") + cota(CX - R(0) * K, 1780, CX + R(0) * K, 1780, f"{f2(2*R(0))} m de piso [C]")
    return o + linea([(CX - R(0) * K, 1780), (CX - R(0) * K, CY)], G, 1, "3 7") + linea([(CX + R(0) * K, 1780), (CX + R(0) * K, CY)], G, 1, "3 7") + escala(1660, 1780)

def planta():
    o = base() + rejillas()
    o += poli([P(q) for q in BANQUITO_ABIERTO["banquito"][0]], "#efe2c4", T, 2.5, 'stroke-dasharray="7 5"')
    o += disco(CX, CY, MESA_D / 2 * K, "#f0d3ad", T, 3)
    for a in ASIENTOS:
        ella = a == ELLA; o += disco(*P(pol(a, TAB_R)), TAB_D / 2 * K, MAD, T, 2)
        o += poli([P(q) for q in SENTADOS[f"tronco {a}"][0]], NAR if ella else "#7f97b5", T, 2.5, 'fill-opacity="0.92"')
        o += disco(*P(pol(a, SENT_R - .05)), (.085 if ella else .10) * K, "#7a4a2a" if ella else "#3a2a20", T, 2)
    x, y = P(pol(ELLA, .40)); o += txt(x, y + 6, "ella", 20, T, 700, "middle")
    o += disco(CX, CY, LAMP_D / 2 * K, "none", "#b98f12", 3, "8 6")
    o += linea([P(q) for q in CAMINO_TRAJE], ROSA, 4, "2 9", 'stroke-linecap="round"')
    for a in (232, 180, 128): o += disco(*P(pol(a, 1.63)), TRAJE_D / 2 * K, "none", ROSA, 3, "9 5")
    w, _ = paso([p for p in CAMINO_TRAJE if abs(p[1]) <= 2.3], {**MUEBLES, **MESA, **TABURETES, **SENTADOS})
    o += txt(CX - 2.0 * K, CY + 130, f"paso {f2(w)}", 20, ROSA, 700, "middle", "#fffef8") + txt(CX - 2.0 * K, CY + 154, f"no llega a {f2(TRAJE_D)}", 18, ROSA, 700, "middle", "#fffef8")
    o += disco(*P((MESA_X_PROPUESTA, 0)), MESA_D / 2 * K, "none", VER, 4, "14 8") + linea([P(q) for q in CAMINO_PROPUESTA], VER, 4, "16 8")
    # corte A-A quebrado
    o += linea([P(pol(CORTE[0], RM + .50)), P((0, 0)), P(pol(CORTE[1], RM + .50))], T, 2.5, "22 7 4 7")
    for a in CORTE:
        o += linea([P(pol(a, RM + .14)), P(pol(a, RM + .52))], T, 7)
        x, y = P(pol(a, RM + .70)); o += txt(x, y + 10, "A", 34, T, 700, "middle")
    o += linea([P(pol(303 + d, R(VENT_Z))) for d in (-5.3, -2.7, 0, 2.7, 5.3)], "#4aa3d8", 14)
    for k, que, p, pie, sube, *_ in MANDOS:
        x, y = P(p[:2]); o += disco(x, y, 12, VER, "#fff", 2) + txt(x, y + 6, k, 17, "#fff", 700, "middle")
    o += cota(CX - MESA_D / 2 * K, CY - 24, CX + MESA_D / 2 * K, CY - 24, f"mesa {f2(MESA_D)} [D]")
    for n, q in ((1, (-.30, -.30)), (2, pol(33, 2.30)), (3, pol(152, 2.33)), (4, pol(213, 2.45)), (5, pol(296, 2.38)), (6, pol(337, 2.45)), (7, pol(72, 2.20)), (8, pol(256, 2.33))):
        o += num(*P(q), n)
    o += cotas_planta()
    o += leyenda(1660, 190, "Qué es cada cosa (medidas [D])", [
        (1, T, "Mesa redonda y seis taburetes", f"Ø {f2(MESA_D)}, alto {f2(MESA_H)}. El de ella, {f2(TAB_H_ELLA)}"),
        (2, T, "Cocina", "1,50 × 0,55 × 0,90. Llave de agua al frente"),
        (3, T, "Puesto de mando", "Pantallas, radio, perilla; tablero arriba"),
        (4, T, "Percha de la mesa", "1,45 × 0,20"),
        (5, T, "Ventana Ø 0,60 y banco", "Mira al sudeste"),
        (6, T, "Estante de la planta", "0,60 × 0,35; dos bandejas con luz"),
        (7, T, "Retornos de aire", "Dos cajas de 0,30 × 0,25 × 0,65, con filtro"),
        (8, T, "Extintor", "Junto a la puerta de la entrada")], 78)
    y = 880; o += txt(1660, y, "Ella toca (a no más de 0,45 m)", 28, T, 700)
    for i, (k, que, p, pie, sube, *_) in enumerate(MANDOS):
        yy = y + 44 + i * 36; o += disco(1676, yy - 7, 13, VER, "#fff", 2) + txt(1676, yy - 1, k, 18, "#fff", 700, "middle") + txt(1700, yy, f"{que}: {f2(p[2])} m" + (" (con banquito)" if sube else ""), 20, G)
    y = 1220
    o += linea([(1664, y), (1730, y)], ROSA, 4, "2 9", 'stroke-linecap="round"') + txt(1748, y + 7, f"Traje: cilindro de {f2(TRAJE_D)} [N8]", 20, G)
    o += linea([(1664, y + 40), (1730, y + 40)], NAR, 9, "14 6") + txt(1748, y + 47, f"Escotilla de {f2(ESC_W)} [D]; hoja abierta al túnel", 20, G)
    o += linea([(1664, y + 80), (1730, y + 80)], GRIS, 2, "8 7") + txt(1748, y + 87, "Borde del piso; más allá, la panza", 20, G)
    o += rect(1668, y + 108, 56, 24, "none", T, 2, 2, 'stroke-dasharray="7 5"') + txt(1748, y + 127, "Arriba de otra cosa, o banquito abierto", 20, G)
    o += rect(1668, y + 188, 56, 24, "#e6e7ec", T, 2, 2) + txt(1748, y + 207, "Plataforma de umbral [D]", 20, G)
    o += disco(1696, y + 240, 14, "none", "#b98f12", 3, "8 6") + txt(1748, y + 247, f"Lámpara Ø {f2(LAMP_D)}, en el techo [D]", 20, G)
    o += rect(1668, y + 148, 56, 24, "#dcebf6", AZUL, 3, 2, 'stroke-dasharray="6 4"') + txt(1748, y + 167, "Rejilla de aire limpio, en el techo", 20, G)
    o += disco(1696, y + 280, 14, "none", VER, 4, "7 4") + txt(1748, y + 287, f"Propuesta: mesa {f2(MESA_X_PROPUESTA)} al este [D]", 20, G)
    o += linea([(1664, y + 320), (1730, y + 320)], VER, 4, "16 8") + txt(1748, y + 327, "y el paso del traje con la mesa corrida", 20, G)
    return hoja(2260, 1860, "La sala común, vista desde arriba", "A escala, en metros. Mesa puesta, seis sentados y alguien con traje que cruza. Tubos y cables: en la otra planta. Propuesta, sin aprobar.", o)

def planta_lineas():
    o = base() + rejillas()
    for n, (p, z0, z1) in {**BANQUITO_GUARDADO, **GUARDADOS}.items():
        o += poli([P(q) for q in p], MAD if "tapa" in n else "none", T if "tapa" in n or "pie" in n else G, 2, "" if "tapa" in n else 'stroke-dasharray="4 4"')
    for n in ("calentador", "heladera", "pileta"): o += poli([P(q) for q in EQUIPOS[n][0]], "none", "#1b5e8a", 2, 'stroke-dasharray="4 4"')
    o += disco(CX, CY, LAMP_D / 2 * K, "#ffe9a8", T, 2)
    for a in range(4): o += poli([P(q) for q in EQUIPOS[f"luz de salida {'ENOS'[a]}"][0]], "#ffe9a8", T, 2)
    for cod, que, de, ha, cl, pts in LINEAS:
        c, g, d = CLASE[cl]; o += linea([P(q) for q in pts], c, g, d, 'opacity="0.9"')
        for q in (pts[0], pts[-1]): o += disco(*P(q), 5, c, c, 1)
    etiquetas = {"A1": (200, 2.30), "A1b": (20, 2.30), "A1c": (222, 2.10), "A2": (99, 2.55), "A2b": (80, 2.52), "A3": (176, 2.45), "A4": (163, 2.48), "A5": (5, 2.45), "A6": (20, 2.48),
                 "W1": (66, 2.16), "W1b": (68, 2.40), "W1c": (46, 1.93), "W2": (62, 1.93), "E1": (113, 2.22), "E2": (88, 1.79), "E3": (88, 1.52), "E4": (141, 2.30), "E4b": (125, 2.60),
                 "E5": (135, 1.20), "E6": (240, 1.98), "E7a": (112, 2.68), "E7b": (45, 2.68), "E7c": (162, 2.68), "E7d": (245, 2.68), "E8": (173, 2.28), "D1": (117, 2.04), "D2": (105, 1.84)}
    for cod, que, de, ha, cl, pts in LINEAS:
        a, r = etiquetas[cod]; x, y = P(pol(a, r)); o += txt(x, y + 6, cod, 18, CLASE[cl][0] if cl != "usado" else "#50546a", 700, "middle", "#fffef8")
    o += cotas_planta()
    y = 200; o += txt(1660, y, "Líneas (diámetros [D])", 28, T, 700)
    for i, (cl, s, z) in enumerate((("limpio", "Aire limpio", "por arriba, a 2,25"), ("usado", "Aire usado", "bajo el piso, a −0,22"), ("agua", "Agua potable", "bajo el piso, a −0,045"),
                                    ("gris", "Agua usada", "bajo el piso, a −0,045"), ("luz", "Electricidad", "a −0,085; luces a 2,43"), ("datos", "Datos y radio", "bajo el piso, a −0,125"))):
        c, g, d = CLASE[cl]; yy = y + 50 + i * 62; o += linea([(1664, yy - 7), (1730, yy - 7)], c, 6, d) + txt(1748, yy, s, 22, T, 700) + txt(1748, yy + 25, z + " m [D]", 19, G)
    for i, s in enumerate(("Mesa guardada: las dos medias tapas y el pie", "en la percha (sudoeste); los taburetes en dos", "pilas bajo la mesa del mando.", "",
                           "Cada punta está a 10 mm o menos de su equipo,", "medido en x, y, alto. Ninguna línea pasa por", f"el hueco de una escotilla ({f2(UMBRAL)} a {f2(UMBRAL+ESC_H)} m).", "", "E8: electricidad hasta el marco de la casa.")):
        o += txt(1660, 640 + i * 30, s, 20, G)
    return hoja(2260, 1860, "La sala común: tubos, cables y mesa guardada", "A escala, en metros. La planta no muestra la altura: está en la tabla de SALA-COMUN.md. Propuesta, sin aprobar.", o)

def corte():
    cx, fy = 760, 830; X = lambda s: cx + s * K; Y = lambda z: fy - z * K; o = ""
    perfil = [(X(R(z / 40)), Y(z / 40)) for z in range(0, 101)] + [(X(-R(z / 40)), Y(z / 40)) for z in range(100, -1, -1)]
    o += poli([(X((R(z / 40) + .45)), Y(z / 40)) for z in range(0, 101)] + [(X(-(R(z / 40) + .45)), Y(z / 40)) for z in range(100, -1, -1)], "url(#t)", BORDE, 3)
    o += poli(perfil, "#fffef8", T, 9)
    o += rect(X(-R(0)), Y(0), 2 * R(0) * K, PISO_HUECO * K, "#e6e7ec", T, 3, 0) + rect(X(-R(0)), Y(0), 2 * R(0) * K, BALDOSA * K, GRIS, T, 1.5, 0)
    for z, cl in ((Z_AGUA, "agua"), (Z_LUZ, "luz"), (Z_DATOS, "datos")): o += linea([(X(-2.3), Y(z)), (X(2.3), Y(z))], CLASE[cl][0], 3, CLASE[cl][2] or "14 4")
    o += disco(X(-2.48), Y(Z_AIRE_BAJO), DUCTO / 2 * K, "#c9cbd3", T, 2)
    def pieza(nombre, arm, lado, relleno, extra="", tabla=MUEBLES):
        p, z0, z1 = tabla[nombre]; u = pol(CORTE[arm], 1); v = [x * u[0] + y * u[1] for x, y in p]; a, b = min(v), max(v)
        if lado < 0: a, b = -b, -a
        return rect(X(a), Y(z1), (b - a) * K, (z1 - z0) * K, relleno, T, 2.5, 2, extra)
    # ventana (brazo de 303 grados) y tubo a través de la tierra
    za, zb = VENT_Z - VENT_D / 2, VENT_Z + VENT_D / 2
    o += poli([(X(R(za)), Y(za)), (X(R(za) + .47), Y(za)), (X(R(zb) + .47), Y(zb)), (X(R(zb)), Y(zb))], "#cfe3f1", T, 4) + linea([(X(R(za)), Y(za)), (X(R(VENT_Z) + .01), Y(VENT_Z)), (X(R(zb)), Y(zb))], "#4aa3d8", 9) + rect(X(R(zb)) - 22, Y(2.02), 14, .55 * K, NAR, T, 3, 4)
    for s in (-R_DUCTO_ALTO, R_DUCTO_ALTO): o += disco(X(s), Y(Z_AIRE_ALTO), DUCTO / 2 * K, "#dcebf6", AZUL, 5)
    o += linea([(X(R_DUCTO_ALTO), Y(Z_AIRE_ALTO)), (X(1.95), Y(2.18))], AZUL, 6) + pieza("rejilla de la ventana", 1, 1, "#dcebf6", "", EQUIPOS)
    o += rect(X(-LAMP_D / 2), Y(LAMP_Z1), LAMP_D * K, (LAMP_Z1 - LAMP_Z0) * K, "#ffe9a8", T, 2.5, 2)
    o += linea([(X(-2.54), Y(1.70)), (X(-2.60), Y(1.70)), (X(-2.60), Y(Z_RIEL)), (X(-LAMP_D / 2), Y(Z_RIEL))], NAR, 3, "4 6")
    # mando (brazo de 135 grados)
    e = EM
    o += pieza("mesa del mando", 0, -1, "#dcd3ee") + linea([(X(-e + .06), Y(.71)), (X(-e + .06), Y(0))], T, 6) + linea([(X(-e + .41), Y(.71)), (X(-e + .41), Y(0))], T, 6)
    o += pieza("pila de taburetes 1", 0, -1, "none", 'stroke-dasharray="6 4"', GUARDADOS)
    o += pieza("perilla", 0, -1, "none", 'stroke-dasharray="4 3"') + pieza("pantallas", 0, -1, T) + pieza("tablero", 0, -1, "#efe2c4")
    o += pieza("banco de la ventana", 1, 1, MAD)
    # mesa (cortada) y taburetes proyectados
    for n, f in (("tapa de la mesa", "#f0d3ad"), ("columna de la mesa", GRIS), ("base de la mesa", GRIS)):
        p, z0, z1 = MESA[n]; d = max(q[0] for q in p) - min(q[0] for q in p); o += rect(X(-d / 2), Y(z1), d * K, (z1 - z0) * K, f, T, 2, 1)
    for s, h in ((-TAB_R, TAB_H), (TAB_R, TAB_H_ELLA)):
        o += rect(X(s - TAB_D / 2), Y(h), TAB_D * K, .05 * K, "none", T, 2.5, 4, 'stroke-dasharray="7 5"') + linea([(X(s - .10), Y(h - .05)), (X(s - .13), Y(0))], T, 2.5, "7 5") + linea([(X(s + .10), Y(h - .05)), (X(s + .13), Y(0))], T, 2.5, "7 5")
    def persona(s, alto, cuerpo, pelo, mira):
        c = alto * (.17 if alto < 1.5 else .135) / 2; a = .13 * K * alto / 1.3; h = alto - 2 * c; x = X(s)
        o = rect(x - a * .9, Y(alto * .47), a * .8, alto * .47 * K, "#2c4a93", T, 3, 8) + rect(x + a * .1, Y(alto * .47), a * .8, alto * .47 * K, "#2c4a93", T, 3, 8)
        o += rect(x - a, Y(h), a * 2, (h - alto * .45) * K, cuerpo, T, 3, 16)
        br = [(x + mira * a * .6, Y(h - .10)), (x + mira * a * 1.9, Y(alto * .62))]
        return o + linea(br, T, 22 * alto / 1.6, "", 'stroke-linecap="round"') + linea(br, cuerpo, 16 * alto / 1.6, "", 'stroke-linecap="round"') + disco(x, Y(alto - c), c * K, pelo, T, 3)
    sa, sc = -1.60, 1.80
    o += persona(sa, 1.70, "#7f97b5", "#3a2a20", -1) + persona(sc, 1.30, NAR, "#7a4a2a", 1)
    o += txt(X(sa), Y(1.70) - 12, "adulto, 1,70", 20, T, 700, "middle", "#fffef8") + txt(X(sc), Y(1.30) - 14, "ella, 1,30", 20, T, 700, "middle", "#fffef8")
    o += linea([(X(0), 215), (X(0), Y(-.36))], T, 2, "22 7 4 7")
    o += txt(X(-1.2), Y(-.52), "brazo noroeste (135°)", 20, G, 700, "middle") + txt(X(1.2), Y(-.52), "brazo sudeste (303°)", 20, G, 700, "middle")
    o += cota(X(-.60), Y(0) - 5, X(-.60), Y(ALTO) + 6, f2(ALTO) + " [D]")
    o += cota(X(-R(0)), Y(-.80), X(R(0)), Y(-.80), f"{f2(2*R(0))} m de piso [C]: aquí hay {f2(ALTO)} de alto")
    o += cota(X(-RM), 190, X(RM), 190, f"{f2(D)} m [D] en lo más ancho (a {f2(ALTO/2)} de alto)") + linea([(X(-RM), 190), (X(-RM), Y(1.25))], G, 1.5, "3 7") + linea([(X(RM), 190), (X(RM), Y(1.25))], G, 1.5, "3 7")
    for s, lado in ((3.10, -1), (2.90, 1)):
        zs = [k / 1000 for k in range(2501) if R(k / 1000) >= s - 1e-9]; z0, z1 = zs[0], zs[-1]
        o += linea([(X(lado * s), Y(z0)), (X(lado * s), Y(z1))], ROSA, 4) + linea([(X(lado * s) - 9, Y(z0)), (X(lado * s) + 9, Y(z0))], ROSA, 4) + linea([(X(lado * s) - 9, Y(z1)), (X(lado * s) + 9, Y(z1))], ROSA, 4)
        x = X(lado * s) - lado * 12; y = Y(1.75 if lado < 0 else 1.90)
        o += f'<g transform="rotate(-90 {x:.1f} {y:.1f})">' + txt(x, y + 6, f"{f2(z1-z0)} a {f2(s)} del centro [C]", 18, ROSA, 700, "middle", "#fffef8") + "</g>"
    for n, x, z, c in ((1, -(RM + .28), 1.55, T), (2, -1.95, 2.20, AZUL), (3, -2.20, 1.65, T), (4, -1.95, .92, T), (5, .45, .92, T), (6, 2.55, 1.72, T), (7, 2.20, .20, T), (8, .25, 2.22, T), (9, 1.45, -.13, NAR)): o += num(X(x), Y(z), n, c)
    o += escala(60, 1060)
    o += leyenda(1560, 180, "Cómo funciona (medidas [D])", [
        (1, T, "Tela y tierra encima", "La tela se mete 0,60 abajo y arriba"),
        (2, AZUL, "Ducto de aire limpio", "A 2,25: sobre las cabezas"),
        (3, T, "Tablero y pantallas", "Pantallas de 0,92 a 1,40: ella las mira"),
        (4, T, "Mesa del mando", "Perilla al frente; taburetes debajo"),
        (5, T, "Mesa para seis", f"Alto {f2(MESA_H)}; dos mitades y un pie"),
        (6, T, "Ventana con tapa", "Centro a 1,15; manivela en un poste"),
        (7, T, "Banco", "Alto 0,40: de rodillas para mirar"),
        (8, T, "Lámpara de la mesa", "Pide 350 lux (STD p. 152); regulable"),
        (9, NAR, f"Bajo el piso ({f2(PISO_HUECO)})", "Agua, luz y datos en capas; abajo, aire")], 80)
    o += txt(1560, 960, "Línea cortada: proyectado, fuera del plano de corte.", 19, G) + txt(1560, 990, "La tierra dibujada (0,45) no está calculada [S].", 19, G)
    return hoja(2180, 1110, "La sala común, corte quebrado A-A", "A la misma escala que las plantas. Del mando al centro, y del centro a la ventana (ver la línea A-A). Propuesta, sin aprobar.", o)

def escotillas():
    """las dos escotillas de frente, vistas desde la sala hacia el oeste (la de la casa), y el cilindro visto desde arriba"""
    k, o = 260, ""
    for i, (esc, titulo, nota) in enumerate(((ESC_ACTUAL, "Actual: la de esta sala", "Es la que está en los otros planos."), (ESC_ALT, "Alternativa: ancha 1,02 y alta 1,52", "Sin decidir."))):
        armar(0, esc); cx, fy = 560 + i * 1060, 895
        X = lambda t_: cx - t_ * k   # mirando al oeste, el sur queda a la izquierda
        Y = lambda z: fy - z * k
        o += txt(cx, 180, titulo, 30, T, 700, "middle") + txt(cx, 214, nota, 20, G, 400, "middle")
        o += rect(X(MARCO_W / 2), Y(MARCO_H), MARCO_W * k, MARCO_H * k, "#e6e7ec", T, 4, 2)
        o += rect(X(1.9), Y(0), 3.8 * k, PISO_HUECO * k, "#f3efe2", T, 2, 0) + rect(X(1.9), Y(0), 3.8 * k, BALDOSA * k, GRIS, T, 1.5, 0)
        o += rect(X(ESC_W / 2), Y(UMBRAL + ESC_H), ESC_W * k, ESC_H * k, "#fffef8", NAR, 6, ESC_RADIO * k)
        for nombre, (p, z0, z1) in EQUIPOS.items():   # lo que cruza este marco, leído de las líneas
            if nombre.startswith("marco O "):
                lado = float(nombre.split("t=")[1].split()[0]); z = (z0 + z1) / 2; d = z1 - z0
                cod = next(l[0] for l in LINEAS if nombre in (l[2], l[3]))
                c = AZUL if z > 1 else GRIS if d > .1 else NAR
                o += disco(X(lado), Y(z), d / 2 * k, "#fff", c, 4) + txt(X(lado) + d / 2 * k + 8, Y(z) + 6, cod, 18, c, 700, "start", "#fffef8")
        zl = z_luz_salida()
        o += rect(X(.125), Y(zl + .04), .25 * k, .08 * k, "#ffe9a8", T, 2, 2)
        # cilindro del traje: solo ancho; su alto no tiene dato
        for lado in (-TRAJE_D / 2, TRAJE_D / 2): o += linea([(X(lado), Y(0)), (X(lado), Y(1.98))], ROSA, 4, "10 7")
        o += linea([(X(TRAJE_D / 2), Y(.62)), (X(-TRAJE_D / 2), Y(.62))], ROSA, 3, "10 7") + txt(cx, Y(.62) - 10, f"cilindro del traje: {f2(TRAJE_D)} [N8]", 20, ROSA, 700, "middle", "#fffef8")
        for sx, alto, color, que in ((1.33, 1.70, "#7f97b5", "adulto 1,70"), (-1.45, 1.30, NAR, "ella 1,30")):
            x = X(sx); c = alto * (.17 if alto < 1.5 else .135) / 2
            o += rect(x - .14 * k, Y(alto * .47), .12 * k, alto * .47 * k, "#2c4a93", T, 3, 8) + rect(x + .02 * k, Y(alto * .47), .12 * k, alto * .47 * k, "#2c4a93", T, 3, 8)
            o += rect(x - .19 * k, Y(alto - 2 * c), .38 * k, (alto - 2 * c - alto * .45) * k, color, T, 3, 16) + disco(x, Y(alto - c), c * k, "#7a4a2a", T, 3)
            o += txt(x, Y(alto) - 12, que, 20, T, 700, "middle", "#fffef8")
        o += cota(X(ESC_W / 2), Y(1.05), X(-ESC_W / 2), Y(1.05), f"{f2(ESC_W)} de ancho")
        lx = .58 if ESC_W > 1.2 else .66
        o += cota(X(lx), Y(UMBRAL), X(lx), Y(UMBRAL + ESC_H), f"{f2(ESC_H)} de alto")
        o += cota(X(-.66), Y(0), X(-.66), Y(UMBRAL), "") + txt(X(-.89), Y(UMBRAL / 2) + 6, f"escalón {f2(UMBRAL)}", 18, T, 700, "start", "#fffef8")
        o += linea([(X(-ESC_W / 2), Y(UMBRAL + ESC_H)), (X(-.98), Y(UMBRAL + ESC_H))], T, 1.5, "4 5") + txt(X(-1.0), Y(UMBRAL + ESC_H) + 6, f"borde a {f2(UMBRAL + ESC_H)}", 18, T, 700, "start", "#fffef8")
        o += txt(cx, Y(MARCO_H) - 14, f"marco rígido {f2(MARCO_W)} × {f2(MARCO_H)} [D]; arriba, la luz de salida a {f2(zl)}", 19, G, 400, "middle")
        # desde arriba
        ay = 1180
        o += txt(cx, 1018, "La misma boca, vista desde arriba", 22, T, 700, "middle")
        for s_ in (-1, 1): o += rect(min(X(s_ * ESC_W / 2), X(s_ * MARCO_W / 2)), ay - .06 * k, (MARCO_W - ESC_W) / 2 * k, .12 * k, "#e6e7ec", T, 2.5, 0)
        o += disco(cx, ay, TRAJE_D / 2 * k, "none", ROSA, 4, "10 7")
        d = (ESC_W - TRAJE_D) / 2
        o += txt(cx, ay + 8, f"{f2(TRAJE_D)} en {f2(ESC_W)}", 24, ROSA, 700, "middle")
        o += txt(cx, 1365, f"Sobran {d*100:.0f} cm por lado." if d >= 0 else f"El cilindro es {-d*200:.0f} cm más ancho que el hueco.", 22, T, 700, "middle")
    armar()
    o += txt(80, 1425, "El cilindro es el espacio que se reserva al calcular, no el cuerpo ni el traje. Su alto no está dibujado: no hay dato.", 20, G)
    o += txt(80, 1455, "Los círculos son tubos y cables que cruzan el marco del oeste, fuera del hueco. Radio de las esquinas de la alternativa: 0,25 [D].", 20, G)
    return hoja(2180, 1485, "Las dos escotillas, lado a lado", "De frente, a la misma escala, en metros. La actual se conserva. Ninguna de las dos está aprobada.", o)

if __name__ == "__main__":
    cuenta(); d = sys.argv[1] if len(sys.argv) > 1 else "."
    for n, f in (("sala-comun-planta", planta), ("sala-comun-lineas", planta_lineas), ("sala-comun-corte", corte), ("sala-comun-escotillas", escotillas)): open(f"{d}/{n}.svg", "w", encoding="utf8", newline="\n").write(f())
