"""The great parts of the town, at the sizes of real works: metal with rivets, tight cloth between straps, bags of soil, as in the approved colony.
Each is made once (arma) and set down with pon. X right, Y away, Z up, metres. Runs inside exterior.py, after entornos-nasa-v2/piezas.py."""
from math import degrees
radia = mat('Radiator', '#f1ece2', '#e2dbce', escala=3, relieve=.05, polvo=.35, rough=.38); osamenta = mat('Printed rib', '#cb9671', '#b57f5c', escala=1.6, relieve=.5, gasto='#d08a62', polvo=.3); bandas(osamenta, .14)
casco_n = mat('Red hull', '#a9452a', '#933a22', escala=2.4, relieve=.08, gasto='#dba084', polvo=.55, rough=.55); aisla = mat('Lagging', '#ddd6ca', '#c9c0b2', escala=5, relieve=.2, polvo=.5)
def roca(c, r, s=0):
    """A broken stone: a ball cut by flat blows, with a little grain; it replaces the round one of the first plates."""
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=4, radius=1); w = Random(s*17+3); pl = [(V((w.uniform(-1, 1), w.uniform(-1, 1), w.uniform(-.7, 1))).normalized(), w.uniform(.52, .86)) for _ in range(15)]
    for v in b.verts:
        for n_, d in pl: k = v.co.dot(n_)-d; v.co -= n_*max(0, k)*.94
        v.co *= 1+.05*noise.noise(v.co*3+V((s, 0, 0)))+.02*noise.noise(v.co*9)
        v.co = V((v.co.x*1.25, v.co.y, v.co.z*.8))*r
    d = bpy.data.meshes.new('Roca'); b.to_mesh(d); b.free(); d.materials.append(roca_m); [setattr(p, 'use_smooth', True) for p in d.polygons]; o = bpy.data.objects.new('Roca', d); sc.collection.objects.link(o); o.location = c; return T['liso_por_angulo'](o, 16)
def viga(ps, nor, w, h, m, cierra=False):
    """A beam with four sides that follows points; `nor` says which way is out."""
    ps = [V(p) for p in ps]; k = len(ps); v, f = [], []
    for i in range(k):
        d = ((ps[(i+1) % k]-ps[i-1]) if cierra else ps[min(i+1, k-1)]-ps[max(i-1, 0)]).normalized(); n_ = V(nor[i]); n_ = (n_-n_.dot(d)*d).normalized(); s = d.cross(n_); v += [ps[i]+s*a*w/2+n_*b*h/2 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(k if cierra else k-1): j = (i+1) % k; f += [(i*4+a, i*4+(a+1) % 4, j*4+(a+1) % 4, j*4+a) for a in range(4)]
    if not cierra: f += [(3, 2, 1, 0), tuple((k-1)*4+a for a in range(4))]
    return T['liso_por_angulo'](malla('Viga', v, f, m), 30)
def celosia(z0, z1, w0, w1, paso, m, r=.09, c=(0, 0)):
    """A square mast of bars, wide at the foot."""
    n = max(1, round((z1-z0)/paso)); w = lambda t: (w0+(w1-w0)*t)/2; P = lambda k, s: V((c[0]+(-1, 1, 1, -1)[s % 4]*w(k/n), c[1]+(-1, -1, 1, 1)[s % 4]*w(k/n), z0+(z1-z0)*k/n))
    for s in range(4):
        barra(P(0, s), P(n, s), r*1.5, m, 8)
        for k in range(n): barra(P(k, s), P(k+1, s+1), r*.7, m, 6); barra(P(k, s+1), P(k+1, s), r*.7, m, 6); barra(P(k+1, s), P(k+1, s+1), r*.8, m, 6)
def escalera(a, b, ancho=1.1, m=acero):
    """Open stairs from a (low) to b (high), with both rails."""
    a, b = V(a), V(b); d = b-a; pl = V((d.x, d.y, 0)).normalized(); s = V((-pl.y, pl.x, 0)); n = max(2, round(d.z/.19)); gi = Matrix.Rotation(atan2(pl.y, pl.x), 3, 'Z')
    for k in (-1, 1):
        o = s*k*ancho/2; viga([a+o, b+o], [(0, 0, 1)]*2, .06, .26, m); [tubo([a+o+V((0, 0, h)), b+o+V((0, 0, h))], .024, naranja, 8) for h in (.95, .5)]; q_ = max(2, round(d.length/1.4)); [barra(a.lerp(b, i/q_)+o, a.lerp(b, i/q_)+o+V((0, 0, .95)), .022, naranja, 8) for i in range(q_+1)]
    for i in range(n): c = a.lerp(b, (i+.5)/n); caja(c, (.27, ancho, .035), m, 0, gi)
# ---- 1. the tower: gardens, one over another, inside a net of printed ground
HT, NR, GT = 54., 22, radians(150); RT = lambda z: 7.7+4.1*((z-31)/31)**2
def _torre_huerta():
    Pn = lambda a, z, d=0.: V((cos(a)*(RT(z)+d), sin(a)*(RT(z)+d), z)); dec = 3.75; nd = 14
    def tela_t(u, v): z = 1.2+(HT-2.2)*v; k = (z-1.2) % dec/dec; a = 2*pi*u; r = RT(z)-1.75+.42*max(0, sin(pi*k))**.5+.012*noise.noise(V((cos(a)*7, sin(a)*7, z))); return V((cos(a)*r, sin(a)*r, z))
    manto(tela_t, 176, 280, tela)
    for k in range(nd):
        z = 1.2+dec*k; r = RT(z)-1.80; torno([(r, z-.16), (r+.22, z-.15), (r+.22, z+.15), (r, z+.16)], blanco, 112, None, None, True)
        if k == nd-1: continue
        zc = z+dec*.5; r = RT(zc)-1.30; col = lampara if k in (1, 2, 10, 11, 12) else rosa; [ojo_buey(V((cos(a)*r, sin(a)*r, zc)), (cos(a), sin(a), 0), .62, col) for a in [2*pi*(i+.5*(k % 2))/14 for i in range(14)]]
    for s in (-1, 1):
        for i in range(NR): a0 = 2*pi*i/NR; pz = [HT*j/70 for j in range(71)]; viga([Pn(a0+s*GT*z/HT, z, .10*s) for z in pz], [(cos(a0+s*GT*z/HT), sin(a0+s*GT*z/HT), 0) for z in pz], .46, .56, osamenta)
    dz = pi/NR/GT*HT; K = int(HT/dz)                                           # height between two rows of knots
    for k in range(1, K+1):
        for i in range(NR): a = 2*pi*(i+.5*(k % 2))/NR; e = V((cos(a), sin(a), 0)); torno([(.30, 0), (.30, .10), (.12, .14), (0, .14)], acero, 12, Pn(a, k*dz, .37), e)
    for k in range(0, K-1):                                                     # bags of soil close the diamonds: all below, fewer and fewer above
        for i in range(NR):
            if k > 5 and (k > 13 or q.random() < (k-5)/8.): continue
            a = 2*pi*(i+.5*(k % 2))/NR; da = pi/NR
            def cojin(u, v): x, y = u+v-1, u-v; aa = a+da*x*.93*(1); z = (k+1)*dz+dz*y*.93; return Pn(aa, z, -.30+.50*(max(0, sin(pi*u)*sin(pi*v)))**.45)
            cojin_ = lambda u, v: cojin(u, v); manto(cojin_, 8, 8, saco, False)
    vu, z0, z1 = 1.62, 3.6, HT-.75; N = 190; an = [radians(-118)+2*pi*vu*i/N for i in range(N+1)]; zz = [z0+(z1-z0)*i/N for i in range(N+1)]; nz = [(cos(a), sin(a), 0) for a in an]           # the stairs outside, for who goes up in a suit
    viga([Pn(a, z, 1.75) for a, z in zip(an, zz)], nz, .22, 2.1, acero); viga([Pn(a, z+.72, 2.84) for a, z in zip(an, zz)], nz, 1.62, .12, blanco); viga([Pn(a, z+1.56, 2.84) for a, z in zip(an, zz)], nz, .10, .24, naranja)
    for i in range(0, N, 3): a, z = an[i], zz[i]; barra(Pn(a, z-1.5, .2), Pn(a, z-.10, 2.6), .09, acero, 8); torno([(0, 0), (.10, 0), (.10, .06), (0, .07)], lampara, 10, Pn(a, z+.55, 2.90), (cos(a), sin(a), 0))
    a = an[0]; tg = V((sin(a), -cos(a), 0)); escalera(Pn(a, .02, 1.75)+tg*4.7, Pn(a, z0+.1, 1.75), 1.7)
    torno([(RT(HT)-2.2, HT-1.0), (RT(HT)+.55, HT-.7), (RT(HT)+.7, HT-.4), (RT(HT)+.7, HT+.2), (RT(HT)+.2, HT+.4), (RT(HT)-1.4, HT+.5), (RT(HT)-.3, HT+3.9), (RT(HT)-.1, HT+4.0), (RT(HT)-.1, HT+4.5), (RT(HT)-.6, HT+4.7), (4, HT+6.6), (2.4, HT+7.0), (2.3, HT+7.8), (0, HT+8.0)], blanco, 160, None, None, True)
    R_ = RT(HT); n_ = V((3.4, 0, -1.1)).normalized()
    for i in range(22): a = 2*pi*i/22; ojo_buey(V((cos(a)*(R_-.85), sin(a)*(R_-.85), HT+2.2)), (cos(a)*n_.x, sin(a)*n_.x, n_.z), 1.0, pantalla)
    anillo(R_+.7, HT-.25, .30); baranda(circ(R_+.45, n=90), HT+.42); baranda(circ(3.6), HT+6.75); plato_antena((-2.6, -1.0, HT+9.6), (-.6, -.5, .6), 2.2); barra((-2.6, -1.0, HT+6.8), (-2.6, -1.0, HT+9.4), .16, acero, 12); celosia(HT+7.9, HT+17, 1.1, .3, 1.3, naranja, .05); torno([(.18, 0), (.18, .3), (0, .42)], rojo, 16, (0, 0, HT+17))
    torno([(RT(0)+.9, -.3), (RT(0)+.9, .55), (RT(0)-.6, .95)], osamenta, 160, None, None, True)
# ---- 2. houses that stand on legs (Halley VI)
def _cuerpo_alto(R, L, m, filas, color, zc=8.4):
    Yy = V((0, 1, 0)); co = [(1.2+(R-1.2)*cos(t*pi/2)**.7, 1.25*sin(t*pi/2)) for t in [k/14 for k in range(15)]]; pf = [(0, -L-1.25)]+[(r, -L-h) for r, h in reversed(co)]+[(R+.06, -L+.02), (R+.06, -L+.26), (R, -L+.28)]
    for y in (-L/3, L/3): pf += [(R, y-.13), (R+.05, y-.12), (R+.05, y+.12), (R, y+.13)]
    pf += [(R, L-.28), (R+.06, L-.26), (R+.06, L-.02)]+[(r, L+h) for r, h in co]+[(0, L+1.25)]; torno(pf, m, 144, (0, 0, zc), Yy, True)
    for y in (-L+.14, -L/3, L/3, L-.14): [perno(V((cos(a)*(R+.06), y, zc+sin(a)*(R+.06))), (cos(a), 0, sin(a)), .022, acero) for a in [2*pi*i/64 for i in range(64)]]
    [barra(V((cos(a)*(R+.004), y0, zc+sin(a)*(R+.004))), V((cos(a)*(R+.004), y1, zc+sin(a)*(R+.004))), .020, gris, 6) for a in [2*pi*i/18+.1 for i in range(18)] for y0, y1 in ((-L+.28, -L/3-.13), (-L/3+.13, L/3-.13), (L/3+.13, L-.28))]
    for e_ in (-1, 1):                                                      # plates of the round ends, with their rivets
        for i in range(12): a = 2*pi*(i+.5)/12; tubo([(cos(a)*r, e_*(L+h+.004), zc+sin(a)*r) for r, h in co[:-1]], .018, gris, 6)
        for t_ in (.42, .80): r, h = 1.2+(R-1.2)*cos(t_*pi/2)**.7, 1.25*sin(t_*pi/2); tubo([(cos(a)*r, e_*(L+h+.004), zc+sin(a)*r) for a in [2*pi*i/72 for i in range(72)]], .018, gris, 6, True); [perno((cos(a)*(r+.10), e_*(L+h-.03*(t_ < .5)-.02), zc+sin(a)*(r+.10)), (cos(a)*.5, e_, sin(a)*.5), .020, acero) for a in [2*pi*i/40 for i in range(40)]]
    for s in (-1, 1):
        for b in filas: [ojo_buey(V((s*cos(b)*R, y, zc+sin(b)*R)), (s*cos(b), 0, sin(b)), .46) for y in [(-L+1.3)+(2*L-2.6)*i/max(1, round(L/1.35)) for i in range(round(L/1.35)+1)] if min(abs(y-L/3), abs(y+L/3)) > .78]
    viga([(0, -L+.4, zc-R-.18), (0, L-.4, zc-R-.18)], [(0, 0, 1)]*2, 1.5, .5, acero); [tubo([(x, -L+.2, zc-R*.97), (x, L-.2, zc-R*.97)], r, mm, 12) for x, r, mm in ((-1.15, .16, azul), (1.15, .16, aisla), (1.5, .08, amarillo))]
    for y in [(-L+1.5)+(2*L-3)*i/3 for i in range(4)]:
        for s in (-1, 1):
            x = s*R*.80; torno([(.60, .5), (.64, .45), (.86, -1.4), (.80, -2.2)][::-1] if False else [(.62, 0), (.70, .05), (.92, 2.6), (.5, 3.2)], m, 40, (x, y, zc-R-.55), None, True); torno([(.62, 0), (.36, -.02)], acero, 40, (x, y, zc-R-.55), None, True)
            torno([(.34, .55), (.34, zc-R-.5)], radia, 32, (x, y, 0)); torno([(.50, .50), (.50, .95), (.38, 1.05), (.34, 1.05)], naranja, 32, (x, y, 0), None, True); torno([(1.15, -.10), (1.15, .16), (1.0, .26), (.55, .50), (0, .52)], acero, 40, (x, y, 0)); [perno((x+cos(a)*.9, y+sin(a)*.9, .27), (0, 0, 1), .05, acero) for a in [2*pi*i/8 for i in range(8)]]
            tubo(curva([(x-s*.55, y, zc-R-.45), (x-s*.62, y+.1, zc-R-1.4), (x-s*.50, y+.05, 1.7), (x-s*.42, y, .85)], 8), .05, negro, 8)
        barra((-R*.80, y, zc-R-.35), (R*.80, y, zc-R-.35), .16, acero, 12); torno([(0, 0), (.22, 0), (.18, .06), (0, .07)], lampara, 20, (0, y+.9, zc-R-.43), (0, 0, -1))
    if color: [torno([(R+.004, 0), (R+.03, .01), (R+.03, .49), (R+.004, .5)], color, 144, (0, y, zc), Yy, True) for y in (-L+.6, L-1.1)]
    baranda([(-1.5, -L+.6), (1.5, -L+.6), (1.5, L-.6), (-1.5, L-.6), (-1.5, -L+.6)], zc+sqrt(R*R-2.25)-.05); [caja((0, y, zc+R+.35), (1.6, 1.9, .9), blanco, .06) for y in (-L*.4, L*.45)]
def _alto(): _cuerpo_alto(3.4, 7.6, blanco, (-.05, .62), None)
def _alto_rojo(): _cuerpo_alto(4.9, 5.4, casco_n, (-.22, .36, .86), None, 8.4+.55)
def _alto_puerta():
    """The front of the row: round door, landing and stairs down to the ground."""
    e = V((0, -1, 0)); y = -8.95; puerto(V((0, y+.12, 8.4)), e, 1.10, True, fondo=.7); caja((-.9, y-1.35, 7.12), (4.6, 2.5, .16), acero, .02); baranda([(1.35, y-.2), (1.35, y-2.55), (-3.1, y-2.55)], 7.2); [barra((x, y-2.3, 7.05), (x, y-.10, 5.6), .08, acero, 10) for x in (-1.8, 1.2)]; [barra((x, y-2.45, .0), (x, y-2.45, 7.05), .10, acero, 12) for x in (-3.0, 1.25)]; [torno([(.35, -.05), (.35, .06), (.12, .12)], acero, 20, (x, y-2.45, 0)) for x in (-3.0, 1.25)]
    escalera((-12.4, y-1.35, .02), (-3.2, y-1.35, 7.12), 1.5); [(barra((x, y-2.55, 7.2), (x, y-2.55, 9.1), .04, acero, 10), farol_((x, y-2.55, 9.05))) for x in (-3.1, 1.35)]
def farol_(p): torno([(0, 0), (.16, 0), (.16, .10), (.06, .20), (.0, .2)], lampara, 20, p, (0, -.8, -.6))
def _fuelle_alto():
    """The soft way between two raised houses: straps and folds, as the approved tunnels; 3 m."""
    Yy = V((0, 1, 0)); torno([(1.45+.13*abs(sin(pi*i/8)), -1.5+3.0*i/80) for i in range(81)], tela, 72, (0, 0, 8.4), Yy, True); [torno([(1.45, 0), (1.66, .01), (1.66, .22), (1.45, .23)], acero, 72, (0, y, 8.4), Yy, True) for y in (-1.5, 1.28)]
# ---- 3. walls that throw away the heat: printed ground, wide at the foot, with ribbed plates hung on both faces and the pipe that feeds them in sight
def _radiador():
    A, Hh = 5.6, 17.5; E = lambda z: 1.75-1.25*(z/Hh)**.75                   # half the thickness at each height
    borde = lambda x: Hh-3.4*(abs(x)/A)**2.4                                  # the top is an arch, thick where the wind of years rounds it
    for s in (-1, 1):
        def cara(u, v, s=s): x = -A+2*A*u; z = -.3+(borde(x)+.3)*v; return V((x*(1+.10*(1-max(z, 0)/Hh)**2), s*E(max(z, 0)), z))
        manto(cara, 48, 60, osamenta, False)
    P = lambda x, z, s: V((x*(1+.10*(1-max(z, 0)/Hh)**2), s*E(max(z, 0)), z)); xs_ = [-A+2*A*i/48 for i in range(49)]
    malla('Lomo', [P(x, borde(x), s) for x in xs_ for s in (-1, 1)], [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(48)], osamenta, False)
    for x in (-A, A): zz = [-.3+(borde(x)+.3)*k/60 for k in range(61)]; malla('Canto', [P(x, z, s) for z in zz for s in (-1, 1)], [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(60)], osamenta, False)
    viga([P(x, borde(x)+.10, 0) for x in xs_], [(0, 0, 1)]*49, 1.35, .34, blanco)
    for x in (-A+.05, 0, A-.05):                                              # buttresses, as those of a dam
        zt = borde(min(A, abs(x)))-1.2; zz = [zt*k/40 for k in range(41)]; pf = [(-(E(z)+1.05*(1-z/zt)**1.5+.5), z-(.35 if z == 0 else 0)) for z in zz]; pf += [(-y_, z) for y_, z in reversed(pf)]; n = len(pf)
        v = [V((x*(1+.10*(1-max(z, 0)/Hh)**2)+d, y_, z)) for d in (-.31, .31) for y_, z in pf]; malla('Contrafuerte', v, [(k, (k+1) % n, n+(k+1) % n, n+k) for k in range(n)]+[(k, n-2-k, n-1-k) if False else (k, k+1, n-2-k, n-1-k) for k in range(40)]+[(n+n-1-k, n+n-2-k, n+k+1, n+k) for k in range(40)], osamenta, False)
    W, h, z0 = 2.35, 3.0, 1.35
    for s in (-1, 1):
        for cx in (-4.15, -1.62, 1.62, 4.15):
            n = 4 if abs(cx) > 2 else 5
            for k in range(n):
                zc = z0+(h+.12)*k+h/2; y = E(zc); y2 = E(zc+1); inc = atan2(y-y2, 1)*s; R_ = Matrix.Rotation(inc, 3, 'X'); c = V((cx*1.03, s*(y+.20), zc)); w = W if abs(cx) < 2 else 2.1
                caja(c, (w, .10, h-.10), radia, .02, R_); [caja(c+R_@V((-w/2+.14+(w-.28)*i/8, s*.13, 0)), (.05, .20, h-.34), radia, 0, R_) for i in range(9)]
                [barra(c+R_@V(((-w/2+.05) if cx < 0 else (w/2-.05), s*.25, d)), c+R_@V(((.40 if cx > 0 else -.40)-c.x, s*.25, d)), .055, m, 10) for d, m in ((-h/2+.22, azul), (h/2-.22, rojo)) if abs(cx) > 2 or k == 4]
                [barra(c+R_@V((q_*w*.38, -s*.32, 0)), c+R_@V((q_*w*.38, 0, 0)), .06, acero, 8) for q_ in (-1, 1)]
    for s in (-1, 1):
        for sx, m in ((-1, azul), (1, rojo)): tubo(curva([(sx*.62, s*3.0, .9), (sx*.60, s*2.75, 1.5), (sx*.47, s*(E(3)+.48), 2.6), (sx*.47, s*(E(6)+.45), 6), (sx*.47, s*(E(9)+.45), 9), (sx*.47, s*(E(12)+.45), 12), (sx*.47, s*(E(15.8)+.45), 15.8)], 10), .13, m, 14)
    [caja((0, s*3.1, .5), (2.4, 1.3, 1.1), blanco, .08) for s in (-1, 1)]; [rueda((.0, s*3.80, .62), (0, s, 0), .26, rojo) for s in (-1, 1)]
# ---- 4. where the air of Mars becomes fuel and oxygen: a tower of the size of a launcher's floors, and round tanks
def _planta():
    P6, W = 6.1, 12.2; n = 6; H = n*P6; h = W/2
    for x, y in ((-h, -h), (h, -h), (h, h), (-h, h)): viga([(x, y, -.1), (x, y, H)], [(1, 0, 0)]*2, .5, .5, naranja); caja((x, y, .15), (1.5, 1.5, .5), osamenta, .05)
    for k in range(1, n+1):
        z = k*P6; c = [(-h, -h), (h, -h), (h, h), (-h, h)]; [viga([(*c[i], z), (*c[(i+1) % 4], z)], [(0, 0, 1)]*2, .34, .42, naranja) for i in range(4)]; [caja((0, s*(h-1.0), z+.24), (W, 2.0, .08), acero, .01) for s in (-1, 1)]; [caja((s*(h-1.0), 0, z+.24), (2.0, W-4, .08), acero, .01) for s in (-1, 1)]; baranda([*c, c[0]], z+.27)
    for k in range(n):
        for i, (a, b) in enumerate((((-h, -h), (h, -h)), ((h, -h), (h, h)), ((h, h), (-h, h)), ((-h, h), (-h, -h)))): m_ = V(((a[0]+b[0])/2, (a[1]+b[1])/2, (k+1)*P6)); [viga([(*p, k*P6), m_], [(0, 0, 1)]*2, .2, .2, naranja) for p in (a, b)]
    for x, y, r, z, m in ((-2.4, -1.6, 1.7, 31, blanco), (1.9, -2.3, 1.25, 27, tanque_m), (1.6, 1.9, 1.8, 34, aisla)): torno([(r, 0), (r, z-r*.8)]+[(r*cos(t), z-r*.8+r*.8*sin(t)) for t in [pi/2*i/8 for i in range(1, 9)]], m, 56, (x, y, .02)); [torno([(r, zz), (r+.09, zz+.02), (r+.09, zz+.22), (r, zz+.24)], acero, 56, (x, y, 0), None, True) for zz in range(3, int(z)-2, 4)]
    for i in range(4): x = -h+1.7+i*2.95; torno([(1.30, 0), (1.38, .05), (1.38, 1.2), (1.22, 1.3)], blanco, 40, (x, -h-.62, H-3.4), (0, -1, 0), True); torno([(1.22, .5), (0, .55)], negro, 40, (x, -h-.62, H-3.4), (0, -1, 0), True); [barra((x, -h-1.35, H-3.4), V((x+cos(a)*1.2, -h-1.35, H-3.4+sin(a)*1.2)), .10, acero, 6) for a in [2*pi*j/7 for j in range(7)]]; barra((x, -h-.7, H-3.4), (x, h*.2, H-3.4), .5, aisla, 20)
    [tubo(curva([(x, -h-.5, .4), (x, -h-.5, 6), (x, -h-.5, 24-3*i), (x, -h-.2, 26-3*i), (x, -h+2.6, 26.4-3*i)], 8), r, m, 12) for i, (x, r, m) in enumerate(((-4.6, .22, azul), (-3.9, .16, amarillo), (-3.2, .22, aisla)))]
    for k in range(n): s = 1 if k % 2 else -1; escalera((h+1.0, -s*4.0, k*P6+(.02 if k == 0 else .3)), (h+1.0, s*4.0, (k+1)*P6+.3), 1.2); caja((h+1.0, s*4.9, (k+1)*P6+.22), (2.0, 1.9, .12), acero, .01)
    celosia(H, H+9, 2.4, 1.6, 1.6, naranja, .06, (-3, 3)); viga([(-9, 3, H+9.1), (13, 3, H+9.1)], [(0, 0, 1)]*2, .5, .6, naranja); barra((11.5, 3, H+8.8), (11.5, 3, H+2.5), .03, negro, 6); caja((11.5, 3, H+2.2), (.7, .7, .7), amarillo, .05); torno([(.16, 0), (.16, .3), (0, .4)], rojo, 16, (-3, 3, H+9.4))
def _esfera():
    R, zc = 7.0, 9.0; torno([(R*sin(pi*k/64), zc-R*cos(pi*k/64)) for k in range(65)], aisla, 160, None, None, True)
    for g in (35, 62, 118, 145): z, r = zc-R*cos(radians(g)), R*sin(radians(g)); torno([(r-.02, z-.06), (r+.05, z-.05), (r+.05, z+.05), (r-.02, z+.06)], gris, 144, None, None, True)
    torno([(R, zc-.5), (R+.05, zc-.48), (R+.05, zc+.48), (R, zc+.5)], naranja, 144, None, None, True)
    for i in range(10): a = 2*pi*i/10; barra((cos(a)*(R-.2), sin(a)*(R-.2), -.05), (cos(a)*(R-.2), sin(a)*(R-.2), zc), .30, blanco, 20); b = 2*pi*(i+1)/10; [barra((cos(p)*(R-.2), sin(p)*(R-.2), .8), (cos(r_)*(R-.2), sin(r_)*(R-.2), 6.4), .06, acero, 8) for p, r_ in ((a, b), (b, a))]; torno([(.75, -.05), (.75, .18), (.35, .3)], osamenta, 24, (cos(a)*(R-.2), sin(a)*(R-.2), 0))
    N = 60; an = [radians(-150)+radians(175)*i/N for i in range(N+1)]; zz = [.3+(zc+R-.5)*i/N for i in range(N+1)]; rr = [max(sqrt(max(0, R*R-(z-zc)**2)), 1.2 if z > zc else R)+.55 for z in zz]; ps = [V((cos(a)*r, sin(a)*r, z)) for a, r, z in zip(an, rr, zz)]; viga(ps, [(0, 0, 1)]*(N+1), .95, .10, acero); [tubo([p+V((cos(a)*.45, sin(a)*.45, h)) for p, a in zip(ps, an)], .03, naranja, 8) for h in (.95, .5)]; [barra(ps[i]+V((cos(an[i])*.45, sin(an[i])*.45, 0)), ps[i]+V((cos(an[i])*.45, sin(an[i])*.45, .95)), .025, naranja, 6) for i in range(0, N+1, 3)]
    caja((0, 0, zc+R+.05), (3.0, 3.0, .12), acero, .02); baranda([(-1.5, -1.5), (1.5, -1.5), (1.5, 1.5), (-1.5, 1.5), (-1.5, -1.5)], zc+R+.1); barra((0, 0, zc+R), (0, 0, zc+R+1.6), .22, acero, 20)
# ---- 5. the great hall: ice in cloth, bags of soil at its foot
RS, HS = 21., 19.
def _gran_salon():
    per = cascaron(RS, .8, 5.6, HS, RS-.7, 3.0); carpa(per, 36, .62, hielo_m, correa, hoops=(.22, .38, .54, .70, .85), nv=120, ancho=.34, vert=6)
    torno([(RS-1.6, .0), (RS-.2, .02), (RS-.1, .12), (RS-.1, .95), (RS-.5, 1.1)], blanco, 220, None, None, True); torno([(3.0, HS-.35), (3.4, HS-.1), (3.4, HS+.5), (3.0, HS+.7), (2.8, HS+2.1), (3.1, HS+2.3), (2.4, HS+3.0), (0, HS+3.6)], blanco, 96, None, None, True); [ojo_buey(V((cos(a)*2.92, sin(a)*2.92, HS+1.4)), (cos(a), sin(a), 0), .42) for a in [2*pi*i/12 for i in range(12)]]; baranda(circ(3.25), HS+.6)
    for zc, r in ((3.0, RS+.42), (6.75, RS+.66)): [ojo_buey(V((cos(a)*r, sin(a)*r, zc)), (cos(a), sin(a), 0), .72) for a in [2*pi*(i+.5)/36 for i in range(36)]]
# ---- 6. pipes over the ground, and the arch where they let the road pass
def _ducto():
    for y in (-5.98, -.02+0, 5.98)[:2]: [barra((x, y, -.05), (x, y, 3.3), .13, acero, 12) for x in (-1.2, 1.2)]; viga([(-1.6, y, 3.2), (1.6, y, 3.2)], [(0, 0, 1)]*2, .28, .28, acero); barra((-1.2, y, .3), (1.2, y, 3.0), .05, acero, 8); [torno([(.42, -.05), (.42, .1), (.2, .2)], osamenta, 20, (x, y, 0)) for x in (-1.2, 1.2)]
    for x, r, m in ((-1.05, .34, aisla), (-.25, .26, tanque_m), (.40, .26, aisla), (1.0, .13, amarillo), (1.32, .13, rojo)): tubo([(x, -6.0, 3.34+r), (x, 6.0, 3.34+r)], r, m, 20); [torno([(r, 0), (r+.05, .01), (r+.05, .09), (r, .1)], acero, 24, (x, y, 3.34+r), (0, 1, 0), True) for y in (-5.7, -2.7, .3, 3.3)]
def _bombas():
    """The house of pumps: every pipe of the row begins and ends in one of these."""
    caja((0, 0, 1.15), (4.2, 3.0, 2.3), blanco, .10); caja((0, 0, .08), (4.8, 3.6, .26), osamenta, .05); [caja((x, -1.51, 1.1), (.95, .05, 1.5), gris, .02) for x in (-1.2, 0)]; barra((1.3, -1.45, 1.2), (1.3, -1.72, 1.2), .07, acero, 12); rueda((1.3, -1.70, 1.2), (0, -1, 0), .36, rojo); [barra((-1.6, y, 2.3), (1.6, y, 2.3), .06, acero, 8) for y in (-1.2, 1.2)]
    for x, r, m in ((-1.05, .34, aisla), (-.25, .26, tanque_m), (.40, .26, aisla), (1.0, .13, amarillo), (1.32, .13, rojo)): z = 3.34+r; tubo(curva([(x, -.55, 2.2), (x, -.55, z-.75), (x, -.33, z-.22), (x, .2, z), (x, .9, z), (x, 2.4, z)], 8), r, m, 20); torno([(r, 0), (r+.09, .01), (r+.09, .12), (r, .13)], acero, 24, (x, -.55, 2.28), None, True)
# ---- 7. the next tower, being printed
def _obra():
    H2 = 19.; Pn = lambda a, z, d=0.: V((cos(a)*(RT(z)+d), sin(a)*(RT(z)+d), z))
    for s in (-1, 1):
        for i in range(NR): a0 = 2*pi*i/NR; top = H2-2.5*(.5+.5*sin(a0*2+s)); pz = [top*j/26 for j in range(27)]; viga([Pn(a0+s*GT*z/HT, z, .1*s) for z in pz], [(cos(a0+s*GT*z/HT), sin(a0+s*GT*z/HT), 0) for z in pz], .46, .56, osamenta)
    torno([(RT(0)+.9, -.3), (RT(0)+.9, .55), (RT(0)-.6, .95)], osamenta, 120, None, None, True); torno([(RT(z)-1.9, z) for z in [1+k for k in range(10)]]+[(RT(9.5)-2.2, 10.2)], tela, 96, None, None, True)
def _grua():
    H = 37.; celosia(0, H, 2.6, 2.2, 2.4, naranja, .10); caja((0, 0, .3), (5, 5, .8), osamenta, .06); caja((0, 0, H+.9), (3.0, 3.0, 1.8), blanco, .15); ojo_buey((0, -1.52, H+1.0), (0, -1, 0), .5)
    for z in (1.9, 3.4): viga([(-9, 0, H+z-.2), (24, 0, H+z-.2)], [(0, 0, 1)]*2, .18, .18, naranja)
    [(barra((x, 0, H+1.7), (x+1.5, 0, H+3.2), .06, naranja, 6), barra((x+1.5, 0, H+3.2), (x+3, 0, H+1.7), .06, naranja, 6)) for x in range(-9, 24, 3)]; caja((-7.6, 0, H+.7), (2.6, 1.9, 2.0), gris, .1); barra((0, 0, H+1.8), (0, 0, H+8), .22, naranja, 10); [barra((0, 0, H+7.9), (x, 0, H+3.3), .05, negro, 6) for x in (-8.5, 12, 22)]
    x = 13.; caja((x, 0, H+1.3), (1.5, 1.2, .8), blanco, .08); barra((x, 0, H+1.0), (x, 0, 19.6), .26, acero, 14); torno([(.10, 0), (.5, .7), (.5, 1.8), (.3, 2.0)], amarillo, 24, (x, 0, 18.0)); tubo(curva([(x-.4, .3, H+1.4), (x-3, .5, H+.2), (5, .5, H-.4), (1.6, .4, H+.6)], 10), .16, negro, 10)
# ---- 8. far away: the port
def _mastil(): celosia(-1, 120, 8, 2.2, 6.0, blanco, .28); barra((0, 0, 119), (0, 0, 138), .5, blanco, 10); torno([(.9, 0), (.9, 1.2), (0, 1.8)], rojo, 16, (0, 0, 137.5))
# ---- 9. the carrier: tracks under a deck, as the one that takes rockets to their pad
def _oruga():
    LX, LY = 5.2, 7.4
    for sx in (-1, 1):
        for sy in (-1, 1):
            c = V((sx*LX, sy*LY, 0)); pf = [(-2.6, .75), (-2.35, 1.35), (-1.5, 1.72), (1.5, 1.72), (2.35, 1.35), (2.6, .75), (2.1, .12), (1.6, .0), (-1.6, .0), (-2.1, .12)]
            for k in (-.95, .95):
                P = [V((c.x+k, c.y+a, b)) for a, b in pf]; pp = [P[i].lerp(P[(i+1) % 10], j/5) for i in range(10) for j in range(5)]; m0 = V((c.x+k, c.y, .85)); viga(pp, [p-m0 for p in pp], 1.0, .16, acero, True); [caja(p+(p-m0).normalized()*.10 if p.z > .3 else p+V((0, 0, .02)), (1.12, .30, .12), acero, .01, Matrix.Rotation(atan2((p-m0).z, (p-m0).y)-pi/2, 3, 'X')) for p in pp[::2] if p.z > .3]; [torno([(.55, -.35), (.55, .35)], gris, 28, (c.x+k, c.y+y, .72), (1, 0, 0)) for y in (-1.7, -.55, .55, 1.7)]
            caja((c.x, c.y, 1.0), (1.2, 3.0, .7), blanco, .08); barra((c.x, c.y, 1.2), (c.x, c.y, 2.7), .55, acero, 24)
    caja((0, 0, 3.0), (12.6, 18.6, .9), blanco, .12); [caja((0, s*9.33, 3.0), (12.0, .05, .30), naranja, .01) for s in (-1, 1)]; [caja((s*6.33, 0, 3.0), (.05, 18.0, .30), naranja, .01) for s in (-1, 1)]; baranda([(-6.1, -9.1), (6.1, -9.1), (6.1, 9.1), (-6.1, 9.1), (-6.1, -9.1)], 3.45, m=amarillo)
    for x in (-5.0, 5.0): caja((x, -7.9, 4.5), (2.0, 2.0, 2.2), blanco, .14); caja((x, -8.92, 4.8), (1.6, .04, .8), vidrio, .02)
    R = 2.6; torno([(0, -6.6)]+[(R*sin(t), -5.4-1.2*cos(t)) for t in [pi/2*i/10 for i in range(1, 11)]]+[(R, 5.4)]+[(R*cos(t), 5.4+1.2*sin(t)) for t in [pi/2*i/10 for i in range(1, 10)]]+[(0, 6.6)], blanco, 96, (0, .8, 3.45+.5+R), (0, 1, 0), True); [caja((0, y, 3.9), (4.4, .7, 1.4), naranja, .05) for y in (-3.4, 5.0)]; [torno([(R+.003, 0), (R+.04, .01), (R+.04, .24), (R+.003, .25)], acero, 96, (0, y, 3.95+R), (0, 1, 0), True) for y in (-3.5, 4.9)]
