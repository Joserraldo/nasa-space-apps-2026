"""The kit: every part travels folded, in a bundle or whole inside 8 m, is joined there, filled with air and covered with soil in bags. X right, Y away, Z up, metres. Runs inside exterior.py."""
ZP = 6.05                                                                    # middle of the houses on legs: under them there are 2.6 m, for the carrier that brings them
def _nudo_base(R_, z0, z1, n_):
    torno([(0, z0-.16), (R_-.25, z0-.16), (R_-.02, z0), (R_, z0+.10), (R_+.06, z0+.11), (R_+.06, z0+.31), (R_, z0+.32), (R_, z1-.32), (R_+.06, z1-.31), (R_+.06, z1-.11), (R_, z1-.10), (R_*.80, z1+.36), (R_*.42, z1+.60), (.42, z1+.66), (.42, z1+.86), (.34, z1+.92), (0, z1+.94)], blanco, 96, None, None, True)
    for z in (z0+.21, z1-.21): [perno(V((cos(a)*(R_+.06), sin(a)*(R_+.06), z)), (cos(a), sin(a), 0), .018, acero) for a in [2*pi*i/n_ for i in range(n_)]]
    [barra(V((cos(a)*(R_+.004), sin(a)*(R_+.004), z0+.32)), V((cos(a)*(R_+.004), sin(a)*(R_+.004), z1-.32)), .016, gris, 6) for a in [2*pi*(i+.5)/10 for i in range(10)]]
def _nudo():
    _nudo_base(1.9, .72, 3.42, 36)
    for a in (45, 135, 225, 315): x, y = cos(radians(a))*1.25, sin(radians(a))*1.25; torno([(.15, .0), (.15, .7)], blanco, 20, (x, y, 0)); torno([(.42, -.08), (.42, .05), (.18, .14), (0, .14)], acero, 24, (x, y, 0)); torno([(.15, .3), (.21, .3), (.21, .62), (.15, .62)], naranja, 20, (x, y, 0), None, True)
def _subida(): _nudo_base(1.75, .30, ZP+1.95, 36); torno([(2.15, -.2), (2.15, .22), (1.95, .34), (0, .34)], acero, 64, None, None, True); torno([(1.75, 3.7), (1.80, 3.71), (1.80, 3.89), (1.75, 3.9)], blanco, 96, None, None, True); [ojo_buey(V((cos(a)*1.75, sin(a)*1.75, z)), (cos(a), sin(a), 0), .25) for a, z in ((-2.2, 2.7), (-1.55, 4.5), (-.95, 5.5), (-2.5, 6.6))]
def _cuello(): torno([(1.13, 0), (1.24, 0), (1.24, .85), (1.36, .86), (1.36, 1.02), (1.13, 1.03)], blanco, 64, (0, 0, 2.0), (0, 1, 0), True)
def _cuello_alto(): torno([(1.48, 0), (1.60, 0), (1.60, .90), (1.74, .91), (1.74, 1.08), (1.48, 1.09)], blanco, 72, (0, 0, ZP), (0, 1, 0), True)
def _cuello_largo(): torno([(1.13, 0), (1.36, .0), (1.36, .16), (1.24, .17), (1.24, 2.6), (1.13, 2.6), (1.13, 0)], blanco, 64, (0, 0, 2.0), (0, 1, 0), True)
def _cuello_alto_largo(): torno([(1.48, 0), (1.74, .0), (1.74, .18), (1.60, .19), (1.60, 2.4), (1.48, 2.4), (1.48, 0)], blanco, 72, (0, 0, ZP), (0, 1, 0), True)
def _tapa(): c, e = V((0, 0, 2.0)), V((0, -1, 0)); torno([(1.08, .03), (1.05, .06), (1.0, .075), (.68, .10), (.66, .12), (.22, .14), (0, .14)], blanco, 72, c, e, True); torno([(1.045, .065), (1.025, .085), (1.005, .078)], negro, 72, c, e, True); rueda(c+e*.13, e, .19, rojo)
def _fuelle(): Yy = V((0, 1, 0)); torno([(1.45+.13*abs(sin(pi*i/8)), -1.5+3.0*i/80) for i in range(81)], tela, 72, (0, 0, ZP), Yy, True); [torno([(1.45, 0), (1.66, .01), (1.66, .22), (1.45, .23)], acero, 72, (0, y, ZP), Yy, True) for y in (-1.5, 1.28)]
# ---- the tower: a cloth house of 8.2 m that fills with air, and round it a basket of straight bars that holds the soil
HC, NB, ZW, RW, KB = 12.2, 20, 8.2, 5.42, .46; RB = lambda z: sqrt(RW*RW+((z-ZW)*KB)**2)   # the basket: straight bars, leaning all the same, make the waist by themselves
def barras_cesta():
    th = atan2(KB*ZW, RW); ta = atan2(KB*(HC-ZW), RW)
    for s in (-1, 1):
        for i in range(NB):
            a = 2*pi*i/NB; u = V((cos(a), sin(a), 0)); w = V((-sin(a), cos(a), 0))*s; P_ = lambda z: u*(RW+.07+.10*(s > 0))+w*KB*(z-ZW)+V((0, 0, z)); zs = [-.25+(HC+.6)*k/260 for k in range(261)]; fuera = [all(hypot(abs(atan2(sin(atan2(P_(z).y, P_(z).x)-b), cos(atan2(P_(z).y, P_(z).x)-b)))*RB(z), z-c) > r_+.06 for b, c, r_ in ABRE) for z in zs]; k0 = None
            for k in range(262):                                              # a bar stops at the frame of a way in, and goes on behind it
                if k < 261 and fuera[k]: k0 = k if k0 is None else k0
                elif k0 is not None: (k-1 > k0 and barra(P_(zs[k0]), P_(zs[k-1]), .068, naranja, 12)); k0 = None
            for z in [z for z in (2.9, 6.1, 9.3) if fuera[min(260, round((z+.25)/(HC+.6)*260))] and fuera[min(260, round((z+.55)/(HC+.6)*260))]]: d = (P_(z+.1)-P_(z)).normalized(); torno([(.068, 0), (.095, .01), (.095, .30), (.068, .31)], acero, 14, P_(z), d, True)     # bars of 3.3 m, one into another
            torno([(.20, 0), (.20, .05), (.09, .12)], acero, 16, V((P_(0).x, P_(0).y, -.02)))
    for z in (.45, 3.1, 6.3, 9.2, 11.9):
        r = RB(z)+.24; tr = []
        for i in range(361):
            a = 2*pi*i/360
            if all(hypot(abs(atan2(sin(a-b), cos(a-b)))*r, z-c) > r_ for b, c, r_ in ABRE): tr.append((cos(a)*r, sin(a)*r, z))
            if tr and (i == 360 or not all(hypot(abs(atan2(sin(a-b), cos(a-b)))*r, z-c) > r_ for b, c, r_ in ABRE)): (len(tr) > 3 and tubo(tr[::3]+[tr[-1]], .055, acero, 10)); tr = []
    for b, c, r_ in ABRE: e = V((cos(b), sin(b), 0)); torno([(r_-.10, -.75), (r_+.12, -.75), (r_+.12, .40), (r_+.08, .44), (r_-.10, .44), (r_-.10, -.75)], acero, 64, e*RB(c)+V((0, 0, c)), e, True)
def _tela_t():
    R_ = 4.1; manto(lambda u, v: (lambda a, z: V((cos(a)*(R_-.25+.25*abs(sin(a*12))**.5), sin(a)*(R_-.25+.25*abs(sin(a*12))**.5), z)))(2*pi*u, .3+(HC-.1)*v), 288, 30, tela)
def _cesta(): barras_cesta(); z = HC+.1; torno([(RB(HC)-.15, z-.05), (RB(HC)+.10, z), (RB(HC)+.10, z+.22), (RB(HC)-.1, z+.28), (4.3, z+.55), (4.0, z+.62), (3.55, z+.62)], blanco, 128, None, None, True); baranda(circ(4.55, n=48), z+.42)
def _mirador():
    z = HC+.1
    n_ = V((3, 0, -.35)).normalized(); torno([(3.55, z+.3), (3.55, z+.9), (3.42, z+1.0), (3.66, z+2.55), (3.95, z+2.65), (3.95, z+2.9), (3.7, z+3.05), (2.2, z+3.75), (1.2, z+3.95), (1.15, z+4.3), (0, z+4.4)], blanco, 128, None, None, True)
    for i in range(16): a = 2*pi*i/16; ojo_buey(V((cos(a)*3.55, sin(a)*3.55, z+1.78)), (cos(a)*n_.x, sin(a)*n_.x, n_.z), .52, pantalla)
    plato_antena((-.9, -.5, z+5.5), (-.6, -.5, .6), .9); barra((-.9, -.5, z+3.9), (-.9, -.5, z+5.4), .07, acero, 12); barra((.7, .5, z+3.9), (.7, .5, z+7.2), .035, naranja, 10); torno([(.09, 0), (.09, .16), (0, .22)], rojo, 14, (.7, .5, z+7.2))
def _torre(): _tela_t(); _cesta(); _mirador()
def _plegada():
    """The same house as it travels: its middle is stiff and the cloth goes folded round it, 4.3 m wide."""
    manto(lambda u, v: (lambda a, z: V((cos(a)*(2.02+.13*abs(sin(a*17))), sin(a)*(2.02+.13*abs(sin(a*17))), z)))(2*pi*u, .3+(HC-.1)*v), 408, 20, tela); torno([(0, 0), (2.25, 0), (2.25, .3), (2.0, .4)], blanco, 72, None, None, True)
    for z in (1.6, 3.8, 6.0, 8.2, 10.4): torno([(2.14, z), (2.19, z+.01), (2.19, z+.17), (2.14, z+.18)], correa, 96, None, None, True)
def _atado():
    for i in range(7):
        for j in range(6): barra((-.45+i*.15, -1.65, .32+j*.15), (-.45+i*.15, 1.65, .32+j*.15), .068, naranja, 12)
    for y in (-1.1, 1.1): caja((0, y, .68), (1.25, .10, 1.02), correa, .02); caja((0, y, .12), (1.3, .2, .24), acero, .02)
def _carro():
    """The carrier: low, long, it goes in under what it brings."""
    caja((0, 0, 1.25), (2.3, 11.5, .45), blanco, .06); [viga([(x, -5.7, 1.0), (x, 5.7, 1.0)], [(0, 0, 1)]*2, .2, .35, acero) for x in (-.9, .9)]; caja((0, -5.9, 1.3), (1.9, .25, .5), amarillo, .03); [torno([(0, 0), (.11, 0), (.11, .06), (0, .07)], lampara, 16, (x, -6.03, 1.35), (0, -1, 0)) for x in (-.7, .7)]
    for s in (-1, 1):
        for y in (-4.9, -3.3, 3.3, 4.9): torno([(0, -.22), (.42, -.22), (.55, -.17), (.56, .17), (.42, .22), (0, .22)], gris, 40, (s*1.32, y, .56), (1, 0, 0), True); torno([(.18, .22), (.16, .26), (0, .27)], naranja, 24, (s*1.32+(0 if s > 0 else 0), y, .56), (s, 0, 0), True)
def _pozo(): ojo_buey((0, 0, 0), (0, -1, 0), .50, rosa); torno([(.58, 0), (.60, .02), (.60, 1.6), (.58, 1.6)], blanco, 48, (0, -.06, 0), (0, 1, 0), True)
def _pozo_c(): ojo_buey((0, 0, 0), (0, -1, 0), .50, lampara); torno([(.58, 0), (.60, .02), (.60, 1.6), (.58, 1.6)], blanco, 48, (0, -.06, 0), (0, 1, 0), True)
# ---- houses that come whole: 6 m wide, on legs that lift them off their carrier and level them
_s = (AQ3/'gigantes.py').read_text(encoding='utf8'); _s = _s[_s.index('def _cuerpo_alto('):_s.index('def _alto():')]; _s = '\n'.join(_s.rstrip().split('\n')[:-1]).replace('_cuerpo_alto', '_cuerpo_bajo').replace('y+.05, 1.7)', 'y+.05, 1.15)').replace('zc-R-1.4)', 'zc-R-.95)'); _s = _s.replace('*i/3 for i in range(4)]', '*i/2 for i in range(3)]'); exec(_s)
RC, LC = 3.0, 4.75
def correas(): 
    for y in [-LC+.55+i*(2*LC-1.1)/6 for i in range(7)]: an = [radians(32)+radians(116)*i/48 for i in range(49)]; cinta([V((cos(a)*(RC+1.03), y, ZP+sin(a)*(RC+1.03))) for a in an], [V((cos(a), 0, sin(a))) for a in an], .11, .012, correa); [barra(V((s*cos(an[0])*(RC+1.03), y, ZP+sin(an[0])*(RC+1.03))), V((s*cos(an[0])*RC*.99, y, ZP+sin(an[0])*RC*.99)), .03, acero, 8) for s in (-1, 1)]
    for s in (-1, 1): a = radians(31); caja((s*cos(a)*(RC+.50), 0, ZP+sin(a)*(RC+.50)), (1.10, 2*LC-.5, .07), acero, .01, Matrix.Rotation(-a if s > 0 else a, 3, 'Y'))
def _casa_b(): _cuerpo_bajo(RC, LC, blanco, (-.02,), None, ZP); correas()
def _casa_r(): _cuerpo_bajo(RC, LC, casco_n, (-.02,), None, ZP); correas()
def _escalon():
    """Door, landing and stairs of the first house: 30 steps of 16 cm, with a rest."""
    e = V((0, -1, 0)); y = -LC-1.25; z = ZP-1.2; puerto(V((0, y+.05, ZP)), e, 1.10, True, fondo=.6); caja((-.6, y-1.2, z-.08), (4.0, 2.3, .16), acero, .02); baranda([(1.35, y-.15), (1.35, y-2.3), (-2.55, y-2.3)], z, alto=.95); baranda([(1.3, y-.12), (1.25, y-.12)], z); [(barra((x, y-2.2, 0), (x, y-2.2, z-.16), .09, acero, 12), torno([(.35, -.05), (.35, .06), (.12, .12)], acero, 20, (x, y-2.2, 0))) for x in (-2.4, 1.25)]
    escalera((-10.0, y-1.2, .02), (-2.6, y-1.2, z-.02), 1.5); [barra((x, y-2.3, z), (x, y-2.3, z+2.0), .035, acero, 10) for x in (1.35,)]; torno([(0, 0), (.16, 0), (.16, .10), (.06, .20), (.0, .2)], lampara, 20, (1.35, y-2.3, z+1.98), (0, -.8, -.6))
# ---- the hall: a round cloth house; day comes in from above, soil all round up to over their heads
def _salon():
    per = cascaron(7.0, .5, 2.3, 6.6, 6.5, 1.3); carpa(per, 24, .26, hielo_m, correa, hoops=(.30, .52, .74), nv=90, ancho=.15, vert=4); torno([(1.25, 6.4), (1.5, 6.5), (1.5, 6.75), (1.25, 6.85), (1.2, 7.5), (1.35, 7.6), (1.0, 7.95), (0, 8.15)], blanco, 72, None, None, True); [ojo_buey(V((cos(a)*1.22, sin(a)*1.22, 7.17)), (cos(a), sin(a), 0), .2) for a in [2*pi*i/8 for i in range(8)]]
# ---- heat: light plates that open as a screen, on edge to the Sun; hot pipe above, cold below
def _aleta():
    W, H = 2.9, 3.5
    for x in (-W/2, W/2): barra((x, 0, .0), (x, 0, H+.35), .055, acero, 12); caja((x, 0, .03), (.3, 1.3, .07), acero, .01); [barra((x, 0, 1.1), (x, s*.58, .05), .03, acero, 8) for s in (-1, 1)]
    barra((-W/2-.02, 0, H+.15), (W/2+.02, 0, H+.15), .13, rojo, 20); barra((-W/2-.02, 0, .55), (W/2+.02, 0, .55), .13, azul, 20)
    for i in range(11): x = -W/2+.20+i*(W-.40)/10; caja((x, 0, (H+.7)/2), (.07, .34, H-.75), radia, .012); barra((x, 0, .6), (x, 0, H+.1), .045, radia, 10)
def _bomba(): caja((0, 0, .75), (1.7, 1.3, 1.5), blanco, .08); caja((0, 0, .06), (2.0, 1.6, .2), acero, .03); [caja((x, -.66, .8), (.6, .04, .9), gris, .01) for x in (-.4,)]; rueda((.45, -.66, .85), (0, -1, 0), .2, rojo); tubo(curva([(.5, 0, 1.45), (.5, 0, 3.2), (.75, 0, 3.6), (1.5, 0, 3.65)], 8), .13, rojo, 16); tubo(curva([(.84, 0, .55), (1.5, 0, .55)], 6), .13, azul, 16)
# ---- power: the reactor, far and inside a ring of soil; and cells that fold, for when it stops
def _celdas():
    Rm = Matrix.Rotation(radians(32), 3, 'X'); c = V((0, 0, 1.25)); caja(c, (4.3, 2.3, .07), blanco, .01, Rm)
    for i in range(6):
        for j in range(3): caja(c+Rm@V((-1.76+i*.705, -.74+j*.74, .045)), (.67, .70, .02), celda, .002, Rm)
    for x in (-1.6, 1.6): barra((x, .62, 0), c+Rm@V((x, .72, -.03)), .04, acero, 10); barra((x, -.72, 0), c+Rm@V((x, -.85, -.03)), .04, acero, 10); [torno([(.20, -.03), (.20, .03), (.05, .07)], acero, 16, (x, y, 0)) for y in (.62, -.72)]
    barra((-1.6, .62, .25), (1.6, .62, .25), .03, acero, 8)
def _reactor():
    torno([(.95, -.2), (.95, 1.6), (.7, 1.9), (.7, 3.0), (0, 3.1)], blanco, 48, None, None, True); torno([(.97, .5), (1.0, .51), (1.0, .8), (.97, .81)], amarillo, 48, None, None, True)
    for i in range(16): a = 2*pi*i/16; u = V((cos(a), sin(a), 0)); w = V((-sin(a), cos(a), 0)); o = malla('Aleta', [u*.7+w*.10+V((0, 0, 2.7)), u*.7-w*.10+V((0, 0, 2.7)), u*3.6-w*.62+V((0, 0, 4.0)), u*3.6+w*.62+V((0, 0, 4.0))], [(0, 1, 2, 3)], radia, False); k = o.modifiers.new('S', 'SOLIDIFY'); k.thickness = .05; barra(u*.7+V((0, 0, 2.68)), u*3.6+V((0, 0, 3.98)), .045, rojo, 8)
    torno([(4.6, -.3), (5.9, 2.1), (6.5, 2.2), (9.0, -.3)], osamenta, 72, None, None, True)
# ---- air and fuel: boxes ready from the Earth, and tanks laid down
def _aire():
    for x in (-3.1, 0, 3.1):
        caja((x, 0, 1.55), (2.5, 5.6, 2.5), blanco, .09); [caja((x+a, b, .15), (.3, .3, .34), acero, .02) for a in (-1, 1) for b in (-2.4, 2.4)]
        for y in (-1.5, 1.2): torno([(.86, 0), (.86, .34), (.76, .36), (.76, .05)], acero, 40, (x, y, 2.78), None, True); torno([(.76, .08), (0, .09)], negro, 40, (x, y, 2.78), None, True); [barra((x, y, 2.98), (x+cos(a)*.76, y+sin(a)*.76, 2.98), .03, gris, 6) for a in [2*pi*i/6 for i in range(6)]]
        caja((x-.4, -2.82, 1.5), (1.0, .04, 1.7), gris, .01); caja((x+.7, -2.82, 1.9), (.5, .05, .4), pantalla, .01)
    for y, m in ((6.2, blanco), (9.4, blanco)):
        torno([(0, -3.6), (.7, -3.5), (1.2, -3.1), (1.3, -2.6), (1.3, 2.6), (1.2, 3.1), (.7, 3.5), (0, 3.6)], m, 56, (0, y, 1.85), (1, 0, 0), True); [torno([(1.31, 0), (1.34, .01), (1.34, .17), (1.31, .18)], naranja, 56, (x, y, 1.85), (1, 0, 0), True) for x in (-2.2, 2.0)]; [caja((x, y, .4), (.3, 2.2, 1.0), acero, .03) for x in (-2.0, 2.0)]
    tubo(curva([(-3.1, 2.75, 1.2), (-3.1, 3.5, 1.0), (-3.0, 4.6, 1.2), (-2.6, 5.1, 1.6)], 8), .10, amarillo, 12); tubo(curva([(3.1, 2.75, 1.2), (3.9, 3.6, .8), (4.3, 6.2, .8), (4.2, 9.0, 1.2), (3.45, 9.4, 1.85)], 8), .10, azul, 12)
# ---- the digger, after RASSOR: two drums that turn against each other, as it weighs too little to push
def _cavador():
    caja((0, 0, .46), (.62, .95, .26), blanco, .04); caja((0, 0, .62), (.5, .6, .06), celda, .01); barra((.15, .1, .6), (.15, .1, 1.05), .018, acero, 8); caja((.15, .06, 1.08), (.16, .1, .09), negro, .01)
    for s in (-1, 1):
        for y in (-.34, .34): torno([(0, -.07), (.20, -.07), (.23, -.05), (.23, .05), (.20, .07), (0, .07)], gris, 28, (s*.42, y, .23), (1, 0, 0), True)
        for x in (-.26, .26): viga([(x, s*.40, .50), (x, s*.95, .30)], [(0, 0, 1)]*2, .06, .10, naranja)
        torno([(0, -.36), (.25, -.36), (.27, -.34), (.27, .34), (.25, .36), (0, .36)], acero, 36, (0, s*.98, .27), (1, 0, 0), True); [caja(V((x, s*.98+cos(a)*.28, .27+sin(a)*.28)), (.14, .07, .05), naranja, .005, Matrix.Rotation(a, 3, 'X')) for x in (-.22, 0, .22) for a in [2*pi*i/6+x*2 for i in range(6)]]
NUEVAS = ['nudo', 'subida', 'cuello', 'cuello_alto', 'cuello_largo', 'cuello_alto_largo', 'tapa', 'fuelle', 'torre', 'tela_t', 'cesta', 'mirador', 'plegada', 'atado', 'carro', 'pozo', 'pozo_c', 'casa_b', 'casa_r', 'escalon', 'salon', 'aleta', 'bomba', 'celdas', 'reactor', 'aire', 'cavador']
