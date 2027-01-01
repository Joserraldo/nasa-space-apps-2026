"""Baños: una sola tabla de medidas; de ella salen la planta, el corte, el ciclo del agua, las cuentas y las comprobaciones.
Desde colonia-marte/:  python docs/colonia-real/bano_plano.py docs/colonia-real   (solo biblioteca estándar)
Metros y litros. Origen = centro de la sala común: x = este, y = norte, z = alto desde el piso.
Dentro del módulo: u = metros desde la pared del lado de la sala hacia la casa; w = distancia al eje; lado +1 norte, -1 sur.
[N] NASA · [C] cuenta · [D] decisión de diseño · [S] sin fuente.
Si una comprobación falla, el programa lo dice y sale con error sin dibujar."""
import os, re, sys
from math import sqrt, pi, hypot, acos, cos, sin

# ---------- tabla de medidas ----------
R, EJE = 2.20, 0.55                    # [D] la misma cáscara de metal que soporte vital: radio y eje sobre el piso
L, TAPA_M = 2.90, 0.10                 # [D] largo por dentro y grueso de cada pared de punta
MARCO_X = -2.70                        # cara del marco oeste de la sala (SALA-COMUN)
MOD_ESTE = -4.25                       # [D] cara de afuera del módulo del lado de la sala
CASA_X = -8.85                         # [D] plano de la escotilla de la casa
CASA_MURO = 0.80                       # hueco 0,20 + pared 0,60 (CASA-PLANO)
ESC, HOJA_E = 1.44, 0.06               # escotillas: hoja de 1,44 (CASA-PLANO y SALA-COMUN), grueso [D]
CUELLO_W, CUELLO_H = 1.70, 2.40        # [D] cuellos tan anchos y altos como el marco de la sala
# bisagra: x, y, sentido en x hacia donde abre. Casa al norte (CASA-PLANO); sala al SUR (sala_comun_plano.py:54-57 y 536-539)
BISAGRAS = {"casa": (CASA_X, 0.72, +1), "sala": (MARCO_X - 0.04, -0.75, -1)}
# los cuatro vértices de la hoja abierta de la sala, copiados de caja(180, ...) de sala_comun_plano.py
HOJA_SALA = [(-4.18, -0.72), (-4.18, -0.78), (-2.74, -0.78), (-2.74, -0.72)]
PASO, TAB = 1.20, 0.05                 # [D] pasillo libre y grueso de tabiques
W0, W1 = PASO / 2 + TAB, 1.95          # los cuartos van de w = 0,65 a 1,95
H_PIE = 1.90                           # [D] alto mínimo donde alguien se para
CIL = 1.09                             # [N] persona con traje (SALA-COMUN, N8)
ADULTO_W, ELLA_W, ELLA_G = 0.66, 0.46, 0.34   # anchos [N STD p.333] y [D]; grueso de ella [D]
ALCANCE_Z, ALCANCE_H = (0.40, 1.40), 0.45     # [D] el de la sala común
VEL = 0.8                              # [S] m/s caminando de noche

CUARTOS = {"baño 1": (1, 0.0, 1.425), "baño 2": (1, 1.475, L), "lavado": (-1, 0.0, L)}
GIRO = {"baño 1": (0.80, 1.02, 0.70), "baño 2": (2.10, 1.02, 0.70), "lavado": (1.50, 1.10, 0.90)}   # [D] u, w, diámetro libre
def esp(u): return L - u
# nombre -> (cuarto, u0, u1, w0, w1, z0, z1)
MUEBLES = {
    "inodoro 1": ("baño 1", .25, .65, 1.35, 1.90, 0, .42),
    "lavamanos 1": ("baño 1", 1.175, 1.425, 1.20, 1.55, .55, .75),
    "barra 1": ("baño 1", 0, .06, 1.15, 1.70, .58, .62),
    "inodoro 2": ("baño 2", esp(.65), esp(.25), 1.35, 1.90, 0, .42),
    "lavamanos 2": ("baño 2", esp(1.425), esp(1.175), 1.20, 1.55, .55, .75),
    "barra 2": ("baño 2", esp(.06), L, 1.15, 1.70, .58, .62),
    "ducha": ("lavado", 0, .90, .70, 1.60, 0, .05),
    "tubo del agua": ("lavado", .93, 1.03, 1.45, 1.55, .40, 1.50),
    "banco": ("lavado", 1.10, 1.85, 1.58, 1.93, 0, .45),
    "lavamanos largo": ("lavado", 2.20, 2.82, 1.58, 1.93, .50, .70),
}
# espacio libre delante de cada cosa: pieza -> (u0, u1, w0, w1)
USO = {
    "inodoro 1": (.15, .75, .75, 1.35), "lavamanos 1": (.575, 1.175, .75, 1.35),
    "inodoro 2": (esp(.75), esp(.15), .75, 1.35), "lavamanos 2": (esp(1.175), esp(.575), .75, 1.35),
    "banco": (1.15, 1.75, .98, 1.58), "lavamanos largo": (2.20, 2.80, .98, 1.58), "ducha": (.10, .80, .80, 1.50),
}
# puertas corredizas dentro del tabique: nombre -> (cuarto, hueco, hoja cerrada, hoja abierta)
PUERTAS = {
    "puerta baño 1": ("baño 1", (.72, 1.41), (.705, 1.425), (0.0, .72)),
    "puerta baño 2": ("baño 2", (1.49, 2.18), (1.475, 2.195), (2.18, L)),
    "puerta lavado": ("lavado", (1.14, 1.83), (1.125, 1.845), (1.83, 2.55)),
}
# lo que ella toca: (qué, cuarto, (u, w, z), pies (u, w))
TOQUES = [
    ("tapa del inodoro 1", "baño 1", (.45, 1.42, .45), (.55, 1.10)), ("llave del lavamanos 1", "baño 1", (1.22, 1.35, .80), (.88, 1.32)),
    ("barra 1", "baño 1", (.05, 1.30, .60), (.42, 1.20)), ("cerrojo 1", "baño 1", (1.36, .66, .90), (1.12, .92)),
    ("tapa del inodoro 2", "baño 2", (esp(.45), 1.42, .45), (esp(.55), 1.10)), ("llave del lavamanos 2", "baño 2", (esp(1.22), 1.35, .80), (esp(.88), 1.32)),
    ("barra 2", "baño 2", (esp(.05), 1.30, .60), (esp(.42), 1.20)), ("cerrojo 2", "baño 2", (esp(1.36), .66, .90), (esp(1.12), .92)),
    ("botón de la ducha", "lavado", (.06, 1.15, 1.05), (.42, 1.15)), ("llave del tubo del agua", "lavado", (.98, 1.50, .80), (1.30, 1.38)),
    ("llave del lavamanos largo", "lavado", (2.51, 1.62, .80), (2.51, 1.28)), ("banco", "lavado", (1.45, 1.62, .45), (1.45, 1.30)),
    ("botón de la bomba", "pasillo", (2.86, .57, 1.00), (2.62, .35)),
]

# casa nueva (herramientas/casa_plano.py de José) y sala común (SALA-COMUN.md)
C_R, C_EJE, C_TAPA, C_RECTO, C_FONDO = 2.60, .90, .80, 6.50, 1.20
C_PASILLO, C_PANEL, C_CUARTO, C_TECHO, C_NHV_CUARTO = 1.00, .05, 2.10, 2.10, 6.88
S_MAX, S_PISO = 3.25, 2.65
S_NHV, S_LIBRE, S_BRUTO = 52.6, 64.6, 70.2   # sobre piso pisable, libre y bruto (sala_comun_plano.py, mesa puesta)
SV_D, SV_L = 4.4, 6.0

# agua: (qué, veces por persona y por día, L por vez, de dónde sale, a dónde va)
USOS = [
    ("manos", 6, 0.15, "limpia", "gris"),          # [D]
    ("dientes", 2, 0.15, "limpia", "gris"),        # [D]
    ("ducha", 1 / 3, 5.4, "limpia", "gris"),       # [D] un baño de 5,4 L cada tres días
    ("enjuague del inodoro", 6, 0.05, "limpia", "orina"),   # [C] 0,30 L/día, estación (CR-2006-213693, Tabla 4.4.2)
]
PERSONAS = 6
ORINA_L = 2.5 * 0.6                    # soporte-vital.ts: bebe 2,5 L y 0,6 sale como orina
FECAL_L = 0.091                        # agua en residuo sólido, L por persona y día (CR-2006-213693, p. 47)
RECUPERA = 0.98                        # [N] agua que recupera la estación con salmuera
# aire
Q_USO, Q_ESPERA = 25.0, 10.0           # L/s por baño: 25 en uso (ASHRAE 62.2); 10 en espera [D]
Q_ESPERA_LAVADO = 20.0                 # [D] el lavado es el doble de grande
RENDIJA = 0.015                        # [D] bajo cada puerta
CD, RHO = 0.65, 0.77                   # [S] coeficiente de la rendija; kg/m3 a 65 kPa y 22 °C [C]
# desagüe, bajo el piso
SUMIDERO = (1.30, 1.00, -0.75, -0.40)  # u, w (lado sur), z0, z1 del tanquecito
SUMIDERO_L = (0.50, 0.40)              # largo y ancho
FILTRO = (2.30, 0.40, -0.70, -0.35)    # ventilador y filtro de carbón, lado sur
PEND_MIN, DIAM, F_ROZ = 0.05, 0.04, 0.03   # [S] pendiente mínima, diámetro y rozamiento del caño
# cruces bajo el piso por los marcos de la sala: (nombre, corrido, z, diámetro). Los "ya" salen de SALA-COMUN
CRUCES_O = {"A4 (ya)": (0.0, -.22, .15), "E8 (ya)": (.30, -.085, .03), "gris": (-.30, -.045, .03), "orina": (-.45, -.045, .03), "limpia": (-.60, -.045, .03)}
CRUCES_N = {"A2 (ya)": (-.35, -.22, .15), "A2b (ya)": (.35, -.22, .15), "E1 (ya)": (-.15, -.085, .03), "D1 (ya)": (-.55, -.125, .03), "D2 (ya)": (-.70, -.125, .03),
            "W1 (ya)": (.15, -.045, .03), "W2 (ya)": (.55, -.045, .03), "W1b (ya)": (.70, -.045, .03), "gris": (-.30, -.045, .03), "orina": (-.45, -.045, .03), "limpia": (-.60, -.045, .03)}
ARCO = 2.10                            # [D] radio por el que los caños van bajo el piso de la sala

# ---------- lo que sale de la tabla ----------
X_E = MOD_ESTE - TAPA_M                # cara interior del lado de la sala
X_O = X_E - L
X_FUERA = (X_E + TAPA_M, X_O - TAPA_M)
X_CASA = CASA_X
def alcance(n):
    """hasta dónde llega la hoja abierta a 90 grados, hacia el módulo"""
    x, _, sx = BISAGRAS[n]
    return x + sx * ESC
def hoja_abierta(n):
    x, y, _ = BISAGRAS[n]
    return [(a, b) for a in (x, alcance(n)) for b in (y - HOJA_E / 2, y + HOJA_E / 2)]
def wx(u): return X_E - u
def alto(w): return EJE + sqrt(max(0, R * R - w * w))
def piso_medio(): return sqrt(R * R - EJE * EJE)
CASA_PUERTAS = {}                      # cuarto -> (x, y)
for _n, _i, _s in (("ella", 2, 1), ("cuarto 2", 1, 1), ("cuarto 3", 0, 1), ("cuarto 4", 2, -1), ("cuarto 5", 1, -1), ("cuarto 6", 0, -1)):
    a = C_TAPA + C_PANEL + _i * (C_CUARTO + C_PANEL)
    CASA_PUERTAS[_n] = (X_CASA - (a + .57), _s * (C_PASILLO / 2 + C_PANEL / 2))

def puerta_medio(n): a, b = PUERTAS[n][1]; return (a + b) / 2
def dentro(entrada_u, bano):
    """de una punta del módulo (u = 0 o u = L) a estar parado delante del inodoro"""
    um = puerta_medio("puerta " + bano); s = CUARTOS[bano][0]; u0, u1, a, b = USO["inodoro " + bano[-1]]
    return [(entrada_u, 0), (um, 0), (um, s * W0), (um, s * .95), ((u0 + u1) / 2, s * 1.05)]
def toque(que): return next(p for q, c, p, f in TOQUES if q == que)
def camino(cuarto, bano):
    """de la puerta del cuarto a estar parado delante del inodoro"""
    x, y = CASA_PUERTAS[cuarto]
    return [(x, y), (x, 0), (X_CASA, 0)] + [(wx(u), v) for u, v in dentro(L, bano)]
def largo(p): return sum(hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(p, p[1:]))

def ruta_canos():
    """los caños de agua en planta: la misma línea que se dibuja y se cuenta"""
    ang = [pi - i * pi / 2 / 20 for i in range(21)]
    return [(wx(SUMIDERO[0]), -.30), (-ARCO, -.30)] + [(ARCO * cos(a), ARCO * sin(a)) for a in ang] + [(-.30, 2.70), (-.30, 5.40)]

def lugares():
    """nombre -> (más cercano: peor cuarto, ocupado: peor cuarto, caños hasta soporte vital, pasa por la sala, qué mueve)"""
    hoy = -5.40   # escotilla de la casa en el plano general
    def medir(f):
        d = [[f(c, b) for b in ("baño 1", "baño 2")] for c in CASA_PUERTAS]
        return max(min(x) for x in d), max(max(x) for x in d)
    def a(c, b): return largo(camino(c, b))
    def b_(c, b):
        x, y = CASA_PUERTAS[c]; x += hoy - X_CASA
        fuera = largo([(x, y), (x, 0), (hoy, 0), (MARCO_X, 0), (-1.60, .40), (-.80, 1.60), (0, 2.70), (0, -MOD_ESTE + 0)])
        return fuera + TAPA_M + largo(dentro(0, b))
    fondo = X_CASA - (C_TAPA + C_RECTO + C_FONDO)
    def c_(c, b):
        x, y = CASA_PUERTAS[c]
        return largo([(x, y), (x, 0), (fondo - (X_FUERA[1] - X_CASA), 0)]) + TAPA_M + largo(dentro(0, b))
    canos = largo(ruta_canos())
    canos_b = (-MOD_ESTE + TAPA_M + L - SUMIDERO[0]) * 0 + (L - SUMIDERO[0]) + TAPA_M + 0.05
    canos_c = canos + (wx(SUMIDERO[0]) - (fondo - (X_FUERA[1] - X_CASA) - TAPA_M - SUMIDERO[0]))
    return {"A. entre la casa y la sala": (*medir(a), canos, "no", "la casa se corre al oeste"),
            "B. en el pasillo a soporte vital": (*medir(b_), canos_b, "sí, junto a la cocina", "soporte vital se corre al norte"),
            "C. detrás de la casa": (*medir(c_), canos_c, "no", "tapa la ventana de la casa")}

# conexiones permitidas (origen, uso, destino) -> por dónde pasa en el dibujo (caja, caja, qué agua)
def _por(caja, agua_que_sale, destino): return [("limpia", caja, "limpia"), (caja, destino, agua_que_sale)]
CONEXIONES = {
    ("limpia", "manos", "gris"): _por("lavamanos", "gris", "gris"),
    ("limpia", "dientes", "gris"): _por("lavamanos", "gris", "gris"),
    ("limpia", "ducha", "gris"): _por("ducha", "gris", "gris"),
    ("limpia", "enjuague del inodoro", "orina"): _por("inodoro", "orina", "proc_orina"),
    ("limpia", "beber", "cuerpo"): [("limpia", "personas", "limpia")],
    ("cuerpo", "orina", "orina"): [("personas", "inodoro", "orina"), ("inodoro", "proc_orina", "orina")],
    ("cuerpo", "sólido", "bidon"): [("personas", "inodoro", "solido"), ("inodoro", "bidon", "solido")],
    ("gris", "procesar", "limpia"): [("gris", "proc_agua", "usada"), ("proc_agua", "limpia", "limpia")],
    ("orina", "destilar", "limpia"): [("proc_orina", "proc_agua", "destilado"), ("proc_agua", "limpia", "limpia")],
    ("orina", "salmuera", "salmuera"): [("proc_orina", "bolsa", "salmuera")],
}
DE_PASO = ("lavamanos", "ducha", "inodoro", "personas", "gris", "proc_orina", "proc_agua")
def movimientos():
    """(de, uso, a, litros por día para seis)"""
    m = [(de, n, a, veces * lit * PERSONAS) for n, veces, lit, de, a in USOS]
    orina, fecal = ORINA_L * PERSONAS, FECAL_L * PERSONAS
    m += [("limpia", "beber", "cuerpo", orina + fecal), ("cuerpo", "orina", "orina", orina), ("cuerpo", "sólido", "bidon", fecal)]
    a_orina = sum(x[3] for x in m if x[2] == "orina"); a_gris = sum(x[3] for x in m if x[2] == "gris")
    m += [("gris", "procesar", "limpia", a_gris), ("orina", "destilar", "limpia", a_orina * RECUPERA), ("orina", "salmuera", "salmuera", a_orina * (1 - RECUPERA))]
    return m
def tramos():
    """flechas del dibujo: (caja, caja, qué agua) -> litros, sumando los movimientos que pasan por ahí"""
    o = {}
    for de, uso, a, l in movimientos():
        for t in CONEXIONES.get((de, uso, a), []): o[t] = o.get(t, 0) + l
    return o
def agua():
    m = movimientos(); ent = lambda n: sum(l for d, u, a, l in m if a == n); sal = lambda n: sum(l for d, u, a, l in m if d == n)
    f = {n: v * lit * PERSONAS for n, v, lit, *_ in USOS}
    lava = sum(f[n] for n, v, lit, de, a in USOS if a == "gris")
    return {"por uso": f, "gris": ent("gris"), "orina": ent("orina"), "orina_cuerpo": ORINA_L * PERSONAS, "enjuague": f["enjuague del inodoro"],
            "solido": ent("bidon"), "cuerpo": sal("cuerpo"), "destilado": sum(l for d, u, a, l in m if u == "destilar"),
            "salmuera": ent("salmuera"), "entra": sal("limpia"), "vuelve": ent("limpia"), "pierde": ent("salmuera") + ent("bidon"), "lava_persona": lava / PERSONAS}

def area_cuarto(a, b, n=400): return sum(alto(a + (i + .5) * (b - a) / n) for i in range(n)) * (b - a) / n
def volumen():
    circ = pi * R * R
    bajo = R * R * acos(EJE / R) - EJE * piso_medio()
    sobre = circ - bajo
    pasillo = area_cuarto(-PASO / 2, PASO / 2) * L
    cuartos = area_cuarto(W0, W1) * sum(u1 - u0 for _, u0, u1 in CUARTOS.values())
    cosas = sum((m[2] - m[1]) * (m[4] - m[3]) * (m[6] - m[5]) for m in MUEBLES.values())
    c_circ = pi * C_R ** 2
    c_bajo = C_R ** 2 * acos(C_EJE / C_R) - C_EJE * sqrt(C_R ** 2 - C_EJE ** 2)
    c_largo = C_RECTO + .9 * C_TAPA + 2 / 3 * C_FONDO
    v = {"baños": (circ * L, sobre * L, pasillo + cuartos - cosas),
         "casa": (c_circ * c_largo, (c_circ - c_bajo) * c_largo, 6 * C_NHV_CUARTO + C_PASILLO * C_TECHO * C_RECTO),
         "sala": (S_BRUTO, S_BRUTO, S_NHV)}
    um = [area_cuarto(W0, W1) * (u1 - u0) - sum((m[2] - m[1]) * (m[4] - m[3]) * (m[6] - m[5]) for m in MUEBLES.values() if m[0] == k) for k, (_, u0, u1) in CUARTOS.items()]
    return v, dict(zip(CUARTOS, um))

def aire():
    """por recinto: presión en uso y en espera (Pa) y renovaciones por hora en uso y en espera"""
    _, cu = volumen(); o = {}
    for n, (c, (h0, h1), *_) in PUERTAS.items():
        a = CD * (h1 - h0) * RENDIJA
        esp_ = Q_ESPERA_LAVADO if c == "lavado" else Q_ESPERA
        dp = lambda q: .5 * RHO * (q / 1000 / a) ** 2
        o[c] = (dp(Q_USO), dp(esp_), Q_USO * 3.6 / cu[c], esp_ * 3.6 / cu[c])
    return o

def fisica():
    h = 2.0; o = {}
    for n, g in (("marte", 3.71), ("tierra", 9.81)):
        v0 = 2.0
        o[n] = ((sqrt(v0 * v0 + 2 * g * h) - v0) / g, sqrt(v0 * v0 + 2 * g * h), sqrt(v0 / sqrt(v0 * v0 + 2 * g * h)), sqrt(8 * g * (DIAM / 4) * PEND_MIN / F_ROZ))
    return o

def desagues():
    """(desde, caída, distancia, pendiente) hasta la boca del sumidero"""
    su, sw, z0, z1 = SUMIDERO; o = []
    for n, u, w, s in (("ducha", .45, 1.15, -1), ("lavamanos largo", 2.51, 1.70, -1), ("lavamanos 1", 1.30, 1.22, 1), ("lavamanos 2", esp(1.30), 1.22, 1)):
        dist = hypot(u - su, s * w + sw)
        o.append((n, -.08 - z1, dist, (-.08 - z1) / dist))
    return o

# ---------- comprobaciones ----------
def solapa(a, b): return min(a[1], b[1]) - max(a[0], b[0]) > .004 and min(a[3], b[3]) - max(a[2], b[2]) > .004
def comprobar():
    mal = []
    nom = list(MUEBLES)
    for i, a in enumerate(nom):
        for b in nom[i + 1:]:
            A, B = MUEBLES[a], MUEBLES[b]
            if CUARTOS[A[0]][0] == CUARTOS[B[0]][0] and solapa(A[1:5], B[1:5]) and min(A[6], B[6]) - max(A[5], B[5]) > .004: mal.append(f"muebles encimados: {a} y {b}")
    for n, (c, u0, u1, w0, w1, z0, z1) in MUEBLES.items():
        s, a, b = CUARTOS[c]
        if u0 < a - .001 or u1 > b + .001 or w0 < W0 - .001 or w1 > W1 + .001: mal.append(f"{n} se sale de {c}")
        if z1 > alto(w1) - .05: mal.append(f"{n} toca el techo curvo")
    for n, (u0, u1, w0, w1) in USO.items():
        c = MUEBLES[n][0]; s, a, b = CUARTOS[c]
        if u0 < a - .001 or u1 > b + .001 or w0 < W0 - .001 or w1 > W1: mal.append(f"uso de {n}: se sale de {c}")
        if min(u1 - u0, w1 - w0) < .599 and n != "ducha": mal.append(f"uso de {n}: menos de 0,60")
        if alto(w1) < H_PIE and n != "ducha": mal.append(f"uso de {n}: techo a {alto(w1):.2f}")
        for m, M in MUEBLES.items():
            if m != n and CUARTOS[M[0]][0] == s and solapa((u0, u1, w0, w1), M[1:5]): mal.append(f"uso de {n}: estorba {m}")
    if alto(MUEBLES["ducha"][4]) < 2.0 or MUEBLES["ducha"][2] - MUEBLES["ducha"][1] < .85: mal.append("la ducha no tiene 2,00 de alto o 0,85 de lado")
    for c, (u, w, d) in GIRO.items():
        s, a, b = CUARTOS[c]; r = d / 2
        if u - r < a - .001 or u + r > b + .001 or w - r < W0 - .001 or w + r > W1: mal.append(f"giro de {c}: toca una pared")
        for m, M in MUEBLES.items():
            if CUARTOS[M[0]][0] == s and M[6] > .10 and hypot(u - min(max(u, M[1]), M[2]), w - min(max(w, M[3]), M[4])) < r - .004: mal.append(f"giro de {c}: toca {m}")
    abiertas = []
    for n, (c, (h0, h1), (c0, c1), (o0, o1)) in PUERTAS.items():
        s, a, b = CUARTOS[c]
        if h1 - h0 < ADULTO_W: mal.append(f"{n}: hueco de {h1-h0:.2f}, un adulto mide {ADULTO_W}")
        if h0 < a or h1 > b: mal.append(f"{n}: el hueco se sale de {c}")
        if c0 > h0 - .01 or c1 < h1 + .01: mal.append(f"{n}: la hoja cerrada no tapa el hueco")
        if abs((o1 - o0) - (c1 - c0)) > .001: mal.append(f"{n}: la hoja cambia de largo")
        if o0 < -.001 or o1 > L + .001: mal.append(f"{n}: la hoja abierta atraviesa la pared de punta")
        if min(o1, h1) - max(o0, h0) > .011: mal.append(f"{n}: abierta tapa su hueco")
        for m, sm, p0, p1 in abiertas:
            if sm == s and min(o1, p1) - max(o0, p0) > .004: mal.append(f"{n} y {m} chocan al abrirse")
        abiertas.append((n, s, o0, o1))
    for n, (c, (h0, h1), *_) in PUERTAS.items():
        for m, (c2, _h, _c, (o0, o1)) in PUERTAS.items():
            if n != m and CUARTOS[c][0] == CUARTOS[c2][0] and min(o1, h1) - max(o0, h0) > .011: mal.append(f"{m} abierta tapa {n}")
    if PASO < CIL: mal.append(f"pasillo de {PASO}: no pasa el cilindro de {CIL}")
    if PASO < ADULTO_W + ELLA_W: mal.append("en el pasillo no se cruzan un adulto y ella")
    if alto(PASO / 2) < 2.0: mal.append("pasillo bajo")
    # caminos de noche: cada punto dentro de algo que se pisa, con su medio ancho
    r = ELLA_G / 2
    for cuarto, (dx, dy) in CASA_PUERTAS.items():
        for bano in ("baño 1", "baño 2"):
            s, a, b = CUARTOS[bano]; h0, h1 = PUERTAS["puerta " + bano][1]
            zonas = [(X_CASA - C_TAPA - C_RECTO, X_CASA, -C_PASILLO / 2, C_PASILLO / 2), (X_CASA, X_O, -.60, .60), (X_O, X_E, -PASO / 2, PASO / 2),
                     (dx - .35, dx + .35, min(0, dy), max(0, dy)),
                     (wx(h1), wx(h0), *sorted((s * (PASO / 2 - r), s * (W0 + r)))), (wx(b), wx(a), *sorted((s * W0, s * W1)))]
            p = camino(cuarto, bano)
            for q0, q1 in zip(p, p[1:]):
                n = int(hypot(q1[0] - q0[0], q1[1] - q0[1]) / .03) + 1
                for i in range(n + 1):
                    x, y = q0[0] + (q1[0] - q0[0]) * i / n, q0[1] + (q1[1] - q0[1]) * i / n
                    if not any(z[0] - .001 <= x <= z[1] + .001 and z[2] - .001 <= y <= z[3] + .001 for z in zonas): mal.append(f"camino {cuarto} a {bano}: sale del paso en ({x:.2f}, {y:.2f})"); break
                    u = X_E - x
                    if y * s > W0 and any(M[0] == bano and M[6] > .10 and M[1] - r < u < M[2] + r and M[3] - r < y * s < M[4] + r for M in MUEBLES.values()): mal.append(f"camino {cuarto} a {bano}: choca un mueble"); break
                else: continue
                break
            if largo(p) / VEL > 20: mal.append(f"camino {cuarto} a {bano}: {largo(p)/VEL:.0f} s, más de 20")
    for que, c, (u, w, z), (pu, pw) in TOQUES:
        d = hypot(u - pu, w - pw)
        if not ALCANCE_Z[0] <= z <= ALCANCE_Z[1] or d > ALCANCE_H: mal.append(f"{que}: a {d:.2f} y {z:.2f} de alto")
        if c != "pasillo":
            s, a, b = CUARTOS[c]
            if not (a + r <= pu <= b - r and W0 + r - .03 <= pw <= W1 - r): mal.append(f"{que}: los pies no caben en {c}")
            for m, M in MUEBLES.items():
                if M[0] == c and M[6] > .10 and M[1] - .12 < pu < M[2] + .12 and M[3] - .12 < pw < M[4] + .12: mal.append(f"{que}: los pies dentro de {m}")
    # reglas de NASA y del encargo
    if sum(1 for n in MUEBLES if n.startswith("inodoro")) < 2: mal.append("menos de dos baños")
    if any(MUEBLES[n][0] == MUEBLES["ducha"][0] for n in MUEBLES if n.startswith("inodoro")): mal.append("la ducha y un inodoro comparten cuarto (V2 7101)")
    cocina = (1.73, 1.73)
    d_coc = min(abs(wx(puerta_medio(p)) - MARCO_X) + hypot(cocina[0] - MARCO_X, cocina[1]) for p in ("puerta baño 1", "puerta baño 2"))
    if d_coc < 5: mal.append(f"a {d_coc:.1f} m de la cocina")
    if min(largo(camino(c, b)) for c in CASA_PUERTAS for b in ("baño 1", "baño 2")) < 3: mal.append("un cuarto queda a menos de 3 m de un inodoro")
    # encaje: sala, módulo y casa, cada uno con su posición declarada
    sep_sala = -S_MAX - X_FUERA[0]; sep_casa = X_FUERA[1] - (CASA_X + CASA_MURO)
    if sep_sala < .15: mal.append(f"el módulo toca la tela de la sala (separación {sep_sala:.2f})")
    if sep_casa < -.001: mal.append(f"el módulo se mete en la pared de la casa (separación {sep_casa:.2f})")
    mios = sorted((round(a, 3), round(b, 3)) for a, b in hoja_abierta("sala"))
    if mios != sorted(HOJA_SALA): mal.append(f"la hoja de la sala no coincide con la del plano de la sala: {mios}")
    for n, (x, y, sx) in BISAGRAS.items():
        a = alcance(n)
        choca = a > X_FUERA[1] - .05 if sx > 0 else a < X_FUERA[0] + .05
        if choca: mal.append(f"la hoja de la escotilla de la {n}, abierta, invade el módulo (llega a x {a:.2f})")
        if abs(y) + HOJA_E / 2 > CUELLO_W / 2 - .02: mal.append(f"la hoja de la escotilla de la {n} no cabe en el cuello")
        if abs(y) - HOJA_E / 2 + CUELLO_W / 2 < CIL: mal.append(f"con la escotilla de la {n} abierta no se pasa")
    if ESC > CUELLO_H: mal.append("la hoja no cabe de alto en el cuello")
    for nombre, cr in (("oeste", CRUCES_O), ("norte", CRUCES_N)):
        k = list(cr)
        for i, a in enumerate(k):
            y, z, d = cr[a]
            if abs(y) + d / 2 > .85 or z + d / 2 > -.029 or z - d / 2 < -.30: mal.append(f"marco {nombre}: {a} no cabe bajo el piso")
            for b in k[i + 1:]:
                y2, z2, d2 = cr[b]
                if ("ya" not in a or "ya" not in b) and hypot(y - y2, z - z2) < (d + d2) / 2: mal.append(f"marco {nombre}: {a} choca con {b}")
    # caminos de los caños dentro de la sala
    if not (1.9 <= ARCO <= S_PISO - .3): mal.append("el arco de los caños se sale del piso o cruza por el centro")
    # agua: solo las conexiones permitidas, y todas
    hay = [(de, u, a) for de, u, a, l in movimientos()]
    for c in hay:
        if c not in CONEXIONES: mal.append(f"conexión de agua no permitida: {c[0]} -> {c[1]} -> {c[2]}")
    for c in CONEXIONES:
        if c not in hay: mal.append(f"falta el movimiento de agua {c[0]} -> {c[1]} -> {c[2]}")
    if any(l < 0 for *_, l in movimientos()): mal.append("agua negativa")
    m = movimientos()
    for n in ("gris", "orina", "cuerpo"):
        x = sum(l for d, u, a, l in m if a == n) - sum(l for d, u, a, l in m if d == n)
        if abs(x) > 1e-6: mal.append(f"el balance de agua no cierra en {n}: sobran {x:.2f} L")
    g = agua()
    if abs(g["entra"] - g["vuelve"] - g["pierde"]) > 1e-6: mal.append("el balance de agua no cierra")
    aqui = os.path.dirname(os.path.abspath(__file__))
    ts = open(os.path.join(aqui, "..", "..", "src", "game", "soporte-vital.ts"), encoding="utf8").read()
    k = lambda n: float(re.search(rf"const {n} = ([\d.]+)", ts).group(1))
    if abs(g["lava_persona"] - k("LAVADO_L_DIA")) > .001: mal.append(f"lavado {g['lava_persona']:.2f} L por persona y soporte-vital.ts usa {k('LAVADO_L_DIA')}")
    if abs(RECUPERA - k("RECUPERA_CON_SALMUERA")) > 1e-6: mal.append(f"la orina se recupera al {RECUPERA} y soporte-vital.ts usa {k('RECUPERA_CON_SALMUERA')}")
    if "v.usadaL -= delUsada; v.limpiaL += delUsada;" not in ts: mal.append("soporte-vital.ts ya no devuelve entera el agua usada: revisar el balance")
    if abs(k("BEBE_L_DIA") * k("ORINA_DE_LO_BEBIDO") - ORINA_L) > .001: mal.append("la orina no es la de soporte-vital.ts")
    ducha = next(x[2] for x in USOS if x[0] == "ducha")
    su, sw, z0, z1 = SUMIDERO
    cap = SUMIDERO_L[0] * SUMIDERO_L[1] * (z1 - z0) * 1000
    if cap < 2 * ducha: mal.append(f"el tanquecito guarda {cap:.0f} L: menos de dos duchas")
    for nombre, (u, w, za, zb) in (("tanquecito", SUMIDERO), ("filtro", FILTRO)):
        if za < -(alto(w) - 2 * EJE) or zb > -.10: mal.append(f"{nombre}: no cabe bajo el piso")
    if abs(SUMIDERO[0] - FILTRO[0]) < .50: mal.append("el tanquecito y el filtro se enciman")
    for n, caida, dist, p in desagues():
        if p < PEND_MIN * 9.81 / 3.71: mal.append(f"desagüe de {n}: pendiente {p*100:.0f} %, menos de {PEND_MIN*981/3.71:.0f}")
    # aire
    for c, (dp_u, dp_e, ren_u, ren_e) in aire().items():
        if not 1 <= dp_u <= 10: mal.append(f"{c}: presión en uso {dp_u:.1f} Pa, fuera de 1 a 10")
        if dp_e < .3: mal.append(f"{c}: presión en espera {dp_e:.2f} Pa, no sostiene el sentido del aire")
        if dp_e > 10: mal.append(f"{c}: presión en espera {dp_e:.1f} Pa, demasiada para una puerta de niño")
        if ren_e < 8: mal.append(f"{c}: {ren_e:.1f} renovaciones por hora en espera")
    v, _ = volumen()
    for n, (p, s, h) in v.items():
        if not h <= s <= p + .001: mal.append(f"volumen de {n} incoherente")
    return mal

# ---------- dibujo ----------
T, G, FONDO, TIERRA, BORDE, AZUL, GRIS, NAR, VER, ROSA, AMA, MAR, OCRE, MAD = "#1f2a44", "#566072", "#f5f1e6", "#ecd2bc", "#a9714b", "#2d7fb8", "#8b8f9e", "#c85a38", "#2e7d4f", "#c01870", "#d9ac2c", "#8a5a3c", "#8f9a4e", "#e2a26f"
TEXTOS, PINTADOS = [], []
def txt(x, y, s, t=22, c=T, w=400, a="start", halo=True):
    an = len(s) * t * (.56 if w >= 600 else .52)
    x0 = x - (an / 2 if a == "middle" else an if a == "end" else 0)
    TEXTOS.append((x0, y - t * .76, x0 + an, y + t * .2, s))
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{t}" fill="{c}" font-weight="{w}" text-anchor="{a}"' + (f' stroke="#fffef8" stroke-width="5" paint-order="stroke"' if halo else "") + f'>{s}</text>'
def rect(x, y, w, h, f="#fff", b=T, g=3, r=6, mas=""): return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{f}" stroke="{b}" stroke-width="{g}" {mas}/>'
def linea(p, c=T, g=3, dash="", mas=""): return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="none" stroke="{c}" stroke-width="{g}" stroke-linejoin="round" stroke-dasharray="{dash}" {mas}/>'
def disco(x, y, r, f, b=T, g=3, mas=""): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{f}" stroke="{b}" stroke-width="{g}" {mas}/>'
def poli(p, f, b=T, g=3, mas=""): return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="{f}" stroke="{b}" stroke-width="{g}" stroke-linejoin="round" {mas}/>'
def punta(x, y, dx, dy, c, t=16):
    n = hypot(dx, dy); dx, dy = dx / n, dy / n
    return poli([(x + dx * t, y + dy * t), (x - dy * t * .7, y + dx * t * .7), (x + dy * t * .7, y - dx * t * .7)], c, c, 1)
def num(x, y, n, c=T):
    return disco(x, y, 18, c, "#fff", 2) + txt(x, y + 7, str(n), 20, "#fff", 700, "middle", False)
def cota(x1, y1, x2, y2, s, t=21, dx=0, dy=0):
    v = abs(x2 - x1) < 1; e = 9; m = ((x1 + x2) / 2 + dx, (y1 + y2) / 2 + dy)
    o = linea([(x1, y1), (x2, y2)], G, 2)
    for x, y in ((x1, y1), (x2, y2)): o += linea([(x - e, y), (x + e, y)] if v else [(x, y - e), (x, y + e)], G, 2)
    return o + txt(m[0] + (10 if v else 0), m[1] + (7 if v else -9), s, t, T, 700, "start" if v else "middle")
def hoja(w, h, titulo, sub, cuerpo): return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="Segoe UI, Arial, sans-serif">
<defs><pattern id="t" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="{TIERRA}"/><circle cx="6" cy="6" r="2.6" fill="#bf7c5b"/><circle cx="19" cy="18" r="2" fill="#cf9676"/></pattern></defs>
<rect width="{w}" height="{h}" fill="{FONDO}"/>{(txt(60, 72, titulo, 42, T, 700, halo=False) + txt(60, 112, sub, 22, G, halo=False)) if titulo else ""}{cuerpo}</svg>'''
f1 = lambda v, d=1: f"{v:.{d}f}".replace(".", ",")
COLOR = {"inodoro": "#ffffff", "lavamanos": "#cfe0ee", "barra": NAR, "ducha": "#dcebf6", "tubo": AZUL, "banco": MAD}
def persona(x, piso, k, alt, cuerpo, pelo):
    """silueta vestida, de pie"""
    Y = lambda z: piso - z * k; c = alt * (.17 if alt < 1.5 else .135) / 2; a = .14 * k * alt / 1.4; h = alt - 2 * c
    o = rect(x - a * .9, Y(alt * .47), a * .8, alt * .47 * k, "#2c4a93", T, 3, 8) + rect(x + a * .1, Y(alt * .47), a * .8, alt * .47 * k, "#2c4a93", T, 3, 8)
    return o + rect(x - a * 1.15, Y(h), a * 2.3, (h - alt * .45) * k, cuerpo, T, 3, 16) + disco(x, Y(alt - c), c * k, pelo, T, 3)

def planta():
    o = ""
    # --- arriba: la colonia cerca de los baños ---
    k = 112; X = lambda x: 2010 + x * k; Y = lambda y: 640 - y * k
    o += txt(60, 165, "Dónde va y cómo se llega de noche", 30, T, 700)
    # sala
    o += disco(X(0), Y(0), S_MAX * k, "#eef4ee", T, 7) + disco(X(0), Y(0), .70 * k, "#f0d3ad", T, 3) + txt(X(0), Y(0) + 8, "mesa", 22, T, 700, "middle")
    o += poli([(X(.95), Y(2.05)), (X(2.05), Y(.95)), (X(2.45), Y(1.35)), (X(1.35), Y(2.45))], "#cfe0ee") + txt(X(1.10), Y(1.05), "cocina", 22, T, 700, "middle")
    o += txt(X(0), Y(-1.9), "sala común", 28, T, 700, "middle")
    o += rect(X(-1.1), Y(5.40), 2.2 * k, 2.20 * k, "#efe3c4") + txt(X(.42), Y(3.65), "a soporte vital", 22, T, 700, "middle")
    # casa
    cx0 = X_CASA - C_TAPA - C_RECTO - C_FONDO
    o += rect(X(cx0), Y(C_R), (X_CASA - cx0) * k, 2 * C_R * k, "#d9e6dc", T, 6, 90)
    o += rect(X(X_CASA - C_TAPA - C_RECTO), Y(C_PASILLO / 2), C_RECTO * k, C_PASILLO * k, "#fffef8", "none", 0, 0)
    for i in range(3):
        a = C_TAPA + C_PANEL + i * (C_CUARTO + C_PANEL)
        for s in (-1, 1): o += rect(X(X_CASA - a - C_CUARTO), Y(2.35 if s > 0 else -.55), C_CUARTO * k, 1.80 * k, "#fffef8", T, 2.5, 4)
    for n, (x, y) in CASA_PUERTAS.items():
        s = 1 if y > 0 else -1
        o += linea([(X(x - .35), Y(y)), (X(x + .35), Y(y))], AZUL, 8) + txt(X(x - .48), Y(s * 1.45) + 8, n, 22, T, 700, "middle")
    o += txt(X(cx0 + 2.6), Y(-C_R) + 34, "casa nueva (plano de José)", 26, T, 700, "middle")
    # cuellos y módulo
    for a, b in ((X_CASA, X_FUERA[1]), (X_FUERA[0], MARCO_X)): o += rect(X(a), Y(CUELLO_W / 2), (b - a) * k, CUELLO_W * k, "#fffaf0", T, 3, 0)
    o += rect(X(X_FUERA[1]), Y(R), (X_FUERA[0] - X_FUERA[1]) * k, 2 * R * k, "#e6e7ec", T, 6, 30)
    for n, (s, a, b) in CUARTOS.items():
        o += rect(X(wx(b)), Y(W1 if s > 0 else -W0), (b - a) * k, (W1 - W0) * k, "#fffef8", T, 2, 3)
        o += txt(X(wx((a + b) / 2)), Y(s * 1.45) + 7, n, 22, T, 700, "middle")
    for n, (hx, hy, s_) in BISAGRAS.items():
        lado = 1 if hy > 0 else -1
        o += linea([(X(hx), Y(.72)), (X(hx), Y(-.72))], NAR, 3, "6 7")
        o += linea([(X(hx), Y(hy)), (X(alcance(n)), Y(hy))], NAR, 9)
        o += linea([(X(hx + s_ * ESC * sin(i * pi / 40)), Y(hy - lado * ESC * cos(i * pi / 40))) for i in range(21)], NAR, 2.5, "7 6")
        PINTADOS.append(f"escotilla de la {n} abierta")
    # caminos de noche
    for c in CASA_PUERTAS:
        for b in ("baño 1", "baño 2"): o += linea([(X(x), Y(y)) for x, y in camino(c, b)], ROSA, 3.5, "3 8", 'stroke-linecap="round"')
    # caños de agua, bajo el piso
    o += linea([(X(x), Y(y)) for x, y in ruta_canos()], OCRE, 7, "16 9")
    la = lugares()["A. entre la casa y la sala"]
    o += txt(60, 1000, f"Rosa: de cada cuarto al baño, sin pasar por la cocina ni salir del aire. Peor cuarto: {f1(la[0])} m al más cercano; {f1(la[1])} m si está ocupado ({la[1]/VEL:.0f} s).", 24, ROSA, 700)
    o += txt(60, 1038, f"Naranja: hojas de las escotillas abiertas y su barrido. Ocre: caños de agua bajo el piso, {f1(la[2])} m hasta soporte vital.", 22, G)
    o += txt(60, 1074, f"La escotilla de la casa queda a {f1(-X_CASA,2)} m del centro de la sala (en el plano general, a 5,40).", 22, G)
    # --- abajo: el módulo ---
    K = 330; U = lambda u: 1180 - u * K; V = lambda y: 1950 - y * K
    o += txt(60, 1165, "El módulo de los baños, visto desde arriba", 30, T, 700)
    mitad = piso_medio()
    o += rect(U(L + TAPA_M), V(mitad), (L + 2 * TAPA_M) * K, 2 * mitad * K, "#e6e7ec", T, 7, 20) + rect(U(L), V(mitad) + 8, L * K, 2 * mitad * K - 16, "#fffef8", T, 2, 4)
    for s in (-1, 1): o += linea([(U(0), V(s * W1)), (U(L), V(s * W1))], GRIS, 2, "8 7")
    for x in (-TAPA_M / 2, L + TAPA_M / 2): o += rect(U(x) - 17, V(PASO / 2), 34, PASO * K, "#fffef8", "none", 0, 0)
    # tabiques y puertas
    o += rect(U(1.475), V(W1), .05 * K, (W1 - W0) * K, T, T, 1, 0)
    for s in (-1, 1):
        huecos = [PUERTAS[n][1] for n in PUERTAS if CUARTOS[PUERTAS[n][0]][0] == s]
        u = 0
        for a, b in sorted(huecos) + [(L, L)]:
            if a > u: o += rect(U(a), V(s * W0 if s > 0 else -PASO / 2), (a - u) * K, TAB * K, T, T, 1, 0)
            u = b
    for n, (c, hueco, cer, ab) in PUERTAS.items():
        s = CUARTOS[c][0]; y = V(s * (PASO / 2 + TAB / 2))
        o += linea([(U(cer[0]), y), (U(cer[1]), y)], AZUL, 9) + linea([(U(ab[0]), y + s * 16), (U(ab[1]), y + s * 16)], AZUL, 4, "9 7"); PINTADOS.append(n)
    for n, (u0, u1, w0, w1) in USO.items():
        s = CUARTOS[MUEBLES[n][0]][0]
        o += rect(U(u1), V(max(s * w0, s * w1)), (u1 - u0) * K, (w1 - w0) * K, "none", GRIS, 1.5, 3, 'stroke-dasharray="6 6"')
    for c, (u, w, d) in GIRO.items(): o += disco(U(u), V(CUARTOS[c][0] * w), d / 2 * K, "none", VER, 3, 'stroke-dasharray="10 7"')
    for n, (c, u0, u1, w0, w1, z0, z1) in MUEBLES.items():
        s = CUARTOS[c][0]; col = COLOR[n.split()[0]]
        o += rect(U(u1), V(max(s * w0, s * w1)), (u1 - u0) * K, (w1 - w0) * K, col, T, 3, 40 if n.startswith("inodoro") else 6); PINTADOS.append(n)
        if n.startswith("lavamanos"): o += disco(U((u0 + u1) / 2), V(s * (w0 + w1) / 2), 26, "#fffef8", AZUL, 3)
    # luz de noche y barra de luz
    for s in (-1, 1): o += linea([(U(0), V(s * .54)), (U(L), V(s * .54))], AMA, 6, "4 22", 'stroke-linecap="round"')
    PINTADOS.append("luz de noche")
    # recorrido de noche dentro
    for b in ("baño 1", "baño 2"):
        p = camino("ella", b)[3:]
        o += linea([(U(X_E - x), V(y)) for x, y in p], ROSA, 4, "3 9", 'stroke-linecap="round"') + punta(U(X_E - p[-1][0]), V(p[-1][1]), U(X_E - p[-1][0]) - U(X_E - p[-2][0]), V(p[-1][1]) - V(p[-2][1]), ROSA, 14)
    bx, by = U(2.86), V(.57); o += disco(bx, by, 15, VER, "#fff", 3); PINTADOS.append("botón de la bomba")
    for n, p in (("1", (U(.56), V(1.62))), ("2", (U(esp(.45)), V(1.62))), ("3", (U(1.30), V(1.20))), ("4", (U(esp(1.30)), V(1.20))), ("5", (U(.65), V(-1.15))), ("6", (U(.98), V(-1.36))), ("7", (U(1.47), V(-1.77))), ("8", (U(2.51), V(-1.78))), ("9", (U(2.68), V(.47)))):
        o += num(*p, n)
    o += txt(U(.85), V(-.25) + 8, "a la sala", 24, G, 700, "middle") + txt(U(2.45), V(-.25) + 8, "a la casa", 24, G, 700, "middle")
    o += linea([(U(.45), V(mitad - .03)), (U(.45), V(-mitad + .03))], T, 2.5, "22 8 4 8") + txt(U(.45) - 14, V(2.02) + 8, "A", 26, T, 700, "end") + txt(U(.45) - 14, V(-2.02) + 8, "A", 26, T, 700, "end")
    for y_ in (2.02, -2.02): o += linea([(U(.45), V(y_)), (U(.45) + 48, V(y_))], T, 4) + punta(U(.45) + 46, V(y_), 1, 0, T, 16)
    bu, bw, _ = toque("botón de la ducha"); o += disco(U(bu) - 4, V(CUARTOS["lavado"][0] * bw), 15, VER, "#fff", 3); PINTADOS.append("botón de la ducha")
    o += txt(U(.95), V(1.74) + 8, "baño 1", 24, T, 700, "middle") + txt(U(esp(.95)), V(1.74) + 8, "baño 2", 24, T, 700, "middle") + txt(U(1.45), V(-.90) + 6, "lavado", 24, T, 700, "middle")
    o += cota(U(L), V(-mitad) + 45, U(0), V(-mitad) + 45, f"{f1(L,2)} por dentro") + cota(U(L + TAPA_M), V(-mitad) + 92, U(-TAPA_M), V(-mitad) + 92, f"{f1(L+2*TAPA_M,2)} con las paredes")
    o += cota(U(1.425), V(mitad) - 28, U(0), V(mitad) - 28, "1,43") + cota(U(L), V(mitad) - 28, U(1.475), V(mitad) - 28, "1,43")
    o += cota(U(-.20), V(PASO / 2), U(-.20), V(-PASO / 2), f1(PASO, 2)) + cota(U(-.20), V(W1), U(-.20), V(W0), f1(W1 - W0, 2)) + cota(U(-.20), V(-W0), U(-.20), V(-W1), f1(W1 - W0, 2)) + cota(U(-.42), V(mitad), U(-.42), V(-mitad), f"{f1(2*mitad,2)} de piso")
    a, b = PUERTAS["puerta baño 1"][1]; o += cota(U(b), V(.30), U(a), V(.30), f"puerta {f1(b-a,2)}", 20)
    lx = 1500; o += txt(lx, 1250, "Qué es cada cosa (medidas [D])", 30, T, 700)
    filas = [("1 y 2", "Inodoro de aire", "Separa la orina; al levantar la tapa arranca el ventilador"),
             ("3 y 4", "Lavamanos chico", "Uno en cada baño, con barra al otro lado"),
             ("5", "Ducha compacta, 0,90 × 0,90", "Para los seis; botón verde, 5,4 L cada tres días"),
             ("6", "Tubo transparente del agua", "Muestra cuánta agua queda para esta ducha"),
             ("7", "Banco para cambiarse", "0,45 de alto"),
             ("8", "Lavamanos largo", "Dientes y manos; se usa de a uno"),
             ("9", "Botón de la bomba", "Manda el agua usada a soporte vital")]
    y = 1310
    for n, a, b in filas:
        o += txt(lx, y, n, 24, NAR, 700) + txt(lx + 90, y, a, 24, T, 700) + txt(lx + 90, y + 30, b, 20, G); y += 82
    y += 20
    for est, c, s in (("linea", AZUL, "Puerta corrediza, cerrojo que se abre desde afuera (punteada: abierta)"), ("circ", VER, "Giro libre"), ("caja", GRIS, "Espacio libre para usar cada cosa"),
                      ("luz", AMA, "Luz de noche en el piso"), ("cam", ROSA, "Camino desde los cuartos"), ("largo", T, "A – A: el corte; las flechas, hacia dónde se mira"), ("largo", GRIS, "Línea cortada larga: más allá, techo bajo (menos de 1,57)")):
        if est == "circ": o += disco(lx + 30, y - 8, 17, "none", c, 3, 'stroke-dasharray="10 7"')
        elif est == "caja": o += rect(lx + 6, y - 24, 48, 30, "none", c, 2, 3, 'stroke-dasharray="6 6"')
        else: o += linea([(lx + 4, y - 8), (lx + 58, y - 8)], c, 8 if est == "linea" else 2 if est == "largo" else 5, "" if est == "linea" else "8 7" if est == "largo" else "4 14", 'stroke-linecap="round"')
        o += txt(lx + 78, y, s, 20, G); y += 48
    o += linea([(lx, 2560), (lx + K, 2560)], T, 5) + txt(lx + K / 2, 2545, "1 m", 22, T, 700, "middle")
    return hoja(2450, 2780, "Los baños: planta", "A escala, en metros. Un módulo de metal en el lugar del pasillo entre la casa y la sala. Propuesta, sin aprobar.", o)

def corte():
    o = ""; k = 330; cx, piso = 920, 1160          # mirando hacia la sala (u decreciente)
    Y = lambda z: piso - z * k; X = lambda y: cx - y * k     # mirando hacia la sala: el norte queda a la izquierda
    o += disco(cx, Y(EJE), (R + .30) * k, "url(#t)", BORDE, 3) + disco(cx, Y(EJE), R * k, "#fffef8", T, 10)
    m = piso_medio()
    o += rect(X(m), Y(0), 2 * m * k, .05 * k, "#c9cbd3", T, 3, 0)
    for y in (W0, -W0, ): o += linea([(X(y - (.025 if y > 0 else -.025)), Y(0)), (X(y - (.025 if y > 0 else -.025)), Y(alto(W0)))], T, .05 * k)
    for s in (-1, 1): o += linea([(X(s * W1), Y(0)), (X(s * W1), Y(alto(W1)))], GRIS, 3, "9 7")
    # inodoro (norte) y ducha (sur)
    n = MUEBLES["inodoro 1"]; o += rect(X(n[4]), Y(.42), (n[4] - n[3]) * k, .42 * k, "#fff", T, 3, 14) + rect(X(n[4]) , Y(.72), .10 * k, .30 * k, "#fff", T, 3, 8); PINTADOS.append("inodoro 1")
    o += rect(X(-.70), Y(.05), .90 * k, .05 * k, "#dcebf6", T, 3, 2); PINTADOS.append("ducha")
    o += linea([(X(-.70), Y(.05)), (X(-.70), Y(2.10))], AZUL, 4, "12 8") + linea([(X(-1.45), Y(2.03)), (X(-1.15), Y(2.03))], T, 6) + poli([(X(-1.08), Y(2.03)), (X(-1.22), Y(2.03)), (X(-1.19), Y(1.96)), (X(-1.11), Y(1.96))], T)
    for dx in (-.05, 0, .05): o += linea([(X(-1.15 + dx), Y(1.90)), (X(-1.15 + dx), Y(.30))], AZUL, 3, "5 26")
    bu, bw, bz = toque("botón de la ducha"); by_ = CUARTOS["lavado"][0] * bw
    o += linea([(X(-1.45), Y(bz)), (X(by_), Y(bz))], AZUL, 4, "8 6") + disco(X(by_), Y(bz), 15, VER, T, 3); PINTADOS.append("botón de la ducha")
    o += persona(X(.28), piso, k, 1.30, NAR, "#7a4a2a") + persona(X(-.22), piso, k, 1.70, "#7f97b5", "#3a2a20")
    o += txt(X(.28), Y(1.30) - 14, "1,30", 22, T, 700, "middle") + txt(X(-.22), Y(1.70) - 14, "1,70", 22, T, 700, "middle")
    # aire: entra por el pasillo, pasa bajo la puerta, sale por arriba del inodoro al filtro bajo el piso
    o += disco(X(-.40), Y(2.25), .075 * k, "#dcebf6", AZUL, 5) + linea([(X(-.40), Y(2.16)), (X(-.40), Y(1.98))], AZUL, 7) + punta(X(-.40), Y(1.96), 0, 1, AZUL)
    o += linea([(X(.74), Y(.07)), (X(1.10), Y(.80)), (X(1.70), Y(1.22))], AZUL, 6, "18 10") + punta(X(1.74), Y(1.25), -1, -.55, AZUL)
    o += rect(X(1.95), Y(1.45), .14 * k, .30 * k, "#c9cbd3", T, 3, 4)
    u, w, za, zb = FILTRO
    o += linea([(X(1.90), Y(1.14)), (X(1.90), Y(-.10)), (X(.30), Y(-.56)), (X(-w + .28), Y(-.52))], GRIS, 8, "16 9")
    o += rect(X(-w + .28), Y(zb), .56 * k, (zb - za) * k, "#8b8f9e", T, 3, 8) + disco(X(-w), Y((za + zb) / 2), .10 * k, "#fff", T, 3)
    for a in range(3): o += linea([(X(-w), Y((za + zb) / 2)), (X(-w) + 28 * cos(a * 2.09), Y((za + zb) / 2) + 28 * sin(a * 2.09))], T, 5)
    o += linea([(X(-w + .28), Y(-.60)), (X(-.05), Y(-.95)), (X(0), Y(-.95))], GRIS, 8, "16 9") + disco(X(0), Y(-.95), .075 * k, "#e6e7ec", GRIS, 6)
    PINTADOS.extend(["ventilador y filtro de carbón"])
    # agua: ducha -> tanquecito -> bomba -> soporte vital; orina; limpia
    u, w, za, zb = SUMIDERO
    o += rect(X(-w) - .20 * k, Y(zb), .40 * k, (zb - za) * k, "#f4f0de", T, 4, 8) + rect(X(-w) - .20 * k + 4, Y(za + .14), .40 * k - 8, .14 * k - 4, OCRE, "none", 0, 4)
    o += linea([(X(-1.15), Y(-.02)), (X(-1.15), Y(-.08)), (X(-w - .10), Y(zb))], OCRE, 10) + disco(X(-w) - .28 * k, Y(za + .08), .06 * k, NAR, T, 3)
    o += linea([(X(-w) - .20 * k, Y(za + .08)), (X(-w) - .34 * k, Y(za + .08)), (X(-w) - .34 * k, Y(-.045)), (X(-.45), Y(-.045))], OCRE, 6, "12 8")
    o += linea([(X(1.62), Y(0)), (X(1.62), Y(-.18)), (X(.45), Y(-.18))], AMA, 8) + punta(X(.43), Y(-.18), 1, 0, AMA, 13)
    o += linea([(X(-.45), Y(-.28)), (X(-1.75), Y(-.28)), (X(-1.75), Y(.20)), (X(-1.45), Y(.20)), (X(-1.45), Y(toque("botón de la ducha")[2]))], AZUL, 6)
    PINTADOS.extend(["tanquecito y bomba"])
    for l, y, z in ((1, 1.62, .55), (2, .80, .42), (3, 1.98, 1.70), (4, -.52, 2.25), (5, -1.62, -.55), (6, -.08, -.42), (7, .80, -.18), (8, -1.83, .60), (9, 0, -1.17)):
        o += num(X(y), Y(z), l, AZUL if l == 8 else T)
    o += cota(X(m), Y(-1.60), X(-m), Y(-1.60), f"{f1(2*m,2)} de piso")
    o += cota(X(.04), Y(EJE + R), X(.04), Y(0), "") + txt(X(.04) + 12, Y(2.46), f"{f1(EJE+R,2)} de alto", 22, T, 700)
    o += cota(X(PASO / 2), Y(1.82), X(-PASO / 2), Y(1.82), f1(PASO, 2), 22, dx=40)
    lx = 1790; o += txt(lx, 190, "Cómo funciona", 30, T, 700)
    dp_u = aire()["baño 1"][0]
    filas = [(1, "Inodoro", "0,42 de alto; la orina va aparte"),
             (2, "El aire entra bajo la puerta", f"{f1(dp_u)} Pa menos adentro en uso (detalle B)"),
             (3, "Sale por arriba, atrás", f"{Q_USO:.0f} L/s en uso; en espera {Q_ESPERA:.0f} (lavado {Q_ESPERA_LAVADO:.0f})"),
             (4, "Aire limpio de la casa", "Tubo A3 de la sala, a 2,25"),
             (5, "Tanquecito y bomba", "Agua usada, hasta soporte vital"),
             (6, "Ventilador y filtro de carbón", "Se cambia por una tapa del piso"),
             (7, "Orina", "Al procesador de orina"),
             (8, "Agua limpia", "Al botón verde de la ducha (proyectado)"),
             (9, "Aire usado (A4)", "Ya filtrado, sigue a soporte vital")]
    y = 250
    for n_, a, b in filas:
        o += num(lx + 18, y - 8, n_, AZUL if n_ == 8 else T) + txt(lx + 52, y, a, 24, T, 700) + txt(lx + 52, y + 30, b, 20, G); y += 84
    o += txt(lx, y + 10, "Corte por el baño 1 y la ducha.", 20, G) + txt(lx, y + 40, "Las siluetas van vestidas, para la escala.", 20, G)
    o += txt(lx, y + 70, "Proyectados (fuera del plano A – A): botón, caños,", 20, G) + txt(lx, y + 98, "tanquecito, filtro y tubos de aire.", 20, G)
    o += linea([(lx, y + 165), (lx + k, y + 165)], T, 5) + txt(lx + k / 2, y + 150, "1 m", 22, T, 700, "middle")
    # detalle B: la rendija de la puerta, a escala mayor
    z0 = 1720; K2 = 2600; bx = lx + 260; Z = lambda z: z0 - z * K2
    o += txt(lx, 1360, "Detalle B: bajo cada puerta", 28, T, 700) + txt(lx, 1394, "Puerta vista de canto, ampliada.", 20, G)
    o += rect(lx, Z(0), 500, 24, "#c9cbd3", T, 3, 0) + rect(bx - 45, Z(.095), 90, (.095 - RENDIJA) * K2, "#cfe0ee", T, 4, 3)
    o += linea([(bx + 45, Z(RENDIJA)), (bx - 5, Z(.010))], NAR, 8) + disco(bx + 45, Z(RENDIJA), 7, NAR, T, 2); PINTADOS.append("aleta de la puerta")
    o += linea([(bx + 220, Z(.005)), (bx - 160, Z(.005))], AZUL, 6, "16 9") + punta(bx - 165, Z(.005), -1, 0, AZUL)
    o += cota(bx - 80, Z(RENDIJA), bx - 80, Z(0), "") + txt(bx - 92, Z(.02), f"{RENDIJA*1000:.0f} mm", 22, T, 700, "end")
    o += txt(lx + 10, Z(.075), "baño", 22, G, 700) + txt(lx + 420, Z(.075), "pasillo", 22, G, 700)
    o += txt(lx, 1785, "Naranja: aleta liviana. El aire la tiene abierta;", 20, G) + txt(lx, 1813, "si el aire para, cae y tapa [D, sin probar].", 20, G)
    return hoja(2350, 1850, "Los baños: corte", "A escala, en metros, mirando hacia la sala. Norte a la izquierda. Propuesta, sin aprobar.", o)

FLECHAS = {}
def sumas_dibujo():
    """cada caja dibujada tiene que sacar lo mismo que le llega"""
    mal = [f"falta dibujar la flecha {t}" for t in tramos() if t not in FLECHAS]
    for n in DE_PASO:
        x = sum(l for (a, b, q), l in FLECHAS.items() if b == n) - sum(l for (a, b, q), l in FLECHAS.items() if a == n)
        if abs(x) > 1e-6: mal.append(f"en el dibujo, la caja {n} no suma: sobran {x:.2f} L")
    x = sum(l for (a, b, q), l in FLECHAS.items() if a == "limpia") - sum(l for (a, b, q), l in FLECHAS.items() if b == "limpia")
    g = agua()
    if abs(x - g["pierde"]) > 1e-6: mal.append(f"en el dibujo, del tanque limpio faltan {x:.2f} L y se pierden {g['pierde']:.2f}")
    return mal
def dibujo_agua():
    """el ciclo sin palabras; el grosor de cada flecha son los litros del día (3 px por litro)"""
    K = 3.0; o = ""; T_ = tramos(); FLECHAS.clear()
    def flecha(p, l, c, dash=""):
        a, b = p[-2], p[-1]; gr = max(2.5, l * K); t = max(14, gr * .85)
        n = hypot(b[0] - a[0], b[1] - a[1]); fin = (b[0] - (b[0] - a[0]) / n * t, b[1] - (b[1] - a[1]) / n * t)
        return linea(p[:-1] + [fin], c, gr, dash) + punta(fin[0], fin[1], b[0] - a[0], b[1] - a[1], c, t)
    def gota(x, y, r, c=AZUL): return f'<path d="M{x} {y-r*1.6} C{x+r*.3} {y-r} {x+r} {y-r*.4} {x+r} {y+r*.1} A{r} {r} 0 1 1 {x-r} {y+r*.1} C{x-r} {y-r*.4} {x-r*.3} {y-r} {x} {y-r*1.6}Z" fill="{c}" stroke="{T}" stroke-width="3"/>'
    def litros(x, y, v, c=AZUL): return gota(x - 12, y - 2, 12, c) + txt(x + 10, y + 8, f1(v), 30, T, 700)
    def tanque(x, y, w, h, c, nivel): return rect(x, y, w, h, "#fffef8", T, 6, 40) + rect(x + 10, y + h * (1 - nivel), w - 20, h * nivel - 10, c, "none", 0, 28)
    def caja(x, y, w=230, h=200): return rect(x, y, w, h, "#fffef8", T, 5, 30)
    DEST = "#b7a63a"
    # dónde va cada flecha; cuánto mide y el número salen de los movimientos
    FORMA = {
        ("limpia", "lavamanos", "limpia"): ([(420, 450), (520, 450), (520, 230), (760, 230)], AZUL, "", (640, 185)),
        ("limpia", "ducha", "limpia"): ([(420, 560), (760, 560)], AZUL, "", (640, 510)),
        ("limpia", "inodoro", "limpia"): ([(420, 640), (560, 640), (560, 870), (760, 870)], AZUL, "", (640, 830)),
        ("limpia", "personas", "limpia"): ([(300, 800), (300, 1170), (810, 1170)], AZUL, "", (420, 1120)),
        ("lavamanos", "gris", "gris"): ([(990, 230), (1130, 230), (1130, 525), (1400, 525)], GRIS, "", (1180, 300)),
        ("ducha", "gris", "gris"): ([(990, 560), (1400, 560)], GRIS, "", (1220, 640)),
        ("inodoro", "proc_orina", "orina"): ([(990, 880), (1400, 880)], AMA, "", (1200, 830)),
        ("personas", "inodoro", "orina"): ([(850, 1125), (850, 1010)], AMA, "", (770, 1070)),
        ("personas", "inodoro", "solido"): ([(960, 1125), (960, 1010)], MAR, "", (1010, 1070)),
        ("inodoro", "bidon", "solido"): ([(990, 960), (1150, 960), (1150, 1190), (1400, 1190)], MAR, "", (1210, 1140)),
        ("gris", "proc_agua", "usada"): ([(1630, 550), (1800, 550)], OCRE, "", (1690, 480)),
        ("proc_orina", "proc_agua", "destilado"): ([(1630, 870), (1920, 870), (1920, 670)], DEST, "", (1980, 780)),
        ("proc_orina", "bolsa", "salmuera"): ([(1515, 1005), (1515, 1020), (1780, 1020), (1780, 1105)], ROSA, "10 7", (1840, 1010)),
        ("proc_agua", "limpia", "limpia"): ([(1915, 430), (1915, 100), (255, 100), (255, 360)], AZUL, "", (1010, 75)),
    }
    for t, l in T_.items():
        if t not in FORMA: continue
        p, c, dash, (tx, ty) = FORMA[t]
        o += flecha(p, l, c, dash) + litros(tx, ty, l, c if c != OCRE else OCRE); FLECHAS[t] = l
    # tanque limpio
    o += tanque(90, 380, 330, 420, "#8cc4e8", .72) + gota(255, 650, 45)
    # lavamanos con manos
    o += caja(765, 130) + rect(800, 240, 160, 45, "#cfe0ee", T, 4, 18) + linea([(850, 240), (850, 175), (900, 175), (900, 195)], T, 9) + gota(900, 222, 9)
    # ducha: regadera
    o += caja(765, 460) + linea([(800, 640), (800, 495), (875, 495), (875, 520)], T, 9) + poli([(835, 520), (915, 520), (940, 548), (810, 548)], "#c9cbd3")
    for dx in (-40, 0, 40): o += gota(875 + dx, 590, 10) + gota(875 + dx * 1.3, 634, 10)
    # inodoro
    o += caja(765, 800) + rect(815, 835, 40, 80, "#fff", T, 4, 10) + poli([(830, 915), (950, 915), (930, 955), (860, 955)], "#fff", T, 4) + rect(825, 905, 140, 18, "#cfe0ee", T, 4, 8) + rect(870, 955, 45, 30, "#fff", T, 4, 3)
    # personas que beben
    o += disco(875, 1160, 24, "#7a4a2a") + rect(843, 1186, 64, 55, NAR, T, 3, 18) + rect(925, 1160, 30, 45, "#cfe0ee", T, 4, 6)
    for i in range(PERSONAS): o += disco(1000 + i * 26 - 20, 1225, 9, T, T, 1)
    # tanque usado y procesador de orina
    o += tanque(1405, 440, 220, 230, "#b9c07c", .45) + gota(1515, 575, 28, OCRE)
    o += caja(1405, 800, 220, 200) + disco(1515, 900, 62, "#f7e7a8", T, 5) + gota(1515, 915, 24, AMA)
    # bidón cerrado con candado
    o += rect(1405, 1110, 150, 140, "#c9b29a", T, 6, 22) + rect(1450, 1170, 60, 45, T, T, 3, 6) + f'<path d="M1462 1170 v-14 a18 18 0 0 1 36 0 v14" fill="none" stroke="{T}" stroke-width="7"/>'
    # procesador de agua: tres filtros
    o += caja(1805, 440, 230, 220)
    for i in range(3): o += rect(1830 + i * 65, 480, 48, 140, "#e6e7ec", T, 4, 18) + rect(1836 + i * 65, 540 - i * 14, 36, 72 + i * 14, ["#b9c07c", "#bcd3c8", "#8cc4e8"][i], "none", 0, 10)
    # bolsa de la salmuera
    o += rect(1725, 1110, 110, 130, "#e9b7cd", T, 6, 30) + rect(1750, 1096, 60, 22, T, T, 3, 6) + gota(1780, 1195, 20, ROSA)
    # sol: un día
    o += disco(2140, 1150, 38, "#f2c04a", T, 4)
    for i in range(8): o += linea([(2140 + 52 * cos(i * pi / 4), 1150 + 52 * sin(i * pi / 4)), (2140 + 72 * cos(i * pi / 4), 1150 + 72 * sin(i * pi / 4))], T, 6)
    o += txt(2140, 1265, "1", 34, T, 700, "middle")
    return hoja(2320, 1310, "", "", o)

INVENTARIO = [*MUEBLES, *PUERTAS, "luz de noche", "botón de la bomba", "botón de la ducha", "ventilador y filtro de carbón", "tanquecito y bomba", "escotilla de la casa abierta", "escotilla de la sala abierta", "aleta de la puerta"]
def revisar_dibujo(n, svg, w, h):
    mal = []
    for i, a in enumerate(TEXTOS):
        if a[0] < 0 or a[2] > w or a[1] < 0 or a[3] > h: mal.append(f"{n}: el rótulo «{a[4]}» se sale de la hoja")
        for b in TEXTOS[i + 1:]:
            if min(a[2], b[2]) - max(a[0], b[0]) > 2 and min(a[3], b[3]) - max(a[1], b[1]) > 2: mal.append(f"{n}: «{a[4]}» pisa «{b[4]}»")
    return mal

def informe():
    f = lambda v, d=2: f1(v, d)
    g = agua()
    print("lugares (camino más largo de noche / caños / cruza la sala):")
    for n, (a, b, c, d, e) in lugares().items(): print(f"  {n}: más cercano {f(a,1)} m; ocupado {f(b,1)} m; caños {f(c,1)} m; sala {d}; {e}")
    print(f"escotilla de la casa en x = {f(X_CASA)}; módulo de {f(X_FUERA[1])} a {f(X_FUERA[0])}")
    for c in CASA_PUERTAS: print(f"  de {c}: " + "; ".join(f"{b} {f(largo(camino(c,b)),1)} m, {largo(camino(c,b))/VEL:.0f} s" for b in ("baño 1", "baño 2")))
    print("agua, L por día para seis:", ", ".join(f"{n} {f(v)}" for n, v in g["por uso"].items()))
    print(f"  gris {f(g['gris'])} -> tanque de agua usada; orina+enjuague {f(g['orina'])} -> procesador de orina (destilado {f(g['destilado'])}, salmuera {f(g['salmuera'])}); sólido {f(g['solido'])} -> bidón")
    print(f"  entra {f(g['entra'])} = vuelve {f(g['vuelve'])} + se pierde {f(g['pierde'])}; lavado por persona {f(g['lava_persona'])}")
    for k_, (du, de_, ru, re_) in aire().items(): print(f"aire {k_}: {f(du,1)} Pa en uso, {f(de_,1)} en espera; {ru:.0f}/h y {re_:.0f}/h")
    v, cu = volumen()
    for n, (p, s, h) in v.items(): print(f"volumen {n}: presurizado {f(p,1)}, sobre el piso {f(s,1)}, habitable neto {f(h,1)} m3")
    t = [sum(x[i] for x in v.values()) for i in range(3)]
    largo_cuellos = (X_FUERA[1] - CASA_X) + (MARCO_X - X_FUERA[0])
    print(f"cuellos (sin sumar): {f(largo_cuellos)} m de largo, {f(largo_cuellos*CUELLO_W*CUELLO_H,1)} m3")
    libre = v["casa"][2] + S_LIBRE + v["baños"][2]
    print(f"principal (criterio de SALA-COMUN): {f(libre,1)} = {f(libre/6,1)} por persona, faltan {f(150-libre,1)}")
    print(f"total: presurizado {f(t[0],1)}, sobre el piso {f(t[1],1)}, neto {f(t[2],1)} = {f(t[2]/6,1)} por persona; NASA 25 x 6 = 150 (faltan {f(150-t[2],1)})")
    for k, v_ in cu.items(): print(f"  {k}: {f(v_)} m3 libres")
    for n, m in fisica().items(): print(f"física {n}: cae 2 m en {f(m[0])} s, llega a {f(m[1])} m/s, el chorro queda en {m[2]*100:.0f} % de ancho; caño al {PEND_MIN*100:.0f} %: {f(m[3])} m/s")
    for n, c, d, p in desagues(): print(f"desagüe {n}: pendiente {p*100:.0f} %")

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); sys.stderr.reconfigure(encoding="utf-8")
    mal = comprobar()
    if mal: sys.exit("HAY FALLAS, no se dibuja:\n" + "\n".join(dict.fromkeys(mal)))
    informe()
    hojas = []
    for n, f, w, h in (("bano-planta", planta, 2450, 2780), ("bano-corte", corte, 2350, 1850), ("bano-agua", dibujo_agua, 2320, 1310)):
        TEXTOS.clear(); svg = f(); mal += revisar_dibujo(n, svg, w, h); hojas.append((n, svg))
    mal += sumas_dibujo()
    faltan = [x for x in INVENTARIO if x not in PINTADOS]; sobran = [x for x in PINTADOS if x not in INVENTARIO]
    if faltan or sobran: mal.append(f"inventario: sin dibujar {faltan}, dibujado de más {sobran}")
    if mal: sys.exit("HAY FALLAS, no se dibuja:\n" + "\n".join(dict.fromkeys(mal)))
    d = sys.argv[1] if len(sys.argv) > 1 else "."
    for n, svg in hojas: open(f"{d}/{n}.svg", "w", encoding="utf8", newline="\n").write(svg)
    print(f"comprobaciones: ninguna falla. Inventario {len(INVENTARIO)} piezas. Dibujos en {d}")
