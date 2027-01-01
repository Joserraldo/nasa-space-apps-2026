"""El lugar donde aterrizan las naves: una sola tabla de medidas; de ella salen la planta, el corte, los pasos, las cuentas y las comprobaciones.
Desde colonia-marte/:  python docs/colonia-real/aterrizaje_plano.py docs/colonia-real   (solo biblioteca estándar)
Metros, segundos, m/s. Mapa: origen en el centro de la sala común, x = este, y = norte. Ángulos: 0 = este, 90 = norte.
Origen: [N] NASA · [C] cuenta · [D] decisión de diseño · [S] sin fuente.
Si una comprobación falla, el programa lo dice y sale con error sin dibujar."""
import re
import sys
from math import sqrt, pi, cos, sin, tan, atan2, radians, degrees, hypot, exp

# ---------- tabla de medidas ----------
G = 3.71
ZONA_R = 1000.0             # [N] DRA 5.0 addendum PDF p. 254 (cerca de 1 km); Bussey p. 21
CIRCULOS = (350.0, 500.0, 1000.0)   # [N] Bussey p. 20 da 700 y 1000 de DIÁMETRO; p. 21, 1000 de RADIO
PISTA_D = 100.0             # [N] Bussey p. 20-21: sitio de llegada de 100 m; [D] endurecerlo entero
PISTA_A, PISTA_DIST = 200.0, 1180.0   # [D] rumbo (oeste-suroeste) y distancia desde la sala común
BORDE_MIN, BORDE_MAX = 1100.0, 1200.0 # [D] pista a esta distancia del borde habitado más cercano
# colonia (planta.png y energia-planta.png): x0, y0, x1, y1
EDIFICIOS = {
    "colonia": (-12.4, -9.8, 16.4, 11.4),
    "antena": (-13.2, 5.6, -11.2, 7.6),
    "paneles": (-17.0, -29.0, 17.0, -20.0),     # [D] ENERGIA-ESCALA: 33 × 9 m a 10 m al sur
}
REACTORES = {"Kilopower 10, 500 m [D]": (500.0, 0.0), "reactor 40 kW, 1 km [D]": (866.0, 500.0)}   # ENERGIA-ESCALA y COLONIA-REAL
CAMINO_PUNTOS = [(5.3, -11.5), (5.3, -15.0), (-25.0, -15.0)]   # [D] sale del rover y pasa al norte de los paneles
PUESTO_DIST = 1100.0        # [D] refugio: del centro de la pista, sobre la línea hacia la colonia
TERRA_D, TERRA_L, TERRA_H, TERRA_TALUD, TERRA_CRESTA = 60.0, 100.0, 3.2, 20.0, 1.0   # [D]; L = tramo de altura completa; talud 20° = reposo, DRA PDF p. 267
# refugio (s = metros hacia la colonia desde su centro; la pista está en s negativa)
REF_ANCHO, REF_FONDO, REF_ALTO = 2.60, 1.60, 1.90   # [D] por dentro
TIERRA_E = 0.50             # [S] grosor de los sacos de tierra: techo, frente y costados
TECHO_VUELO = 0.20          # [D] el techo sobresale por el lado abierto
TRAJE_D = 1.09              # [N] cilindro de una persona con traje (NTRS 20180002940 p. 3)
PERI_Z, PERI_D = 2.65, 0.20                  # [D] espejo de arriba y ancho del tubo
# UNA posición por persona y equipo: (s hacia la colonia, v al costado, z alto). La usan planta, corte y comprobación [D]
POS = {"nina": (0.10, -0.56), "adulto": (0.10, 0.56)}
TUBO = (-REF_FONDO / 2 + PERI_D / 2, -0.56)  # pegado a la pared de la pista
OCULAR_Z, VISOR_R = 1.20, 0.17               # [D] brazo del ocular; [S] radio del casco
OCULAR_FIN = POS["nina"][0] - VISOR_R        # el ocular termina en el visor
ESPEJOS = ((1, 1), (1, 1))                   # normal (s, z) de cada espejo, arriba y abajo: dibujados «\»
PALANCA = (-0.35, -0.16, 0.75)               # la punta del mango
TABLERO, TABLERO_W, TABLERO_H = (-0.35, -0.12, 1.02), 0.36, 0.16   # 8 lucecitas en dos filas, junto a la palanca
HOMBRO_Z, HOMBRO_V, ALCANCE = 0.64, 0.12, 0.60   # [S] hombro (parte de la altura) y alcance del brazo con traje
NINA_H, NINA_OJOS, ADULTO_H = 1.30, 1.20, 1.70
NAVE_D, NAVE_H, PATA_R = 10.0, 12.0, 5.0    # [N] 10 m, DRA PDF p. 246; [S] alto; [N] patas a 5 m del centro, p. 267
MOTORES = 4                 # [N] DRA PDF p. 267
ERROR_LLEGADA = 30.0        # [D] el centro de la nave, como mucho
HOLGURA_PIE = 10.0          # [D] entre una pata y el pie del terraplén, como mínimo
BALIZAS_DIST, BALIZAS_SEMI = (58.0, 78.0, 98.0, 118.0), 5.0   # [D] 4 pares, del lado de donde llega la nave
BALIZA_H = 1.0
V_RAPIDA = 100.0            # [S] piedra rápida para probar el terraplén
PIEDRAS_A_JUNTAR = 7        # [D]
PIEDRAS_POS = [(-20, 22), (14, 30), (28, -8), (-6, -31), (-33, -10), (9, -18), (-18, 5)]
PASO_BANDERIN, LADO_BANDERIN = 100.0, 2.5    # [D] uno cada 100 m de camino, al costado
ROVER_L, ROVER_W = 4.5, 2.4                  # [N] largo, ficha SEV p. 2; [S] ancho
ROVER_SITIO = (1100.0, 6.0)                  # [D] (hacia la colonia, al costado) junto al refugio
ENCUENTRO = (0.0, 12.0)                      # [D] junto a la nave apagada
CARGA_KG = 1000             # [N] carga del rover, ficha SEV p. 2 (2.200 libras)
INVENTARIO = {"baliza": 8, "piedra": 7, "banderin": 11, "nave": 1, "terraplen": 1, "refugio": 1, "periscopio": 1, "palanca": 1, "tablero": 1, "pista": 1, "rover": 1, "remolque": 1}
ROVER_KMH, PIE_KMH = 10.0, 3.0      # [N] ficha SEV p. 2; a pie con traje [S]
ROVER_PLAZAS, LLEGAN = 2, 4         # [N] ficha SEV p. 2; [D] cuántos llegan
SUBIR_MIN = 5.0             # [D] subir, acomodar carga, por parada
SONIDO = 240.0              # [N] Maurice y otros 2022, Nature 605, p. 653-658
ESPERA_MIN = 5.0            # [D]
AIRE, ROCA, MU = 0.020, 3100.0, 1.37e-5     # los de fisica-marte.ts
PIEDRAS = {"3 mm": .003, "1 cm": .01, "7 cm": .07}    # 7 cm: la mayor que levanta el chorro (DRA PDF p. 254)
ALCANCE_3MM = 700.0         # [N] Metzger y otros (arXiv 2104.06248): 3 mm llegan a 700 m
V_DIBUJO = {"1 cm": 50.0, "7 cm": 40.0}     # [S] las grandes salen más lentas; no hay número
ANGULOS = (3, 11, 45)       # grados: 1-3 Luna con suelo plano, hasta 11 con hoyo (Metzger p. 5); 45 lejos
# lo que da src/game/fisica-marte.ts (rama de la física), a 45°: (diámetro, v) -> (distancia m, tiempo s, altura m)
REF_TS = {(.003, 78.24168654910955): (700.0, 23.1719, 249.61), (.01, 78.24168654910955): (1295.0, 27.9, 361.0),
          (.07, 78.24168654910955): (1588.0, 29.5, 404.0), (.003, 100.0): (907.0, 27.4, 350.0), (.01, 200.0): (4360.0, 56.9, 1529.0)}

# ---------- física, escrita aparte (Runge-Kutta) ----------
def arrastre(d, v):
    """frenado del aire, 1/s: Schiller y Naumann, con la corrección por aire fino (Cunningham)"""
    re = AIRE * v * d / MU
    f = 0.44 * re / 24 if re > 1000 else 1 + 0.15 * re ** 0.687
    libre = 4.25e-6 * ((500 * .04401) / (8.314 * 273)) / AIRE
    kn = 2 * libre / d
    esc = 1 + kn * (1.15 + .479 * exp(-.92 / kn)) if kn > 1e-3 else 1 + 1.15 * kn
    return 18 * MU * f / (ROCA * d * d * esc)

def vuelo(d, v, ang, dt=.01):
    """devuelve (puntos (x, y, t), alcance, tiempo, altura máxima, ángulo de caída)"""
    x, y, vx, vy, t = 0.0, 0.0, v * cos(radians(ang)), v * sin(radians(ang)), 0.0
    pts, top = [(0.0, 0.0, 0.0)], 0.0
    def der(vx_, vy_):
        k = arrastre(d, hypot(vx_, vy_) or 1e-9)
        return -k * vx_, -G - k * vy_
    while True:
        a1 = der(vx, vy); v2 = (vx + a1[0] * dt / 2, vy + a1[1] * dt / 2)
        a2 = der(*v2); v3 = (vx + a2[0] * dt / 2, vy + a2[1] * dt / 2)
        a3 = der(*v3); v4 = (vx + a3[0] * dt, vy + a3[1] * dt)
        a4 = der(*v4)
        nx = x + dt * (vx + 2 * v2[0] + 2 * v3[0] + v4[0]) / 6
        ny = y + dt * (vy + 2 * v2[1] + 2 * v3[1] + v4[1]) / 6
        vx += dt * (a1[0] + 2 * a2[0] + 2 * a3[0] + a4[0]) / 6
        vy += dt * (a1[1] + 2 * a2[1] + 2 * a3[1] + a4[1]) / 6
        t += dt
        if ny <= 0:
            f = y / (y - ny)
            pts.append((x + (nx - x) * f, 0.0, t - dt + dt * f))
            return pts, pts[-1][0], pts[-1][2], top, degrees(atan2(-vy, vx))
        x, y = nx, ny; top = max(top, y); pts.append((x, y, t))

def calibrar(d, alcance, ang=45):
    a, b = 5.0, 200.0
    for _ in range(30):
        m = (a + b) / 2
        a, b = (m, b) if vuelo(d, m, ang, .05)[1] < alcance else (a, m)
    return a

def altura_en(pts, x):
    for (a, ya, _), (b, yb, _) in zip(pts, pts[1:]):
        if a <= x <= b: return ya + (yb - ya) * (x - a) / (b - a or 1)
    return None

def frena(d, v, ang, donde):
    """True si el terraplén, a `donde` metros de donde sale, detiene la piedra"""
    y = altura_en(vuelo(d, v, ang, .005)[0], donde)
    return y is None or y <= TERRA_H

def angulo_frenado(d, v, donde):
    a, b = 0.0, 45.0
    for _ in range(14):
        m = (a + b) / 2
        a, b = (m, b) if frena(d, v, m, donde) else (a, m)
    return a

# ---------- geometría del mapa ----------
def pol(a, r, c=(0.0, 0.0)): return (c[0] + r * cos(radians(a)), c[1] + r * sin(radians(a)))
PISTA = pol(PISTA_A, PISTA_DIST)
HACIA_COLONIA = atan2(-PISTA[1], -PISTA[0]) * 180 / pi
def eje(dist, lado=0.0):
    """punto a `dist` del centro de la pista hacia la colonia y `lado` a la izquierda"""
    return pol(HACIA_COLONIA + 90, lado, pol(HACIA_COLONIA, dist, PISTA))
def local(p):
    """(distancia a lo largo del eje hacia la colonia, al costado)"""
    u = (cos(radians(HACIA_COLONIA)), sin(radians(HACIA_COLONIA)))
    dx, dy = p[0] - PISTA[0], p[1] - PISTA[1]
    return dx * u[0] + dy * u[1], -dx * u[1] + dy * u[0]
PUESTO = eje(PUESTO_DIST)
BASE_T = TERRA_CRESTA + 2 * TERRA_H / tan(radians(TERRA_TALUD))
PUNTA_T = TERRA_H / tan(radians(TERRA_TALUD))      # lo que baja cada extremo
MEDIO_T = TERRA_L / 2 + PUNTA_T
RODEO = 66.0                                       # [D] el camino pasa a este lado del eje
CAMINO = CAMINO_PUNTOS + [eje(*ROVER_SITIO), eje(150, RODEO), eje(TERRA_D - 20, RODEO), eje(0, PISTA_D / 2), eje(*ENCUENTRO)]
def largo(pts): return sum(hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:]))
def muestras(pts, paso=.5):
    for a, b in zip(pts, pts[1:]):
        n = int(hypot(b[0] - a[0], b[1] - a[1]) / paso) + 1
        for i in range(n + 1): yield (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)
def dist_rect(p, r): return hypot(max(r[0] - p[0], 0, p[0] - r[2]), max(r[1] - p[1], 0, p[1] - r[3]))
def dist_seg(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1)))
    return hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
def rect_local(u0, v0, u1, v1): return (min(u0, u1), min(v0, v1), max(u0, u1), max(v0, v1))
# huellas en el piso, en (hacia la colonia, al costado)
TERRA_HUELLA = rect_local(TERRA_D - BASE_T / 2, -MEDIO_T, TERRA_D + BASE_T / 2, MEDIO_T)
REFUGIO_HUELLA = rect_local(PUESTO_DIST - REF_FONDO / 2 - TIERRA_E, -REF_ANCHO / 2 - TIERRA_E, PUESTO_DIST + REF_FONDO / 2 + TECHO_VUELO, REF_ANCHO / 2 + TIERRA_E)
def banderines(camino):
    """uno cada PASO_BANDERIN de camino recorrido, al costado"""
    res, acum = [], 0.0
    for a, b in zip(camino, camino[1:]):
        L = hypot(b[0] - a[0], b[1] - a[1])
        while (len(res) + 1) * PASO_BANDERIN <= acum + L:
            t = ((len(res) + 1) * PASO_BANDERIN - acum) / L
            res.append((a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * LADO_BANDERIN, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / L * LADO_BANDERIN))
        acum += L
    return [q for q in res if hypot(q[0] - PISTA[0], q[1] - PISTA[1]) > PISTA_D / 2 + 10]   # ninguno sobre la pista
BANDERINES = banderines(CAMINO)
BALIZAS = [eje(-d, s * BALIZAS_SEMI) for d in BALIZAS_DIST for s in (-1, 1)]

def medio_necesario():
    """media longitud de altura completa que hace falta: de cualquier punto de llegada a cualquier cosa de la colonia"""
    blancos = [local((x, y)) for r in EDIFICIOS.values() for x in (r[0], r[2]) for y in (r[1], r[3])]
    blancos += [(u, v) for u in (REFUGIO_HUELLA[0], REFUGIO_HUELLA[2]) for v in (REFUGIO_HUELLA[1], REFUGIO_HUELLA[3])]
    peor = 0
    for a in range(0, 360, 5):
        o = pol(a, ERROR_LLEGADA)
        for u, v in blancos:
            for uu in (TERRA_D - TERRA_CRESTA / 2, TERRA_D + TERRA_CRESTA / 2):
                peor = max(peor, abs(o[1] + (v - o[1]) * (uu - o[0]) / (u - o[0])))
    return peor

# ---------- el refugio contra las piedras ----------
def cuerpo_s(): return (min(p[0] for p in POS.values()) - TRAJE_D / 2, max(p[0] for p in POS.values()) + TRAJE_D / 2)
def reflejar(d, n):
    """rayo de dirección d que rebota en un espejo de normal n"""
    L = hypot(*n); n = (n[0] / L, n[1] / L); p = d[0] * n[0] + d[1] * n[1]
    return (d[0] - 2 * p * n[0], d[1] - 2 * p * n[1])
def expuesto(caida, alto, frente_tapado=True, vuelo_=None):
    """¿alguna piedra que baja a `caida` grados, yendo de la pista a la colonia, toca el cuerpo sin chocar antes con tierra?
    Se sigue hacia atrás (hacia la pista y arriba) la recta desde cada punto del borde del cuerpo."""
    voladizo = TECHO_VUELO if vuelo_ is None else vuelo_
    s0, s1 = cuerpo_s()
    frente = -REF_FONDO / 2
    fin = REF_FONDO / 2 + voladizo
    c, sn = cos(radians(caida)), sin(radians(caida))
    pts = [(s0 + (s1 - s0) * i / 10, alto) for i in range(11)] + [(x, alto * i / 10) for i in range(11) for x in (s0, s1)]
    for s, z in pts:
        tapado = False
        if c > 1e-9 and frente_tapado:                # pared del frente, con su tierra hasta el techo
            zf = z + (s - frente) * sn / c
            tapado = zf <= REF_ALTO + TIERRA_E
        if not tapado and sn > 1e-9:                  # techo
            sa = s - (REF_ALTO - z) * c / sn
            sb = s - (REF_ALTO + TIERRA_E - z) * c / sn
            tapado = max(sb, frente - TIERRA_E) <= min(sa, fin) and z <= REF_ALTO
        if not tapado: return True
    return False

def tiro_hasta(d, ang, x=PUESTO_DIST):
    """velocidad (hasta 200 m/s) para que esa piedra caiga en x, y con qué ángulo cae"""
    if vuelo(d, 200.0, ang, .05)[1] < x: return None
    v = calibrar(d, x, ang)
    return v, vuelo(d, v, ang, .02)[4]

# ---------- cuentas ----------
def cuentas():
    c = {}
    c["v3"] = calibrar(.003, ALCANCE_3MM)
    c["vel"] = {"3 mm": c["v3"], **V_DIBUJO}
    c["arcos"] = {(n, a): vuelo(PIEDRAS[n], c["vel"][n], a) for n in PIEDRAS for a in ANGULOS}
    c["tope"] = {n: max(vuelo(d, c["v3"], a)[1] for a in range(20, 61, 2)) for n, d in PIEDRAS.items()}   # todas a la velocidad de la de 3 mm
    c["t_caer"] = max(vuelo(d, c["vel"][n], 89)[2] for n, d in PIEDRAS.items())
    c["t_visible"] = max(r[2] for r in c["arcos"].values())
    c["t_caer_peor"] = max(vuelo(d, 200.0, 89)[2] for d in PIEDRAS.values())
    c["frenado"] = {D: angulo_frenado(PIEDRAS["1 cm"], V_RAPIDA, D) for D in (TERRA_D - ERROR_LLEGADA, TERRA_D, TERRA_D + ERROR_LLEGADA)}
    c["bordes"] = {n: min(dist_rect(PISTA, r) for r in [e]) for n, e in EDIFICIOS.items()}
    c["reactor"] = {n: hypot(p[0] - PISTA[0], p[1] - PISTA[1]) for n, p in REACTORES.items()}
    c["camino"] = largo(CAMINO)
    c["a_puesto"] = largo(CAMINO_PUNTOS + [PUESTO])
    c["min_rover"] = c["camino"] / (ROVER_KMH / 3.6) / 60
    c["min_pie"] = c["camino"] / (PIE_KMH / 3.6) / 60
    c["viajes"] = -(-LLEGAN // (ROVER_PLAZAS - 1))     # conduce un adulto: una plaza libre por viaje
    c["llegan_puesto"] = {n: [t for a in (3, 11, 25, 45, 60, 75) if (t := tiro_hasta(d, a))] for n, d in PIEDRAS.items()}
    c["medio"] = medio_necesario()
    c["min_viajes"] = c["viajes"] * 2 * (c["min_rover"] + SUBIR_MIN)
    c["seg_sonido"] = PUESTO_DIST / SONIDO
    c["curva"] = PUESTO_DIST ** 2 / (2 * 3389500)
    # lo más bajo de la nave que se ve desde el espejo de arriba, por encima del terraplén grande
    peor = 0
    for u in (TERRA_D - TERRA_CRESTA / 2, TERRA_D + TERRA_CRESTA / 2):
        for centro in (-ERROR_LLEGADA, 0, ERROR_LLEGADA):
            peor = max(peor, PERI_Z + (TERRA_H - PERI_Z) * (PUESTO_DIST + TUBO[0] - centro) / (PUESTO_DIST + TUBO[0] - u))
    c["tapado"] = peor
    c["vol_terra"] = (BASE_T + TERRA_CRESTA) / 2 * TERRA_H * (TERRA_L + PUNTA_T)
    return c

# ---------- comprobaciones ----------
def comprobar():
    mal, c = [], cuentas()
    # 1. distancias al centro de la pista
    for n, r in EDIFICIOS.items():
        d = c["bordes"][n]
        if d < ZONA_R: mal.append(f"{n} a {d:.0f} m de la pista: dentro de la zona de {ZONA_R:.0f}")
    cerca = min(c["bordes"].values())
    if not BORDE_MIN <= cerca <= BORDE_MAX: mal.append(f"borde habitado más cercano a {cerca:.0f} m, se pide {BORDE_MIN:.0f} a {BORDE_MAX:.0f}")
    for n, d in c["reactor"].items():
        if d < ZONA_R: mal.append(f"{n} a {d:.0f} m de la pista")
    if ZONA_R < max(CIRCULOS): mal.append("la zona es menor que el círculo mayor de las fuentes")
    # 2. la llegada no pasa sobre la casa: viene por el lado contrario y baja en la pista
    lejos = [eje(-d) for d in range(0, 3001, 50)]
    if min(dist_rect(p, EDIFICIOS["colonia"]) for p in lejos) < ZONA_R: mal.append("la línea de llegada pasa cerca de la casa")
    # 3. camino y refugio: hasta el refugio no entra en la zona; el rover, con su ancho, no toca nada
    for p in muestras(CAMINO_PUNTOS + [eje(*ROVER_SITIO)]):
        if hypot(p[0] - PISTA[0], p[1] - PISTA[1]) < ZONA_R: mal.append("el camino de espera entra en la zona prohibida"); break
    for n, r in EDIFICIOS.items():
        if any(dist_rect(p, r) < 1.0 for p in muestras(CAMINO)): mal.append(f"el camino choca con {n}")
    tramo = CAMINO[len(CAMINO_PUNTOS) - 1:]
    for nom, huella, holg in (("el terraplén grande", TERRA_HUELLA, 1.0), ("el refugio", REFUGIO_HUELLA, 1.0)):
        d = min((dist_rect(local(p), huella) for p in muestras(tramo)), default=1e9)
        if d < ROVER_W / 2 + holg: mal.append(f"el rover toca {nom}: el eje pasa a {d:.1f} m")
    if len(CAMINO) < 6 or hypot(CAMINO[0][0] - 5.3, CAMINO[0][1] + 11.5) > 1: mal.append("el camino no sale de la casa o le faltan tramos")
    if not CAMINO or hypot(*(CAMINO[-1][i] - PISTA[i] for i in (0, 1))) > 15: mal.append("el camino no llega hasta la nave")
    if not 1100 <= largo(CAMINO) <= 1400: mal.append(f"camino de {largo(CAMINO):.0f} m: fuera de 1.100 a 1.400")
    for q in BANDERINES:
        d = min(dist_seg(q, a, b) for a, b in zip(CAMINO, CAMINO[1:])) if len(CAMINO) > 1 else 1e9
        if not ROVER_W / 2 < d <= 3.0: mal.append(f"un banderín queda a {d:.1f} m del camino"); break
    if PUESTO_DIST < ZONA_R: mal.append(f"el refugio está a {PUESTO_DIST:.0f} m, dentro de la zona")
    if PUESTO_DIST > cerca: mal.append("el refugio queda más lejos que la colonia")
    # 4. llegada, terraplén y balizas
    huella = ERROR_LLEGADA + PATA_R
    if huella > PISTA_D / 2: mal.append(f"una pata puede quedar a {huella:.0f} m del centro, fuera de la pista")
    pie = TERRA_D - BASE_T / 2 - huella
    if pie < HOLGURA_PIE: mal.append(f"entre una pata y el pie del terraplén quedan {pie:.1f} m")
    if TERRA_D - BASE_T / 2 < PISTA_D / 2: mal.append(f"el pie del terraplén pisa la pista ({TERRA_D - BASE_T/2:.1f} m)")
    if TERRA_L / 2 < c["medio"]: mal.append(f"el terraplén no tapa todo: hace falta media largura de {c['medio']:.0f} m a altura completa")
    if not all(hypot(q[0] - PISTA[0], q[1] - PISTA[1]) > PISTA_D / 2 + 1 for q in BALIZAS): mal.append("una baliza queda sobre la pista endurecida")
    if not BALIZAS or len(BALIZAS) % 2 or any(abs(local(BALIZAS[i])[0] - local(BALIZAS[i + 1])[0]) > .1 for i in range(0, len(BALIZAS) - 1, 2)): mal.append("las balizas no van de a pares")
    if any(local(q)[0] > 0 for q in BALIZAS): mal.append("balizas del lado de la colonia: la nave llega por el otro")
    for nom, n in (("baliza", len(BALIZAS)), ("piedra", len(PIEDRAS_POS[:PIEDRAS_A_JUNTAR])), ("banderin", len(BANDERINES))):
        if n != INVENTARIO[nom]: mal.append(f"inventario: {nom} hay {n}, la tabla dice {INVENTARIO[nom]}")
    if PIEDRAS_A_JUNTAR != INVENTARIO["piedra"]: mal.append(f"se piden {PIEDRAS_A_JUNTAR} piedras y la tabla dice {INVENTARIO['piedra']}")
    if any(hypot(*p) > PISTA_D / 2 for p in PIEDRAS_POS): mal.append("una piedra está fuera de la pista")
    # 5. física
    for (d, v), (dist, t, h) in REF_TS.items():
        r = vuelo(d, v, 45)
        for nom, mio, suyo in (("distancia", r[1], dist), ("tiempo", r[2], t), ("altura", r[3], h)):
            if abs(mio - suyo) / suyo > .02: mal.append(f"{nom} de {d*1000:.0f} mm a {v:.0f} m/s: {mio:.1f} contra {suyo:.1f} de fisica-marte.ts")
    for (n, a), r in c["arcos"].items():
        if r[1] >= ZONA_R: mal.append(f"piedra de {n} a {a}° llega a {r[1]:.0f} m, fuera de la zona")
    if c["frenado"][TERRA_D] < 3: mal.append(f"el terraplén frena solo hasta {c['frenado'][TERRA_D]:.1f}°: no cubre los 3° de suelo plano")
    if not frena(.01, V_RAPIDA, 3, TERRA_D): mal.append("una piedra a 3° pasa el terraplén")
    if frena(.01, V_RAPIDA, 11, TERRA_D): mal.append("el dibujo dice que a 11° pasa, y la cuenta dice que no")
    # 6. tiempos y viajes
    if c["t_caer_peor"] > ESPERA_MIN * 60: mal.append(f"se sale a los {ESPERA_MIN} min y hay piedras en el aire {c['t_caer_peor']:.0f} s")
    if c["viajes"] * (ROVER_PLAZAS - 1) < LLEGAN: mal.append("los viajes no alcanzan para todos")
    if c["min_viajes"] > 120: mal.append(f"traer a todos cuesta {c['min_viajes']:.0f} min")
    if not 4 <= c["seg_sonido"] <= 5: mal.append(f"el sonido tardaría {c['seg_sonido']:.1f} s, el paso dice 4 a 5")
    # 7. refugio: entran los dos, ninguna piedra que venga de la pista los toca, y el periscopio ve
    if REF_ANCHO < 2 * TRAJE_D: mal.append(f"no entran dos trajes de {TRAJE_D}: ancho {REF_ANCHO}")
    if REF_FONDO < TRAJE_D: mal.append("el refugio tiene poco fondo")
    if REF_ALTO < 1.90 or ADULTO_H > REF_ALTO - 0.10: mal.append(f"alto libre {REF_ALTO}: se pide 1,90")
    malos = [a / 2 for a in range(2, 181) if expuesto(a / 2, ADULTO_H) or expuesto(a / 2, NINA_H)]
    if malos: mal.append(f"cabeza o cuerpo expuestos a piedras que bajan a {malos[0]:.1f}° (y {len(malos) - 1} ángulos más)")
    caidas = [a for l in c["llegan_puesto"].values() for _, a in l]
    if any(expuesto(a, ADULTO_H) for a in caidas): mal.append("un tiro que llega al refugio toca a una persona")
    if PERI_Z - PERI_D / 2 < REF_ALTO + TIERRA_E: mal.append("el periscopio no asoma sobre el techo")
    if c["tapado"] > NAVE_H / 3: mal.append(f"el terraplén tapa la nave hasta {c['tapado']:.1f} m de {NAVE_H}")
    if PERI_Z < TERRA_H - 1.0: mal.append("el periscopio mira demasiado bajo")
    # periscopio: el traje no lo toca, el ocular llega al visor y los dos espejos llevan la luz al ojo
    for nom, (ps, pv) in POS.items():
        hueco = hypot(ps - TUBO[0], pv - TUBO[1]) - TRAJE_D / 2 - PERI_D / 2
        if hueco < 0: mal.append(f"el traje ({nom}) se mete {-hueco:.2f} m en el tubo del periscopio")
        if abs(pv) + TRAJE_D / 2 > REF_ANCHO / 2 or ps - TRAJE_D / 2 < -REF_FONDO / 2: mal.append(f"{nom} no cabe dentro del refugio")
    if hypot(*(POS["nina"][i] - POS["adulto"][i] for i in (0, 1))) < TRAJE_D: mal.append("los dos trajes se pisan")
    if TUBO[0] - PERI_D / 2 < -REF_FONDO / 2 - 1e-9: mal.append("el tubo se mete en la pared")
    if abs(OCULAR_FIN - (POS["nina"][0] - VISOR_R)) > .02 or abs(OCULAR_Z - NINA_OJOS) > .05: mal.append("el ocular no queda en el visor")
    abajo = reflejar((1, 0), ESPEJOS[0]); al_ojo = reflejar(abajo, ESPEJOS[1])
    if hypot(abajo[0], abajo[1] + 1) > 1e-6: mal.append("el espejo de arriba no manda la luz tubo abajo")
    if hypot(al_ojo[0] - 1, al_ojo[1]) > 1e-6: mal.append("el espejo de abajo no manda la luz al ojo")
    ns, nv = POS["nina"]
    alcance = min(sqrt((PALANCA[0] - ns) ** 2 + (PALANCA[1] - nv - k * HOMBRO_V * NINA_H) ** 2 + (PALANCA[2] - HOMBRO_Z * NINA_H) ** 2) for k in (-1, 1))
    if alcance > ALCANCE or not 0.4 <= PALANCA[2] <= 1.4: mal.append(f"la palanca queda a {alcance:.2f} m del hombro, a {PALANCA[2]} m de alto")
    for nom, e in (("la palanca", PALANCA), ("el tablero", TABLERO)):
        if any(hypot(e[0] - ps, e[1] - pv) < TRAJE_D / 2 for ps, pv in POS.values()): mal.append(f"{nom} queda dentro de un traje")
    if hypot(*(TABLERO[i] - PALANCA[i] for i in range(3))) > .4: mal.append("el tablero no está junto a la palanca")
    # balizas sueltas entre sí
    sep = min((hypot(a[0] - b[0], a[1] - b[1]) for i, a in enumerate(BALIZAS) for b in BALIZAS[i + 1:]), default=0)
    if sep < 8: mal.append(f"dos balizas a {sep:.1f} m: encimadas")
    if any(b - a < 10 for a, b in zip(BALIZAS_DIST, BALIZAS_DIST[1:])): mal.append("pares de balizas a menos de 10 m entre sí")
    # 8. piezas
    if PATA_R * 2 > NAVE_D + .1 or NAVE_D > PISTA_D / 4: mal.append("la nave no está a escala con la pista")
    return list(dict.fromkeys(mal)), c

# ---------- dibujo ----------
T, GR, TIERRA, BORDE, AZUL, NAR, FONDO, VER, ROJO, PIS, METAL = "#1f2a44", "#566072", "#ecd2bc", "#a9714b", "#2d7fb8", "#c85a38", "#f5f1e6", "#2e7d4f", "#b3261e", "#9b9ca8", "#c3c9d4"
TRAJE_E, TRAJE_V, MAD = "#e8743b", "#6f8fb5", "#e2a26f"
def f1(v): return f"{v:.1f}".replace(".", ",")
def mil(v): return f"{v:,.0f}".replace(",", ".")
def hoja(w, h, o): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="Segoe UI, Arial, sans-serif"><rect width="{w}" height="{h}" fill="{FONDO}"/>{o}</svg>\n'
ROTULOS = []
def txt(x, y, s, t=20, color=T, peso=400, ancla="start", halo=FONDO):
    w = len(s) * t * (.57 if peso >= 700 else .52)
    x0 = x - (w if ancla == "end" else w / 2 if ancla == "middle" else 0)
    ROTULOS.append((s, (x0, y - t * .76, x0 + w, y + t * .22)))
    h = f' stroke="{halo}" stroke-width="5" paint-order="stroke" stroke-linejoin="round"' if halo else ""
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{t}" fill="{color}" font-weight="{peso}" text-anchor="{ancla}"{h}>{s}</text>'
def rotulos(nombre, w, h):
    mal = []
    for i, (a, A) in enumerate(ROTULOS):
        if A[0] < 0 or A[2] > w or A[1] < 0 or A[3] > h: mal.append(f"{nombre}: «{a}» se sale de la hoja")
        for b, B in ROTULOS[i + 1:]:
            if min(A[2], B[2]) - max(A[0], B[0]) > 0 and min(A[3], B[3]) - max(A[1], B[1]) > 0: mal.append(f"{nombre}: «{a}» pisa a «{b}»")
    ROTULOS.clear()
    return mal
def rect(x, y, w, h, f, s=T, sw=2, r=4, mas=""): return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{f}" stroke="{s}" stroke-width="{sw}" {mas}/>'
def arco(cx, cy, rx, ry, a0, a1, n=24): return [(cx + rx * cos(radians(a0 + (a1 - a0) * i / n)), cy + ry * sin(radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def marca(k): return f'data-k="{k}"'
def disco(x, y, r, f, s=T, sw=2, d="", mas=""): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{f}" stroke="{s}" stroke-width="{sw}" stroke-dasharray="{d}" {mas}/>'
def poli(p, f, s=T, sw=2, mas=""): return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="{f}" stroke="{s}" stroke-width="{sw}" stroke-linejoin="round" {mas}/>'
def linea(p, s=T, sw=2, d="", mas=""): return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="none" stroke="{s}" stroke-width="{sw}" stroke-dasharray="{d}" stroke-linecap="round" stroke-linejoin="round" {mas}/>'
def flecha(p, s=T, sw=5, d=""):
    (x0, y0), (x1, y1) = p[-2], p[-1]; L = hypot(x1 - x0, y1 - y0) or 1; u, v = (x1 - x0) / L, (y1 - y0) / L
    cab = sw * 3; base = (x1 - u * cab, y1 - v * cab)
    return linea([*p[:-1], base], s, sw, d) + poli([(x1, y1), (base[0] - v * cab * .6, base[1] + u * cab * .6), (base[0] + v * cab * .6, base[1] - u * cab * .6)], s, s, 1)

def nave(x, y, k, patas=True):
    """nave a escala; x centro, y suelo, k píxeles por metro"""
    w, h = NAVE_D * k, NAVE_H * k
    o = ""
    if patas:
        for s in (-1, 1): o += linea([(x + s * w * .35, y - h * .35), (x + s * PATA_R * k, y - 1)], T, max(2, k * .35)) + linea([(x + s * PATA_R * k - 7, y - 1), (x + s * PATA_R * k + 7, y - 1)], T, 4)
    o += rect(x - w * .40, y - h * .55, w * .80, h * .35, METAL, T, 2, 6)
    o += poli([(x - w * .28, y - h * .55), (x - w * .28, y - h * .84), (x, y - h), (x + w * .28, y - h * .84), (x + w * .28, y - h * .55)], "#f4f4f0", T, 2)
    for s in (-.22, -.08, .08, .22): o += poli([(x + s * w - .05 * w, y - h * .20), (x + s * w + .05 * w, y - h * .20), (x + s * w + .08 * w, y - h * .09), (x + s * w - .08 * w, y - h * .09)], "#6d7482", T, 1.5)
    return o + disco(x, y - h * .72, w * .08, "#bfe0f2", T, 2)

def rover(x, y, k):
    """rover visto de costado; 4,5 m de largo y 3 de alto (ficha SEV p. 2)"""
    L, H = 4.5 * k, 3.0 * k
    o = rect(x - L / 2, y - H, L * .82, H * .66, "#fbfbf8", T, 3, H * .2)
    o += poli([(x + L * .32, y - H), (x + L * .5, y - H * .66), (x + L * .5, y - H * .34), (x + L * .32, y - H * .34)], "#9fc4df", T, 3)
    o += rect(x - L / 2, y - H * .34, L, H * .10, METAL, T, 2, 3)
    return o + "".join(disco(x + s * L * .34, y - H * .14, H * .14, "#565d6c", T, 3) for s in (-1, 0, 1))

def persona_frente(x, y, alto, color, manos=(), t=1.0):
    """con traje, de frente, con cara y pelo (como en hielo_plano.py); y = suelo"""
    h = alto; w = h * .30; o = ""
    for s in (-1, 1): o += linea([(x + s * w * .22, y - h * .40), (x + s * w * .30, y - h * .03)], color, w * .30) + rect(x + s * w * .30 - w * .2, y - h * .065, w * .4, h * .065, "#4a5266", T, 2.5 * t, 6)
    o += rect(x - w * .48, y - h * .70, w * .96, h * .34, color, T, 3 * t, w * .3)
    o += rect(x - w * .22, y - h * .63, w * .44, h * .11, "#fffef8", T, 2 * t, 5) + rect(x - w * .48, y - h * .43, w * .96, h * .035, "#fffef8", T, 2 * t, 2)
    hombros = [(x - w * .40, y - h * .64), (x + w * .40, y - h * .64)]
    manos = list(manos) or [(x - w * .75, y - h * .37), (x + w * .75, y - h * .37)]
    for i, m in enumerate(manos):
        s = hombros[i]
        codo = ((s[0] + m[0]) / 2, (s[1] + m[1]) / 2 + h * .07)
        o += linea([s, codo, m], T, w * .25 + 5 * t) + linea([s, codo, m], color, w * .25) + disco(*m, w * .14, "#fffef8", T, 2.5 * t)
    r = h * .128
    o += disco(x, y - h + r, r, "#fffef8", T, 3 * t) + disco(x, y - h + r * 1.05, r * .72, "#bfe0f2", T, 2 * t)
    o += disco(x, y - h + r * 1.2, r * .42, "#c98e68", T, 1.5 * t) + "".join(disco(x + s * r * .16, y - h + r * 1.14, max(.8, r * .05), T, T, 1) for s in (-1, 1))
    return o + linea(arco(x, y - h + r * 1.05, r * .42, r * .42, 195, 345), "#5a3a22", r * .2)

def cara(x, cy, r):
    o = disco(x, cy, r * .82, "#5a3a22", T, 3) + disco(x, cy + r * .14, r * .64, "#c98e68", T, 2)
    o += "".join(disco(x + k * r * .22, cy + r * .08, r * .07, T, T, 1) for k in (-1, 1))
    return o + linea(arco(x, cy + r * .28, r * .24, r * .18, 25, 155), T, r * .07)

def persona_casa(x, y, alto, manos, remera=TRAJE_E):
    """en casa: ropa común, sin casco ni traje"""
    h = alto; w = h * .26; r = h * .128; o = ""
    for k in (-1, 1): o += linea([(x + k * w * .2, y - h * .38), (x + k * w * .26, y - h * .03)], "#4a5266", w * .28) + rect(x + k * w * .26 - w * .2, y - h * .05, w * .4, h * .05, "#7a4a2a", T, 3, 7)
    for i, m in enumerate(manos):
        hombro = (x + (-1 if i == 0 else 1) * w * .36, y - h * .64)
        codo = ((hombro[0] + m[0]) / 2, (hombro[1] + m[1]) / 2 + h * .06)
        o += linea([hombro, codo, m], T, w * .2 + 6) + linea([hombro, codo, m], remera, w * .2) + disco(*m, w * .13, "#c98e68", T, 3)
    return o + rect(x - w * .44, y - h * .70, w * .88, h * .34, remera, T, 3.5, w * .22) + cara(x, y - h + r * 1.1, r)

def dib_planta(c):
    W, H = 2900, 1690
    o = txt(50, 62, "La pista de aterrizaje: lejos de todo lo que vive o se rompe", 38, T, 700)
    o += txt(50, 100, "Desde arriba, con la pista a la izquierda y la casa a la derecha. Propuesta, sin aprobar. [D] decisión nuestra · [S] sin fuente.", 22, GR)
    k = .5; cx, cy = 1170, 660
    def P(p): return (cx + p[0] * k, cy - p[1] * k)
    o += rect(40, 130, 1660, 1520, "#f0dcca", BORDE, 2, 14)
    px, py = P(PISTA)
    for r, col, d in ((ZONA_R, ROJO, ""), (500, NAR, "14 8"), (350, NAR, "4 8")):
        o += disco(px, py, r * k, "#c85a38" if r == ZONA_R else "none", col, 3, d, 'fill-opacity="0.07"' if r == ZONA_R else "")
    o += txt(px, py - 350 * k - 12, "350 m: radio del círculo de 700 m de ancho", 19, NAR, 700, "middle")
    o += txt(px, py - 500 * k - 12, "500 m: radio del círculo de 1.000 m de ancho", 19, NAR, 700, "middle")
    o += txt(px, py - ZONA_R * k + 70, "1.000 m de radio: nada habitado ni frágil", 24, ROJO, 700, "middle")
    o += linea([P(eje(-d)) for d in (1340, 0)], AZUL, 5, "22 12") + flecha([P(eje(-700)), P(eje(-420))], AZUL, 6)
    ax, ay = P(eje(-850))
    o += txt(ax, ay + 66, "la nave llega por aquí [D]", 21, AZUL, 700, "middle") + txt(ax, ay + 92, "nunca pasa sobre la casa", 19, AZUL, 400, "middle")
    o += disco(px, py, PISTA_D / 2 * k, PIS, T, 2) + txt(px, py + 62, "pista, Ø 100 m", 22, T, 700, "middle")
    o += linea([P(eje(TERRA_D, s * MEDIO_T)) for s in (-1, 1)], BORDE, 9)
    o += linea([P(q) for q in CAMINO], VER, 4, "3 9")
    for q in BANDERINES:
        x, y = P(q); o += linea([(x, y), (x, y - 18)], T, 2) + poli([(x, y - 18), (x + 14, y - 13), (x, y - 8)], NAR, T, 1, marca("banderin"))
    for n, r in EDIFICIOS.items():
        x0, y0 = P((r[0], r[3])); o += rect(x0, y0, (r[2] - r[0]) * k, (r[3] - r[1]) * k, "#33507a" if n == "paneles" else "#d9e5dc", T, 1.5, 1)
    hx, hy = P((0, 0))
    o += txt(hx - 6, hy - 84, "La colonia", 23, T, 700, "middle") + txt(hx - 6, hy - 59, f"a {mil(min(c['bordes'].values()))} m de la pista", 19, T, 400, "middle")
    o += disco(hx, hy, 46, "none", T, 2, "7 6") + linea([(hx + 24, hy + 40), (1440, 862)], T, 2, "7 6")
    qx, qy = P(PUESTO)
    o += rect(qx - 9, qy - 7, 18, 14, "#c99a74", T, 2, 2) + linea([(qx, qy + 10), (qx - 40, qy + 105)], T, 1.5)
    o += txt(qx - 50, qy + 130, "refugio de espera", 21, T, 700, "middle") + txt(qx - 50, qy + 155, f"a {mil(PUESTO_DIST)} m", 19, T, 400, "middle")
    for i, (n, p) in enumerate(REACTORES.items()):
        x, y = P(p); o += poli([(x, y - 13), (x + 13, y + 10), (x - 13, y + 10)], "#ffd766", T, 2)
        o += txt(x - 24 if i else x, y + 6 if i else y - 24, n.replace(" [D]", ""), 19, T, 700, "end" if i else "middle")
    mx, my = P((-700, -700))
    o += txt(mx, my + 140, f"camino: {mil(c['camino'])} m, {len(BANDERINES)} banderines", 21, VER, 700, "middle")
    o += txt(mx, my + 170, f"rover {f1(c['min_rover'])} min · a pie {c['min_pie']:.0f} min [S]", 19, VER, 400, "middle")
    # la colonia ampliada
    m = 9.0; bx, by = 1420, 1165
    def A(p): return (bx + p[0] * m, by - p[1] * m)
    o += rect(1180, 862, 500, 770, "#fffaf0", T, 2.5, 14) + txt(1430, 900, "La colonia, ampliada 18 veces", 22, T, 700, "middle")
    for p, rr in (((0, 0), 3.25), ((0, 7.5), 2.2), ((-6, 7.5), 2.2), ((0, -7.6), 2.2)): o += disco(*A(p), rr * m, "#d9e5dc", T, 2.5)
    for x0, y0, x1, y1 in ((-12.4, -1.8, -5.4, 1.8), (5.4, -3.2, 16.4, 3.2), (-9.4, -9.8, -4.4, -5.4)):
        o += rect(*A((x0, y1)), (x1 - x0) * m, (y1 - y0) * m, "#d9e5dc", T, 2.5, 14)
    o += disco(*A((-12.2, 6.6)), 1.0 * m, "#fffef8", T, 2.5)
    for i in range(5):
        x0 = -16 + (i % 3) * 11 + (5.5 if i > 2 else 0); y1 = -20 if i < 3 else -26
        o += rect(*A((x0, y1)), 10 * m, 3 * m, "#33507a", T, 2, 3)
    o += rect(*A((3.0, -8.8)), ROVER_L * m, ROVER_W * m, "#fbfbf8", T, 2.5, 8)
    o += linea([A(q) for q in CAMINO_PUNTOS] + [A((-25, -15))], VER, 5, "4 10")
    o += txt(*A((0, 13.2)), "sala común al centro", 18, T, 400, "middle")
    o += txt(*A((0, -32)), "paneles, al sur", 19, T, 700, "middle") + txt(*A((14, -16.5)), "rover y salida", 18, VER, 700, "middle")
    o += txt(1430, 1612, "símbolos simplificados de planta.png", 17, GR, 400, "middle")
    o += linea([(80, 1600), (80 + 500 * k, 1600)], T, 6) + txt(80 + 250 * k, 1580, "500 m", 22, T, 700, "middle")
    o += flecha([(1100, 1610), (1100, 1520)], T, 6) + txt(1100, 1500, "N", 30, T, 700, "middle")
    # ----- la pista de cerca -----
    K = 4.4; X, Y = 2270, 610
    def Q(u, v=0): return (X + u * K, Y - v * K)
    o += rect(1730, 130, 1130, 940, "#f0dcca", BORDE, 2, 14) + txt(1760, 175, "La pista de cerca", 26, T, 700)
    o += disco(X, Y, PISTA_D / 2 * K, PIS, T, 3, "", marca("pista"))
    o += disco(X, Y, (ERROR_LLEGADA + PATA_R) * K, "none", "#fffef8", 3, "10 8")
    o += disco(X, Y, NAVE_D / 2 * K, "none", T, 3, "", marca("nave")) + "".join(disco(*Q(a, b), 6, METAL, T, 2) for a, b in ((PATA_R, 0), (-PATA_R, 0), (0, PATA_R), (0, -PATA_R)))
    for a, b in PIEDRAS_POS[:PIEDRAS_A_JUNTAR]: o += disco(*Q(a, b), 7, "#6b4a35", T, 1.5, "", marca("piedra"))
    for q in BALIZAS: o += disco(*Q(*local(q)), 10, "#ffd766", T, 2.5, "", marca("baliza"))
    for s in (-1, 1): o += linea([Q(-d, s * BALIZAS_SEMI) for d in (BALIZAS_DIST[0], BALIZAS_DIST[-1])], "#e39b00", 2, "6 6")
    h = BASE_T / 2
    o += poli([Q(TERRA_D - h, TERRA_L / 2), Q(TERRA_D, MEDIO_T), Q(TERRA_D + h, TERRA_L / 2), Q(TERRA_D + h, -TERRA_L / 2), Q(TERRA_D, -MEDIO_T), Q(TERRA_D - h, -TERRA_L / 2)], "#c99a74", BORDE, 3, marca("terraplen"))
    o += rect(*Q(TERRA_D - TERRA_CRESTA / 2, TERRA_L / 2), TERRA_CRESTA * K, TERRA_L * K, "#8d5d3f", "none", 0, 1)
    camino = [Q(128, RODEO), Q(TERRA_D - 20, RODEO), Q(0, PISTA_D / 2), Q(*ENCUENTRO)]
    o += linea(camino, VER, 5, "3 10")
    rx, ry = Q(*ENCUENTRO)
    o += rect(rx - ROVER_W * K / 2, ry - ROVER_L * K / 2, ROVER_W * K, ROVER_L * K, "#fbfbf8", T, 2, 3, marca("rover")) + rect(rx - 5, ry - ROVER_L * K / 2 - 16, 10, 14, NAR, T, 1.5, 2, marca("remolque"))
    o += txt(rx - 22, ry - 6, "encuentro", 19, VER, 700, "end", PIS) + txt(rx - 22, ry + 17, "remolque: solo carga", 17, VER, 400, "end", PIS)
    o += txt(X, Y + 46, "nave apagada, Ø 10 m", 20, T, 700, "middle", PIS)
    o += txt(X, Y + PISTA_D / 2 * K + 34, "pista endurecida, Ø 100 m", 23, T, 700, "middle")
    o += txt(X, Y + PISTA_D / 2 * K + 62, f"raya blanca: hasta dónde puede quedar una pata, {ERROR_LLEGADA + PATA_R:.0f} m", 19, T, 400, "middle")
    o += txt(*Q(-86, 14), "8 balizas, de a pares [D]", 21, T, 700, "middle") + txt(*Q(-86, -18), f"{PIEDRAS_A_JUNTAR} piedras sueltas", 21, T, 700, "middle")
    o += txt(*Q(TERRA_D + 44, 8), "terraplén", 23, T, 700, "middle") + txt(*Q(TERRA_D + 44, 2), f"{f1(TERRA_H)} m de alto", 19, T, 400, "middle")
    o += txt(*Q(TERRA_D + 44, -4), f"{TERRA_L:.0f} m a todo alto", 19, T, 400, "middle") + txt(*Q(TERRA_D + 44, -10), f"a {TERRA_D:.0f} m del centro", 19, T, 400, "middle")
    o += txt(*Q(88, RODEO + 6), "camino al refugio y a casa", 20, VER, 700, "middle")
    o += linea([(1760, 1040), (1760 + 20 * K, 1040)], T, 6) + txt(1760 + 10 * K, 1020, "20 m", 22, T, 700, "middle")
    # ----- el refugio de cerca -----
    s = 50.0; X0, Y0 = 2280, 1515
    def R(u, v): return (X0 + u * s, Y0 - v * s)
    def caja(u0, v0, u1, v1, f, mas="", rr=4): return rect(*R(u0, v1), (u1 - u0) * s, (v1 - v0) * s, f, T, 2.5, rr, mas)
    o += rect(1730, 1100, 1130, 550, "#f0dcca", BORDE, 2, 14) + txt(1760, 1143, "El refugio de cerca (techo quitado)", 26, T, 700)
    u0, v0, u1, v1 = REFUGIO_HUELLA
    o += caja(u0 - PUESTO_DIST, v0, u1 - PUESTO_DIST, v1, "#c99a74", marca("refugio"), 12)
    o += rect(*R(-REF_FONDO / 2, REF_ANCHO / 2), (u1 - PUESTO_DIST + REF_FONDO / 2) * s, REF_ANCHO * s, "#fbf3e6", T, 2, 2)
    for n, col in (("nina", TRAJE_E), ("adulto", TRAJE_V)): o += disco(*R(*POS[n]), TRAJE_D / 2 * s, col, T, 2.5)
    o += linea([R(*TUBO), R(OCULAR_FIN, TUBO[1])], METAL, 7) + disco(*R(*TUBO), PERI_D / 2 * s, AZUL, T, 2.5, "", marca("periscopio"))
    o += disco(*R(PALANCA[0], PALANCA[1]), 6, ROJO, T, 2, "", marca("palanca"))
    o += caja(TABLERO[0] - .12, TABLERO[1] - TABLERO_W / 2, TABLERO[0] - .04, TABLERO[1] + TABLERO_W / 2, "#4ade80", marca("tablero"), 2)
    o += linea([R(-7, ROVER_SITIO[1]), R(9, ROVER_SITIO[1])], VER, 5, "3 10")
    o += caja(-ROVER_L / 2, ROVER_SITIO[1] - ROVER_W / 2, ROVER_L / 2, ROVER_SITIO[1] + ROVER_W / 2, "#fbfbf8", "", 14)
    o += txt(*R(2.8, ROVER_SITIO[1] + .5), "sitio del rover", 20, VER, 700)
    for p, tx, ty, n in ((R(*TUBO), 2080, 1580, "periscopio y ocular"), (R(PALANCA[0], PALANCA[1]), 2080, 1500, "palanca"), (R(TABLERO[0] - .1, TABLERO[1] + .15), 2080, 1420, "tablero de 8 luces"),
                         (R(.45, POS["adulto"][1]), 2460, 1440, "adulto y niña, 1,09 cada uno"), (R(u0 - PUESTO_DIST + .2, v0 + .2), 2080, 1632, "sacos de tierra, 0,5 m [S]")):
        izq = tx < 2300
        o += linea([p, (tx + 8 if izq else tx - 10, ty - 7)], T, 1.6) + txt(tx, ty, n, 20, T, 700, "end" if izq else "start")
    o += txt(1760, 1200, "← a la pista", 20, T, 700) + txt(2840, 1560, "abierto, a la casa →", 20, T, 700, "end")
    o += linea([(2580, 1610), (2580 + 2 * s, 1610)], T, 6) + txt(2580 + s, 1592, "2 m", 22, T, 700, "middle")
    return hoja(W, H, o), W, H

def altura_terra(u):
    a = abs(u - TERRA_D)
    if a >= BASE_T / 2: return 0.0
    return TERRA_H if a <= TERRA_CRESTA / 2 else TERRA_H * (BASE_T / 2 - a) / (BASE_T / 2 - TERRA_CRESTA / 2)

def dib_corte(c):
    W, H = 2500, 2240
    o = txt(50, 62, "Corte: qué frena el terraplén, qué frena la distancia y qué cubre el refugio", 38, T, 700)
    o += txt(50, 100, "Cada dibujo, con la misma escala a lo ancho y a lo alto, salvo los símbolos que se dicen. La pista a la izquierda, la casa a la derecha.", 22, GR)
    k = 16.0; X, Y = 640, 560
    def A(u, z): return (X + u * k, Y - z * k)
    o += txt(60, 160, "1. La pista, de cerca (piedras de 1 cm a 100 m/s [S])", 28, T, 700)
    o += rect(40, Y, 2420, 46, "#d6b095", "none", 0, 0) + rect(*A(-PISTA_D / 2 + 14, 0), (PISTA_D - 14) * k, 14, PIS, T, 2, 2)
    b = BASE_T
    o += poli([A(TERRA_D - b / 2, 0), A(TERRA_D - TERRA_CRESTA / 2, TERRA_H), A(TERRA_D + TERRA_CRESTA / 2, TERRA_H), A(TERRA_D + b / 2, 0)], "#c99a74", BORDE, 3)
    o += nave(*A(0, 0), k)
    xx, _ = A(ERROR_LLEGADA, 0)
    o += linea([(xx, Y - 8.0 * k), (xx, Y)], T, 2, "8 6") + txt(xx, Y - 8.0 * k - 8, "centro, como mucho: 30 m", 19, T, 700, "middle")
    o += linea([A(ERROR_LLEGADA + PATA_R, 0), A(ERROR_LLEGADA + PATA_R, 1.6)], NAR, 5) + txt(*A(ERROR_LLEGADA + PATA_R + 1, 2.0), "pata", 19, NAR, 700)
    o += persona_frente(*A(12, 0), ADULTO_H * k, TRAJE_V, t=.4) + persona_frente(*A(15, 0), NINA_H * k, TRAJE_E, t=.4) + txt(*A(13.5, -2.2), "1,70 y 1,30", 19, T, 400, "middle")
    for a, col in ((3, VER), (11, ROJO)):
        pts = vuelo(PIEDRAS["1 cm"], V_RAPIDA, a, .002)[0]
        if a == 3:
            n = 0
            while n < len(pts) - 1 and pts[n][1] >= altura_terra(pts[n][0]) - 1e-9 and pts[n][0] < TERRA_D + b / 2: n += 1
            o += linea([A(p[0], p[1]) for p in pts[:n + 1]], col, 4) + disco(*A(pts[n][0], pts[n][1]), 9, col, T, 2)
        else:
            o += linea([A(p[0], p[1]) for p in pts if p[0] <= TERRA_D + 14], col, 4)
    o += txt(*A(24, 10.6), f"a 11° pasa por encima (cae a {mil(vuelo(PIEDRAS['1 cm'], V_RAPIDA, 11)[1])} m)", 22, ROJO, 700, "middle")
    o += txt(*A(42, -2.2), "a 3° se estrella", 22, VER, 700, "middle") + txt(*A(0, NAVE_H + 1.4), f"nave: Ø 10 m, alto {NAVE_H:.0f} m [S]", 21, T, 700, "middle")
    o += txt(*A(TERRA_D, -2.2), f"terraplén {f1(TERRA_H)} m a {TERRA_D:.0f} m", 21, T, 700, "middle", "")
    o += txt(1780, 200, "Lo que frena (1 cm a 100 m/s)", 22, T, 700)
    for i, (D, a) in enumerate(c["frenado"].items()): o += txt(1780, 234 + i * 30, f"si sale a {D:.0f} m del terraplén: hasta {f1(a)}°", 21)
    o += txt(1780, 330, "Más altos pasan; los casi verticales", 21, ROJO, 700) + txt(1780, 358, "caen antes de llegar.", 21, ROJO, 700)
    # 2. arcos
    s = 1.45; X2, Y2 = 150, 1360
    def B(u, z): return (X2 + u * s, Y2 - z * s)
    o += txt(60, 680, "2. Las piedras y la distancia", 28, T, 700) + linea([(60, Y2), (2440, Y2)], BORDE, 4)
    for x in range(0, 1201, 200): o += linea([B(x, 0), B(x, -8)], T, 2) + txt(*B(x, -28), f"{mil(x)} m", 19, T, 400, "middle", "")
    colores = {"3 mm": AZUL, "1 cm": VER, "7 cm": "#7a4a2a"}
    for (n, a), r in c["arcos"].items():
        o += linea([B(p[0], p[1]) for p in r[0][::8] + [r[0][-1]]], colores[n], 4 if a == 45 else 2.5, "" if a == 45 else ("10 6" if a == 11 else "3 6"))
    o += linea([B(ZONA_R, 0), B(ZONA_R, 360)], ROJO, 4, "14 8") + txt(*B(ZONA_R, 372), "1.000 m: fin de la zona", 22, ROJO, 700, "middle")
    qx, qy = B(PUESTO_DIST, 0)
    o += rect(qx - 18, qy - 26, 36, 26, "#c99a74", T, 2.5, 4) + linea([(qx - 8, qy - 26), (qx - 8, qy - 40)], AZUL, 4)
    o += txt(qx + 10, qy - 84, "refugio, 1.100 m", 21, T, 700, "middle") + txt(qx + 10, qy - 60, "(símbolo, fuera de escala)", 18, GR, 400, "middle")
    o += nave(*B(0, 0), 3.0, False) + txt(*B(0, 62), "nave", 18, T, 700, "middle") + txt(*B(0, 46), "(símbolo)", 17, GR, 400, "middle")
    ly = 760
    for i, n in enumerate(PIEDRAS):
        r = c["arcos"][(n, 45)]
        o += linea([(1840, ly + i * 34 - 7), (1890, ly + i * 34 - 7)], colores[n], 5)
        o += txt(1905, ly + i * 34, f"{n}, sale a {c['vel'][n]:.0f} m/s: cae a {r[1]:.0f} m" + (" [C]" if n == "3 mm" else " [S]"), 21)
    o += txt(1840, ly + 112, "línea llena 45°, rayas 11°, puntos 3°", 19, GR)
    o += txt(1840, ly + 160, f"Tope: si la de 1 cm saliera a {c['v3']:.0f} m/s,", 21, ROJO, 700)
    o += txt(1840, ly + 188, f"llegaría a {mil(c['tope']['1 cm'])} m, y la de 7 cm a {mil(c['tope']['7 cm'])} m.", 21, ROJO, 700)
    o += txt(1840, ly + 222, "La distancia sale de las fuentes, no de esto.", 20, ROJO)
    o += txt(1840, ly + 272, f"El arco más alto dibujado tarda {f1(c['t_visible'])} s.", 21, T, 700)
    o += txt(1840, ly + 300, f"Un tiro casi vertical (89°), no dibujado: {f1(c['t_caer'])} s.", 21)
    o += txt(1840, ly + 328, f"A 200 m/s: {c['t_caer_peor']:.0f} s. Se esperan {ESPERA_MIN:.0f} min.", 21)
    # 3. el refugio
    m = 190.0; X3, Y3 = 800, 2180
    def C(s_, z): return (X3 + s_ * m, Y3 - z * m)
    o += txt(60, 1490, "3. El refugio de espera, cortado", 28, T, 700) + linea([(60, Y3), (1500, Y3)], BORDE, 4)
    fr, fin = -REF_FONDO / 2, REF_FONDO / 2 + TECHO_VUELO
    o += rect(*C(fr - TIERRA_E, REF_ALTO + TIERRA_E), TIERRA_E * m, (REF_ALTO + TIERRA_E) * m, "#c99a74", BORDE, 3, 10)
    o += rect(*C(fr - TIERRA_E, REF_ALTO + TIERRA_E), (fin - fr + TIERRA_E) * m, TIERRA_E * m, "#c99a74", BORDE, 3, 10)
    for i in range(1, 8): o += linea([C(fr - TIERRA_E, i * .3), C(fr, i * .3)], BORDE, 2)
    for i in range(1, int((fin - fr) / .3) + 1): o += linea([C(fr + i * .3, REF_ALTO), C(fr + i * .3, REF_ALTO + TIERRA_E)], BORDE, 2)
    ns = POS["nina"][0]
    o += '<g opacity="0.55">' + persona_frente(*C(POS["adulto"][0], 0), ADULTO_H * m, TRAJE_V) + '</g>'
    hombro = C(ns, HOMBRO_Z * NINA_H)
    o += persona_frente(*C(ns, 0), NINA_H * m, TRAJE_E, manos=[C(PALANCA[0], PALANCA[2]), C(ns + .25, .55)])
    x0 = C(TUBO[0] - PERI_D / 2, 0)[0]; top = C(0, PERI_Z + .12)[1]
    o += rect(x0, top, PERI_D * m, C(0, OCULAR_Z - .1)[1] - top, "#e4e7ee", T, 3, 6)
    o += rect(C(TUBO[0] + PERI_D / 2, 0)[0], C(0, OCULAR_Z + .06)[1], (OCULAR_FIN - TUBO[0] - PERI_D / 2) * m, .12 * m, "#e4e7ee", T, 3, 4)
    for z, (a, b) in zip((PERI_Z, OCULAR_Z), ESPEJOS):
        L = hypot(a, b); du, dz = -b / L * .13, a / L * .13
        o += linea([C(TUBO[0] - du, z - dz), C(TUBO[0] + du, z + dz)], T, 9)
    # el rayo completo: nave, espejo, tubo, espejo, ojo
    o += flecha([C(-3.4, PERI_Z), C(-1.9, PERI_Z)], AZUL, 4) + linea([C(-1.9, PERI_Z), C(TUBO[0], PERI_Z), C(TUBO[0], OCULAR_Z)], AZUL, 4) + flecha([C(TUBO[0], OCULAR_Z), C(OCULAR_FIN, OCULAR_Z)], AZUL, 4)
    o += flecha([C(TUBO[0], 2.0), C(TUBO[0], 1.75)], AZUL, 4)
    lx, ly_ = C(PALANCA[0], PALANCA[2]); base = C(PALANCA[0] - .12, 0)
    o += rect(base[0] - 7, C(0, TABLERO[2])[1], 14, TABLERO[2] * m, METAL, T, 3) + linea([(base[0], C(0, .55)[1]), (lx, ly_)], ROJO, 10) + disco(lx, ly_, 11, ROJO)
    tx, ty = C(TABLERO[0] - TABLERO_W / 2, TABLERO[2] + TABLERO_H / 2)
    o += rect(tx, ty, TABLERO_W * m, TABLERO_H * m, "#4a5266", T, 3, 6)
    for i in range(8): o += disco(tx + 11 + (i % 4) * 15.5, ty + 9 + (i // 4) * 13, 5, "#4ade80", T, 1.5)
    for ang in (20, 45, 70, 87):
        c_, sn = cos(radians(ang)), sin(radians(ang))
        # punto de la tierra donde termina una piedra que iba hacia la cabeza
        s0, z0 = (0.7, 1.6)
        t_frente = (s0 - (fr - TIERRA_E)) / c_
        t_techo = (REF_ALTO + TIERRA_E - z0) / sn
        t1 = min(t_frente, t_techo)
        hit = (s0 - t1 * c_, z0 + t1 * sn)
        o += flecha([C(hit[0] - .75 * c_, hit[1] + .75 * sn), C(*hit)], "#6b4a35", 4, "9 7") + disco(*C(hit[0] - .75 * c_, hit[1] + .75 * sn), 10, "#6b4a35", T, 2)
    o += txt(60, Y3 - PERI_Z * m + 32, "hacia la nave", 20, AZUL, 700)
    o += txt(60, Y3 - 230, "piedras que bajan a 20°, 45°,", 20, "#6b4a35", 700) + txt(60, Y3 - 202, "70° y 87°: chocan con la tierra", 20, "#6b4a35", 700)
    o += txt(*C(fin + .15, 2.35), "← periscopio: dos espejos", 20, T, 700)
    o += txt(*C(1.25, 1.2), "lado abierto, a la casa →", 21, T, 700)
    o += txt(*C(1.25, 1.0), "tablero de 8 luces y palanca, al alcance", 19, GR) + txt(*C(1.25, .85), "el adulto está detrás de ella", 19, GR)
    for i, (t_, col, p) in enumerate((("Caben ella y un adulto: 2,60 m de ancho y 1,90 de alto.", T, 700), ("Toda recta que baja desde la pista choca con la tierra: 1° a 90°.", T, 400), ("Por el lado abierto solo entraría algo que volviera hacia la pista.", T, 400),
            (f"El terraplén grande tapa la nave solo hasta {f1(c['tapado'])} m.", T, 400), (f"Marte se curva {c['curva'] * 100:.0f} cm en 1,1 km.", T, 400), ("Grosor de la tierra y aguante de los espejos: sin fuente [S].", ROJO, 700),
            (f"El sonido tardaría {f1(c['seg_sonido'])} s; no sabemos si se oiría [S].", ROJO, 400))):
        o += txt(1600, 1840 + i * 40, t_, 22, col, p)
    return hoja(W, H, o), W, H

def dib_pasos(c):
    PW, PH = 620, 640
    W, H = 4 * PW + 100, 2 * PH + 60
    o = ""
    def marco(n, fondo="#f7e3cf"):
        x, y = 20 + (n - 1) % 4 * (PW + 20), 20 + (n - 1) // 4 * (PH + 20)
        s = rect(x, y, PW, PH, fondo, T, 3.5, 26) + rect(x + 8, y + PH - 150, PW - 16, 142, "#d9b497", "none", 0, 20) + linea([(x + 8, y + PH - 150), (x + PW - 8, y + PH - 150)], T, 4)
        return x, y, y + PH - 150, s
    def chapa(x, y, n): return disco(x + 56, y + 56, 40, T, "#fffef8", 4) + txt(x + 56, y + 73, str(n), 48, "#fffef8", 700, "middle", "")
    def piedra(x, y, r): return poli([(x - r, y), (x - r * .6, y - r * .9), (x + r * .3, y - r), (x + r, y - r * .2), (x + r * .7, y + r * .3)], "#6b4a35", T, 2.5, marca("piedra"))
    def baliza(x, y, t, on=True, ang=0, fantasma=False):
        a = radians(ang); tx, ty = x + 140 * t * sin(a), y - 140 * t * cos(a)
        if fantasma: return linea([(x, y), (tx, ty)], GR, 8 * t, "10 10") + disco(tx, ty, 22 * t, "none", GR, 3, "8 6")
        s = "".join(linea([(tx + 30 * t * cos(q * pi / 4), ty + 30 * t * sin(q * pi / 4)), (tx + 46 * t * cos(q * pi / 4), ty + 46 * t * sin(q * pi / 4))], "#e39b00", 5 * t) for q in range(8)) if on else ""
        return linea([(x - 26 * t, y), (x + 26 * t, y)], T, 10 * t) + linea([(x, y), (tx, ty)], METAL, 12 * t) + disco(tx, ty, 23 * t, "#4ade80" if on == "verde" else "#ffd766" if on else "#8b8f9e", T, 3, "", marca("baliza")) + s
    def casa(x, y, t):
        return "".join(f'<path d="M {x+a-r:.0f} {y:.0f} A {r:.0f} {r:.0f} 0 0 1 {x+a+r:.0f} {y:.0f} Z" fill="#fbfbf8" stroke="{T}" stroke-width="3"/>' for a, r in ((0, 62 * t), (75 * t, 46 * t))) + rect(x - 22 * t, y - 34 * t, 30 * t, 34 * t, "#9fc4df", T, 2.5, 10 * t) + disco(x + 78 * t, y - 18 * t, 11 * t, "#ffd766", T, 2.5)
    def flag(x, y, t): return linea([(x, y), (x, y - 70 * t)], T, max(2, 6 * t)) + poli([(x, y - 70 * t), (x + 44 * t, y - 57 * t), (x, y - 44 * t)], NAR, T, max(1.5, 3 * t))
    def reloj_arena(x, y):
        return poli([(x - 40, y - 60), (x + 40, y - 60), (x + 8, y), (x + 40, y + 60), (x - 40, y + 60), (x - 8, y)], "#fffef8", T, 6) + poli([(x - 17, y - 26), (x + 17, y - 26), (x, y - 6)], NAR, "none", 0) + poli([(x - 32, y + 56), (x + 32, y + 56), (x, y + 24)], NAR, "none", 0) + "".join(linea([(x - 48, y + s * 64), (x + 48, y + s * 64)], T, 9) for s in (-1, 1))
    # 1. recoger piedras al cesto: 3 adentro, 1 en la mano, 3 en el piso
    x, y, S, s = marco(1); o += s + chapa(x, y, 1)
    o += f'<ellipse cx="{x+310}" cy="{S+62}" rx="295" ry="75" fill="{PIS}" stroke="{T}" stroke-width="3.5"/>'
    mano = (x + 395, y + 305)
    o += persona_frente(x + 260, S + 75, 390, TRAJE_E, [(x + 120, S + 5), mano])
    o += piedra(mano[0] + 6, mano[1] - 14, 22) + "".join(piedra(x + a, S + b, 24) for a, b in ((100, 30), (90, 100), (185, 112)))
    o += "".join(piedra(x + a, S - 68 + b, 24) for a, b in ((448, 0), (492, -10), (532, 2))) + poli([(x + 420, S - 68), (x + 560, S - 68), (x + 538, S + 60), (x + 442, S + 60)], METAL, T, 4)
    o += linea([(x + 440 + i * 25, S - 62), (x + 452 + i * 20, S + 55)], T, 2) if False else "".join(linea([(x + 450 + i * 27, S - 55), (x + 460 + i * 22, S + 48)], T, 2.5) for i in range(4))
    o += flecha([(x + 420, y + 235), (x + 470, y + 250), (x + 492, y + 330)], VER, 9, "18 12")
    # 2. enderezar la baliza caída: cuatro pares en fila hacia la pista (izquierda)
    x, y, S, s = marco(2); o += s + chapa(x, y, 2)
    o += f'<ellipse cx="{x+70}" cy="{S-2}" rx="60" ry="12" fill="{PIS}" stroke="{T}" stroke-width="3"/>'
    frente = [(x + 385, S + 130, 1.0), (x + 305, S + 95, .74), (x + 215, S + 65, .55), (x + 140, S + 42, .41)]
    fondo = [(x + 320, S + 22, .72), (x + 240, S + 8, .57), (x + 175, S - 2, .45), (x + 118, S - 9, .35)]
    for fila in (frente, fondo): o += linea([(p[0], p[1]) for p in fila], "#e39b00", 4, "10 9")
    for p in fondo[::-1] + frente[:0:-1]: o += baliza(*p)
    cerca_a = frente[0][:2]
    o += baliza(cerca_a[0], cerca_a[1], 1.25, False, 74, True) + baliza(cerca_a[0], cerca_a[1], 1.25, "si")
    o += persona_frente(x + 535, S + 115, 330, TRAJE_E, [(cerca_a[0] + 8, S + 20), (x + 590, S - 40)])
    o += flecha(arco(cerca_a[0], cerca_a[1], 180, 180, 345, 290), VER, 10)
    # 3. el viaje largo de vuelta al refugio: banderines que se achican y la pista diminuta al fondo
    x, y, S, s = marco(3); o += rect(x, y, PW, PH, "#f7e3cf", T, 3.5, 26) + rect(x + 8, y + 250, PW - 16, PH - 258, "#d9b497", "none", 0, 20) + linea([(x + 8, y + 250), (x + PW - 8, y + 250)], T, 4) + chapa(x, y, 3)
    o += f'<ellipse cx="{x+75}" cy="{y+260}" rx="52" ry="10" fill="{PIS}" stroke="{T}" stroke-width="3"/>'
    pts = [(x + 480, y + 560), (x + 320, y + 545), (x + 235, y + 425), (x + 165, y + 345), (x + 115, y + 296), (x + 80, y + 265)]
    o += linea(pts, "#fff6ea", 16, "") + linea(pts, VER, 5, "8 14")
    for (a, b), t in zip(((195, 440), (150, 385), (130, 335), (105, 305), (90, 285), (78, 270)), (1.0, .82, .62, .46, .33, .22)): o += flag(x + a - 40 * t, y + b, t)
    o += casa(x + 505, y + 262, .7)
    o += rect(x + 448, y + 468, 26, 97, "#c99a74", BORDE, 3, 9) + rect(x + 448, y + 450, 140, 30, "#c99a74", BORDE, 3, 12)
    o += rect(x + 482, y + 385, 18, 130, METAL, T, 3, 5) + rect(x + 464, y + 390, 18, 24, "#bfe0f2", T, 2.5, 3) + rect(x + 500, y + 495, 30, 16, METAL, T, 2.5, 3)
    o += rover(x + 310, y + 585, 44)
    o += disco(x + 344, y + 495, 23, "#fffef8", T, 3) + disco(x + 344, y + 498, 15, "#bfe0f2", T, 2) + disco(x + 344, y + 500, 8, "#c98e68", T, 1.5) + disco(x + 388, y + 503, 19, "#fffef8", T, 3) + disco(x + 388, y + 505, 13, TRAJE_E, T, 2)
    o += flecha([(x + 250, y + 180), (x + 360, y + 170), (x + 460, y + 185)], VER, 12)
    # 4. dentro del refugio, mirando por el periscopio
    x, y, S, s = marco(4, "#e9d3bf"); o += s
    S4 = y + 565
    o += rect(x + 8, S4, PW - 16, PH - 573, "#d9b497", "none", 0, 16) + linea([(x + 8, S4), (x + PW - 8, S4)], T, 4)
    def saco(a, b, w, h): return rect(a, b, w, h, "#c99a74", BORDE, 3.5, h * .42)
    for i in range(7): o += saco(x + 22, y + 215 + i * 50, 80, 48)
    for i in range(5): o += saco(x + 22 + i * 105, y + 140, 102, 38) + saco(x + 22 + i * 105, y + 178, 102, 38)
    o += persona_frente(x + 500, S4, 330, TRAJE_V)
    o += rect(x + 108, y + 60, 36, 300, METAL, T, 3.5, 10) + rect(x + 90, y + 68, 22, 40, "#bfe0f2", T, 3, 4) + rect(x + 144, y + 326, 182, 28, METAL, T, 3, 8)
    o += flecha([(x + 26, y + 118), (x + 86, y + 90)], AZUL, 7)
    o += rect(x + 196, y + 450, 22, 115, METAL, T, 3, 4) + rect(x + 130, y + 372, 160, 86, "#4a5266", T, 4, 12)
    for i in range(8):
        lx, ly_ = x + 152 + (i % 4) * 39, y + 408 + (i // 4) * 38
        o += linea([(lx, ly_ + 2), (lx, ly_ + 16)], METAL, 5) + disco(lx, ly_ - 4, 12, "#4ade80", T, 2.5, "", marca("lucecita"))
    o += persona_frente(x + 345, S4, 260, TRAJE_E, [(x + 270, y + 492), (x + 420, y + 450)])
    o += linea([(x + 208, y + 525), (x + 270, y + 492)], ROJO, 16) + disco(x + 270, y + 492, 19, ROJO)
    o += chapa(x, y, 4)
    # 5. ve la luz y el polvo; el sonido llega después
    x, y, S, s = marco(5); o += s + chapa(x, y, 5)
    o += poli([(x + 72, S - 85), (x + 118, S - 85), (x + 95, S + 10)], "#ffb03a", NAR, 3) + nave(x + 95, S - 75, 9.5)
    for a, b, r in ((35, 4, 28), (70, 12, 40), (125, 10, 36), (168, 2, 25)): o += disco(x + a, S + b, r, "#d8a586", BORDE, 3)
    o += linea([(x + 135, S - 165), (x + 410, y + 196)], "#e39b00", 6) + linea([(x + 140, S - 130), (x + 410, y + 220)], "#e39b00", 6)
    for r in (60, 110, 160): o += linea(arco(x + 100, S - 60, r * 1.5, r, 325, 375), AZUL, 7, "16 12")
    o += rect(x + 385, y + 270, 215, 46, "#c99a74", BORDE, 3.5, 18) + rect(x + 385, y + 300, 52, S - y - 300 + 30, "#c99a74", BORDE, 3.5, 18)
    o += persona_frente(x + 535, S + 30, 215, TRAJE_E, [(x + 462, y + 420), (x + 585, y + 440)])
    o += rect(x + 440, y + 180, 28, 172, METAL, T, 3, 8) + rect(x + 414, y + 188, 28, 36, "#bfe0f2", T, 3, 4) + rect(x + 466, y + 322, 42, 24, METAL, T, 3, 6)
    o += linea([(x + 560, y + 270), (x + 560, y + 200)], T, 7) + disco(x + 560, y + 185, 30, "#fffef8", T, 5) + "".join(linea([(x + 542, y + 175 + i * 11), (x + 578, y + 175 + i * 11)], T, 3.5) for i in range(3))
    for i in range(5):
        px = x + 190 + i * 76
        o += disco(px, y + 70, 30, AZUL if i < 3 else "#fffef8", T, 5)
        if i == 3: o += f'<path d="M {px} {y+40} A 30 30 0 0 0 {px} {y+100} Z" fill="{AZUL}" stroke="{T}" stroke-width="5"/>'
    # 6. corte: una choca, otra pasa por encima y cae a mitad de camino, lejos del refugio
    x, y, S, s = marco(6); o += s + chapa(x, y, 6)
    o += rect(x + 18, S - 8, 95, 10, PIS, T, 2.5) + nave(x + 62, S - 8, 7.5)
    o += poli([(x + 140, S), (x + 182, S - 62), (x + 200, S - 62), (x + 242, S)], "#c99a74", BORDE, 4)
    o += linea([(x + 82, S - 12), (x + 125, S - 36), (x + 160, S - 32)], "#6b4a35", 5, "10 8") + piedra(x + 158, S - 34, 14) + "".join(linea([(x + 162 + 18 * cos(q), S - 36 + 18 * sin(q)), (x + 162 + 36 * cos(q), S - 36 + 36 * sin(q))], ROJO, 6) for q in (3.3, 4.2, 5.1))
    arco_ = [(x + 82 + 270 * t / 24, S - 14 - 250 * 4 * (t / 24) * (1 - t / 24)) for t in range(25)]
    o += flecha(arco_, "#6b4a35", 5, "12 10") + piedra(x + 358, S - 6, 17)
    for i, t in enumerate((.34, .34, .34)): o += flag(x + 405 + i * 45, S, t)
    o += rect(x + 548, S - 78, 12, 40, METAL, T, 2.5, 3) + rect(x + 540, S - 38, 56, 38, "#c99a74", BORDE, 3, 9) + disco(x + 578, S - 16, 9, TRAJE_E, T, 2)
    o += reloj_arena(x + 500, y + 110)
    # 7. el adulto trae a una persona; la carga va en otro viaje
    x, y, S, s = marco(7); o += s + chapa(x, y, 7)
    o += f'<ellipse cx="{x+80}" cy="{S+4}" rx="66" ry="12" fill="{PIS}" stroke="{T}" stroke-width="3"/>' + nave(x + 80, S, 9.0) + casa(x + 478, S, 1.0)
    o += rover(x + 355, S + 110, 52)
    for a, col in ((358, TRAJE_V), (412, VER)):
        o += disco(x + a, S + 2, 29, "#fffef8", T, 3) + disco(x + a, S + 6, 20, col if a > 400 else "#bfe0f2", T, 2) + disco(x + a, S + 7, 12, "#c98e68", T, 1.5)
    o += flecha([(x + 200, y + 200), (x + 330, y + 185), (x + 455, y + 200)], VER, 12)
    # 8. en la esclusa de casa: puerta exterior cerrada, sin casco
    x, y, S, s = marco(8, "#f3eadb"); o += s + chapa(x, y, 8)
    o += rect(x + 45, y + 165, 170, 330, "#c3c9d4", T, 6, 70) + rect(x + 65, y + 190, 130, 280, "#aeb6c4", T, 4, 56) + disco(x + 130, y + 255, 38, "#f0b48a", T, 6) + disco(x + 130, y + 350, 30, "none", T, 9) + "".join(linea([(x + 130, y + 350), (x + 130 + 46 * cos(q), y + 350 + 46 * sin(q))], T, 7) for q in (0, pi / 2, pi, 3 * pi / 2))
    o += "".join(rect(x + 36, y + b, 36, 28, ROJO, T, 3, 5) + rect(x + 188, y + b, 36, 28, ROJO, T, 3, 5) for b in (210, 420))
    o += persona_casa(x + 310, S + 70, 310, [(x + 250, y + 330), (x + 420, y + 385)])
    o += persona_casa(x + 465, S + 70, 390, [(x + 374, y + 372), (x + 560, y + 250)], VER)
    o += rect(x + 535, S + 20, 56, 55, MAD, T, 3, 8) + "".join(f'<ellipse cx="{x+563+a}" cy="{S-10+b}" rx="15" ry="28" transform="rotate({a*2} {x+563+a} {S-10+b})" fill="#3fa45b" stroke="{T}" stroke-width="3"/>' for a, b in ((-18, 8), (0, -10), (18, 8)))
    return hoja(W, H, o), W, H

def main():
    mal, c = comprobar()
    dibujos = {}
    if not mal:
        for n, f in (("planta", dib_planta), ("corte", dib_corte), ("pasos", dib_pasos)):
            svg, w, h = f(c)
            dibujos[n] = svg
            mal += rotulos(n, w, h)
            if n == "planta":
                for nom, cant in INVENTARIO.items():
                    hay = svg.count(marca(nom))
                    if hay != cant: mal.append(f"inventario dibujado: {nom} {hay}, la tabla dice {cant}")
            if n == "pasos":
                if any(not t_.isdigit() for t_ in re.findall(r"<text[^>]*>([^<]*)</text>", svg)): mal.append("pasos: la tira lleva palabras")
    if mal:
        print("FALLA:"); [print(" -", m) for m in mal]; sys.exit(1)
    destino = sys.argv[1] if len(sys.argv) > 1 else "."
    for n, s in dibujos.items():
        open(f"{destino}/aterrizaje-{n}.svg", "w", encoding="utf-8").write(s)
    print("Comprobaciones: todas pasan.")
    print("borde a la pista:", {n: round(d) for n, d in c["bordes"].items()}, "reactor:", {n: round(d) for n, d in c["reactor"].items()})
    print(f"camino {c['camino']:.0f} m; rover {c['min_rover']:.1f} min; a pie {c['min_pie']:.0f} min; {c['viajes']} viajes, {c['min_viajes']:.0f} min")
    print(f"sonido {c['seg_sonido']:.1f} s; v3 {c['v3']:.1f} m/s; caer {c['t_caer']:.0f} s, peor {c['t_caer_peor']:.0f} s; tapado {c['tapado']:.2f} m; terraplén base {BASE_T:.1f} m, {c['vol_terra']:.0f} m3")
    print("frena hasta (grados):", {round(D): round(a, 1) for D, a in c["frenado"].items()})
    print("arcos (alcance, altura):", {f"{n} {a}": (round(r[1]), round(r[3])) for (n, a), r in c["arcos"].items()})
    print(f"media largura necesaria {c['medio']:.1f} m; banderines {len(BANDERINES)}; arco visible {c['t_visible']:.1f} s; vertical {c['t_caer']:.1f} s")
    print("caídas en el refugio:", {n: [(round(v), round(a)) for v, a in l] for n, l in c["llegan_puesto"].items()})
    print("tope a v3:", {n: round(v) for n, v in c["tope"].items()})
    for (d, v), ref in REF_TS.items():
        r = vuelo(d, v, 45)
        print(f"  {d*1000:.0f} mm {v:.0f} m/s: py {r[1]:.1f} m {r[2]:.2f} s {r[3]:.1f} m | ts {ref}")

if __name__ == "__main__":
    main()
