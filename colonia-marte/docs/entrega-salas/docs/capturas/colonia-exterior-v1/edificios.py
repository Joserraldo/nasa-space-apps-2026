"""The colony from outside, at the scale of docs/COLONIA-REAL.md. Metal that comes finished from the Earth, and cloth that is filled here. Every part stands on its own legs, with its
floor .945 over the ground as in the first house, so that one walks from one to another on the level. Up is Z, metres; -Y is the way out (+z in the game).
blender -b -P edificios.py -- <out> metal|tela [quick]"""
import sys; from pathlib import Path
exec((Path(__file__).resolve().parent/'taller.py').read_text(encoding='utf8')); SAL, QUE = sys.argv[sys.argv.index('--')+1:][:2]; RAPIDO = 'quick' in sys.argv; nuevo(); AIRE, BAJO, HUECO = .16, 1.5, .30
blanco = mat('Shell', '#e2dcd3', '#cfc7bd', '#9b9691', escala=1.6, relieve=.06); acero = mat('Metal', '#98969a', '#7e7c84', '#dcd8d0', escala=8); negro = mat('Seal', '#26242b', '#33313a', '#56535a', escala=10); naranja = mat('Handrail', '#c9702f', '#b05f26', '#e6c3a2', escala=8)
vidrio = mat('Glass', '#1b2740', '#24334f', '#3a465c', polvo=.45, escala=3); gris = mat('Tread', '#7d7b80', '#6a686e', '#b5b1ac', polvo=.6, escala=9); amarillo = mat('Hose', '#d0a03c', '#b5882e', '#ead08f', escala=9); lampara = mat('Lamp', '#ffe2b0', brilla=True); azul = mat('Blue', '#55708f', '#486180', '#9fb0c0', escala=5); rojo = mat('Wheel', '#b8432c', '#a53a26', '#e0b0a0', escala=8)
tela = mat('Cloth', '#e6dfd0', '#d6cdbb', '#f3eee2', trama=150., polvo=.75, escala=2.0, relieve=.22); correa = mat('Strap', '#b9a88c', '#a59478', '#d8ccb6', trama=260., polvo=.6, escala=9, relieve=.25); faldon = mat('Skirt', '#a59a90', '#8f857d', '#c2b8ac', trama=120., polvo=1., escala=3, relieve=.3); saco = mat('Sack', '#c08a62', '#a97450', '#d6ab86', trama=210., polvo=.9, escala=2.6, relieve=.5); rosa = mat('Grow', '#ffb7dc', brilla=True)
q = Random(4); PISO, EJE, RT = .945, 2.0, 1.10                                      # floor, height of the middle of the ways through, their radius
O = [V((0, 0, 0))]                                                                 # where the part being made stands: apart from the others, so that they do not shade each other
def P(x, y, z): return O[0]+V((x, y, z))
def rueda(c, eje, r, m, radios=4, g=.014):
    c, e = V(c), V(eje).normalized(); a = e.orthogonal().normalized(); b = e.cross(a); torno([(r*.24, 0), (r*.24, .05), (r*.12, .06)], acero, 20, c, e); tubo([c+e*.075+(a*cos(t)+b*sin(t))*r for t in [2*pi*i/36 for i in range(36)]], g, m, 10, True); [barra(c+e*.045, c+e*.072+(a*cos(t)+b*sin(t))*r*.98, g*.7, acero, 8) for t in [2*pi*i/radios+.4 for i in range(radios)]]
def puerto(c, eje, r=RT, tapa=True, vent=True, fondo=.30):
    """A way through: ring with its bolts and, when nothing is joined to it, a round lid with wheel and port."""
    c, e = V(c), V(eje).normalized(); torno([(r+.02, -fondo), (r+.02, .02), (r+.15, .02), (r+.16, .035), (r+.16, .10), (r+.15, .115), (r-.02, .115), (r-.02, .02)], blanco, 72, c, e, True); a = e.orthogonal().normalized(); b = e.cross(a)
    [perno(c+e*.115+(a*cos(t)+b*sin(t))*(r+.075), e, .013, acero) for t in [2*pi*i/32 for i in range(32)]]
    if not tapa: return
    torno([(r-.02, .03), (r-.05, .06), (r-.10, .075), (r*.62, .10), (r*.60, .12), (r*.2, .14), (0, .14)], blanco, 72, c, e, True); torno([(r-.055, .065), (r-.075, .085), (r-.095, .078)], negro, 72, c, e, True); rueda(c+e*.13, e, .19, rojo)
    [barra(c+e*.11+(a*cos(t)+b*sin(t))*.26, c+e*.085+(a*cos(t)+b*sin(t))*(r-.08), .016, acero, 8) for t in [2*pi*i/6 for i in range(6)]]
    if vent: u = c+V((0, 0, .52))+e*.10; torno([(.17, 0), (.17, .03), (.13, .04), (.125, .015)], acero, 40, u, e, True); torno([(.128, .018), (0, .022)], vidrio, 36, u, e, True)
def pata(x, y, z, fuera=(0, 0)):
    a, b = P(x, y, z), P(x+fuera[0], y+fuera[1], .10); barra(a, b, .065, blanco, 24, .052); torno([(.085, 0), (.085, .06)], acero, 24, a.lerp(b, .55), b-a); torno([(.24, 0), (.24, .028), (.12, .06), (.065, .10)], acero, 36, V((b.x, b.y, 0))); torno([(.074, .16), (.086, .165), (.086, .30), (.074, .305)], amarillo, 28, V((b.x, b.y, 0)))
def ojo_buey(c, eje, r, luz=lampara):
    c, e = V(c), V(eje).normalized(); torno([(r+.10, -.12), (r+.10, .03), (r+.085, .05), (r+.02, .05), (r, .035), (r-.005, -.02)], blanco, 48, c, e, True); torno([(r+.01, .038), (r-.015, .042), (r-.02, .0)], negro, 48, c, e, True); torno([(r-.012, .004), (0, .008)], luz, 40, c, e, True); a = e.orthogonal().normalized(); b = e.cross(a); [perno(c+e*.05+(a*cos(t)+b*sin(t))*(r+.055), e, .009, acero) for t in [2*pi*i/14 for i in range(14)]]
def pasamano(ps, m=naranja, r=.018): tubo(curva(ps, 8), r, m, 10)
def manto(f, nu, nv, m, cierra=True, suelta=True):
    v = [f(i/nu, j/nv) for j in range(nv+1) for i in range(nu if cierra else nu+1)]; n = nu if cierra else nu+1; o = malla('Manto', v, [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(nv) for i in range(nu)], m); return o
def falda(contorno, z0, m=faldon):
    """The cloth that shuts out the wind below: it hangs from the belly, and its foot lies on the ground."""
    n = len(contorno); c = sum(contorno, V((0, 0, 0)))/n
    def f(u, v):
        p = contorno[int(round(u*n)) % n]; d = (p-c); d.z = 0; d.normalize(); s = v*(z0+.0); k = noise.noise(V((p.x*2.2, p.y*2.2, v*1.5)))*.05*v+.05*sin(u*n*.9)*v*(1-v*.4); return V((p.x, p.y, 0))+d*(.02+.22*v**2.5+k)+V((0, 0, max(.004, z0*(1-v)-.0)))
    manto(f, n, 9, m)
def escalera(y0, alto, peldanos=6, ancho=.72):
    """Porch and low steps for the leg of a child, as in the house."""
    caja(P(0, y0-.62, alto-.03), (ancho*2+.06, 1.24, .05), acero, .01); [caja(P(-ancho+.02+i*.05, y0-.62, alto+.004), (.008, 1.20, .030), gris, .001, None, 1) for i in range(int(ancho*2/.05))]
    for k in range(peldanos): z = alto-(k+1)*alto/(peldanos+1); caja(P(0, y0-1.42-k*.235, z), (1.10, .24, .035), gris, .005)
    for s in (-1, 1):
        caja(P(s*.585, y0-2.04, alto*.47), (.035, hypot(1.52, alto*.94), .11), blanco, .006, Matrix.Rotation(atan2(alto*.94, 1.52), 3, 'X')); [barra(P(s*ancho, y0-y, alto), P(s*ancho, y0-y, alto+.86), .017, naranja, 12) for y in (.14, .68, 1.22)]
        pasamano([P(s*ancho, y0-.06, alto+.86), P(s*ancho, y0-.68, alto+.86), P(s*ancho, y0-1.24, alto+.86), P(s*.67, y0-1.55, alto+.74), P(s*.62, y0-2.56, alto*.36+.46), P(s*.60, y0-2.82, .02)]); [barra(P(s*.62, y0-y, alto-.05), P(s*.66, y0-y, .02), .030, blanco, 16) for y in (.28, 1.12)]
def farol(c, eje): c, e = V(c), V(eje).normalized(); torno([(.085, 0), (.085, .10), (.070, .115)], blanco, 32, c, e); torno([(.072, .112), (.0, .122)], lampara, 28, c, e, True)
def junta(perfil_r, z, a0=0, n=128, eje=(0, 0, 1), c=(0, 0, 0), m=gris): torno([(perfil_r+.001, -.008), (perfil_r+.008, -.005), (perfil_r+.008, .005), (perfil_r+.001, .008)], m, n, V(c)+V(eje)*z, eje, True)

if QUE == 'metal':
    # --- 6. the entrance: an upright cylinder, 4.4 across, half airlock and half workshop --------------------------------------------------------------------------------
    PARTE[0] = 'entrada'; O[0] = V((0, 0, 0)); R = 2.25; Z0, Z1 = PISO-.22, PISO+2.62
    pf = [(R-.30, Z0-.16), (R-.05, Z0-.10), (R, Z0), (R, Z0+.01), (R+.045, Z0+.02), (R+.045, Z0+.16), (R, Z0+.17), (R, Z1-.16), (R+.045, Z1-.15), (R+.045, Z1-.01), (R, Z1)]+[(R*cos(t*pi/2)**.62, Z1+.62*sin(t*pi/2)**1.1) for t in [k/16 for k in range(1, 15)]]+[(.62, Z1+.66), (.60, Z1+.72), (0, Z1+.72)]
    torno(pf, blanco, 144, P(0, 0, 0), None, True); [junta(R, z, c=P(0, 0, 0)) for z in (Z0+.95, Z0+1.85)]; torno([(R-.30, Z0-.16), (0, Z0-.18)], gris, 96, P(0, 0, 0), None, True)
    for k in range(16): a = 2*pi*k/16+.196; barra(P((R+.004)*cos(a), (R+.004)*sin(a), Z0+.17), P((R+.004)*cos(a), (R+.004)*sin(a), Z1-.16), .009, gris, 6)
    [perno(P((R+.045)*cos(a), (R+.045)*sin(a), z), (cos(a), sin(a), 0), .012, acero) for z in (Z0+.09, Z1-.08) for a in [2*pi*i/64 for i in range(64)]]
    # the way out, as it is inside: a round plug, its wheel and its port
    HC = PISO+.745; puerto(P(0, -R+.06, HC), (0, -1, 0), .74, True, True); escalera(-R-.10, PISO)
    for a, tapa in ((pi/2, 0), (0, 1), (pi, 0)): puerto(P((R-.02)*cos(a), (R-.02)*sin(a), EJE), (cos(a), sin(a), 0), RT, bool(tapa))
    # two suits hang outside, by the back: here, the plates that they come off
    for s in (-1, 1):
        a = -pi/2+s*.74; e = V((cos(a), sin(a), 0)); l = V((-sin(a), cos(a), 0)); c = P(0, 0, PISO+1.02)+e*(R+.02); M = Matrix((l, e, V((0, 0, 1)))).transposed(); caja(c, (.66, .12, 1.02), blanco, .05, M); caja(c+e*.07, (.50, .06, .84), acero, .03, M); caja(c+e*.105, (.40, .05, .72), azul, .05, M); [barra(c+l*x*.30+V((0, 0, -.40))+e*.07, c+l*x*.30+V((0, 0, .40))+e*.07, .013, naranja, 10) for x in (-1, 1)]; farol(c+V((0, 0, .74))+e*.02, e*1+V((0, 0, -.6)))
    caja(P(0, -R-.10, HC+1.02), (.60, .20, .09), blanco, .02); caja(P(0, -R-.10, HC+.970), (.50, .14, .012), lampara, .003)
    for k in range(8): a = 2*pi*k/8+.39; pata((R-.25)*cos(a), (R-.25)*sin(a), Z0, (.16*cos(a), .16*sin(a)))
    falda([P((R-.22)*cos(a), (R-.22)*sin(a), 0) for a in [2*pi*i/96 for i in range(96)]], Z0-.02)
    # on the roof: hatch, mast, lamp, vents
    rueda(P(0, 0, Z1+.72), (0, 0, 1), .22, rojo); [torno([(.11, 0), (.11, .16), (.17, .18), (.17, .24), (.05, .30)], blanco, 28, P(x, y, Z1+.44)) for x, y in ((1.05, .55), (-.95, .8))]; barra(P(-1.0, -.7, Z1+.35), P(-1.0, -.7, Z1+2.2), .018, acero, 10, .008); torno([(.05, 0), (.05, .06), (0, .09)], lampara, 16, P(-1.0, -.7, Z1+2.2)); [pasamano([P((R-.10)*cos(a), (R-.10)*sin(a), Z1+.30), P((R+.08)*cos(a), (R+.08)*sin(a), Z1+.42), P((R+.08)*cos(a+.35), (R+.08)*sin(a+.35), Z1+.42), P((R-.10)*cos(a+.35), (R-.10)*sin(a+.35), Z1+.30)]) for a in (-1.2, .9, 2.0, 3.6)]
    # --- 4 and 7. a lying cylinder, 4.4 by 6: life support, and workshop ------------------------------------------------------------------------------------------------
    PARTE[0] = 'modulo'; O[0] = V((12, 0, 0)); R, H, D = 2.15, 2.28, .72; L = 3-D; c0 = P(0, 0, H); Yy = V((0, 1, 0)); pol = lambda a, y, r=R: P(cos(a)*r, y, H+sin(a)*r)
    pf = [(RT+.02+(R-RT-.02)*cos(t*pi/2)**.7, -L-D*sin(t*pi/2)) for t in [k/14 for k in range(14, 0, -1)]]+[(R, -L), (R+.05, -L+.01), (R+.05, -L+.17), (R, -L+.18), (R, -.08), (R+.035, -.07), (R+.035, .07), (R, .08), (R, L-.18), (R+.05, L-.17), (R+.05, L-.01), (R, L)]+[(RT+.02+(R-RT-.02)*cos(t*pi/2)**.7, L+D*sin(t*pi/2)) for t in [k/14 for k in range(1, 15)]]
    pf = [(0, -3)]+pf+[(0, 3)]; torno(pf, blanco, 144, c0, Yy, True); [junta(R, y, c=c0, eje=Yy) for y in (-1.15, 1.15)]
    for k in range(14): a = 2*pi*k/14+.12; [barra(pol(a, y0, R+.003), pol(a, y1, R+.003), .009, gris, 6) for y0, y1 in ((-L+.18, -.08), (.08, L-.18))]
    [perno(pol(a, y, R+.05), (cos(a), 0, sin(a)), .012, acero) for y in (-L+.09, L-.09) for a in [2*pi*i/64 for i in range(64)]]
    for s in (-1, 1): puerto(P(0, s*3.02, EJE), (0, s, 0), RT-.02)
    for s in (-1, 1): puerto(P(s*(R+.02), 0, EJE), (s, 0, 0), RT-.04, True, fondo=.66)
    # heat is thrown away by white panels on its back; pipes and cables run along it and go somewhere
    for s in (-1, 1):
        for y in (-1.25, 1.25): a = pi/2+s*.62; e = V((cos(a), 0, sin(a))); M = Matrix((V((sin(a), 0, -cos(a))), V((0, 1, 0)), e)).transposed(); caja(P(0, y, H)+e*(R+.17), (1.15, 1.95, .035), blanco, .01, M); [caja(P(0, y-.88+i*.16, H)+e*(R+.192), (1.10, .012, .012), acero, .001, M, 1) for i in range(12)]; [barra(P(0, y+dy, H)+e*R+V((sin(a), 0, -cos(a)))*dx, P(0, y+dy, H)+e*(R+.16)+V((sin(a), 0, -cos(a)))*dx, .018, acero, 10) for dx in (-.45, .45) for dy in (-.8, .8)]
    for k, (m, r_) in enumerate(((amarillo, .035), (azul, .045), (acero, .028))):
        an = lambda y: -.42-k*.10-.46*(.5+.5*cos(pi*min(1, abs(y)/1.75))); pasamano([pol(an(L), -L-.25, R*.93)]+[pol(an(y), y, R+.075) for y in [-1.9+3.8*i/12 for i in range(13)]]+[pol(an(L), L+.25, R*.93)], m, r_); [caja(pol(an(y), y, R+.05), (.10, .05, .12), acero, .01, Matrix.Rotation(-an(y), 3, 'Y')) for y in (-1.7, -.5, .5, 1.7)]
    for y in (-1.45, 1.45): e = V((cos(.30), 0, sin(.30))); ojo_buey(P(0, y, H)+e*(R-.0), e, .20)
    for y in (-1.45, 1.45): e = V((-cos(.30), 0, sin(.30))); ojo_buey(P(0, y, H)+e*(R-.0), e, .20)
    pasamano([pol(1.95, -L+.2, R), pol(1.95, -L+.3, R+.10), pol(1.95, L-.3, R+.10), pol(1.95, L-.2, R)]); pasamano([pol(pi-1.95, -L+.2, R), pol(pi-1.95, -L+.3, R+.10), pol(pi-1.95, L-.3, R+.10), pol(pi-1.95, L-.2, R)])
    for y in (-1.75, 1.75):
        for s in (-1, 1): pata(s*1.45, y, .95, (s*.28, 0))
        manto(lambda u, v: P((R+.03)*sin((u-.5)*2.0), y+(v-.5)*.34, H-(R+.03)*cos((u-.5)*2.0)), 40, 1, acero, False)
    n = 40; borde = [P(1.35, -2.6+5.2*i/n, 0) for i in range(n)]+[P(1.35-2.7*i/20, 2.6, 0) for i in range(20)]+[P(-1.35, 2.6-5.2*i/n, 0) for i in range(n)]+[P(-1.35+2.7*i/20, -2.6, 0) for i in range(20)]; falda(borde, .62)
    # --- ways between them: hoops, cloth in folds between, a tray of floor and four feet ----------------------------------------------------------------------------------
    PARTE[0] = 'tunel'; O[0] = V((19, 0, 0)); LT = 2.15; NA = 5; r_ = lambda t: RT+.02+.085*abs(sin(pi*t*NA))**.55
    def f(u, v): a = 2*pi*u; r = r_(v)+.012*noise.noise(V((cos(a)*3, sin(a)*3, v*9)))+.008*sin(a*23+v*40)*abs(sin(pi*v*NA)); return P(cos(a)*r, (v-.5)*LT, EJE+sin(a)*r)
    manto(f, 96, NA*10, tela); [torno([(RT+.02, -.028), (RT+.055, -.022), (RT+.055, .022), (RT+.02, .028)], acero, 96, P(0, (k/NA-.5)*LT, EJE), (0, 1, 0), True) for k in range(NA+1)]; [cinta([P(cos(a)*(r_(v)+.012), (v-.5)*LT, EJE+sin(a)*(r_(v)+.012)) for v in [i/50 for i in range(51)]], [(cos(a), 0, sin(a))]*51, .05, .006, correa) for a in [2*pi*k/8+.39 for k in range(8)]]
    [pata(s*.62, y, EJE-RT*.84, (s*.12, 0)) for s in (-1, 1) for y in (-.62, .62)]; tubo(curva([P(-.95, -LT/2, .95), P(-1.02, -.5, .80), P(-1.02, .5, .80), P(-.95, LT/2, .95)], 8), .03, negro, 10); tubo(curva([P(-.90, -LT/2, .85), P(-.98, -.5, .68), P(-.98, .5, .68), P(-.90, LT/2, .85)], 8), .024, amarillo, 10)
    hornear(SAL, ['entrada', 'modulo', 'tunel'], {'entrada': (0, 0, 0), 'modulo': (12, 0, 0), 'tunel': (19, 0, 0)}, 1024 if RAPIDO else 4096, 4 if RAPIDO else 16)
else:
    # --- 1. the common room: a tent full of air, tied down by straps that go over it --------------------------------------------------------------------------------------
    PARTE[0] = 'sala'; O[0] = V((0, 0, 0)); R, NG = 3.25, 24; ZB, ZM, ZT = .62, 1.95, 4.15
    def per(t):                                                                     # from the ring below to the crown
        if t < .3: k = t/.3; return 2.95+(R-2.95)*sin(k*pi/2), ZB+(ZM-ZB)*k
        k = (t-.3)/.7; return .72+(R-.72)*max(0, cos(k*pi/2))**.72, ZM+(ZT-ZM)*sin(k*pi/2)**.95
    def f(u, v): a = 2*pi*u; r, z = per(v); s = abs(sin(a*NG/2)); chico = min(1, r/R*1.1); b = .125*s**.62*chico*min(1, v*7)*min(1, (1-v)*9); w = (.030*sin(v*46+noise.noise(V((u*30, v*4, 1)))*5)*(1-s)**2.2+.012*noise.noise(V((cos(a)*6, sin(a)*6, z*3)))+.007*noise.noise(V((cos(a)*17, sin(a)*17, z*9))))*chico; return P(cos(a)*(r+b+w), sin(a)*(r+b+w), z+(b*.5+w*.3)*max(0, v-.4))
    manto(f, NG*10, 56, tela)
    for k in range(NG):
        a = 2*pi*k/NG; ps = [per(i/60) for i in range(61)]; cinta([P(cos(a)*(r+.018), sin(a)*(r+.018), z+.004) for r, z in ps], [V((cos(a)*max(.05, 1-max(0, i/60-.35)*1.1), sin(a)*max(.05, 1-max(0, i/60-.35)*1.1), max(0, i/60-.3)*1.4)) for i in range(61)], .085, .012, correa); torno([(.05, 0), (.05, .10), (.03, .12)], acero, 14, P(cos(a)*3.0, sin(a)*3.0, ZB-.05))
    for t in (.30, .58, .80): r, z = per(t); cinta([P(cos(a)*(r+.125*abs(sin(a*NG/2))**.62*min(1, r/R*1.1)+.012), sin(a)*(r+.125*abs(sin(a*NG/2))**.62*min(1, r/R*1.1)+.012), z+.02) for a in [2*pi*i/(NG*10) for i in range(NG*10)]], [(cos(a), sin(a), .2+t*.9) for a in [2*pi*i/(NG*10) for i in range(NG*10)]], .06, .008, correa, True)
    torno([(2.70, ZB-.20), (3.02, ZB-.18), (3.06, ZB-.10), (3.06, ZB+.04), (2.98, ZB+.08), (2.90, ZB+.08)], blanco, 144, P(0, 0, 0), None, True); [perno(P(3.06*cos(a), 3.06*sin(a), ZB-.03), (cos(a), sin(a), 0), .014, acero) for a in [2*pi*i/72 for i in range(72)]]
    torno([(.80, ZT-.10), (.84, ZT-.02), (.84, ZT+.06), (.76, ZT+.10), (.50, ZT+.22), (.46, ZT+.30), (0, ZT+.32)], blanco, 72, P(0, 0, 0), None, True); [perno(P(.80*cos(a), .80*sin(a), ZT+.08), (0, 0, 1), .014, acero) for a in [2*pi*i/24 for i in range(24)]]; rueda(P(0, 0, ZT+.32), (0, 0, 1), .17, rojo); torno([(.07, 0), (.07, .14), (.12, .16), (.12, .21), (.03, .26)], blanco, 24, P(.60, .1, ZT+.10)); barra(P(-.55, 0, ZT+.1), P(-.55, 0, ZT+1.5), .014, acero, 10, .006)
    for k in range(4): a = k*pi/2; e = V((cos(a), sin(a), 0)); puerto(P(0, 0, EJE)+e*3.30, e, RT, k == 9); torno([(RT+.16, -.42), (RT+.24, -.30), (RT+.20, -.10), (RT+.14, .0)], tela, 72, P(0, 0, EJE)+e*3.30, e, True)
    for k in range(4):
        for d in (-.24, .24): a = pi/4+k*pi/2+d; r, z = per(.43); e = V((cos(a), sin(a), .22)).normalized(); ojo_buey(P(cos(a)*(r+.10), sin(a)*(r+.10), z), e, .27)
    [pata(2.75*cos(a), 2.75*sin(a), ZB-.08, (.22*cos(a), .22*sin(a))) for a in [2*pi*i/12+.26 for i in range(12)]]; falda([P(2.72*cos(a), 2.72*sin(a), 0) for a in [2*pi*i/120 for i in range(120)]], ZB-.12)
    # --- 2. the greenhouse: 6.5 by 11, no glass: the plants live under lamps, and a little of their light is seen ----------------------------------------------------------
    PARTE[0] = 'invernadero'; O[0] = V((9, 0, 0)); A, ALTO, LC, LF, NB = 3.25, 3.35, 4.0, 1.5, 9; ZI = .62
    def sec(v):                                                                     # along: size of the arch and place; the ends are round
        y = -LC-LF+(2*LC+2*LF)*v; k = 1. if abs(y) < LC else max(0., 1-((abs(y)-LC)/LF)**2.6)**.5; return k, y
    def f2(u, v): a = pi*(1-u); k, y = sec(v); w = (y+LC)/(2*LC)*NB; b = .15*abs(sin(pi*w))**.6 if abs(y) < LC else .17*abs(sin(8*a))**.6*min(1, (abs(y)-LC)*5)*min(1, k*1.6); ar = .012*noise.noise(V((a*5, y*3, 2)))+.024*sin(a*31+noise.noise(V((a*3, y*2, 7)))*5)*(1-abs(sin(pi*w)))**2.5*(abs(y) < LC); c, s = cos(a), sin(a); r = 1+(b+ar)/A; return P((abs(c)**.86*(1 if c > 0 else -1))*A*(.30+.70*k)*r, y if k > 0 else y, ZI+max(0, s)**.92*ALTO*(.42+.58*k)*r*(1 if k > 0 else 1))
    manto(f2, 96, 120, tela, False)
    for s in (-1, 1): malla('Fondo', [f2(i/96, 0 if s < 0 else 1) for i in range(97)], [tuple(range(97))], tela, False)
    for j in range(NB+1): y = -LC+2*LC*j/NB; cinta([P((abs(cos(a))**.86*(1 if cos(a) > 0 else -1))*(A+.02), y, ZI+max(0, sin(a))**.92*(ALTO+.02)) for a in [pi*i/80 for i in range(81)]], [(cos(a), 0, sin(a)+.02) for a in [pi*i/80 for i in range(81)]], .10, .014, correa)
    def nor2(u, v): h = .004; d = (f2(u+h, v)-f2(u-h, v)).cross(f2(u, min(1, v+h))-f2(u, max(0, v-h))); d.normalize(); return d if d.dot(f2(u, v)-P(0, (sec(v)[1])*.6, 1.4)) > 0 else -d
    for k8 in range(1, 8): cinta([f2(1-k8/8, v)+nor2(1-k8/8, v)*.012 for v in [.012+.976*i/170 for i in range(171)]], [nor2(1-k8/8, v) for v in [.012+.976*i/170 for i in range(171)]], .06, .008, correa)
    [caja(P(s*(A-.02), 0, ZI-.05), (.20, 2*LC+1.2, .22), blanco, .02) for s in (-1, 1)]; [perno(P(s*(A+.08), y, ZI-.05), (s, 0, 0), .014, acero) for s in (-1, 1) for y in [-4.4+.35*i for i in range(26)]]
    for s in (-1, 1):
        puerto(P(0, s*5.54, EJE), (0, s, 0), RT, fondo=.60); torno([(RT+.14, -.70), (RT+.30, -.55), (RT+.22, -.12), (RT+.14, .0)], tela, 72, P(0, s*5.54, EJE), (0, s, 0), True)
        for j in range(NB): y = -LC+2*LC*(j+.5)/NB; a = .62 if s > 0 else pi-.62; e = V((cos(a), 0, sin(a))); p = f2(1-a/pi, (y+LC+LF)/(2*LC+2*LF)); ojo_buey(p, e, .20, rosa) if j % 2 == 0 else None
    # air, water and power come in at one end, by pipes that can be followed
    for k, (m, r_) in enumerate(((azul, .05), (amarillo, .035), (negro, .03))): tubo(curva([P(A+.32+k*.12, -4.6, .30), P(A+.32+k*.12, -2, .26), P(A+.32+k*.12, 1.5, .26), P(A+.30+k*.12, 3.2, .30), P(A+.18, 3.7, .60+k*.16), P(A-.25, 3.9, .80+k*.16)], 8), r_, m, 10); [caja(P(A+.44, y, .13), (.46, .06, .26), acero, .01) for y in (-4.2, -2.4, -.6, 1.2)] if k == 0 else None
    [pata(s*(A-.25), y, ZI-.1, (s*.16, 0)) for s in (-1, 1) for y in (-4, -2.4, -.8, .8, 2.4, 4)]; n = 60; falda([P(A-.30, -4.8+9.6*i/n, 0) for i in range(n)]+[P(A-.30-(2*A-.6)*i/30, 4.8, 0) for i in range(30)]+[P(-A+.30, 4.8-9.6*i/n, 0) for i in range(n)]+[P(-A+.30+(2*A-.6)*i/30, -4.8, 0) for i in range(30)], ZI-.10)
    # --- sacks of the ground of Mars: three of them, full, sewn at the ends, none alike --------------------------------------------------------------------------------------
    for k in range(3):
        PARTE[0] = f'saco{k}'; O[0] = V((16, -3+k*3, 0)); sx, sy, sz = .48, .27, .155
        def f3(u, v):
            a = 2*pi*u; t = sin((v-.5)*pi*.999); e = max(0, 1-abs(t)**5)**.5; c, d = cos(a), sin(a); y = abs(c)**.72*(1 if c > 0 else -1); z = abs(d)**.80*(1 if d > 0 else -1); w = 1+.16*(noise.noise(V((t*1.7+k*9, y*1.3, z*1.2))))+.06*noise.noise(V((t*5+k*5, y*4, z*3))); pl = .011*sin(y*13+k*2)*abs(t)**4*(1-abs(t)**14)
            return P(t*sx*(1-.03*y*y), y*sy*(.80+.20*e)*(1+.05*noise.noise(V((t*3, k*7, y)))), .125+z*sz*(.03+.97*e)*w*(.70 if z < 0 else 1.05)+pl)
        manto(f3, 20, 14, saco); [caja(P(s_*(sx+.006), 0, .125), (.030, sy*1.54, .010), correa, 0) for s_ in (-1, 1)]
    hornear(SAL, ['sala', 'invernadero', 'saco0', 'saco1', 'saco2'], {'invernadero': (9, 0, 0), 'saco0': (16, -3, 0), 'saco1': (16, 0, 0), 'saco2': (16, 3, 0)}, 1024 if RAPIDO else 4096, 4 if RAPIDO else 16)
print('DONE')
