"""Plano de la casa nueva: hace la cuenta de volúmenes y dibuja la planta y el corte con los mismos números.
Desde colonia-marte/:  python herramientas/casa_plano.py docs/colonia-real     (solo biblioteca estándar; escribe dos .svg)
Metros. Piso en y = 0. `s` va a lo largo de la casa, desde la escotilla."""
import sys
from math import acos, sqrt, pi

R, EJE = 2.60, .90                 # radio de la tela y altura de su eje sobre el piso
TAPA, RECTO, FONDO = .80, 6.50, 1.20   # tapa con la escotilla, tramo recto, cúpula del fondo
PASILLO, PANEL = 1.00, .05         # ancho libre del pasillo y grueso de los paneles
CUARTO, TECHO, CARGA = 2.10, 2.10, .25 # largo libre del cuarto, alto libre, fondo de los bolsos contra la pared
CAMA = (2.00, .80, .45)            # largo, ancho, alto
AIRE, MURO = .20, .60              # hueco para revisar la tela, pared impresa
PIDE = 5.4                         # m³ libres por cuarto, NASA [N1]
LARGO = TAPA + RECTO + FONDO

def medio(y, r=R, eje=EJE): return sqrt(max(0, r * r - (y - eje) ** 2))
def lado(pasillo, techo, carga, r=R, eje=EJE, n=2000):
    """m² de un lado del corte: del panel del pasillo a los bolsos."""
    return sum(max(0, medio((i + .5) * techo / n, r, eje) - pasillo / 2 - PANEL - carga) for i in range(n)) * techo / n

cama_abajo = CAMA[0] * CAMA[1] * CAMA[2]
cuarto = lado(PASILLO, TECHO, CARGA) * CUARTO - cama_abajo
piso = (medio(0) - PASILLO / 2 - PANEL - CARGA) * CUARTO
bolsos = CARGA * TECHO * CUARTO
# La casa de hoy (jezero/tela.ts y casa/medidas.ts de #506): radio 1,72, eje 1,78, cubierta a 1,20, recto 4,20. Se le da ventaja: pasillo de 0,80 y nada guardado en la pared.
r0, e0, recto0 = 1.72, .58, 4.20
alto0 = 2.0
area0 = lado(.80, alto0, 0, r0, e0); largo0 = (PIDE + cama_abajo) / area0; caben0 = 2 * int((recto0 + PANEL) / (largo0 + PANEL))

def cuenta():
    f = lambda v, d=2: f"{v:.{d}f}".replace(".", ",")
    print(f"cuarto nuevo: {f(cuarto)} m3 libres (pide {f(PIDE,1)}), piso {f(piso)} m2, ancho en el piso {f(medio(0)-PASILLO/2-PANEL-CARGA)} m, paso junto a la cama {f(medio(0)-PASILLO/2-PANEL-CARGA-CAMA[1])} m; bolsos {f(bolsos)} m3 por cuarto")
    print(f"casa nueva: {f(2*R)} m de diametro por {f(LARGO)} m; ancho del piso {f(2*medio(0))}; alto en el pasillo {f(R+EJE)}")
    print(f"casa de hoy: cada cuarto necesita {f(largo0)} m de largo; caben {caben0} de 5 en {f(recto0)} m")
    print(f"muro impreso de {f(MURO)} m a 1,5 g/cm3 (densidad sin confirmar): {f(MURO*100*1.5,0)} g/cm2")

T, G, TIERRA, BORDE, AZUL, NAR, GRIS, VERDE = "#1f2a44", "#566072", "#ecd2bc", "#a9714b", "#2d7fb8", "#c85a38", "#8b8f9e", "#d9e6da"
def txt(x, y, s, t=22, c=T, w=400, a="start"): return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{t}" fill="{c}" font-weight="{w}" text-anchor="{a}">{s}</text>'
def rect(x, y, w, h, f="#fff", b=T, g=3, r=6, mas=""): return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r}" fill="{f}" stroke="{b}" stroke-width="{g}" {mas}/>'
def linea(p, c=T, g=3, mas=""): return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="none" stroke="{c}" stroke-width="{g}" stroke-linejoin="round" {mas}/>'
def num(x, y, n, c=T): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="19" fill="{c}"/>' + txt(x, y + 7.5, n, 21, "#fff", 700, "middle")
def cota(x1, y1, x2, y2, s, t=21, fondo="#f5f1e6"):
    v = abs(x2 - x1) < 1; e = 9; m = ((x1 + x2) / 2, (y1 + y2) / 2); an = len(s) * t * .56 + 12
    o = linea([(x1, y1), (x2, y2)], G, 2) + (linea([(x1 - e, y1), (x1 + e, y1)], G, 2) + linea([(x2 - e, y2), (x2 + e, y2)], G, 2) if v else linea([(x1, y1 - e), (x1, y1 + e)], G, 2) + linea([(x2, y2 - e), (x2, y2 + e)], G, 2))
    return o + (f'<g transform="rotate(-90 {m[0]:.1f} {m[1]:.1f})">' if v else "<g>") + f'<rect x="{m[0]-an/2:.1f}" y="{m[1]-t*.7:.1f}" width="{an:.1f}" height="{t*1.4:.1f}" fill="{fondo}"/>' + txt(m[0], m[1] + t * .36, s, t, T, 600, "middle") + "</g>"
def hoja(w, h, titulo, sub, cuerpo): return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="Segoe UI, Arial, sans-serif">
<defs><pattern id="t" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="{TIERRA}"/><circle cx="6" cy="6" r="2.6" fill="#bf7c5b"/><circle cx="19" cy="18" r="2" fill="#cf9676"/></pattern>
<marker id="f" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>
<rect width="{w}" height="{h}" fill="#f5f1e6"/>{txt(76, 80, titulo, 44, T, 700)}{txt(76, 124, sub, 24, G)}{cuerpo}</svg>'''
def leyenda(x, y, titulo, filas, salto=82):
    o = txt(x, y, titulo, 29, T, 700)
    for i, (n, c, a, *b) in enumerate(filas):
        yy = y + 62 + i * salto; o += num(x + 19, yy - 7, n, c) + txt(x + 54, yy, a, 23, T, 700) + "".join(txt(x + 54, yy + 28 + 25 * j, q, 20, G) for j, q in enumerate(b))
    return o

def planta():
    K = 142; x0, cy = 1560 - MURO * K - AIRE * K, 720      # escotilla a la derecha, como en el plano de la colonia
    X = lambda s: x0 - s * K; Y = lambda z: cy + z * K; o = ""
    def tubo(mas, relleno, b, g):
        r = medio(EJE) + mas; a, c, d = TAPA, TAPA + RECTO, LARGO + mas; k = K
        return f'<path d="M{X(-mas):.1f} {cy-1.1*k} L{X(-mas):.1f} {cy+1.1*k} Q{X(-mas):.1f} {cy+r*k:.1f} {X(a):.1f} {cy+r*k:.1f} L{X(c):.1f} {cy+r*k:.1f} C{X(c+(FONDO+mas)*.75):.1f} {cy+r*k:.1f} {X(d):.1f} {cy+r*k*.55:.1f} {X(d):.1f} {cy} C{X(d):.1f} {cy-r*k*.55:.1f} {X(c+(FONDO+mas)*.75):.1f} {cy-r*k:.1f} {X(c):.1f} {cy-r*k:.1f} L{X(a):.1f} {cy-r*k:.1f} Q{X(-mas):.1f} {cy-r*k:.1f} {X(-mas):.1f} {cy-1.1*k} Z" fill="{relleno}" stroke="{b}" stroke-width="{g}"/>'
    o += tubo(AIRE + MURO, "url(#t)", BORDE, 3) + tubo(AIRE, "#f5f1e6", BORDE, 2) + tubo(0, VERDE, T, 7)
    o += rect(X(0) + 4, cy - 1.1 * K, 1.58 * K, 2.2 * K, "#fffaf0", T, 3, 0) + txt(X(-.76), cy + .55 * K, "a la sala", 21, G, 400, "middle") + txt(X(-.76), cy + .72 * K, "común", 21, G, 400, "middle")
    # piso del pasillo
    o += rect(X(TAPA + RECTO), Y(-PASILLO / 2 - PANEL), RECTO * K, (PASILLO + 2 * PANEL) * K, "#fffef8", "none", 0, 0)
    pared = medio(0)
    for i in range(3):
        a = TAPA + PANEL + i * (CUARTO + PANEL)
        for l in (-1, 1):
            nook = i == 0 and l == 1; ella = i == 2 and l == -1
            y1, y2 = sorted((l * (PASILLO / 2 + PANEL), l * pared)); o += rect(X(a + CUARTO), Y(y1), CUARTO * K, (y2 - y1) * K, "#fdf3e0" if ella else ("#eef4ee" if nook else "#fffef8"), "none", 0, 0)
            ye1, ye2 = sorted((l * (R - .04 - CARGA), l * (R - .04))); o += rect(X(a + CUARTO) + 2, Y(ye1), CUARTO * K - 4, (ye2 - ye1) * K, "#e4d3a6", "#9a8550", 2, 5) + "".join(linea([(X(a + CUARTO * j / 5), Y(ye1)), (X(a + CUARTO * j / 5), Y(ye2))], "#9a8550", 2) for j in range(1, 5))
            if nook:
                yb1, yb2 = sorted((l * (pared - CARGA - .45), l * (pared - CARGA))); o += rect(X(a + CUARTO) + 6, Y(yb1), CUARTO * K - 12, (yb2 - yb1) * K, "#e2a26f", T, 3, 10) + f'<circle cx="{X(a+1.05):.1f}" cy="{Y(l*1.05):.1f}" r="{.28*K}" fill="#fff" stroke="{T}" stroke-width="3"/>'
            else:
                yb1, yb2 = sorted((l * (pared - CARGA - CAMA[1]), l * (pared - CARGA))); xb = X(a + CUARTO) + .05 * K
                o += rect(xb, Y(yb1), CAMA[0] * K, CAMA[1] * K, "#fff", T, 3, 10) + rect(xb + 10, Y(yb1) + 14, .32 * K, CAMA[1] * K - 28, "#eef2f7", G, 2, 9) + rect(xb + .62 * K, Y(yb1) + 4, 1.34 * K, CAMA[1] * K - 8, "#dc8a5c" if ella else "#b9cfe0", "none", 0, 9)
                yd1 = Y(l * (PASILLO / 2 + PANEL)) if l > 0 else Y(l * (PASILLO / 2 + PANEL)) - .42 * K
                o += rect(X(a + CUARTO) + 8, yd1, .85 * K, .42 * K, "#efe2c4", T, 2.5, 4)
            # paneles, con el hueco de la puerta cerca de la escotilla
            yp = Y(l * (PASILLO / 2 + PANEL / 2))
            if not nook: o += linea([(X(a - PANEL), yp), (X(a + .22), yp)], T, 7) + linea([(X(a + .92), yp), (X(a + CUARTO + PANEL), yp)], T, 7) + linea([(X(a + .92), yp - l * 9), (X(a + 1.70), yp - l * 9)], AZUL, 5)
            for q in (a - PANEL / 2, a + CUARTO + PANEL / 2): o += linea([(X(q), Y(l * PASILLO / 2)), (X(q), Y(l * R))], T, 7)
    # aire: sale del muro de la escotilla y termina en la última rejilla
    fin = TAPA + PANEL + 2 * (CUARTO + PANEL) + 1.95
    o += linea([(X(-.45), Y(.40)), (X(.12), Y(.40)), (X(.85), Y(.30)), (X(fin), Y(.30))], AZUL, 6, 'stroke-dasharray="16 9"') + linea([(X(.34), Y(1.05)), (X(.62), Y(1.05)), (X(.85), Y(-.30)), (X(fin - .16), Y(-.30))], NAR, 4, 'stroke-dasharray="5 8"') + linea([(X(fin - .85), Y(0)), (X(-.45), Y(0))], GRIS, 6, 'stroke-dasharray="12 8" marker-end="url(#f)"')
    for i in range(3):
        q = TAPA + PANEL + i * (CUARTO + PANEL) + 1.95
        for l in (-1, 1): o += linea([(X(q), Y(.30)), (X(q), Y(l * .82))], AZUL, 4, 'stroke-dasharray="10 7" marker-end="url(#f)"') + linea([(X(q - .16), Y(-.30)), (X(q - .16), Y(l * .60))], NAR, 3, 'stroke-dasharray="4 6"') + rect(X(q - .16) - 7, Y(l * .60) - 7, 14, 14, "#fff", NAR, 3, 3) + linea([(X(q - .85), Y(l * .72)), (X(q - .85), Y(0))], GRIS, 4, 'stroke-dasharray="8 6"') + rect(X(q - .85) - 15, Y(l * .72) - 8, 30, 16, "#e6e7ec", GRIS, 3, 3)
    # escotilla abierta hacia el pasillo de afuera, tablero, ventana del fondo y su banco
    o += rect(X(0) - 10, Y(-.72), 20, 1.44 * K, NAR, T, 3, 4) + rect(X(0) + 12, Y(-.72) - 17, 1.44 * K, 15, NAR, T, 3, 4) + rect(X(.34), Y(.92), .24 * K, .55 * K, "#efe2c4", T, 3, 4)
    o += rect(X(LARGO + AIRE + MURO) - 2, Y(-.45), (AIRE + MURO) * K + 8, .90 * K, "#cfe3f1", T, 3, 4) + rect(X(LARGO) + 10, Y(-.95), .42 * K, 1.90 * K, "#e2a26f", T, 3, 14)
    # personas, desde arriba
    gente = lambda s, z, a, c, p: f'<ellipse cx="{X(s):.1f}" cy="{Y(z):.1f}" rx="{a*K*.32:.1f}" ry="{a*K:.1f}" fill="{c}" stroke="{T}" stroke-width="3"/><circle cx="{X(s):.1f}" cy="{Y(z):.1f}" r="{.095*K:.1f}" fill="{p}" stroke="{T}" stroke-width="3"/>'
    o += gente(5.62, -1.02, .16, NAR, "#7a4a2a") + gente(4.05, 0, .23, "#2c4a93", "#3a2a20")
    izq = X(LARGO + AIRE + MURO); arr = Y(-(R + AIRE + MURO)); ab = Y(R + AIRE + MURO)
    o += cota(X(LARGO), arr - 34, X(0), arr - 34, f"{LARGO:.2f} m por dentro".replace(".", ",")) + cota(izq, ab + 40, X(-AIRE - MURO), ab + 40, f"{LARGO+2*(AIRE+MURO):.2f} m con la pared".replace(".", ","))
    o += cota(izq - 40, Y(-R), izq - 40, Y(R), "5,20 m por dentro")
    a = TAPA + PANEL
    b = a + CUARTO + PANEL
    o += cota(X(b + .55), Y(PASILLO / 2 + PANEL), X(b + .55), Y(pared - CARGA), f"{pared-CARGA-PASILLO/2-PANEL:.2f}".replace(".", ","), 19, "#fff") + cota(X(b + .12) , Y(-PASILLO / 2), X(b + .12), Y(PASILLO / 2), "1,00", 19, "#fffef8") + cota(X(b + 2 * CUARTO + PANEL), Y(1.17), X(b + CUARTO + PANEL), Y(1.17), "2,10", 19, "#fffef8") + cota(X(b + CUARTO + PANEL + .92), Y(.70), X(b + CUARTO + PANEL + .22), Y(.70), "0,70", 17, "#fffef8") + cota(X(b + .5), Y(-pared + CARGA + CAMA[1]), X(b + .5), Y(-PASILLO / 2 - PANEL), "0,84", 17, "#fffef8")
    for n, s, z in ((1, .30, 0), (2, 6.35, -1.55), (3, 4.2, 1.72), (4, 1.9, 1.05), (5, 7.85, 0), (6, 3.3, -(R - .17)), (9, .30, 1.78), (10, LARGO + AIRE + MURO / 2, 1.0)): o += num(X(s), Y(z), n)
    o += num(X(6.3), Y(.30), 7, AZUL) + num(X(4.75), Y(-.30), 8, NAR) + num(X(1.40), Y(0), 11, GRIS)
    o += txt(X(5.62), Y(-1.02) + 46, "ella", 19, T, 600, "middle") + rect(X(4.05) + 20, Y(0) - 14, 66, 28, "#fffef8", "none", 0, 0) + txt(X(4.05) + 24, Y(0) + 7, "adulto", 19, T, 600)
    o += linea([(90, 1360), (90 + K, 1360)], T, 5) + linea([(90, 1346), (90, 1374)], T, 5) + linea([(90 + K, 1346), (90 + K, 1374)], T, 5) + txt(90 + K / 2, 1334, "1 m", 23, T, 700, "middle")
    v = f"{cuarto:.1f}".replace(".", ",")
    o += leyenda(1790, 190, "Qué es cada cosa", [
        (1, T, "Escotilla de 1,44 m", "La misma de la entrada. Con ventana,", "se abre hacia el pasillo de afuera"), (2, T, "El cuarto de ella", "Al fondo, lo más lejos de la sala"),
        (3, T, "Cuatro cuartos más", f"{v} m³ libres cada uno; NASA pide 5,4", "Cama de 2,00 × 0,80 y mesa que se pliega"), (4, T, "Rincón para dos o tres", "Leer, coser, hablar bajito"),
        (5, T, "Ventana con tapa y banco", "Se ve Jezero; se tapa en la tormenta"), (6, T, "Bolsos contra la pared", "Ropa, comida y agua: 25 cm de fondo"),
        (7, AZUL, "Aire limpio, por arriba", "Llega de la sala común sobre la escotilla,", "a 2,25 m, y sale por seis rejillas"), (8, NAR, "Electricidad, bajo el piso", "Del tablero a cada cuarto"),
        (9, T, "Tablero", "Aire y luz de la casa"), (10, T, "Pared de tierra impresa", "60 cm, y 20 cm de hueco para revisar"),
        (11, GRIS, "Aire usado, bajo el piso", "De una rejilla por cuarto a la sala común")], 100)
    o += linea([(1794, 1364), (1850, 1364)], AZUL, 5) + txt(1866, 1371, "puerta de tela acolchada: corre y tapa 4 cm de más por lado", 20, G)
    return hoja(2430, 1440, "La casa nueva, vista desde arriba", "A escala, en metros. Cinco cuartos con puerta, en tela inflada dentro de una pared impresa. Propuesta, sin aprobar.", o)

def corte():
    K = 205; cx, fy = 830, 1150; X = lambda x: cx + x * K; Y = lambda y: fy - y * K; o = ""; ey = Y(EJE); cir = lambda r, f, b, g, mas="": f'<circle cx="{cx}" cy="{ey:.1f}" r="{r*K:.1f}" fill="{f}" stroke="{b}" stroke-width="{g}" {mas}/>'
    o += rect(60, Y(-.35), 1540, 1760 - Y(-.35), "url(#t)", "none", 0, 0) + cir(R + AIRE + MURO, "url(#t)", BORDE, 3)
    # capas de la impresión
    o += "".join(cir(R + AIRE + d, "none", "#c08a66", 1.5) for d in (.12, .24, .36, .48)) + cir(R + AIRE, "#f5f1e6", BORDE, 3) + cir(R, "#fffef8", T, 12) + cir(R - .05, "none", "#c39a3f", 2.5)
    piso_ = medio(0); o += linea([(X(-piso_), Y(0)), (X(piso_), Y(0))], T, 9)
    for l in (-1, 1):
        pts = [(X(l * medio(y / 10)), Y(y / 10)) for y in range(0, 22)] + [(X(l * (medio(y / 10) - CARGA)), Y(y / 10)) for y in range(21, -1, -1)]
        o += f'<polygon points="{" ".join(f"{a:.1f},{b:.1f}" for a, b in pts)}" fill="#e4d3a6" stroke="#9a8550" stroke-width="3"/>' + "".join(linea([(X(l * medio(y)), Y(y)), (X(l * (medio(y) - CARGA)), Y(y))], "#9a8550", 3) for y in (.42, .84, 1.26, 1.68))
        xp = l * (PASILLO / 2 + PANEL / 2); o += linea([(X(xp), Y(0)), (X(xp), Y(TECHO))], T, 11) + linea([(X(l * PASILLO / 2), Y(TECHO)), (X(l * (medio(TECHO) - .06)), Y(TECHO))], T, 7)
        # cama de punta, con cajones debajo
        b = medio(0) - CARGA; x1, x2 = sorted((l * (b - CAMA[1]), l * b)); o += rect(X(x1), Y(CAMA[2] - .12), CAMA[1] * K, (CAMA[2] - .12) * K, "#efe2c4", T, 3, 4) + linea([(X(x1 + .4), Y(.30)), (X(x1 + .4), Y(.03))], T, 2.5) + rect(X(x1), Y(CAMA[2]), CAMA[1] * K, .13 * K, "#dc8a5c" if l > 0 else "#b9cfe0", T, 3, 8)
        # lámpara, rejilla de aire que entra y rejilla de vuelta
        o += rect(X(l * 1.35) - 40, Y(TECHO) + 5, 80, 12, "#ffe9a8", T, 2.5, 4) + linea([(X(-.30), Y(2.25)), (X(l * .82), Y(2.25)), (X(l * .82), Y(TECHO - .16))], AZUL, 7, 'marker-end="url(#f)"')
        o += linea([(X(l * .74), Y(0)), (X(l * .74), Y(-.22)), (X(l * .20), Y(-.22))], GRIS, 6, 'stroke-dasharray="12 8" marker-end="url(#f)"') + rect(X(l * .74) - 22, Y(0) - 7, 44, 14, "#e6e7ec", GRIS, 3, 3) + linea([(X(l * .10), Y(-.60)), (X(l * .59), Y(-.60)), (X(l * .59), Y(.40))], NAR, 4) + rect(X(l * .61) - 11, Y(.52), 22, 28, "#fff", NAR, 3, 4)
        o += rect(X(l * 1.36) - .46 * K, Y(-.12), .92 * K, .42 * K, "#e4d3a6", "#9a8550", 3, 6) + linea([(X(l * .95), Y(0)), (X(l * 1.35), Y(0))], "#e4d3a6", 5)
    o += cir(R, "none", T, 12) + linea([(X(-.5), Y(2.07)), (X(.5), Y(2.07))], T, 6) + rect(X(-.05), Y(2.05), .45 * K, 10, "#ffe9a8", T, 2.5, 4)
    o += f'<circle cx="{X(-.30):.1f}" cy="{Y(2.25):.1f}" r="{.16*K:.1f}" fill="#dcebf6" stroke="{AZUL}" stroke-width="6"/>' + rect(X(-.18), Y(-.08), .36 * K, .28 * K, "#e6e7ec", GRIS, 5, 6) + rect(X(-.10), Y(-.55), .20 * K, .10 * K, "#fbe2d6", NAR, 4, 4)
    def persona(x, alto, cuerpo, pelo, brazo):
        c = alto * (.27 if alto < 1.5 else .20) / 2; y = lambda q: Y(q * alto); a = .13 * K * alto / 1.3; hombro = alto - 2 * c
        return (rect(X(x) - a * .95, Y(alto * .47), a * .85, alto * .47 * K, "#2c4a93", T, 3, 8) + rect(X(x) + a * .1, Y(alto * .47), a * .85, alto * .47 * K, "#2c4a93", T, 3, 8) + rect(X(x) - a * 1.1, Y(hombro), a * 2.2, (hombro - alto * .45) * K, cuerpo, T, 3, 16)
            + linea([(X(x) + brazo * a, Y(hombro - .10)), (X(x) + brazo * a * 1.55, Y(alto * .50))], T, 24 * alto / 1.5, 'stroke-linecap="round"') + linea([(X(x) + brazo * a, Y(hombro - .10)), (X(x) + brazo * a * 1.55, Y(alto * .50))], cuerpo, 18 * alto / 1.5, 'stroke-linecap="round"') + f'<circle cx="{X(x):.1f}" cy="{Y(alto-c):.1f}" r="{c*K:.1f}" fill="{pelo}" stroke="{T}" stroke-width="3"/>')
    o += persona(1.10, 1.30, NAR, "#7a4a2a", -1) + persona(-.08, 1.70, "#7f97b5", "#3a2a20", -1)
    o += f'<circle cx="{cx}" cy="{Y(e0):.1f}" r="{r0*K:.1f}" fill="none" stroke="{NAR}" stroke-width="5" stroke-dasharray="6 13" stroke-linecap="round"/>'
    o += cota(X(-R), 212, X(R), 212, "5,20 m por dentro") + linea([(X(-R), 222), (X(-R), ey)], G, 1.5, 'stroke-dasharray="3 7"') + linea([(X(R), 222), (X(R), ey)], G, 1.5, 'stroke-dasharray="3 7"') + cota(X(.38), Y(0) - 6, X(.38), Y(R + EJE) + 10, "3,50", 21, "#fffef8") + cota(X(-1.10), Y(0) - 6, X(-1.10), Y(TECHO) + 8, "2,10", 21, "#fffef8")
    o += cota(X(-PASILLO / 2) + 6, Y(1.92), X(PASILLO / 2) - 6, Y(1.92), "1,00", 21, "#fffef8") + cota(X(-medio(1.62) + CARGA), Y(1.62), X(-.55), Y(1.62), f"{medio(1.62)-CARGA-.55:.2f}".replace(".", ","), 21, "#fffef8") + cota(X(R + AIRE), ey, X(R + AIRE + MURO), ey, "0,60", 21, TIERRA)
    for n, x, y, c in ((1, -(R + AIRE + MURO / 2), EJE, T), (2, -R * .866, EJE + R * .5, T), (3, medio(.63) - .155, .63, T), (4, -1.72, .30, T), (5, -.30, 2.25, AZUL), (6, 0, -.22, GRIS), (7, -.36, -.60, NAR), (8, -1.36, -.33, T), (9, 1.35, 2.27, T)): o += num(X(x), Y(y), n, c)
    o += txt(X(1.10), Y(1.30) - 14, "ella, 1,30 m", 21, T, 700, "middle") + txt(X(-.10), Y(1.70) - 12, "adulto, 1,70", 20, T, 700, "middle")
    o += linea([(100, 1710), (100 + K, 1710)], T, 5) + linea([(100, 1696), (100, 1724)], T, 5) + linea([(100 + K, 1696), (100 + K, 1724)], T, 5) + txt(100 + K / 2, 1684, "1 m", 23, T, 700, "middle")
    o += leyenda(1745, 200, "Cómo funciona", [
        (1, T, "Pared de tierra impresa", "Por capas, 60 cm; la tela no la toca", "Cuánto protege está sin confirmar"), (2, T, "Tela inflada, clara", "El aire de adentro la tensa: por eso es redonda"),
        (3, T, "Bolsos contra la pared", "Ropa, comida y agua: 25 cm de fondo"), (4, T, "Cama horizontal", "En Marte hay peso. Cajones debajo"),
        (5, AZUL, "Aire limpio", "A 2,25 m; baja a cada cuarto por su rejilla"), (6, GRIS, "Aire usado", "Baja por una rejilla en el piso y vuelve","al soporte vital por la sala común"),
        (7, NAR, "Electricidad", "Bajo el piso, hasta un enchufe por cuarto"), (8, T, "Bodega", "Con una tapa en el piso de cada cuarto"),
        (9, T, "Luz: 350 lux; para dormir, 0,02", "Techo y puerta opacos: no entra la del pasillo")], 110)
    y = 1290; o += linea([(1748, y), (1800, y)], NAR, 5, 'stroke-dasharray="6 13" stroke-linecap="round"') + txt(1816, y + 7, "La casa de hoy, a la misma escala", 23, T, 700)
    o += txt(1816, y + 37, f"3,44 m de diámetro. Con 5,4 m³ por cuarto", 20, G) + txt(1816, y + 63, f"caben {caben0} de los 5, sin guardar nada en la pared", 20, G)
    return hoja(2440, 1760, "La casa nueva, cortada al medio", "A escala, en metros. Dos cuartos y el pasillo, mirando al oeste, hacia la ventana del fondo. Propuesta, sin aprobar.", o)

if __name__ == "__main__":
    cuenta(); d = sys.argv[1] if len(sys.argv) > 1 else "."
    for n, f in (("casa-planta", planta), ("casa-corte", corte)): open(f"{d}/{n}.svg", "w", encoding="utf8", newline="\n").write(f())
