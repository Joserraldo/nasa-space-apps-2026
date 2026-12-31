"""Campamento del hielo: una sola tabla de medidas; de ella salen la planta, el corte, los pasos, las cuentas y las comprobaciones.
Desde colonia-marte/:  python docs/colonia-real/hielo_plano.py docs/colonia-real   (solo biblioteca estándar)
Metros, segundos, kilos. Origen en el centro del domo. x = este, y = norte, z = altura. Ángulos: 0 = este, 90 = norte.
Origen: [N] NASA · [C] cuenta · [D] decisión de diseño · [S] sin fuente.
Si una comprobación falla, el programa lo dice y sale con error sin dibujar."""
import sys
from math import sqrt, pi, cos, sin, tan, asin, atan2, radians, degrees, hypot

# ---------- tabla de medidas ----------
G_MARTE, G_TIERRA = 3.71, 9.81
DOMO_R, DOMO_H = 2.40, 2.50                     # [D] radio en el piso y alto
PUERTA_A, PUERTA_W, PUERTA_H = 270, 1.20, 1.90  # [D] puerta al sur, hacia el rover
CIL = 1.09                                      # [N] cilindro de una persona con traje (NTRS 20180002940 p. 3)
NINA_H, ADULTO_H = 1.30, 1.70                   # con traje [D]
NINA_W, ADULTO_W = 0.46, 0.66                   # [D] de hombro a hombro
NINA_G, ADULTO_G = 0.34, 0.50                   # [D] de pecho a espalda: lo que ocupa en el puesto
ALCANCE_Z, ALCANCE_H = (0.40, 1.40), 0.45       # [D] el mismo de la sala común
ALCANCE_VERA = 0.70                             # [D]
POZO = (0.0, 0.35)                              # [D]
HOLE_D, CORE_D = 0.111, 0.076                   # barreno SIPRE, cr8521 p. 7
PROF, TRAMO, N_TRAMOS = 1.00, 0.25, 4           # [D]
TUBO_D = 0.10                                   # [D] funda, que no gira
PARTES = [("corona y garras", .08), ("lugar del cilindro", .27), ("cámara de viruta", .48), ("motor", .27)]   # [D] de abajo hacia arriba
TUBO_L = 1.10                                   # [D]
BARRIL_D, BARRIL_PARED = 0.082, 0.002           # [D] tubo que gira, por fuera
FUNDA_PARED = 0.0015                            # [D]
CAMARA_D, EJE_D, TAPA_E = 0.094, 0.020, 0.01    # [D] cámara por dentro, eje del motor que la cruza, fondo y techo
MARGEN_VIRUTA = 1.2                             # [D] lugar de sobra en la cámara
ALETA_D, ALETA_DESDE, ALETA_HASTA = 0.130, 0.04, 1.10   # [D] aletas largas de la funda, sueltas; desde y hasta, medido desde la punta
ALETA_RAMPA, ENGANCHE_MIN = 0.01, 0.02          # [D] lo que tarda la aleta en abrirse; alto mínimo metido en las ranuras
COLLAR_Z = 0.03                                 # [D] el collar va sobre 4 separadores
GARRA_ABIERTA_D, GARRA_CERRADA_D = 0.078, 0.052 # [D] diámetro que dejan las puntas
VIRUTA_MAX = 0.006                              # trozos de hasta 6 mm, zacny_kiss_polar p. 23
PUERTA_S, HALL_Y = 0.40, -1.65                  # [D] puertita de la viruta, medida desde la punta; fin del tramo recto de entrada
COLLAR_D, COLLAR_H, COLLAR_PASO, RANURA_D = 0.32, 0.05, 0.120, 0.134   # [D] partido en dos, con bisagra y traba
TORNILLOS_R = 0.13                              # [D]
LLAVE_T_Z = 0.75                                # [D] manija larga para tornillos y traba sin agacharse
TRIPODE_R, APICE, POLEA_Z, POLEA_R, PATA_D = 0.95, 2.85, 2.70, 0.08, 0.05   # [D]
PATAS = (90, 210, 330)
BOCA_TECHO, BOCA_HOLGURA = 0.50, 0.03           # [D] agujero del techo y aire mínimo alrededor
CABLE_D = 0.008                                 # [D]
GIRATORIO = 0.15                                # [D] enganche entre cable y tubo
WINCHE_Z, TAMBOR_R, MANIVELA, REDUCTOR = 0.75, 0.05, 0.20, 30   # [D] MANIVELA: el mismo largo en cuentas y dibujos
RENDIMIENTO = 0.70                              # [D]
TRACCION_HIELO, FUERZA_NINA = 1.0e6, 100.0      # [S] Pa para cortar el cilindro por abajo; N que puede hacer ella
MARGEN_FUERZA = 0.7                             # [D] se pide como mucho el 70 % de ese límite
MASA_TUBO = 18.8                                # [D] vacío
PESO_ELEGIDO = 70.0                             # [D] N; del orden de los < 70 N medidos con otro taladro (zacny_kiss_polar p. 23)
POTENCIA_UTIL = 150.0                           # [D] W en el eje; el orden de lo medido con otro taladro
RPM = 100.0                                     # [D]
RHO_HIELO, RHO_VIRUTA = 917.0, 500.0            # [C] hielo macizo; viruta suelta [S]
BANDEJA_A, BANDEJA_DIST, BANDEJA_L, BANDEJA_W, BANDEJA_Z = 270, 0.62, 1.06, 0.18, 0.62   # [D]
VIRUTA_A, VIRUTA_DIST, VIRUTA_R, VIRUTA_Z = 120, 0.85, 0.24, 0.18                        # [D]
PUNTA_BANDEJA, PUNTA_VIRUTA = 1.00, 0.45        # [D] altura de la punta del tubo sobre cada lugar
MECE_SUBIR, MECE_QUIETO = 10, 5                 # [D] grados que se comprueban
HCAJA_C, HCAJA_W, HCAJA_F, HCAJA_Z = (1.50, 0.55), 0.48, 0.38, (0.40, 0.62)   # [D] caja aislada del hielo
AISLANTE, TUBITO_D, TUBITO_L, TUBITO_PASO = 0.04, 0.09, 0.30, 0.10            # [D] 4 tubos metálicos numerados
TANQUE_INT = (0.17, 0.17, 0.27)                 # [D] por dentro; va en Jezero
TANQUE_AIS = 0.04                               # [D]
TANQUE_W_CALOR = 500.0                          # [D]
T_HIELO, KJ_KG = -80, 477.0                     # temperatura [S]; kJ/kg hasta agua a 0 °C [C] con IAPWS p. 4 y 12
CAJA_C = (-0.35, 1.55)                          # [D] caja de enchufes
ROVER_L, ROVER_W, ROVER_H = 4.5, 2.4, 3.0       # largo y alto [N] ficha SEV p. 2; ancho [S]
DIST_ROVER = 8.0                                # [D] del borde del domo al rover
ENTRADA_MAX = 0.90                              # [D] último tramo, ya en el puesto, donde no hace falta el 1,09
AGUA_PERSONA, PERSONAS = 2.5, 6                 # [N] ESTANDARES

def pol(a, r, c=(0, 0)): return (c[0] + r * cos(radians(a)), c[1] + r * sin(radians(a)))
def domo_r(z): return DOMO_R * sqrt(max(0, 1 - (z / DOMO_H) ** 2))
def domo_z(x, y): return DOMO_H * sqrt(max(0, 1 - (x * x + y * y) / DOMO_R ** 2))
def rect_a(c, a, largo, ancho):
    """rectángulo centrado en c con el largo en la dirección a"""
    u, v = (cos(radians(a)), sin(radians(a))), (-sin(radians(a)), cos(radians(a)))
    return [(c[0] + u[0] * s * largo / 2 + v[0] * t * ancho / 2, c[1] + u[1] * s * largo / 2 + v[1] * t * ancho / 2) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
def redondo(c, d, n=20): return [pol(360 * i / n, d / 2, c) for i in range(n)]
def parte(n): return dict(PARTES)[n]

# ---------- lo que sale de la tabla ----------
def pata_en(a, z): r = TRIPODE_R * (1 - z / APICE); return (*pol(a, r, POZO), z)
BAND_C = pol(BANDEJA_A, BANDEJA_DIST, POZO)
VIR_C = pol(VIRUTA_A, VIRUTA_DIST, POZO)
WIN_C = pata_en(210, WINCHE_Z)[:2]
def lado_winche(d, radial=0.0): return pol(210, radial, pol(120, d, WIN_C))    # d: hacia el norte del cabrestante, donde ella se para
PIEZAS = {   # nombre -> (polígono, z0, z1)
    "collar": (redondo(POZO, COLLAR_D), 0, COLLAR_Z + COLLAR_H),
    "cabrestante": (rect_a(WIN_C, 210, .22, .24), WINCHE_Z - .11, WINCHE_Z + .11),
    "bandeja": (rect_a(BAND_C, BANDEJA_A + 90, BANDEJA_L, BANDEJA_W), BANDEJA_Z - .07, BANDEJA_Z),
    "montón de viruta": (redondo(VIR_C, 2 * VIRUTA_R), 0, VIRUTA_Z),
    "caja del hielo": (rect_a(HCAJA_C, 0, HCAJA_W, HCAJA_F), *HCAJA_Z),
    "caja de enchufes": (rect_a(CAJA_C, 0, .30, .22), 0, .20),
}
def ranura(i): return BAND_C[0] - (N_TRAMOS - 1) / 2 * TRAMO + i * TRAMO
def boca_tubito(i): return (HCAJA_C[0] - 1.5 * TUBITO_PASO + i * TUBITO_PASO, HCAJA_C[1] - HCAJA_F / 2)
# puestos: nombre -> (quién, dónde pone los pies). Son sucesivos, no simultáneos
PUESTOS = {
    **{f"tornillo {i+1}": ("ella", pol(a, d, POZO)) for i, (a, d) in enumerate(((45, .39), (135, .39), (245, .37), (295, .37)))},
    "traba del collar": ("ella", pol(0, .44, POZO)),
    "freno": ("ella", lado_winche(.45)),
    "corona": ("ella", (BAND_C[0], BAND_C[1] - .40)),
    **{f"ranura {i+1}": ("ella", (min(ranura(i), .18), BAND_C[1] - .40)) for i in range(N_TRAMOS)},
    "viruta": ("ella", (-.81, .93)),
    "caja del hielo": ("ella", (HCAJA_C[0], HCAJA_C[1] - .43)),
    "Vera": ("Vera", (.60, -.62)),
}
def en_tubo(s_, punta, hacia, dist):
    """punto del eje a `s_` metros de la punta, con el tubo colgado e inclinado"""
    v = POLEA_Z - punta
    k = 1 - s_ / hypot(dist, v)
    return (*pol(hacia, dist * k, POZO), POLEA_Z - v * k)
def puerta_viruta():
    """la puertita, del lado del tubo que mira hacia sus pies"""
    x, y, z = en_tubo(PUERTA_S, PUNTA_VIRUTA, VIRUTA_A, VIRUTA_DIST)
    px, py = PUESTOS["viruta"][1]; d = hypot(px - x, py - y)
    return (x + (px - x) / d * TUBO_D / 2, y + (py - y) / d * TUBO_D / 2, z)
def manivela_en(t): x, y = pol(210, MANIVELA * cos(radians(t)), lado_winche(.17)); return (x, y, WINCHE_Z + MANIVELA * sin(radians(t)))
# lo que ella toca: (qué, punto, puesto)
TOQUES = [
    *[(f"manija del tornillo {i+1}", (*pol(a, TORNILLOS_R, POZO), LLAVE_T_Z), f"tornillo {i+1}") for i, a in enumerate((45, 135, 225, 315))],
    ("traba del collar", (*pol(0, .17, POZO), LLAVE_T_Z), "traba del collar"),
    ("palanca del freno", (*lado_winche(.17, -.04), .98), "freno"),
    ("llave de giro al revés", (*lado_winche(.15), 1.08), "freno"),
    *[(f"manivela a {t}°", manivela_en(t), "freno") for t in range(0, 360, 30)],
    ("corona, cuarto de vuelta", (*BAND_C, PUNTA_BANDEJA + parte("corona y garras") / 2), "corona"),
    ("cilindro que baja", (*BAND_C, PUNTA_BANDEJA - TRAMO), "corona"),
    *[(f"cilindro en la ranura {i+1}", (ranura(i), BAND_C[1], BANDEJA_Z + CORE_D / 2), f"ranura {i+1}") for i in range(N_TRAMOS)],
    ("puertita de la viruta", puerta_viruta(), "viruta"),
    *[(f"tubo {i+1} de la caja", (*boca_tubito(i), (HCAJA_Z[0] + HCAJA_Z[1]) / 2), "caja del hielo") for i in range(4)],
    ("traba de la caja", (HCAJA_C[0], HCAJA_C[1] - HCAJA_F / 2, HCAJA_Z[1]), "caja del hielo"),
]
DOOR = pol(PUERTA_A, DOMO_R)
HALL = (0.0, HALL_Y)     # primero se entra derecho; los caminos se abren aquí
ENTRADA = (.90, -1.45), (1.50, -.45)
OESTE = [(-1.25, -1.20), (-1.55, -.25), (-1.30, .25)]
PASOS_PIE = {   # recorridos, hasta el puesto mismo: nombre -> (puesto, puntos)
    "puerta → freno": ("freno", [DOOR, HALL, *OESTE, PUESTOS["freno"][1]]),
    "puerta → corona": ("corona", [DOOR, HALL, PUESTOS["corona"][1]]),
    "puerta → caja del hielo": ("caja del hielo", [DOOR, HALL, *ENTRADA, PUESTOS["caja del hielo"][1]]),
    "puerta → viruta": ("viruta", [DOOR, HALL, *OESTE, (-1.20, .80), PUESTOS["viruta"][1]]),
}
def _p(n): return PUESTOS[n][1]
# al anclar el collar la bandeja todavía no está puesta
TRASLADOS = [   # de un puesto a otro, ya adentro: (de, a, puntos intermedios). Se comprueba el cuerpo, no el 1,09
    ("freno", "tornillo 2", [(-.60, .62)]), ("caja del hielo", "traba del collar", []), ("traba del collar", "tornillo 1", []),
    ("corona", "tornillo 4", []), ("corona", "tornillo 3", []), ("tornillo 4", "tornillo 3", []), ("freno", "viruta", []),
    ("corona", "ranura 1", []), ("corona", "ranura 2", []), ("corona", "ranura 3", []), ("corona", "ranura 4", []),
]
JAMBAS = [(k * PUERTA_W / 2, -sqrt(DOMO_R ** 2 - (PUERTA_W / 2) ** 2)) for k in (-1, 1)]
AFUERA = [(0, -DOMO_R - DIST_ROVER), DOOR]
ROVER_C = (0.0, -DOMO_R - DIST_ROVER - ROVER_W / 2)
ROVER_POLI = rect_a(ROVER_C, 0, ROVER_L, ROVER_W)
CABLES = {   # nombre -> (de, a, puntos en planta, cuántos puntos van por el piso)
    "rover → caja": ("rover", "caja de enchufes", [(-ROVER_L / 2, ROVER_C[1]), (-3.2, -9.6), (-3.3, -1.0), (-2.9, 1.6), (CAJA_C[0] - .15, CAJA_C[1])], 5),
    "caja → cabrestante": ("caja de enchufes", "cabrestante", [(CAJA_C[0] + .15, CAJA_C[1]), pata_en(90, 0)[:2], POZO, WIN_C], 2),   # sube por una pata y baja por otra
}

# ---------- cuentas ----------
def cuentas():
    c = {}
    c["peso_tubo"] = MASA_TUBO * G_MARTE
    c["m_cil"] = pi / 4 * CORE_D ** 2 * TRAMO * RHO_HIELO
    c["m_metro"] = c["m_cil"] * N_TRAMOS
    c["litros"] = c["m_metro"] / 1.0
    anillo = pi / 4 * (HOLE_D ** 2 - CORE_D ** 2)
    c["m_viruta"] = anillo * TRAMO * RHO_HIELO
    c["l_viruta"] = c["m_viruta"] / RHO_VIRUTA * 1000
    c["l_camara"] = pi / 4 * (CAMARA_D ** 2 - EJE_D ** 2) * (parte("cámara de viruta") - 2 * TAPA_E) * 1000
    c["peso_lleno"] = (MASA_TUBO + c["m_cil"] + c["m_viruta"]) * G_MARTE
    c["peso_viruta"] = (MASA_TUBO + c["m_viruta"]) * G_MARTE
    c["mj"] = c["m_metro"] * KJ_KG / 1000
    c["kwh"] = c["mj"] / 3.6
    c["min_tanque"] = c["mj"] * 1e6 / TANQUE_W_CALOR / 60
    c["l_tanque"] = TANQUE_INT[0] * TANQUE_INT[1] * TANQUE_INT[2] * 1000
    c["nivel"] = c["litros"] / c["l_tanque"]
    c["torque"] = POTENCIA_UTIL / (RPM * 2 * pi / 60)
    c["por_tornillo"] = c["torque"] / (TORNILLOS_R * 4)
    c["f_manivela"] = c["peso_lleno"] * TAMBOR_R / MANIVELA / RENDIMIENTO
    c["f_cortar"] = TRACCION_HIELO * pi / 4 * CORE_D ** 2
    c["f_manivela_corte"] = (c["f_cortar"] + c["peso_lleno"]) * TAMBOR_R / (MANIVELA * REDUCTOR * RENDIMIENTO)
    for n, punta in (("bandeja", PUNTA_BANDEJA), ("boca", .12)):
        L = POLEA_Z - (punta + TUBO_L / 2)
        c[f"L_{n}"] = L
        c[f"T_{n}"] = 2 * pi * sqrt(L / G_MARTE)
        c[f"T_{n}_tierra"] = 2 * pi * sqrt(L / G_TIERRA)
        c[f"T_{n}_inercia"] = 2 * pi * sqrt((L * L + TUBO_L ** 2 / 12) / (G_MARTE * L))
    for n, punta, d, peso in (("bandeja", PUNTA_BANDEJA, BANDEJA_DIST, c["peso_lleno"]), ("viruta", PUNTA_VIRUTA, VIRUTA_DIST, c["peso_viruta"])):
        th = atan2(d, POLEA_Z - punta)
        c[f"ang_{n}"] = degrees(th)
        c[f"f_{n}"] = peso * tan(th)          # tubo cargado, sostenido a media altura: el caso que más pide
    c["t_cable"] = c["f_cortar"] + c["peso_lleno"]
    th = atan2(hypot(WIN_C[0] - POZO[0], WIN_C[1] - POZO[1]) - POLEA_R, POLEA_Z + POLEA_R - WINCHE_Z - .11)
    c["ang_cables"] = degrees(th)
    c["f_polea"] = 2 * c["t_cable"] * cos(th / 2)      # los dos ramales tiran hacia abajo
    c["horas_colonia"] = c["litros"] / (AGUA_PERSONA * PERSONAS) * 24
    c["area_vs_trident"] = anillo / (pi / 4 * .0254 ** 2)
    return c

def eje_tubo(punta, hacia=0.0, dist=0.0, mece=0.0, mece_a=0.0, n=40):
    """puntos del eje del tubo colgado, con la punta a `punta` de altura, corrida `dist` hacia `hacia` y mecida `mece` grados hacia `mece_a`"""
    v = POLEA_Z - punta
    L0 = hypot(dist, v)
    d0 = pol(hacia, dist)
    x, y = d0[0] / L0, d0[1] / L0
    mx, my = pol(mece_a, sin(radians(mece)))
    x, y = x + mx, y + my
    z = sqrt(max(0, 1 - x * x - y * y))
    for i in range(n + 1):
        L = L0 - TUBO_L * i / n
        yield (POZO[0] + x * L, POZO[1] + y * L, POLEA_Z - z * L)

# ---------- geometría ----------
def ejes(p): return [(-(p[(i + 1) % len(p)][1] - p[i][1]), p[(i + 1) % len(p)][0] - p[i][0]) for i in range(len(p))]
def penetra(a, b):
    m = 1e9
    for x, y in ejes(a) + ejes(b):
        n = hypot(x, y); x, y = x / n, y / n
        pa = [x * q[0] + y * q[1] for q in a]; pb = [x * q[0] + y * q[1] for q in b]
        m = min(m, min(max(pa), max(pb)) - max(min(pa), min(pb)))
        if m <= 0: return 0
    return m
def dist_seg(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1)))
    return hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
def dentro(p, q):
    c = False
    for i in range(len(p)):
        a, b = p[i], p[i - 1]
        if (a[1] > q[1]) != (b[1] > q[1]) and q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c
def dist_plana(q, p): return 0 if dentro(p, q) else min(dist_seg(q, p[i - 1], p[i]) for i in range(len(p)))
def dist_pieza(q, pieza):
    p, z0, z1 = pieza
    return hypot(dist_plana(q[:2], p), max(z0 - q[2], 0, q[2] - z1))
def muestras(pts, paso=.02):
    for a, b in zip(pts, pts[1:]):
        L = sqrt(sum((b[i] - a[i]) ** 2 for i in range(len(a)))); n = max(1, int(L / paso) + 1)
        for k in range(n + 1): yield tuple(a[i] + (b[i] - a[i]) * k / n for i in range(len(a)))
PATA_PTS = {a: list(muestras([pata_en(a, 0), (*POZO, APICE)])) for a in PATAS}
def libre(q, alto, sin=()):
    """aire alrededor de un punto del piso hasta la pieza o la pata más cercana (la pata, solo por debajo de `alto`)"""
    d = {n: dist_plana(q, p[0]) for n, p in PIEZAS.items() if n not in sin}
    for a, pts in PATA_PTS.items(): d[f"pata {a}"] = min(hypot(x - q[0], y - q[1]) for x, y, z in pts if z < alto) - PATA_D / 2
    n = min(d, key=d.get)
    return d[n], n

def radio_aleta(h):
    """radio de la aleta suelta a `h` metros de la punta"""
    if h < ALETA_DESDE or h > ALETA_HASTA: return 0
    k = min(1, (h - ALETA_DESDE) / ALETA_RAMPA, (ALETA_HASTA - h) / ALETA_RAMPA)
    return TUBO_D / 2 + (ALETA_D - TUBO_D) / 2 * k

def enganche():
    """el menor alto de aleta metido en las ranuras mientras la punta baja de 0 a PROF: (metros, hondo)"""
    peor = (9, 0)
    for i in range(101):
        d = PROF * i / 100
        e = sum(.001 for j in range(int(round(COLLAR_H * 1000))) if COLLAR_PASO / 2 < radio_aleta(d + COLLAR_Z + (j + .5) / 1000) <= RANURA_D / 2)
        if e < peor[0]: peor = (e, d)
    return peor

def recorridos():
    """nombre -> (último punto donde cabe el 1,09, metros que quedan hasta el puesto, ancho libre en el puesto)"""
    r = {}
    for nom, (puesto, pts) in PASOS_PIE.items():
        qs = list(muestras(pts, .02))
        i = next((i for i, q in enumerate(qs) if libre(q, ADULTO_H)[0] < CIL / 2 - .004), len(qs))
        resto = sum(hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(qs[i - 1:], qs[i:]))
        r[nom] = (qs[max(0, i - 1)], resto, 2 * libre(PUESTOS[puesto][1], NINA_H)[0])
    return r

def paso_libre():
    """(pieza, medida, por dónde pasa, medida del hueco)"""
    return [("corona con dientes", HOLE_D, "collar", COLLAR_PASO), ("funda del tubo", TUBO_D, "collar", COLLAR_PASO),
            ("funda del tubo", TUBO_D, "pozo", HOLE_D), ("aletas sueltas", ALETA_D, "ranuras del collar", RANURA_D),
            ("cilindro de hielo", CORE_D, "barril que gira", BARRIL_D - 2 * BARRIL_PARED), ("barril que gira", BARRIL_D, "funda por dentro", TUBO_D - 2 * FUNDA_PARED),
            ("cámara de viruta", CAMARA_D, "funda por dentro", TUBO_D - 2 * FUNDA_PARED), ("cilindro de hielo", CORE_D, "tubo de la caja", TUBITO_D)]

# ---------- comprobaciones ----------
def comprobar():
    mal, c = [], cuentas()
    # 1. piezas encimadas (4 mm), patas incluidas
    n = list(PIEZAS)
    for i, a in enumerate(n):
        for b in n[i + 1:]:
            (pa, a0, a1), (pb, b0, b1) = PIEZAS[a], PIEZAS[b]
            h, p = min(a1, b1) - max(a0, b0), penetra(pa, pb)
            if h > .004 and p > .004: mal.append(f"{a} y {b} se enciman {min(h, p)*1000:.0f} mm")
    for a, pts in PATA_PTS.items():
        for nom, pz in PIEZAS.items():
            if nom == "cabrestante" and a == 210: continue      # va montado en esa pata
            d = min(dist_pieza(q, pz) for q in pts)
            if d < PATA_D / 2 - .004: mal.append(f"pata {a} atraviesa {nom} ({(PATA_D/2-d)*1000:.0f} mm)")
    # 2. puestos: el cuerpo cabe (pecho a espalda) entre piezas, patas y tela
    for nom, (quien, pies) in PUESTOS.items():
        g, h = (NINA_G, NINA_H) if quien == "ella" else (ADULTO_G, ADULTO_H)
        d, con = libre(pies, h)
        if d < g / 2 - .004: mal.append(f"puesto {nom}: {quien} se encima con {con} ({(g/2-d)*1000:.0f} mm)")
        if hypot(*pies) + .20 > domo_r(h): mal.append(f"puesto {nom}: la cabeza de {quien} toca la tela")
    for a, pies in [(n, PUESTOS[n][1]) for n in ("corona", *[f"ranura {i+1}" for i in range(N_TRAMOS)])]:
        d = hypot(pies[0] - PUESTOS["Vera"][1][0], pies[1] - PUESTOS["Vera"][1][1])
        if d < (NINA_G + ADULTO_G) / 2: mal.append(f"en la {a}, ella y Vera se enciman")
    vx, vy = PUESTOS["Vera"][1]
    if hypot(vx - BAND_C[0], vy - BAND_C[1]) > ALCANCE_VERA: mal.append("Vera no llega al tubo sobre la bandeja")
    # 3. dentro del domo, con la tela curva; la boca del techo, con el grueso de patas y cable
    for nom, (p, z0, z1) in PIEZAS.items():
        s = max(hypot(*q) for q in p) - domo_r(z1)
        if s > .004: mal.append(f"{nom} sale de la tela {s*1000:.0f} mm")
    cable = list(muestras([(*pol(210, POLEA_R, POZO), POLEA_Z + POLEA_R), (*WIN_C, WINCHE_Z + .11)], .01))
    for nom, pts, r in [*[(f"la pata {a}", PATA_PTS[a], PATA_D / 2) for a in PATAS], ("el cable", cable, CABLE_D / 2)]:
        peor = 0
        for x, y, z in pts:
            d = hypot(x - POZO[0], y - POZO[1])
            # en el borde de afuera del tubo (r/cos de la inclinación) y del lado que mira a la tela
            re = d + r * 1.06
            ux, uy = ((x - POZO[0]) / d, (y - POZO[1]) / d) if d > 1e-6 else (0, -1)
            if z + r >= domo_z(POZO[0] + ux * re, POZO[1] + uy * re): peor = max(peor, re)
        if peor > BOCA_TECHO / 2 - BOCA_HOLGURA: mal.append(f"{nom} pasa la tela a {peor*1000:.0f} mm del eje: la boca de {BOCA_TECHO:.2f} queda chica")
    # 4. pasos: el 1,09 donde camina; en el puesto, el grueso del cuerpo
    if PUERTA_W < CIL: mal.append(f"puerta de {PUERTA_W} m: no pasa el cilindro de {CIL}")
    if PUERTA_H < ADULTO_H: mal.append("puerta más baja que el adulto")
    rec = recorridos()
    for nom, (puesto, pts) in PASOS_PIE.items():
        fin = PUESTOS[puesto][1]
        if hypot(pts[-1][0] - fin[0], pts[-1][1] - fin[1]) > .01: mal.append(f"recorrido {nom}: se corta antes del puesto")
        q, resto, ancho = rec[nom]
        if resto > ENTRADA_MAX: mal.append(f"recorrido {nom}: el cilindro de {CIL} deja de caber a {resto:.2f} m del puesto")
        for q in muestras(pts, .02):
            d, con = libre(q, NINA_H)
            if d < NINA_G / 2 - .004: mal.append(f"recorrido {nom}: ella choca con {con}"); break
            if hypot(q[0] - DOOR[0], q[1] - DOOR[1]) > .6 and hypot(*q) + NINA_W / 2 > DOMO_R: mal.append(f"recorrido {nom}: toca la tela"); break
    for nom, (puesto, pts) in [*PASOS_PIE.items(), ("afuera", ("", AFUERA + [HALL]))]:
        d = min(dist_seg(j, a, b) for j in JAMBAS for a, b in zip(pts, pts[1:]))
        if d < CIL / 2 - .004: mal.append(f"recorrido {nom}: el 1,09 toca el borde de la puerta (hay {d:.3f} de {CIL/2:.3f})")
    for de, a, via in TRASLADOS:
        for q in muestras([PUESTOS[de][1], *via, PUESTOS[a][1]], .02):
            d, con = libre(q, NINA_H, ("bandeja",) if a.startswith("tornillo") else ())
            if d < NINA_G / 2 - .004: mal.append(f"traslado {de} → {a}: ella choca con {con} ({(NINA_G/2-d)*1000:.0f} mm)"); break
    llegan = {p for p, _ in PASOS_PIE.values()} | {a for _, a, _ in TRASLADOS}
    for n, (quien, _) in PUESTOS.items():
        if quien == "ella" and n not in llegan: mal.append(f"puesto {n}: nadie comprobó cómo llega")
    # 5. alcance, puesto por puesto
    for que, (x, y, z), puesto in TOQUES:
        px, py = PUESTOS[puesto][1]
        h = hypot(x - px, y - py)
        if not ALCANCE_Z[0] <= z <= ALCANCE_Z[1]: mal.append(f"{que}: a {z:.2f} de alto, fuera de {ALCANCE_Z}")
        if h > ALCANCE_H + 1e-9: mal.append(f"{que}: a {h:.2f} en planta, ella llega a {ALCANCE_H}")
    # 6. cables: punta en cada equipo y sin cruzar pasos en el piso
    equipos = dict(PIEZAS); equipos["rover"] = (ROVER_POLI, 0, ROVER_H)
    for nom, (de, ha, pts, piso) in CABLES.items():
        for eq, q in ((de, pts[0]), (ha, pts[-1])):
            d = dist_plana(q, equipos[eq][0])
            if d > .010: mal.append(f"cable {nom}: punta a {d*1000:.0f} mm de {eq}")
        for pn, paso in [("de afuera", AFUERA), *[(k, v[1]) for k, v in PASOS_PIE.items()]]:
            d = min(dist_seg(q, a, b) for q in muestras(pts[:piso], .05) for a, b in zip(paso, paso[1:]))
            if d < NINA_W / 2: mal.append(f"cable {nom} se mete en el paso {pn} (a {d:.2f})")
    # 7. tubo: partes, paso libre, aletas y collar
    if abs(sum(l for _, l in PARTES) - TUBO_L) > 1e-6: mal.append("las partes del tubo no suman su largo")
    if TRAMO > parte("lugar del cilindro"): mal.append("el tramo no entra en el tubo")
    for pieza, d, hueco, D in paso_libre():
        if d >= D: mal.append(f"{pieza} de {d*1000:.0f} mm no pasa por {hueco} de {D*1000:.0f} mm")
    if ALETA_D <= HOLE_D: mal.append("las aletas no tocan la pared del pozo")
    if COLLAR_H > .05 + 1e-9: mal.append(f"collar de {COLLAR_H*1000:.0f} mm de alto: más de 50")
    e, d = enganche()
    if e < ENGANCHE_MIN - 1e-9: mal.append(f"anti-giro: con la punta a {d:.2f} de hondo la aleta entra {e*1000:.0f} mm en las ranuras; piden {ENGANCHE_MIN*1000:.0f}")
    if GARRA_ABIERTA_D < CORE_D + .002 - 1e-9: mal.append("las garras abiertas invaden el cilindro")
    if GARRA_ABIERTA_D > BARRIL_D - 2 * BARRIL_PARED + 1e-9 or GARRA_CERRADA_D >= CORE_D: mal.append("las garras no abren dentro del barril o no muerden")
    if (CAMARA_D - BARRIL_D) / 2 < VIRUTA_MAX - 1e-9 or (TUBO_D - 2 * FUNDA_PARED - BARRIL_D) / 2 < VIRUTA_MAX: mal.append("la viruta no pasa por la espiral o por las ventanas")
    if not parte("corona y garras") + parte("lugar del cilindro") + TAPA_E < PUERTA_S < TUBO_L - parte("motor") - TAPA_E: mal.append("la puertita no está en la cámara")
    if TUBO_L - PROF <= COLLAR_Z + COLLAR_H: mal.append("a fondo, el tubo se hunde bajo el collar y pierde la guía")
    if c["l_camara"] < c["l_viruta"] * MARGEN_VIRUTA: mal.append(f"viruta de un tramo {c['l_viruta']:.2f} L: la cámara tiene {c['l_camara']:.2f} L netos, poco margen")
    # 8. tubo colgado y meciéndose contra patas, piezas y personas
    alto = PUNTA_BANDEJA + TUBO_L + GIRATORIO
    if alto > POLEA_Z - POLEA_R: mal.append(f"el tubo sobre la bandeja llega a {alto:.2f} y la polea está a {POLEA_Z-POLEA_R:.2f}")
    falta = parte("corona y garras") + TRAMO
    if PUNTA_BANDEJA - BANDEJA_Z < falta: mal.append(f"sobre la bandeja hay {PUNTA_BANDEJA-BANDEJA_Z:.2f}: la corona y el cilindro piden {falta:.2f} para salir")
    if PUNTA_VIRUTA < VIRUTA_Z + .10: mal.append("la punta no libra el montón de viruta")
    ella = lambda n: (n, NINA_G, NINA_H)
    escenas = [("sobre el pozo a fondo", (-PROF, 0, 0), 0, [ella("freno"), ("Vera", ADULTO_G, ADULTO_H)]),
               ("recién sacado", (.12, 0, 0), MECE_SUBIR, [ella("freno"), ("Vera", ADULTO_G, ADULTO_H)]),
               ("sobre la bandeja", (PUNTA_BANDEJA, BANDEJA_A, BANDEJA_DIST), MECE_QUIETO, [ella("corona"), *[ella(f"ranura {i+1}") for i in range(N_TRAMOS)], ("Vera", ADULTO_G, ADULTO_H)]),
               ("sobre la viruta", (PUNTA_VIRUTA, VIRUTA_A, VIRUTA_DIST), MECE_QUIETO, [ella("viruta")])]
    for nom, (punta, hacia, dist), mece, gente in escenas:
        for giro_ in range(0, 360, 45):
            eje = list(eje_tubo(punta, hacia, dist, mece, giro_))
            for a, pp in PATA_PTS.items():
                if min(sqrt(sum((q[i] - m[i]) ** 2 for i in range(3))) for q in eje for m in pp) < (TUBO_D + PATA_D) / 2: mal.append(f"tubo {nom}: toca la pata {a}")
            for pn in ("cabrestante", "bandeja", "montón de viruta", "caja del hielo"):
                if min(dist_pieza(q, PIEZAS[pn]) for q in eje) < TUBO_D / 2 - .004: mal.append(f"tubo {nom}: toca {pn}")
            for puesto, g, h in gente:
                px, py = PUESTOS[puesto][1]
                d = min((hypot(q[0] - px, q[1] - py) for q in eje if 0 < q[2] < h), default=9)
                if d < (g + TUBO_D) / 2: mal.append(f"tubo {nom} mecido: le pega a {'Vera' if puesto == 'Vera' else 'ella en ' + puesto}")
    # 9. pozo y patas
    for a in PATAS:
        d = hypot(pata_en(a, 0)[0] - POZO[0], pata_en(a, 0)[1] - POZO[1])
        if d < COLLAR_D / 2 + .08: mal.append(f"pata {a} a {d:.2f} del pozo: pisa el collar")
    # 10. bandeja, caja y tanque
    if N_TRAMOS * TRAMO + .04 > BANDEJA_L: mal.append(f"los {N_TRAMOS} tramos no caben en la bandeja de {BANDEJA_L}")
    if CORE_D + .02 > BANDEJA_W: mal.append("la canaleta es angosta")
    if abs(N_TRAMOS * TRAMO - PROF) > 1e-6: mal.append("los tramos no suman la profundidad")
    if N_TRAMOS * TUBITO_PASO + 2 * AISLANTE > HCAJA_W + 1e-9 or TUBITO_L + 2 * AISLANTE > HCAJA_F + 1e-9 or TUBITO_D + 2 * AISLANTE > HCAJA_Z[1] - HCAJA_Z[0] + 1e-9: mal.append("los 4 tubos con su aislante no entran en la caja")
    if TRAMO > TUBITO_L: mal.append("el cilindro no entra en el tubo de la caja")
    if not (2 * CORE_D <= min(TANQUE_INT[:2]) and TRAMO <= TANQUE_INT[2]): mal.append("los 4 cilindros no entran parados en el tanque")
    if not .3 <= c["nivel"] <= .8: mal.append(f"nivel del tanque {c['nivel']*100:.0f} %: no se ve subir o rebalsa")
    # 11. física
    if c["peso_tubo"] > PESO_ELEGIDO: mal.append(f"el tubo vacío pesa {c['peso_tubo']:.1f} N, más que el peso elegido de {PESO_ELEGIDO}")
    tope = FUERZA_NINA * MARGEN_FUERZA
    if c["f_manivela"] > tope or c["f_manivela_corte"] > tope: mal.append(f"manivela: {c['f_manivela']:.0f} N para subir y {c['f_manivela_corte']:.0f} N para cortar; el tope con margen es {tope:.0f}")
    if max(c["f_bandeja"], c["f_viruta"]) > 50: mal.append("sostener el tubo corrido cuesta más de 50 N")
    return list(dict.fromkeys(mal)), c

# ---------- dibujo ----------
T, G, TIERRA, BORDE, AZUL, NAR, GRIS, FONDO, MAD, ROSA, VER = "#1f2a44", "#566072", "#ecd2bc", "#a9714b", "#2d7fb8", "#c85a38", "#8b8f9e", "#f5f1e6", "#e2a26f", "#c01870", "#2e7d4f"
HIELO, HIELO2, POLVO, ROJO, TRAJE_E, TRAJE_V, DOMO, METAL = "#e4f0f6", "#cfe4ef", "#b98a72", "#c62828", "#e8743b", "#6f8fb5", "#f09a3e", "#b9c0cc"
def f2(v): return f"{v:.2f}".replace(".", ",")
def f1(v): return f"{v:.1f}".replace(".", ",")
def hoja(w, h, cuerpo): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="Segoe UI, Arial, sans-serif"><rect width="{w}" height="{h}" fill="{FONDO}"/>{cuerpo}</svg>\n'
NIVEL_PINTADO = []
ROTULOS, GUIAS, TRAZOS = [], [], []     # cajas de texto, líneas de rótulo y líneas que ningún rótulo puede pisar
def txt(x, y, s, t=20, color=T, peso=400, ancla="start", halo="", grupo=None):
    w = len(s) * t * (.57 if peso >= 700 else .52)
    x0 = x - (w if ancla == "end" else w / 2 if ancla == "middle" else 0)
    ROTULOS.append((grupo or len(ROTULOS) + 1000, s, (x0, y - t * .76, x0 + w, y + t * .22)))
    h = f' stroke="{halo}" stroke-width="6" paint-order="stroke" stroke-linejoin="round"' if halo else ""
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{t}" fill="{color}" font-weight="{peso}" text-anchor="{ancla}"{h}>{s}</text>'
def rect(x, y, w, h, f, s=T, sw=2, r=4, mas=""): return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{f}" stroke="{s}" stroke-width="{sw}" {mas}/>'
def disco(x, y, r, f, s=T, sw=2, d="", mas=""): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{f}" stroke="{s}" stroke-width="{sw}" stroke-dasharray="{d}" {mas}/>'
def poli(p, f, s=T, sw=2, mas=""): return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="{f}" stroke="{s}" stroke-width="{sw}" stroke-linejoin="round" {mas}/>'
def linea(p, s=T, sw=2, d="", mas=""): return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="none" stroke="{s}" stroke-width="{sw}" stroke-dasharray="{d}" stroke-linecap="round" stroke-linejoin="round" {mas}/>'
def flecha(p, s=T, sw=5, d="", cab=None):
    cab = cab or sw * 3
    (x0, y0), (x1, y1) = p[-2], p[-1]; L = hypot(x1 - x0, y1 - y0) or 1; u, v = (x1 - x0) / L, (y1 - y0) / L
    base = (x1 - u * cab, y1 - v * cab)
    return linea([*p[:-1], base], s, sw, d) + poli([(x1, y1), (base[0] - v * cab * .6, base[1] + u * cab * .6), (base[0] + v * cab * .6, base[1] - u * cab * .6)], s, s, 1)
def arco(cx, cy, rx, ry, a0, a1, n=24): return [(cx + rx * cos(radians(a0 + (a1 - a0) * i / n)), cy + ry * sin(radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def guia(px, py, tx, ty, nombre, medida="", ancla="start", t=24):
    """punto señalado, línea y nombre; la línea llega al borde del texto, nunca lo cruza"""
    w = max(len(nombre) * t * .54, len(medida) * (t - 5) * .50)
    x0 = tx if ancla == "start" else tx - w
    ex = x0 - 8 if px < x0 else x0 + w + 8 if px > x0 + w else px
    ey = ty - 7 if ex != px else (ty - t if py < ty else ty + (t if medida else 8))
    g = f"g{len(GUIAS)}"; GUIAS.append((g, nombre, (px, py), (ex, ey)))
    o = linea([(px, py), (ex, ey)], T, 1.6) + disco(px, py, 4, T, "#fffef8", 1.5) + txt(tx, ty, nombre, t, T, 700, ancla, FONDO, g)
    if medida: o += txt(tx, ty + t, medida, t - 5, G, 400, ancla, FONDO, g)
    return o
def cota(a, b, s, lado=1, t=20):
    (x0, y0), (x1, y1) = a, b; L = hypot(x1 - x0, y1 - y0); u, v = (x1 - x0) / L, (y1 - y0) / L
    o = linea([a, b], T, 1.8) + "".join(linea([(x - v * 9, y + u * 9), (x + v * 9, y - u * 9)], T, 1.8) for x, y in (a, b))
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    if abs(u) >= abs(v): return o + txt(mx, my - 9 if lado > 0 else my + 25, s, t, T, 700, "middle", FONDO)
    return o + txt(mx + 10 * lado, my + 6, s, t, T, 700, "start" if lado > 0 else "end", FONDO)

def cruzan(a, b, c, d):
    def lado(p, q, x): return (q[0] - p[0]) * (x[1] - p[1]) - (q[1] - p[1]) * (x[0] - p[0])
    return lado(a, b, c) * lado(a, b, d) < 0 and lado(c, d, a) * lado(c, d, b) < 0
def pisa(a, b, caja):
    x0, y0, x1, y1 = caja
    if any(x0 < q[0] < x1 and y0 < q[1] < y1 for q in (a, b)): return True
    e = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    return any(cruzan(a, b, e[i - 1], e[i]) for i in range(4))
def revisar_rotulos(hoja_, ancho):
    mal = []
    for i, (ga, a, (ax0, ay0, ax1, ay1)) in enumerate(ROTULOS):
        if ax0 < 0 or ax1 > ancho: mal.append(f"{hoja_}: «{a}» se sale de la hoja")
        for gb, b, (bx0, by0, bx1, by1) in ROTULOS[i + 1:]:
            if ga != gb and min(ax1, bx1) - max(ax0, bx0) > 0 and min(ay1, by1) - max(ay0, by0) > 0: mal.append(f"{hoja_}: «{a}» pisa a «{b}»")
        for nom, p, q in TRAZOS:
            if pisa(p, q, (ax0, ay0, ax1, ay1)): mal.append(f"{hoja_}: «{a}» pisa {nom}")
    for i, (g, n, p, q) in enumerate(GUIAS):
        for gb, b, caja in ROTULOS:
            if gb != g and pisa(p, q, caja): mal.append(f"{hoja_}: la guía de «{n}» atraviesa «{b}»")
        for _, m, c, d in GUIAS[i + 1:]:
            if cruzan(p, q, c, d): mal.append(f"{hoja_}: se cruzan las guías de «{n}» y «{m}»")
    ROTULOS.clear(); GUIAS.clear(); TRAZOS.clear()
    return list(dict.fromkeys(mal))
def trazo(nombre, pts): TRAZOS.extend((nombre, a, b) for a, b in zip(pts, pts[1:]))

def dib_planta():
    o = txt(56, 66, "El campamento del hielo, visto desde arriba", 40, T, 700) + txt(56, 104, "Casquete norte de Marte. A escala, en metros. Izquierda: todo el campamento. Derecha: el domo por dentro. Propuesta, sin aprobar.", 22, G)
    # ----- todo el campamento -----
    k = 66; cx, cy = 470, 640
    def P(q): return (cx + q[0] * k, cy - q[1] * k)
    o += rect(56, 140, 830, 1500, HIELO, GRIS, 2, 14)
    pared = [(70, 250), (180, 205), (330, 235), (480, 195), (640, 228), (872, 198), (872, 318), (640, 330), (480, 305), (330, 336), (180, 312), (70, 340)]
    o += poli(pared, "#d8b9a5", BORDE, 2)
    for i, c in enumerate(("#f3f8fb", BORDE, "#eef5f9", "#b07a5c")): o += linea([(x, y + 22 + i * 22) for x, y in pared[:6]], c, 7 if i % 2 == 0 else 5)
    o += txt(470, 178, "A lo lejos: pared baja con capas de hielo y polvo (no está a escala)", 21, T, 700, "middle", HIELO)
    for x, y, r in ((160, 560, 26), (720, 520, 18), (760, 900, 30), (150, 1020, 20), (640, 1180, 14), (240, 420, 12), (700, 400, 22)):
        o += f'<ellipse cx="{x}" cy="{y}" rx="{r*1.8}" ry="{r*.7}" fill="#e9dbd2" opacity="0.8"/>'
    o += disco(*P((0, 0)), DOMO_R * k, DOMO, T, 3, "", 'fill-opacity="0.55"')
    o += disco(*P(POZO), 6, T)
    o += linea([P(pol(PUERTA_A - 14, DOMO_R)), P(pol(PUERTA_A + 14, DOMO_R))], "#fffef8", 9)
    r = [P(q) for q in ROVER_POLI]
    o += "".join(rect(*P((ROVER_C[0] - 2.1 + i * .84, ROVER_C[1] + s)), .42 * k, .34 * k, "#565d6c", T, 2, 6) for i in range(6) for s in (ROVER_W / 2 + .30, -ROVER_W / 2 + .04))
    o += poli(r, "#fbfbf8", T, 3) + rect(*P((ROVER_C[0] + 1.3, ROVER_C[1] + .9)), .8 * k, 1.8 * k, "#9fc4df", T, 2, 14)
    pts = [P(q) for q in CABLES["rover → caja"][2]]
    o += linea(pts, NAR, 4)
    for q in list(muestras(CABLES["rover → caja"][2], 2.2))[::2][1:-1]:
        x, y = P(q); o += linea([(x, y), (x, y - 30)], T, 2.5) + poli([(x, y - 30), (x + 22, y - 23), (x, y - 16)], ROSA, T, 1.5)
    o += linea([P(q) for q in AFUERA], ROSA, 4, "2 12")
    for y in (-4.2, -6.6, -9.0): o += disco(*P((0, y)), CIL / 2 * k, "none", ROSA, 2, "8 6")
    o += cota(P((1.5, -DOMO_R)), P((1.5, -DOMO_R - DIST_ROVER)), f"{f1(DIST_ROVER)} m [D]", 1, 24)
    o += guia(*P((1.9, 1.4)), 690, 455, "Domo", f"Ø {f1(2*DOMO_R)} · alto {f1(DOMO_H)}")
    o += guia(*P((1.0, ROVER_C[1] + .9)), 640, 1350, "Rover presurizado", f"{f1(ROVER_L)} × {f1(ROVER_W)} [S] × {f1(ROVER_H)}")
    o += guia(*P((-3.3, -5.0)), 96, 850, "Cable", "con banderines")
    o += guia(*P((0, -5.4)), 290, 1150, "Camino", f"paso de {f2(CIL)}")
    # sol y norte
    sx, sy = 700, 830
    o += "".join(linea([(sx + 34 * cos(a * pi / 4), sy + 34 * sin(a * pi / 4)), (sx + 50 * cos(a * pi / 4), sy + 50 * sin(a * pi / 4))], "#e39b00", 5) for a in range(8))
    o += disco(sx, sy, 27, "#ffc933", "#e39b00", 3) + flecha(arco(sx, sy, 72, 44, 200, -20), "#e39b00", 3, "8 7", 16)
    o += txt(sx, sy + 92, "Sol bajo: da la vuelta", 19, T, 700, "middle", HIELO) + txt(sx, sy + 116, "y en verano no se pone", 19, T, 700, "middle", HIELO)
    o += flecha([(815, 640), (815, 545)], T, 7) + txt(815, 675, "N", 32, T, 700, "middle")
    o += linea([(96, 1590), (96 + 2 * k, 1590)], T, 6) + txt(96 + k, 1575, "2 m", 22, T, 700, "middle")
    # ----- el domo por dentro -----
    K = 248; X, Y = 1820, 860
    def Q(q): return (X + q[0] * K, Y - q[1] * K)
    o += rect(912, 140, 1820, 1500, "#fbf9f2", GRIS, 2, 14)
    o += disco(X, Y, DOMO_R * K, "#fdebd5", DOMO, 14) + disco(X, Y, DOMO_R * K + 8, "none", T, 2)
    for rr_ in (DOMO_R * K - 7, DOMO_R * K + 9): trazo("el aro del domo", [(X + rr_ * cos(radians(a)), Y + rr_ * sin(radians(a))) for a in range(0, 361, 3)])
    for a in range(15, 360, 45):
        p = Q(pol(a, DOMO_R + .10)); o += linea([Q(pol(a, DOMO_R)), p], T, 3) + disco(*p, 7, METAL)
    o += linea([Q(pol(PUERTA_A - degrees(asin(PUERTA_W / 2 / DOMO_R)) + 2 * i * degrees(asin(PUERTA_W / 2 / DOMO_R)) / 16, DOMO_R)) for i in range(17)], "#fbf9f2", 18)
    for s in (-1, 1): o += disco(*Q((s * PUERTA_W / 2, -sqrt(DOMO_R ** 2 - (PUERTA_W / 2) ** 2))), 11, T)
    for nom, (puesto, pts) in PASOS_PIE.items(): o += linea([Q(q) for q in pts], ROSA, 4, "2 12")
    for q in [(0, -DOMO_R), *[v[0] for v in recorridos().values()]]: o += disco(*Q(q), CIL / 2 * K, "none", ROSA, 2, "9 7")
    for nom, (de, ha, pts, piso) in CABLES.items():
        if de == "rover": o += linea([Q((-2.1, 1.6)), Q(pts[-1])], NAR, 5)
        else: o += linea([Q(q) for q in pts[:piso]], NAR, 5) + linea([Q(q) for q in pts[piso - 1:]], NAR, 4, "10 8")
    pl = lambda n, f, sw=3: poli([Q(q) for q in PIEZAS[n][0]], f, T, sw)
    o += pl("montón de viruta", "#f4fbff") + "".join(disco(*Q((VIR_C[0] + dx, VIR_C[1] + dy)), 5, "#cfe4ef", GRIS, 1) for dx, dy in ((-.1, .05), (.08, .1), (.05, -.09), (-.04, -.02), (.13, -.02), (-.12, -.09), (0, .14)))
    o += pl("bandeja", MAD)
    for i in range(N_TRAMOS):
        o += poli([Q(q) for q in rect_a((ranura(i), BAND_C[1]), 0, TRAMO - .012, CORE_D)], HIELO if i < 2 else "none", T, 2, "" if i < 2 else 'stroke-dasharray="6 4"')
    o += pl("caja del hielo", "#f2e3bd") + "".join(poli([Q(q) for q in rect_a((boca_tubito(i)[0], HCAJA_C[1]), 90, TUBITO_L, TUBITO_D)], METAL, T, 2) for i in range(4))
    o += pl("caja de enchufes", "#efe2c4")
    for a in PATAS: o += linea([Q(pata_en(a, 0)[:2]), Q(POZO)], METAL, 9) + linea([Q(pata_en(a, 0)[:2]), Q(POZO)], T, 1.5) + disco(*Q(pata_en(a, 0)[:2]), .07 * K, "#6d7482")
    o += disco(*Q(POZO), COLLAR_D / 2 * K, METAL, T, 3) + "".join(disco(*Q(pol(a, TORNILLOS_R, POZO)), 6, T) for a in (45, 135, 225, 315))
    o += disco(*Q(POZO), HOLE_D / 2 * K, "#24506e", T, 2)
    o += "".join(linea([Q(pol(a, COLLAR_PASO / 2, POZO)), Q(pol(a, COLLAR_D / 2, POZO))], T, 4) for a in (0, 180))
    o += disco(*Q(pol(180, COLLAR_D / 2, POZO)), 8, "#fffef8", T, 3) + disco(*Q(pol(0, COLLAR_D / 2, POZO)), 9, NAR, T, 3)
    o += pl("cabrestante", NAR)
    o += disco(*Q(POZO), BOCA_TECHO / 2 * K, "none", "#c85a38", 4, "12 8")
    for nom, (quien, p) in PUESTOS.items():
        if nom not in ("freno", "Vera"): o += disco(*Q(p), 17, "none", TRAJE_E, 3.5, "6 4")
    for nom in ("freno", "Vera"):
        quien, p = PUESTOS[nom]; a = degrees(__import__("math").atan2(POZO[1] - p[1], POZO[0] - p[0]))
        ella = quien == "ella"; w = NINA_W if ella else ADULTO_W
        u, v = cos(radians(a)), sin(radians(a)); x, y = Q(p)
        o += f'<g transform="rotate({-a:.1f} {x:.1f} {y:.1f})"><ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{w*.33*K:.1f}" ry="{w/2*K:.1f}" fill="{TRAJE_E if ella else TRAJE_V}" stroke="{T}" stroke-width="3"/></g>'
        o += disco(x, y, (.11 if ella else .13) * K, "#fffef8", T, 3) + disco(x + u * 8, y - v * 8, (.07 if ella else .08) * K, "#7a4a2a" if ella else "#3a2a20", T, 1.5)
    o += cota((950, 1605), (950 + K, 1605), "1 m", 1, 22)
    o += cota((X - DOMO_R * K, 196), (X + DOMO_R * K, 196), f"Ø {f1(2*DOMO_R)} m [D]", 1, 24)
    def g(px, tx, ty, n, m=""): return guia(*Q(px), tx, ty, n, m)
    # izquierda, de arriba abajo
    o += g((CAJA_C[0] - .1, CAJA_C[1] + .05), 940, 420, "Caja de enchufes", "del rover")
    o += g((VIR_C[0] - .14, VIR_C[1] + .06), 940, 560, "Montón de viruta")
    o += g((PUESTOS["freno"][1][0] - .08, PUESTOS["freno"][1][1]), 940, 740, "Ella, al freno", "1,30 con traje")
    o += g((WIN_C[0] - .04, WIN_C[1] - .04), 940, 900, "Cabrestante", "freno, manivela, aguja")
    o += g((-.54 * .72, -DOMO_R + .54 * .7), 940, 1330, "Paso", f"cilindro de {f2(CIL)}")
    # derecha, de arriba abajo
    o += g(pol(60, BOCA_TECHO / 2, POZO), 2460, 320, "Boca del techo", f"Ø {f2(BOCA_TECHO)}")
    o += g((POZO[0] + .07, POZO[1] + .12), 2460, 450, "Pozo y collar", f"{HOLE_D*1000:.0f} mm; 4 tornillos")
    o += g((HCAJA_C[0] + .15, HCAJA_C[1] + .1), 2460, 600, "Caja del hielo", "4 tubos numerados")
    o += g((BAND_C[0] + .45, BAND_C[1]), 2460, 900, "Bandeja", f"{f2(BANDEJA_L)} m · 4 tramos")
    o += g(PUESTOS["Vera"][1], 2460, 1040, "Vera", "1,70 con traje")
    o += g((PUESTOS["ranura 1"][1][0] - .06, PUESTOS["ranura 1"][1][1]), 940, 1090, "Sus pies", "un sitio por tarea")
    o += g(pata_en(330, .05)[:2], 2460, 760, "Trípode, 3 patas", f"polea a {f2(POLEA_Z)}")
    o += g(pol(325, DOMO_R), 2460, 1330, "Tela naranja", "sin presión: sombra")
    o += g((.45, -DOMO_R + .06), 2250, 1550, "Puerta", f"{f2(PUERTA_W)} × {f2(PUERTA_H)}")
    return hoja(2760, 1670, o)

# capas del hielo: (desde, hasta en metros de hondo, color)
CAPAS = [(0, .03, "#cfa894"), (.03, .13, "#e9f3f8"), (.13, .15, "#b98a72"), (.15, .27, "#d6e8f2"), (.27, .34, "#f2f8fb"), (.34, .37, "#c49a84"),
         (.37, .49, "#dcecf4"), (.49, .58, "#c6dfec"), (.58, .60, "#b98a72"), (.60, .72, "#eef6fa"), (.72, .80, "#cfe4ef"), (.80, .83, "#c49a84"),
         (.83, .95, "#e4f0f6"), (.95, 1.04, "#c6dfec"), (1.04, 1.06, "#b98a72"), (1.06, 1.30, "#dcecf4"), (1.30, 1.34, "#c49a84"), (1.34, 1.60, "#e9f3f8")]

def persona_frente(x, y, alto, color, manos=(), t=1.0):
    """persona con traje vista de frente; y = suelo, alto en píxeles, manos = puntos que tocan"""
    h = alto; w = h * .30
    o = ""
    for s in (-1, 1): o += linea([(x + s * w * .22, y - h * .40), (x + s * w * .30, y - h * .03)], color, w * .30) + rect(x + s * w * .30 - w * .2, y - h * .065, w * .4, h * .065, "#4a5266", T, 2.5 * t, 6)
    o += rect(x - w * .48, y - h * .70, w * .96, h * .34, color, T, 3 * t, w * .3)
    o += rect(x - w * .22, y - h * .63, w * .44, h * .11, "#fffef8", T, 2 * t, 5) + rect(x - w * .48, y - h * .43, w * .96, h * .035, "#fffef8", T, 2 * t, 2)
    hombros = [(x - w * .40, y - h * .64), (x + w * .40, y - h * .64)]
    manos = list(manos) or [(x - w * .75, y - h * .37), (x + w * .75, y - h * .37)]
    for i, m in enumerate(manos[:2]):
        s = hombros[0] if (m[0] < x if len(manos) < 2 else i == 0) else hombros[1]
        codo = ((s[0] + m[0]) / 2, (s[1] + m[1]) / 2 + h * .07)
        o += linea([s, codo, m], T, w * .25 + 5 * t) + linea([s, codo, m], color, w * .25) + disco(*m, w * .14, "#fffef8", T, 2.5 * t)
    r = h * .128
    o += disco(x, y - h + r, r, "#fffef8", T, 3 * t) + disco(x, y - h + r * 1.05, r * .72, "#bfe0f2", T, 2 * t)
    o += disco(x, y - h + r * 1.2, r * .42, "#c98e68", T, 1.5 * t) + "".join(disco(x + s * r * .16, y - h + r * 1.14, r * .05, T, T, 1) for s in (-1, 1))
    o += linea(arco(x, y - h + r * 1.05, r * .42, r * .42, 195, 345), "#5a3a22", r * .2)
    return o

def cara(x, cy, r, mirando=0):
    """cabeza sin casco: la misma cara y el mismo pelo"""
    o = disco(x, cy, r * .82, "#5a3a22", T, 3) + disco(x + mirando * r * .12, cy + r * .14, r * .64, "#c98e68", T, 2)
    o += "".join(disco(x + mirando * r * .16 + k * r * .22, cy + r * .08, r * .07, T, T, 1) for k in (-1, 1))
    return o + linea(arco(x + mirando * r * .14, cy + r * .28, r * .24, r * .18, 25, 155), T, r * .07)

def persona_casa(x, y, alto, manos):
    """en casa: ropa común, sin casco ni traje; la remera, del mismo naranja"""
    h = alto; w = h * .26; r = h * .128
    o = ""
    for k in (-1, 1): o += linea([(x + k * w * .2, y - h * .38), (x + k * w * .26, y - h * .03)], "#4a5266", w * .28) + rect(x + k * w * .26 - w * .2, y - h * .05, w * .4, h * .05, "#7a4a2a", T, 3, 7)
    for i, m in enumerate(manos):
        hombro = (x + (-1 if i == 0 else 1) * w * .36, y - h * .64)
        codo = ((hombro[0] + m[0]) / 2, (hombro[1] + m[1]) / 2 + h * .06)
        o += linea([hombro, codo, m], T, w * .2 + 6) + linea([hombro, codo, m], TRAJE_E, w * .2) + disco(*m, w * .13, "#c98e68", T, 3)
    o += rect(x - w * .44, y - h * .70, w * .88, h * .34, TRAJE_E, T, 3.5, w * .22)
    return o + cara(x, y - h + r * 1.1, r)

def persona_perfil(x, y, alto, color, mano_lejos, mano_cerca):
    """con traje, de costado, mirando a la derecha: los dos brazos salen de un hombro y no se cruzan sobre el pecho"""
    h = alto; w = h * .30; r = h * .128
    def brazo(hombro, m):
        codo = ((hombro[0] + m[0]) / 2, (hombro[1] + m[1]) / 2 + h * .05)
        return linea([hombro, codo, m], T, w * .22 + 6) + linea([hombro, codo, m], color, w * .22) + disco(*m, w * .14, "#fffef8", T, 3)
    o = brazo((x + w * .12, y - h * .66), mano_lejos)
    for k in (-1, 1): o += linea([(x + k * w * .1, y - h * .40), (x + k * w * .16, y - h * .03)], color, w * .28) + rect(x + k * w * .16 - w * .14, y - h * .065, w * .44, h * .065, "#4a5266", T, 3, 6)
    o += rect(x - w * .44, y - h * .68, w * .2, h * .24, "#b9c0cc", T, 3, 8) + rect(x - w * .28, y - h * .70, w * .56, h * .34, color, T, 3.6, w * .24)
    o += disco(x, y - h + r, r, "#fffef8", T, 3.6) + disco(x + r * .22, y - h + r * 1.05, r * .68, "#bfe0f2", T, 2.4)
    o += disco(x + r * .3, y - h + r * 1.18, r * .4, "#c98e68", T, 1.8) + disco(x + r * .48, y - h + r * 1.12, r * .05, T, T, 1) + linea(arco(x + r * .24, y - h + r * 1.04, r * .42, r * .42, 200, 330), "#5a3a22", r * .18)
    return o + brazo((x + w * .02, y - h * .60), mano_cerca)

def dib_corte(c):
    o = txt(56, 66, "Corte del domo y del hielo, por el pozo", 40, T, 700) + txt(56, 104, "Tercer tramo: la punta del tubo va en 0,65 m de hondo. A escala, en metros. Corte a 20° al sur del este. Propuesta, sin aprobar.", 22, G)
    K = 360; X0, Y0 = 1000, 1190
    def X(u): return X0 + u * K
    def Y(z): return Y0 - z * K
    ang = radians(-20); ca, sa = cos(ang), sin(ang)
    def U(q): return (q[0] - POZO[0]) * ca + (q[1] - POZO[1]) * sa
    uc = U((0, 0)); n = POZO[0] * sa - POZO[1] * ca; rr = sqrt(DOMO_R ** 2 - n ** 2)
    def zt(u): return sqrt(max(0, rr ** 2 - (u - uc) ** 2)) * DOMO_H / DOMO_R
    us = [uc - rr * cos(radians(i * 3)) for i in range(61)]
    B = BOCA_TECHO / 2
    o += rect(56, 140, 1890, Y0 - 140, "#e9e4f0", "none", 0, 0)
    o += disco(130, 480, 36, "#ffd766", "#e39b00", 4) + txt(130, 556, "sol bajo", 20, G, 700, "middle")
    o += poli([(X(u), Y(zt(u))) for u in us], "#fce3c2", "none", 0)
    o += poli([(X(-B), Y(zt(-B))), (X(B), Y(zt(B))), (X(B), Y(zt(B) - .12)), (X(-B), Y(zt(-B) - .12))], "#e9e4f0", "none", 0)
    for tramo_ in ([u for u in us if u < -B] + [-B], [B] + [u for u in us if u > B]):
        pts = [(X(u), Y(zt(u))) for u in tramo_]; o += linea(pts, DOMO, 13); trazo("el aro del domo", pts)
    # hielo
    x0, x1 = 56, 1946
    for a, b, col in CAPAS:
        if a >= 1.45: break
        o += rect(x0, Y(-a), x1 - x0, (min(b, 1.45) - a) * K, col, "none", 0, 0)
    o += linea([(x0, Y0), (x1, Y0)], T, 3)
    for a in range(0, 59): o += disco(x0 + 16 + a * 32, Y0 - 4 + (a * 7) % 5, 4, "#fffef8", "#9fbfd2", 1)
    punta = -.65
    o += rect(X(-HOLE_D / 2), Y0, HOLE_D * K, -punta * K, "#24506e", T, 2, 0)
    # detrás: viruta, caja, Vera
    uv = U(VIR_C); o += poli([(X(uv - VIRUTA_R), Y0), (X(uv), Y(VIRUTA_Z)), (X(uv + VIRUTA_R), Y0)], "#f4fbff", T, 2.5)
    ub = U(HCAJA_C); w = HCAJA_W * ca
    o += "".join(linea([(X(ub + d), Y0), (X(ub + d), Y(HCAJA_Z[0]))], T, 7) for d in (-.16, .16))
    o += rect(X(ub - w / 2), Y(HCAJA_Z[1]), w * K, (HCAJA_Z[1] - HCAJA_Z[0]) * K, "#f2e3bd", T, 3, 8)
    for i in range(4): o += disco(X(ub - .15 + i * .10), Y(sum(HCAJA_Z) / 2), TUBITO_D / 2 * K, METAL, T, 2)
    uve = U(PUESTOS["Vera"][1])
    o += persona_frente(X(uve), Y0, ADULTO_H * K, TRAJE_V)
    # trípode
    for a in PATAS:
        uf = U(pata_en(a, 0))
        trazo("el trípode", [(X(uf), Y0), (X(0), Y(APICE))])
        o += linea([(X(uf), Y0), (X(0), Y(APICE))], T, PATA_D * K + 4) + linea([(X(uf), Y0), (X(0), Y(APICE))], METAL, PATA_D * K) + rect(X(uf) - 26, Y0 - 12, 52, 14, "#6d7482", T, 2, 3)
    # faldón de la boca
    for s in (-1, 1): o += linea([(X(s * (B + .09)), Y(zt(s * (B + .09)))), (X(s * B), Y(zt(s * B) + .09))], "#c85a38", 9)
    o += disco(X(-POLEA_R), Y(POLEA_Z), POLEA_R * K, METAL, T, 4) + disco(X(-POLEA_R), Y(POLEA_Z), 8, T)
    uw = U(WIN_C)
    o += linea([(X(0), Y(punta + TUBO_L + GIRATORIO)), (X(0), Y(POLEA_Z))], T, 4)
    o += linea([(X(-POLEA_R), Y(POLEA_Z + POLEA_R)), (X(uw), Y(WINCHE_Z + .11))], T, 4)
    # collar, tornillos y tubo
    for s in (-1, 1):
        o += rect(X(s * (COLLAR_PASO / 2) if s > 0 else -COLLAR_D / 2), Y(COLLAR_Z + COLLAR_H), (COLLAR_D - COLLAR_PASO) / 2 * K, COLLAR_H * K, METAL, T, 2.5, 3)
        o += rect(X(s * TORNILLOS_R * .95) - 7, Y(COLLAR_Z), 14, COLLAR_Z * K, "#6d7482", T, 2, 1)
        xs = X(s * TORNILLOS_R * .71)
        o += linea([(xs, Y(-.08)), (xs, Y(.11))], T, 6) + linea([(xs - 10, Y(.11)), (xs + 10, Y(.11))], T, 8)
    o += rect(X(-TUBO_D / 2), Y(punta + TUBO_L), TUBO_D * K, (TUBO_L - ALETA_DESDE) * K, "#d9dde6", T, 2.5, 2)
    z = punta
    for nom, l in PARTES:
        col = {"corona y garras": "#8b8f9e", "lugar del cilindro": "#e9f3f8", "cámara de viruta": "#d9dde6", "motor": NAR}[nom]
        d = HOLE_D if nom == "corona y garras" else TUBO_D
        o += rect(X(-d / 2), Y(z + l), d * K, l * K, col, T, 2.5, 2); z += l
    for s in (-1, 1):
        o += linea([(X(s * HOLE_D / 2), Y(punta + ALETA_DESDE)), (X(s * HOLE_D / 2), Y(0))], AZUL, 4)
        o += linea([(X(s * ALETA_D / 2), Y(0)), (X(s * ALETA_D / 2), Y(punta + ALETA_HASTA))], AZUL, 4)
    o += rect(X(-.012), Y(punta + TUBO_L + GIRATORIO), .024 * K, GIRATORIO * K, T, T, 1, 3)
    # cabrestante y ella
    o += rect(X(uw - .12), Y(WINCHE_Z + .11), .24 * K, .22 * K, NAR, T, 3.5, 8) + disco(X(uw), Y(WINCHE_Z), TAMBOR_R * K, METAL, T, 3)
    mm = manivela_en(200); manija = (X(U(mm)), Y(mm[2]))
    o += linea([(X(uw), Y(WINCHE_Z)), manija], T, 9) + disco(*manija, 11, "#fffef8", T, 3)
    pf = [t for t in TOQUES if t[0] == "palanca del freno"][0][1]
    palanca = (X(U(pf)), Y(pf[2])); o += linea([(X(uw), Y(WINCHE_Z + .05)), palanca], T, 11) + disco(*palanca, 15, "#d8452e", T, 3)
    o += manometro(X(uw + .10), Y(1.20), 40, -55)
    ue = U(PUESTOS["freno"][1])
    o += persona_frente(X(ue), Y0, NINA_H * K, TRAJE_E, [manija, palanca])
    # bandeja (delante del pozo)
    pa, pb = (ranura(0) - .135, BAND_C[1]), (ranura(3) + .135, BAND_C[1])
    ua, ubb = U(pa), U(pb)
    o += "".join(linea([(X(u), Y0), (X(u), Y(BANDEJA_Z - .07))], T, 8) for u in (ua + .08, ubb - .08))
    o += rect(X(ua), Y(BANDEJA_Z - .02), (ubb - ua) * K, .05 * K, MAD, T, 3, 4)
    for i in range(N_TRAMOS):
        u = U((ranura(i), BAND_C[1])); l = (TRAMO - .02) * ca
        o += rect(X(u - l / 2), Y(BANDEJA_Z - .02 + CORE_D), l * K, CORE_D * K, "#e9f3f8" if i < 2 else "none", T, 2.5, 6, "" if i < 2 else 'stroke-dasharray="7 5"')
        if i < 2: o += rect(X(u - l / 4), Y(BANDEJA_Z - .02 + CORE_D) + 2, 9, CORE_D * K - 4, POLVO, "none", 0, 0)
    # cotas
    o += cota((X(-2.55), Y0), (X(-2.55), Y(DOMO_H)), f"{f2(DOMO_H)}", 1)
    o += cota((X(ue - .30), Y0), (X(ue - .30), Y(NINA_H)), "ella 1,30", -1)
    o += cota((X(.36), Y0), (X(.36), Y(punta)), f"{f2(-punta)} de hondo", 1)
    o += cota((X(-.36), Y0), (X(-.36), Y(-PROF)), f"meta {f2(PROF)}", -1)
    o += linea([(X(-.36), Y(-PROF)), (X(0), Y(-PROF))], ROSA, 3, "8 6")
    o += guia(X(-POLEA_R - .05), Y(POLEA_Z), 560, 190, "Polea", f"a {f2(POLEA_Z)}, fuera del techo", "end")
    o += guia(X(B), Y(zt(B) + .08), 1180, 190, f"Boca del techo Ø {f2(BOCA_TECHO)}", "con faldón")
    o += guia(X(0), Y(2.05), 1440, 270, "Cable de acero", "el tubo cuelga de él")
    o += guia(X(U(pata_en(210, 1.95))), Y(1.95), 440, 390, "Trípode", "", "end")
    o += guia(X(uw + .12), Y(1.27), 700, 520, "Aguja", "verde bien, rojo mal", "end")
    o += guia(*palanca, 540, 800, "Freno", "cuánto peso apoya", "end")
    o += guia(*manija, 500, 1010, "Manivela", f"brazo {f2(MANIVELA)}", "end")
    o += guia(X(-.03), Y(-.45), 820, 1460, "Tubo del taladro", f"Ø {f2(TUBO_D)} × {f2(TUBO_L)} · {f1(MASA_TUBO)} kg", "end")
    o += guia(X(-.14), Y(.03), 860, 1290, "Collar partido", "sobre 4 separadores", "end")
    o += guia(X(HOLE_D / 2), Y(-.55), 1120, 1620, "Pozo", f"Ø {HOLE_D*1000:.0f} mm")
    o += guia(X(ub + .08), Y(HCAJA_Z[1]), 1580, 850, "Caja del hielo", "detrás")
    o += guia(X(uve + .02), Y(ADULTO_H - .03), 1390, 540, "Vera", f"{f2(ADULTO_H)}, detrás")
    o += guia(X(ubb - .1), Y(BANDEJA_Z - .05), 1520, 1250, "Bandeja", "delante del pozo")
    o += guia(X(uv - .15), Y(.05), 330, 1130, "Viruta", "detrás", "end")
    o += guia(X(-1.85), Y(-.59), 300, 1600, "Capas dibujadas (ilustrativas)", "las rayas pardas son polvo")
    # ----- el collar, desde arriba -----
    o += rect(1400, 1300, 530, 420, "#fbf9f2", GRIS, 2, 14) + txt(1665, 1334, "El collar, desde arriba", 22, T, 700, "middle")
    qx, qy, s = 1665, 1532, 900
    o += disco(qx, qy, COLLAR_D / 2 * s, METAL, T, 3) + disco(qx, qy, COLLAR_PASO / 2 * s, "#fbf9f2", T, 3)
    for k in (-1, 1): o += rect(qx - 8, qy + k * RANURA_D / 2 * s - (0 if k > 0 else 0) - 8, 16, 16, "#fbf9f2", "none", 0, 0)
    o += disco(qx, qy, TUBO_D / 2 * s, "#d9dde6", T, 2.5)
    for k in (-1, 1): o += linea([(qx, qy + k * TUBO_D / 2 * s), (qx, qy + k * ALETA_D / 2 * s)], AZUL, 9)
    for k in (-1, 1): o += linea([(qx + k * COLLAR_PASO / 2 * s, qy), (qx + k * COLLAR_D / 2 * s, qy)], T, 4)
    for a in (45, 135, 225, 315): o += disco(*pol(a, TORNILLOS_R * s, (qx, qy)), 9, T)
    o += disco(qx - COLLAR_D / 2 * s, qy, 13, "#fffef8", T, 4) + rect(qx + COLLAR_D / 2 * s - 12, qy - 24, 28, 48, NAR, T, 3, 5)
    o += txt(1420, 1500, "bisagra", 19, T, 700) + txt(1910, 1500, "traba", 19, T, 700, "end")
    o += txt(1665, 1696, f"paso {COLLAR_PASO*1000:.0f} mm · ranuras {RANURA_D*1000:.0f} mm · a {COLLAR_Z*1000:.0f} mm del hielo", 19, T, 700, "middle")
    o += dib_detalle(c) + dib_corona()
    return hoja(3460, 1750, o)

def dib_detalle(c):
    """el tubo entero, generado desde PARTES, todo a la misma escala"""
    S, base, dx = 1200, 1620, 2285
    o = rect(1975, 140, 680, 1590, "#fbf9f2", GRIS, 2, 14) + txt(2315, 185, "El tubo por dentro, a escala", 28, T, 700, "middle")
    def yy(z): return base - z * S
    def caja(d, z0, z1, f, sw=2): return rect(dx - d / 2 * S, yy(z1), d * S, (z1 - z0) * S, f, T, sw, 2)
    zs, z = {}, 0
    for nom, l in PARTES: zs[nom] = (z, z + l); z += l
    cor, cil, cam, mot = (zs[n] for n, _ in PARTES)
    o += caja(TUBO_D, ALETA_DESDE, TUBO_L, "#d9dde6", 2.5) + caja(TUBO_D - 2 * FUNDA_PARED, ALETA_DESDE, TUBO_L, "#f5f7fa", 1)
    # barril que gira y cilindro
    o += caja(BARRIL_D, cil[0], cil[1], "#9aa3b5") + caja(BARRIL_D - 2 * BARRIL_PARED, cil[0], cil[1], "#eef4f8", 1)
    # cámara de viruta: paredes, fondo, techo y eje
    o += caja(CAMARA_D + 2 * FUNDA_PARED, cam[0], cam[1], "#9aa3b5") + caja(CAMARA_D, cam[0] + TAPA_E, cam[1] - TAPA_E, "#eef4f8", 1)
    for i in range(70):
        px = dx + (EJE_D / 2 + .006 + (i * i * 7 + i * 3) % 30 / 1000) * S * (1 if i % 2 else -1)
        py = yy(cam[0] + .025 + (i * 37) % 300 / 1000)
        o += poli([(px, py - 6), (px + 7, py + 1), (px - 1, py + 6), (px - 7, py - 1)], "#f4fbff", GRIS, 1.2)
    o += caja(EJE_D, cil[1], mot[0], "#566072")
    # la espiral por fuera del barril y las ventanas del fondo de la cámara
    for k in (-1, 1):
        for i in range(9):
            z0 = .045 + i * .034
            o += linea([(dx + k * BARRIL_D / 2 * S, yy(z0)), (dx + k * (TUBO_D / 2 - FUNDA_PARED) * S, yy(z0 + .016))], T, 3)
        xv = dx + (BARRIL_D / 2 if k > 0 else -CAMARA_D / 2) * S
        o += rect(xv, yy(cam[0] + TAPA_E) - 1, (CAMARA_D - BARRIL_D) / 2 * S, TAPA_E * S + 2, "#eef4f8", "none", 0, 0)
        xm = dx + k * (BARRIL_D + CAMARA_D) / 4 * S
        o += flecha([(xm, yy(cam[0] - .035)), (xm, yy(cam[0] + .045))], AZUL, 4, "", 11)
    o += caja(TUBO_D - 2 * FUNDA_PARED, mot[0], mot[1], NAR)
    # corona: dientes del ancho del pozo, cilindro y garras
    o += caja(HOLE_D, cor[0], .04, "#6d7482") + caja(BARRIL_D, .04, cor[1], "#8b8f9e")
    o += caja(CORE_D, -.03, cil[1] - .02, "#eef6fa")
    for a, b in ((.03, .05), (.13, .145), (.22, .25)): o += rect(dx - CORE_D / 2 * S + 3, yy(b), CORE_D * S - 6, (b - a) * S, POLVO, "none", 0, 0)
    for k in (-1, 1):
        # garra clavada, saliendo de su hueco en la corona
        o += rect(dx + (CORE_D / 2 if k > 0 else -GARRA_ABIERTA_D / 2) * S, yy(.056), (GARRA_ABIERTA_D - CORE_D) / 2 * S + 1, .04 * S, "#fffef8", "none", 0, 0)
        o += poli([(dx + k * GARRA_ABIERTA_D / 2 * S, yy(.018)), (dx + k * GARRA_CERRADA_D / 2 * S, yy(.055)), (dx + k * GARRA_ABIERTA_D / 2 * S, yy(.038))], ROSA, T, 2)
        o += poli([(dx + k * HOLE_D / 2 * S, yy(0)), (dx + k * (HOLE_D / 2 - .009) * S, yy(-.02)), (dx + k * CORE_D / 2 * S, yy(0))], "#6d7482", T, 2.5)
        xa = dx + k * ALETA_D / 2 * S
        o += linea([(dx + k * TUBO_D / 2 * S, yy(ALETA_DESDE)), (xa, yy(ALETA_DESDE + ALETA_RAMPA)), (xa, yy(ALETA_HASTA - ALETA_RAMPA)), (dx + k * TUBO_D / 2 * S, yy(ALETA_HASTA))], AZUL, 6)
        # el collar, con la punta recién apoyada: la aleta ya está dentro de la ranura
        o += rect(dx + (COLLAR_PASO / 2 if k > 0 else -.085) * S, yy(COLLAR_Z + COLLAR_H), (.085 - COLLAR_PASO / 2) * S, COLLAR_H * S, METAL, T, 2.5, 2)
    # largos de cada parte
    for nom, (a, b) in zs.items():
        o += cota((2070, yy(a)), (2070, yy(b)), f2(b - a), -1)
    for yb, d, s in ((1650, HOLE_D, "dientes"), (1688, ALETA_D, "aletas sueltas")):
        o += cota((dx - d / 2 * S, yb), (dx + d / 2 * S, yb), "", 1) + txt(dx + 100, yb + 7, f"{s} Ø {d*1000:.0f} mm", 19, T, 700)
    g = lambda px, z_, ty, n, m="": guia(px, yy(z_), 2435, ty, n, m, "start", 22)
    o += g(dx + 30, .98, 330, "Motor", "no gira: aletas")
    o += g(dx + CAMARA_D / 2 * S - 8, .70, 520, "Cámara de viruta", f"{f1(c['l_camara'])} L netos")
    o += txt(2435, 564, f"un tramo da {f1(c['l_viruta'])} L", 17, G, 400, "start", "", None)
    o += g(dx + 8, .50, 700, "Eje", f"Ø {EJE_D*1000:.0f} mm")
    o += g(dx + ALETA_D / 2 * S, .42, 860, "Aletas largas", "no lo dejan girar")
    o += g(dx + TUBO_D / 2 * S, .30, 1010, "Funda quieta", f"Ø {TUBO_D*1000:.0f} mm")
    o += g(dx + BARRIL_D / 2 * S - 2, .24, 1150, "Barril con espiral", "sube la viruta")
    o += guia(dx - (BARRIL_D + CAMARA_D) / 4 * S, yy(cam[0] + .004), 2095, 1150, "Ventanas", "", "start", 20)
    o += g(dx + 20, .18, 1280, "Cilindro", f"Ø {CORE_D*1000:.0f} mm")
    o += g(dx + .085 * S - 6, COLLAR_Z + .02, 1390, "Collar, al arrancar", f"a {COLLAR_Z*1000:.0f} mm")
    o += g(dx + HOLE_D / 2 * S - 6, .0, 1500, "Corona y garras", "cortan un anillo")
    return o

def dib_corona():
    """la corona en sus tres posiciones: entra, sujeta, sale"""
    S, dx = 1700, 2960
    o = rect(2675, 140, 765, 1590, "#fbf9f2", GRIS, 2, 14) + txt(3057, 185, "La corona: entra, sujeta, sale", 28, T, 700, "middle")
    def pieza(yb, baja=0.0):
        """barril (arriba) y corona; yb = altura en la hoja del filo de los dientes con la corona puesta"""
        def yy(z): return yb - z * S
        s = ""
        for k in (-1, 1):
            s += rect(dx + (BARRIL_D / 2 - 2 * BARRIL_PARED if k > 0 else -BARRIL_D / 2) * S, yy(.20), BARRIL_PARED * 2 * S, (.20 - .08) * S, "#9aa3b5", T, 2, 1)
        yc = lambda z: yy(z - baja)
        for k in (-1, 1):
            s += poli([(dx + k * CORE_D / 2 * S, yc(.08)), (dx + k * BARRIL_D / 2 * S, yc(.08)), (dx + k * HOLE_D / 2 * S, yc(.045)), (dx + k * HOLE_D / 2 * S, yc(0)), (dx + k * (HOLE_D / 2 - .012) * S, yc(-.014)), (dx + k * CORE_D / 2 * S, yc(0))], "#6d7482", T, 3)
        return s, yy, yc
    def nucleo(y0, y1):
        s = rect(dx - CORE_D / 2 * S, y1, CORE_D * S, y0 - y1, "#eef6fa", T, 3, 0)
        for f in (.3, .68): s += rect(dx - CORE_D / 2 * S + 3, y1 + (y0 - y1) * f, CORE_D * S - 6, 12, POLVO, "none", 0, 0)
        return s
    def garra(yc, k, abierta):
        pivote = (dx + k * GARRA_ABIERTA_D / 2 * S, yc(.012))
        punta = (dx + k * (GARRA_ABIERTA_D if abierta else GARRA_CERRADA_D) / 2 * S, yc(.062 if abierta else .05))
        return rect(pivote[0] - (0 if k > 0 else 9), yc(.066), 9, yc(.008) - yc(.066), "#fffef8", "none", 0, 0) + linea([pivote, punta], ROSA, 6) + disco(*pivote, 5, T)
    # 1 entra: el tubo baja y el cilindro entra; las garras se apartan
    s, yy, yc = pieza(560)
    o += nucleo(yy(-.04), yy(.11)) + s + "".join(garra(yc, k, True) for k in (-1, 1))
    o += flecha([(dx - 160, yy(.15)), (dx - 160, yy(0))], AZUL, 10) + txt(2700, 250, "1 · entra", 26, T, 700) + txt(3180, 420, "las garras", 21, T) + txt(3180, 448, "se apartan", 21, T)
    # 2 sujeta: las puntas se clavan y el cilindro no baja
    s, yy, yc = pieza(1040)
    o += nucleo(yy(0), yy(.19)) + s + "".join(garra(yc, k, False) for k in (-1, 1))
    o += txt(2700, 660, "2 · sujeta", 26, T, 700) + txt(3180, 860, "apuntan arriba:", 21, T) + txt(3180, 888, "no se cae", 21, T)
    # 3 sale: cuarto de vuelta a mano; la corona baja y el cilindro cae en sus manos
    s, yy, yc = pieza(1440, .07)
    o += nucleo(yy(-.09), yy(.10)) + s + "".join(garra(yc, k, True) for k in (-1, 1))
    o += flecha(arco(dx, yy(.0), 150, 36, 15, 150), NAR, 11, "", 30)
    for k in (-1, 1): o += disco(dx + k * 40, yy(-.09) + 20, 26, "#fffef8", T, 4)
    o += txt(2700, 1190, "3 · sale", 26, T, 700) + txt(3160, 1300, "un cuarto de", 21, T) + txt(3160, 1328, "vuelta, a mano;", 21, T) + txt(3160, 1356, "Vera sostiene", 21, T) + txt(3160, 1384, "el tubo", 21, T)
    o += txt(3057, 1700, f"paso libre de la corona: cilindro Ø {CORE_D*1000:.0f} · dientes Ø {HOLE_D*1000:.0f} mm", 19, G, 400, "middle")
    return o

def manometro(x, y, r, ang):
    """aguja: -90 arriba, -180 izquierda. Verde a la izquierda, rojo a la derecha."""
    o = disco(x, y, r * 1.16, "#fffef8", T, 4)
    for a0, a1, col in ((180, 285, "#3fa45b"), (285, 360, ROJO)):
        o += linea(arco(x, y, r * .82, r * .82, a0 + 4, a1 - 4), col, r * .30, "", 'style="stroke-linecap:butt"')
    a = radians(270 + ang)
    o += linea([(x, y), (x + r * .86 * cos(a), y + r * .86 * sin(a))], T, max(4, r * .11)) + disco(x, y, r * .13, T)
    return o

def dib_pasos(c):
    W, H = 600, 680
    o = ""
    def marco(x, y, n, desvio=False):
        s = rect(x, y, W, H, "#fdeeee" if desvio else "#eaf3f8", ROJO if desvio else T, 7 if desvio else 3.5, 26, 'stroke-dasharray="22 12"' if desvio else "")
        s += rect(x + 8, y + H - 150, W - 16, 142, "#cfe4ef", "none", 0, 20)
        s += linea([(x + 8, y + H - 150), (x + W - 8, y + H - 150)], T, 4)
        s += disco(x + 56, y + 56, 40, ROJO if desvio else T, "#fffef8", 4) + txt(x + 56, y + 73, str(n), 48, "#fffef8", 700, "middle")
        return s
    def pozo(cx, suelo, hondo, ancho=78):
        return rect(cx - ancho / 2, suelo, ancho, hondo, "#24506e", T, 3, 0) + rect(cx - ancho / 2 - 46, suelo - 24, 46, 24, METAL, T, 3, 4) + rect(cx + ancho / 2, suelo - 24, 46, 24, METAL, T, 3, 4)
    def tubo(cx, punta, largo=260, ancho=56, cable=None, nucleo=False):
        s = linea([(cx, cable), (cx, punta - largo)], T, 5) if cable is not None else ""
        s += rect(cx - ancho / 2, punta - largo, ancho, largo, "#d9dde6", T, 4, 6) + rect(cx - ancho / 2, punta - largo, ancho, largo * .27, NAR, T, 4, 6)
        s += poli([(cx - ancho / 2, punta), (cx - ancho / 2 + 10, punta + 15), (cx - 8, punta), (cx + 8, punta), (cx + ancho / 2 - 10, punta + 15), (cx + ancho / 2, punta)], "#6d7482", T, 3)
        if nucleo: s += cilindro(cx - 16, punta - 110, 32, 110, False)
        return s
    def cilindro(x, y, w, h, acostado=True, fase=0):
        s = rect(x, y, w, h, "#f4fbff", T, 3.5, 8)
        L = w if acostado else h
        for f, g in ((.16, 9), (.42, 5), (.70, 13), (.88, 5)):
            p = (f + fase) % 1
            s += rect(x + p * L - g / 2, y + 3, g, h - 6, POLVO, "none", 0, 0) if acostado else rect(x + 3, y + p * L - g / 2, w - 6, g, POLVO, "none", 0, 0)
        return s
    def cabrestante(x, y, palanca, manos_ang=None):
        s = linea([(x - 46, y + 118), (x, y - 30), (x + 46, y + 118)], T, 9)
        s += rect(x - 48, y - 36, 96, 80, NAR, T, 4, 12) + disco(x, y + 4, 26, METAL, T, 4)
        px, py = x - 36 - 66 * cos(radians(palanca)), y - 36 - 66 * sin(radians(palanca))
        return s + linea([(x - 30, y - 30), (px, py)], T, 13) + disco(px, py, 17, "#d8452e", T, 4), (px, py)
    def vmarca(x, y, bien):
        if bien: return disco(x, y, 34, "#3fa45b", T, 3) + linea([(x - 17, y), (x - 4, y + 14), (x + 19, y - 13)], "#fffef8", 9)
        return disco(x, y, 34, ROJO, T, 3) + "".join(linea([(x - 14, y + 14 * s), (x + 14, y - 14 * s)], "#fffef8", 9) for s in (1, -1))
    def virutas(cx, y0, y1, n, ancho):
        s = ""
        for i in range(n):
            px = cx + ((i * 29) % int(ancho) - ancho / 2); py = y0 + (i * 41) % int(y1 - y0)
            s += poli([(px, py - 8), (px + 9, py + 2), (px - 2, py + 9), (px - 9, py - 1)], "#f4fbff", T, 1.8)
        return s
    pos = {1: (30, 30), 2: (690, 30), 5: (2010, 30), 3: (1020, 770), 4: (1680, 770), 6: (30, 1540), 7: (1020, 1540), 8: (2270, 1540)}
    for n, (x, y) in pos.items(): o += marco(x, y, n, n in (3, 4))
    S = H - 150    # el suelo de cada viñeta, medido desde su borde de arriba
    def giro(cx, cy, derecho, col, g=9):
        """flecha que rodea el tubo: por delante va hacia la derecha (cortar) o hacia la izquierda (al revés)"""
        p = arco(cx, cy, 72, 26, 160, 20) if derecho else arco(cx, cy, 72, 26, 20, 160)
        cola = arco(cx, cy, 72, 26, 200, 245) if derecho else arco(cx, cy, 72, 26, 340, 295)
        return linea(cola, col, g) + flecha(p, col, g, "", g * 3)
    def polea(px, py): return disco(px - 13, py, 17, METAL, T, 4) + disco(px - 13, py, 4, T)
    def tornillo(cx, arriba, largo):
        t = rect(cx - 6, arriba, 12, largo, METAL, T, 3, 2) + rect(cx - 16, arriba - 12, 32, 13, T, T, 1, 3)
        return t + "".join(linea([(cx - 11, arriba + 16 + j * 13), (cx + 11, arriba + 10 + j * 13)], T, 3) for j in range(int((largo - 14) // 13)))
    # 1. anclar el collar
    x, y = pos[1]; s = y + S
    mi, md = (x + 288, s - 165), (x + 392, s - 165)
    o += persona_frente(x + 340, s + 8, 350, TRAJE_E, [mi, md], 1.2)
    o += rect(x + 420, s, 70, 30, "#24506e", T, 3, 0) + "".join(rect(x + d, s - 14, 22, 14, "#6d7482", T, 3, 2) for d in (272, 516)) + rect(x + 260, s - 40, 290, 26, METAL, T, 4, 6)
    o += tornillo(x + 516, s - 34, 110) + tornillo(x + 400, s - 34, 110) + tornillo(x + 340, s - 92, 116)
    o += linea([(x + 340, s - 103), (x + 340, s - 165)], T, 12) + linea([mi, md], T, 16) + "".join(disco(*m, 15, "#fffef8", T, 3) for m in (mi, md))
    o += flecha(arco(x + 340, s - 128, 66, 22, 160, 20), NAR, 10, "", 28) + flecha([(x + 376, s - 78), (x + 376, s - 38)], NAR, 9)
    o += tubo(x + 500, s - 250, 210, 46, y + 20) + flecha([(x + 455, s - 210), (x + 455, s - 90)], T, 8, "14 10")
    # los 4 tornillos, vistos desde arriba: tres puestos ya
    cx, cy = x + 165, s + 84
    o += disco(cx, cy, 58, METAL, T, 4) + disco(cx, cy, 24, "#24506e", T, 3) + linea([(cx - 58, cy), (cx - 24, cy)], T, 4) + linea([(cx + 24, cy), (cx + 58, cy)], T, 4) + disco(cx - 60, cy, 8, "#fffef8", T, 3) + rect(cx + 52, cy - 12, 14, 24, NAR, T, 2, 3)
    for i, (dx, dy) in enumerate(((1, -1), (1, 1), (-1, 1), (-1, -1))):
        o += disco(cx + 31 * dx, cy + 31 * dy, 11, T if i < 3 else "#fffef8", T, 3) + ("" if i < 3 else flecha(arco(cx - 31, cy - 31, 23, 23, 100, 380), NAR, 5, "", 14))
    # 2. aflojar el freno poco a poco
    x, y = pos[2]; s = y + S
    o += pozo(x + 450, s, 128)
    o += tubo(x + 450, s + 100, 300, 56, y + 30) + polea(x + 450, y + 30)
    o += virutas(x + 450, s - 5, s + 90, 12, 62) + "".join(flecha([(x + 450 + d, s + 92), (x + 450 + d, s - 40)], "#1b6fa8", 8) for d in (-52, 52))
    o += giro(x + 450, s - 130, True, "#1b6fa8")
    o += poli([(x + 505, s), (x + 545, s - 46), (x + 585, s)], "#f4fbff", T, 4) + virutas(x + 545, s - 26, s - 6, 6, 40)
    g, pal = cabrestante(x + 290, s - 165, 55); o += g
    o += linea([(x + 290, s - 202), (x + 424, y + 24)], T, 4)
    o += persona_frente(x + 100, s + 8, 350, TRAJE_E, [(x + 40, s - 130), pal], 1.2)
    o += flecha(arco(x + 254, s - 201, 88, 88, 252, 232), T, 4, "", 14)     # de a poco: arco corto y fino
    o += manometro(x + 310, y + 130, 74, -55) + vmarca(x + 205, y + 108, True)
    # 3. soltar de golpe: trabado
    x, y = pos[3]; s = y + S
    o += pozo(x + 450, s, 134, 132)
    # viruta apretada alrededor y debajo; el tubo, encima, se ve atascado
    for fila in range(9):
        for col in range(9):
            px, py = x + 450 - 56 + col * 14 + (fila % 2) * 5, s + 10 + fila * 14
            o += poli([(px, py - 9), (px + 9, py + 1), (px - 1, py + 9), (px - 9, py - 1)], "#f4fbff", T, 1.8)
    o += tubo(x + 450, s + 96, 300, 56, y + 30) + polea(x + 450, y + 30)
    for d, a in ((-112, -1), (112, 1)): o += linea([(x + 450 + d, s + 16), (x + 450 + d - 20 * a, s + 36), (x + 450 + d + 6 * a, s + 56), (x + 450 + d - 20 * a, s + 80)], ROJO, 10)
    g, pal = cabrestante(x + 290, s - 165, -22); o += g
    o += linea([(x + 290, s - 202), (x + 424, y + 24)], T, 4)
    o += persona_frente(x + 100, s + 8, 350, TRAJE_E, [(x + 34, s - 320), (x + 196, s - 325)], 1.2)
    o += flecha([(x + 548, s - 260), (x + 548, s - 20)], ROJO, 24, "", 60) + "".join(linea([(x + 450 + d, s - 260), (x + 450 + d, s - 215)], ROJO, 8) for d in (-48, 48))
    o += flecha(arco(x + 254, s - 201, 90, 90, 250, 158), ROJO, 22, "", 50)     # de golpe: arco grande y grueso
    o += manometro(x + 310, y + 130, 74, 58) + vmarca(x + 205, y + 108, False)
    # 4. girar al revés y tirar
    x, y = pos[4]; s = y + S
    o += pozo(x + 450, s, 128)
    o += tubo(x + 450, s + 60, 300, 56, y + 30) + polea(x + 450, y + 30)
    o += virutas(x + 450, s + 40, s + 120, 14, 62)
    o += giro(x + 450, s - 130, False, ROSA, 14)
    o += flecha([(x + 548, s - 20), (x + 548, s - 260)], "#1b6fa8", 17, "", 46)
    g, pal = cabrestante(x + 290, s - 165, 90); o += g
    o += linea([(x + 290, s - 202), (x + 424, y + 24)], T, 4)
    mano = (x + 230, s - 122)
    o += linea([(x + 290, s - 161), mano], T, 12)
    o += persona_frente(x + 100, s + 8, 350, TRAJE_E, [(x + 40, s - 130), mano], 1.2)
    o += flecha(arco(x + 290, s - 161, 76, 76, 75, 140), NAR, 10, "", 28)
    mx, my = x + 310, y + 130
    o += manometro(mx, my, 74, -40) + linea([(mx, my), (mx + 55, my - 33)], ROJO, 8, "8 8") + flecha(arco(mx, my, 34, 34, 322, 238), ROSA, 6, "", 18)
    # 5. subir y esperar a que deje de mecerse
    x, y = pos[5]; s = y + S
    o += pozo(x + 390, s, 100)
    px, py = x + 390, y + 40
    for a, op in ((-19, .22), (15, .34)):
        o += f'<g transform="rotate({a} {px} {py})" opacity="{op}">{tubo(px, s - 90, 250, 56, py, True)}</g>'
    o += tubo(px, s - 90, 250, 56, py, True) + disco(px, py, 22, METAL, T, 4)
    o += flecha(arco(px, py, 448, 448, 80, 70), ROSA, 8, "", 24) + flecha(arco(px, py, 448, 448, 100, 111), ROSA, 8, "", 24)
    o += flecha([(x + 548, s - 130), (x + 548, s - 330)], "#1b6fa8", 14, "", 36)
    o += persona_frente(x + 125, s + 8, 350, TRAJE_E, [(x + 62, s - 125), (x + 226, s - 232)], 1.2)
    hx, hy = x + 215, y + 120     # reloj de arena: esperar
    o += poli([(hx - 40, hy - 56), (hx + 40, hy - 56), (hx + 7, hy), (hx + 40, hy + 56), (hx - 40, hy + 56), (hx - 7, hy)], "#fffef8", T, 6)
    o += poli([(hx - 22, hy - 28), (hx + 22, hy - 28), (hx, hy - 4)], NAR, NAR, 1) + poli([(hx - 28, hy + 50), (hx + 28, hy + 50), (hx, hy + 24)], NAR, NAR, 1)
    o += "".join(linea([(hx - 50, hy + d), (hx + 50, hy + d)], T, 10) for d in (-58, 58))
    onda = [(x + 100 + i * 4, s + 78 - 52 * (1 - i / 85) ** 2 * sin(i / 5.0)) if i < 85 else (x + 100 + i * 4, s + 78) for i in range(106)]
    o += linea(onda, ROSA, 8) + vmarca(x + 560, s + 78, True)
    # 6. el cilindro a la bandeja: las capas calzan de un tramo al otro
    x, y = pos[6]; s = y + S
    BANDAS = ((14, 10), (44, 6), (103, 22), (150, 8), (208, 18), (246, 6), (285, 9), (313, 22), (362, 7), (392, 12))
    def tramo(px, py, i, w=104, h=46):
        t = rect(px, py, w, h, "#f4fbff", T, 3.5, 4)
        for c_, a_ in BANDAS:
            l, r = max(c_ - a_ / 2, i * 104 + 2), min(c_ + a_ / 2, i * 104 + 102)
            if r > l: t += rect(px + (l - i * 104) * w / 104, py + 3, (r - l) * w / 104, h - 6, POLVO, "none", 0, 0)
        return t
    tx_ = x + 395
    o += linea([(tx_, y + 20), (tx_, s - 440)], T, 5) + rect(tx_ - 26, s - 440, 52, 196, "#d9dde6", T, 4, 6) + rect(tx_ - 26, s - 440, 52, 46, NAR, T, 4, 6)
    o += persona_frente(x + 505, s + 8, 455, TRAJE_V, [(tx_ + 24, s - 330), (x + 568, s - 200)], 1.2)
    # el cilindro baja del tubo, con la corona recién soltada
    o += rect(tx_ - 17, s - 244, 34, 106, "#f4fbff", T, 3.5, 5) + "".join(rect(tx_ - 14, s - 244 + d, 28, 9, POLVO, "none", 0, 0) for d in (22, 58, 90))
    o += rect(tx_ - 36, s - 214, 72, 30, "#6d7482", T, 4, 5) + poli([(tx_ - 36 + i * 12, s - 184 + (12 if i % 2 else 0)) for i in range(7)], "#6d7482", T, 3)
    mi, md = (tx_ - 40, s - 199), (tx_ - 14, s - 130)
    o += persona_perfil(x + 250, s + 8, 300, TRAJE_E, mi, md)
    o += flecha(arco(tx_, s - 196, 66, 24, -40, 130), NAR, 12, "", 32)
    o += flecha([(tx_ - 30, s - 108), (x + 150, s - 110)], T, 9, "", 24)
    # recuadro: la corona vista desde abajo gira un cuarto de vuelta
    qx, qy = x + 185, y + 135
    o += disco(qx, qy, 90, "#fffef8", T, 5) + poli([(qx, qy), *arco(qx, qy, 84, 84, -90, 0)], "#fbe0c8", "none", 0)
    o += disco(qx, qy, 52, "#6d7482", T, 4) + disco(qx, qy, 34, "#f4fbff", T, 4) + linea([(qx, qy - 52), (qx, qy - 82)], GRIS, 12, "8 6") + linea([(qx + 52, qy), (qx + 82, qy)], T, 14)
    o += flecha(arco(qx, qy, 74, 74, -78, -14), NAR, 14, "", 34) + linea([(qx + 96, qy + 34), (tx_ - 48, s - 236)], T, 3, "9 8")
    o += "".join(linea([(x + d, s - 70), (x + d, s + 8)], T, 13) for d in (75, 530))
    o += rect(x + 58, s - 88, 500, 28, MAD, T, 4, 6)
    for i in range(4):
        o += rect(x + 89 + i * 104, s - 134, 104, 46, "none", ROSA if i == 0 else GRIS, 5, 4, 'stroke-dasharray="12 9"')
    # 7. los cuatro a la caja aislada y trabarla
    x, y = pos[7]; s = y + S
    def patas_caja(x0, x1): return "".join(linea([(d, s - 60), (d, s + 14)], T, 13) for d in (x0 + 30, x1 - 30))
    o += patas_caja(x + 40, x + 366) + rect(x + 40, s - 300, 326, 130, "#e3cd96", T, 5, 14) + rect(x + 56, s - 284, 294, 98, "#f8efd8", T, 3, 8)
    o += rect(x + 40, s - 170, 326, 112, "#f2e3bd", T, 5, 12)
    for i in range(4):
        cx = x + 82 + i * 80
        o += disco(cx, s - 114, 35, METAL, T, 4)
        if i < 3: o += disco(cx, s - 114, 27, "#f4fbff", T, 3) + rect(cx - 23, s - 120, 46, 10, POLVO, "none", 0, 0)
        else: o += disco(cx, s - 114, 27, "#24506e", T, 3)
        o += disco(cx, s - 192, 20, "#fffef8", T, 3) + txt(cx, s - 181, str(i + 1), 30, T, 700, "middle")
    mi, md = (x + 420, s - 196), (x + 532, s - 196)
    o += persona_frente(x + 476, s + 8, 350, TRAJE_E, [mi, md], 1.2)
    o += tramo(x + 424, s - 219, 3) + "".join(disco(*m, 15, "#fffef8", T, 3) for m in (mi, md))
    o += flecha([(x + 420, s - 172), (x + 358, s - 128)], T, 10, "", 26)
    # después: caja cerrada, dos trabas
    o += rect(x + 215, s + 50, 260, 76, "#f2e3bd", T, 5, 12) + linea([(x + 219, s + 74), (x + 471, s + 74)], T, 4) + "".join(rect(x + d, s + 52, 30, 56, NAR, T, 4, 6) for d in (250, 410))
    o += flecha([(x + 160, s + 80), (x + 244, s + 80)], T, 9) + flecha([(x + 540, s + 80), (x + 446, s + 80)], T, 9)
    # el viaje: del campamento del hielo, volando, a Jezero
    vx, vs = 1640, s
    o += rect(vx, vs - 4, 190, 60, "#cfe4ef", T, 3, 8) + poli(arco(vx + 95, vs - 4, 82, 92, 180, 360), DOMO, T, 4)
    o += linea([(vx + 40, vs - 4), (vx + 95, vs - 150), (vx + 150, vs - 4)], T, 7) + linea([(vx + 95, vs - 4), (vx + 95, vs - 150)], T, 5)
    jx = 2040
    o += poli([(jx, vs - 4), (jx + 70, vs - 132), (jx + 140, vs - 66), (jx + 190, vs - 112), (jx + 222, vs - 4)], "#c98f6c", T, 3)
    o += rect(jx, vs - 4, 222, 60, "#c07a55", T, 3, 8)
    for d, rr_ in ((48, 46), (132, 60)): o += poli(arco(jx + d, vs - 4, rr_, rr_ * 1.25, 180, 360), "#f4f4ef", T, 4) + disco(jx + d, vs - 36, 14, "#9fc4df", T, 3)
    o += rect(jx + 70, vs - 36, 30, 32, "#f4f4ef", T, 3, 4) + rect(jx + 180, vs - 46, 40, 42, "#f4f4ef", T, 4, 12) + disco(jx + 200, vs - 26, 9, "#9fc4df", T, 3)
    o += linea([(jx + 200, vs - 46), (jx + 200, vs - 136)], T, 5) + disco(jx + 200, vs - 144, 10, ROJO, T, 3)
    fx, fy = 1945, s - 325
    o += poli([(fx - 30, fy + 36), (fx, fy + 100), (fx + 30, fy + 36)], "#ffc933", NAR, 4)
    o += rect(fx - 90, fy - 40, 170, 78, "#fbfbf8", T, 5, 38) + rect(fx + 24, fy - 24, 46, 34, "#9fc4df", T, 3, 12) + rect(fx - 66, fy - 18, 66, 38, "#f2e3bd", T, 4, 6) + rect(fx - 40, fy - 18, 12, 38, NAR, T, 2, 2)
    o += flecha([(1700, s - 190), (1722, s - 300), (1828, fy)], T, 9, "14 10", 28) + flecha([(2052, fy), (2150, s - 300), (2165, s - 160)], T, 9, "14 10", 28)
    # 8. en Jezero: al tanque, trabar, calor, y sube el nivel
    x, y = pos[8]; s = y + S
    # sala: pared, ventana con el paisaje rojo y piso de baldosas
    o += rect(x + 8, y + 108, W - 16, s - y - 108, "#f1e7da", "none", 0, 0) + rect(x + 8, s, W - 16, H - (s - y) - 8, "#a89f94", "none", 0, 18) + linea([(x + 8, s), (x + W - 8, s)], T, 5)
    for i in range(1, 6): o += linea([(x + i * 100, s + 4), (x + i * 118 - 54, y + H - 10)], "#8b8378", 3)
    o += rect(x + 30, y + 118, 150, 96, "#f0c9a8", T, 6, 46) + poli([(x + 36, y + 190), (x + 78, y + 160), (x + 118, y + 188), (x + 150, y + 170), (x + 174, y + 190), (x + 160, y + 208), (x + 50, y + 208)], "#b5603c", "none", 0)
    o += rect(x + 30, y + 118, 150, 96, "none", "#8b8f9e", 9, 46)
    iw = 150; ih = iw * TANQUE_INT[2] / TANQUE_INT[0]; tx_, fondo = x + 370, s - 62
    o += "".join(linea([(tx_ + d, fondo), (tx_ + d, s + 14)], T, 13) for d in (-80, 80))
    o += rect(tx_ - iw / 2 - 28, fondo - ih - 26, iw + 56, ih + 52, "#9fb8cc", T, 5, 18) + rect(tx_ - iw / 2, fondo - ih, iw, ih, "#eef4f8", T, 3, 4)
    alto = ih * c["nivel"]; NIVEL_PINTADO[:] = [alto / ih]
    o += rect(tx_ - iw / 2 + 2, fondo - alto, iw - 4, alto - 2, "#3f9bd6", "none", 0, 3)
    for k in (-1, 1):
        o += rect(tx_ + k * 34 - 26, fondo - ih * TRAMO / TANQUE_INT[2], 52, ih * TRAMO / TANQUE_INT[2] - 3, "none", T, 3, 8, 'stroke-dasharray="10 7"')
    o += rect(tx_ - iw / 2 - 36, fondo - ih - 54, iw + 72, 30, "#7f9bb3", T, 5, 8) + "".join(rect(tx_ + d - 15, fondo - ih - 62, 30, 62, NAR, T, 4, 8) for d in (-72, 72))
    o += flecha([(tx_ + iw / 2 + 62, fondo), (tx_ + iw / 2 + 62, fondo - alto - 50)], AZUL, 14, "", 36) + linea([(tx_ + iw / 2 + 30, fondo - alto), (tx_ + iw / 2 + 90, fondo - alto)], AZUL, 6)
    for d in (-60, 0, 60): o += linea([(tx_ + d + 10 * sin(i * pi / 2), s + 8 + i * 22) for i in range(5)], NAR, 9)
    o += persona_casa(x + 122, s + 8, 300, [(x + 62, s - 112), (tx_ - iw / 2 - 40, s - 180)])
    # los cuatro entran parados, dos por dos (visto desde arriba)
    qx, qy = x + 262, y + 92
    o += rect(qx - 62, qy - 62, 124, 124, "#eef4f8", T, 5, 14)
    for i, (a, b) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))): o += disco(qx + 29 * a, qy + 29 * b, 26, "#f4fbff", T, 4) + txt(qx + 29 * a, qy + 29 * b + 11, str(i + 1), 30, T, 700, "middle")
    o += flecha([(qx + 68, qy), (tx_ + 10, qy), (tx_ + 10, fondo - ih - 68)], T, 9, "", 22)
    # ----- flechas entre viñetas -----
    def paso(p, col=T): return flecha(p, col, 16, "", 42)
    o += paso([(632, 370), (688, 370)])
    o += flecha([(1292, 370), (2006, 370)], VER, 22, "", 54) + manometro(1650, 240, 76, -55)
    o += flecha([(1180, 712), (1180, 766)], ROJO, 14, "22 10", 36)
    o += flecha([(1622, 1110), (1676, 1110)], ROJO, 14, "", 36)
    o += flecha([(1860, 768), (1860, 600), (1180 + 250, 600), (1290, 540)], ROSA, 14, "", 38)
    o += paso([(2310, 712), (2310, 1480), (330, 1480), (330, 1536)])
    o += paso([(632, 1880), (1016, 1880)])
    # contador sin palabras: una casilla llena, tres vacías, y de vuelta a la 2
    def casillas(px, py, llenas, w):
        t = ""
        for i in range(4):
            t += tramo(px + i * w, py, i, w, w * .52) if i < llenas else rect(px + i * w, py, w, w * .52, "#fffef8", GRIS, 4, 4, 'stroke-dasharray="11 8"')
        return t
    azul = "#1b6fa8"
    o += flecha([(110, 1538), (110, 1100), (176, 1100)], azul, 24, "", 56)
    o += rect(180, 990, 620, 220, "#eaf3f8", azul, 7, 40) + casillas(230, 1063, 1, 130)
    o += flecha([(440, 986), (440, 964)], azul, 24, "", 1)
    # antes de volver a bajar: el tubo inclinado sobre el montón y la viruta que cae
    vx, vy, g_ = 190, 728, 950
    o += rect(vx, vy, 500, 236, "#eaf3f8", azul, 7, 30) + rect(vx + 6, g_ - 22, 488, 22, "#cfe4ef", "none", 0, 0) + linea([(vx + 6, g_ - 22), (vx + 494, g_ - 22)], T, 4)
    o += poli([(vx + 250, g_ - 22), (vx + 345, g_ - 92), (vx + 440, g_ - 22)], "#f4fbff", T, 4)
    pie = (vx + 325, vy + 108)
    o += linea([(pie[0] - 88, vy + 8), (pie[0] - 88, pie[1] - 55)], T, 5)
    o += f'<g transform="rotate(-58 {pie[0]} {pie[1]})">{rect(pie[0] - 26, pie[1] - 104, 52, 150, "#d9dde6", T, 4, 6)}{rect(pie[0] - 26, pie[1] - 104, 52, 40, NAR, T, 4, 6)}{rect(pie[0] - 14, pie[1] - 20, 28, 46, "#24506e", T, 3, 3)}{rect(pie[0] + 26, pie[1] - 22, 12, 50, "#d9dde6", T, 3, 2)}</g>'
    for i in range(16):
        px, py = vx + 338 + (i * 13) % 34 - 12, vy + 124 + (i * 23) % 44
        o += poli([(px, py - 7), (px + 8, py + 1), (px - 1, py + 8), (px - 8, py - 1)], "#f4fbff", T, 1.8)
    o += persona_frente(vx + 110, g_ - 14, 190, TRAJE_E, [(vx + 62, g_ - 76), (vx + 292, vy + 124)], .9)
    o += flecha([(vx + 420, vy + 70), (vx + 420, vy + 140)], AZUL, 12, "", 30)
    o += flecha([(690, 850), (860, 850), (860, 716)], azul, 24, "", 56)
    # las cuatro llenas: las capas siguen de un cilindro al otro, y se pasa al tanque
    o += casillas(660, 1745, 4, 82) + vmarca(824, 1690, True)
    for i in (1, 2, 3): o += linea([(660 + i * 82, 1737), (660 + i * 82, 1796)], VER, 6)
    return hoja(2900, 2250, o)

def main(dest):
    sys.stdout.reconfigure(encoding="utf-8")    # la consola de Windows no sabe escribir la flecha
    mal, c = comprobar()
    if mal:
        print("NO SE DIBUJA. Fallas:"); [print("  -", m) for m in mal]; sys.exit(1)
    ROTULOS.clear(); hojas = []
    for nombre, dib, ancho in (("hielo-planta", dib_planta, 2760), ("hielo-corte", lambda: dib_corte(c), 3460), ("hielo-pasos", lambda: dib_pasos(c), 2900)):
        hojas.append((nombre, dib())); mal += revisar_rotulos(nombre, ancho)
    if not NIVEL_PINTADO or abs(NIVEL_PINTADO[0] - c["litros"] / c["l_tanque"]) > .01: mal.append("hielo-pasos: el nivel dibujado del tanque no es el de la cuenta")
    if mal:
        print("NO SE DIBUJA. Rótulos:"); [print("  -", m) for m in mal]; sys.exit(1)
    for nombre, s in hojas:
        open(f"{dest}/{nombre}.svg", "w", encoding="utf-8").write(s)
    print("Todo comprobado. Cuentas:")
    for k, v in c.items(): print(f"  {k}: {v:.3f}")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
