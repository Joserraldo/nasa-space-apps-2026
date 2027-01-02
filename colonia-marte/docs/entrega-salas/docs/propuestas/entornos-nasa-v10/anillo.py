"""The ring house. The shape comes from seccion.py; hands and colours from the approved colony. Runs inside exterior.py, after entornos-nasa-v9/piezas.py."""
_sp = _u.spec_from_file_location('seccion10', str(AQ10/'seccion.py')); SE = _u.module_from_spec(_sp); _sp.loader.exec_module(SE); BA = [2*pi*k/SE.NB for k in range(SE.NB)]; MB = pi/SE.NB
exec(_p6[_p6.index('def _celdas'):_p6.index('# ---- air and fuel')]); BORR = int(W2) < 1500          # draft: coarser tiles and cushions
ceram = mat('Ceramic', '#efe4d3', '#e2d4bf', escala=1.4, relieve=.05, gasto='#b9a58e', polvo=.35, rough=.5); grafito = mat('Graphite', '#3a3436', '#453e3f', escala=5, relieve=.06, gasto='#7d706a', polvo=.3, rough=.5, metal=.25); luz_l = mat('Line light', '#ffe2b4', brilla=True, fuerza=9.); cueva = mat('Printed cave', '#e9d3b6', '#d9bd9a', escala=1.6, relieve=.30, gasto='#c79a72', polvo=.25); bandas(cueva, .075)
teja_m = mat('Fired tile', '#c08a63', '#a8714d', escala=3.2, relieve=.35, gasto='#e0b890', polvo=.30, rough=.78)
def _colores():
    t = teja_m.node_tree; L = t.links.new; pb = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); c0 = pb.inputs['Base Color'].links[0].from_socket; a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'teja'; mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[0].default_value = .68; L(c0, mx.inputs[6]); L(a.outputs[0], mx.inputs[7]); L(mx.outputs[2], pb.inputs['Base Color'])
_colores(); vid = bpy.data.materials.new('Real glass'); vid.use_nodes = True; _p = vid.node_tree.nodes['Principled BSDF']; _p.inputs['Base Color'].default_value = (.93, .97, 1, 1); _p.inputs['Roughness'].default_value = .03; _p.inputs['Alpha'].default_value = .16
PAL = ['#b5714b', '#c4845a', '#a9633f', '#cf9569', '#b97a55', '#9d5a3b', '#d8a67c', '#be7a50', '#a66a4c']
def _tejas():
    """Fired plates of the soil of the place, laid as on a roof: each covers the one below. They follow the line of the arches."""
    na, ns, nc = (1440, 220, 34) if BORR else (3072, 380, 34); a = np.linspace(0, 2*pi, na, endpoint=False); u = SE.u_de(a); e_ = SE.e_de(a); RE, zE = SE.borde(u, e_); s = np.linspace(0, 1, 900); w = 1-(1-s)**1.0
    Rg = RE[None]+(SE.RI-RE[None])*(s[:, None]**1.7); Zg = SE.techo(np.broadcast_to(u, Rg.shape), Rg, e_); dl = np.hypot(np.diff(Rg, axis=0), np.diff(Zg, axis=0)); lo = np.concatenate([np.zeros((1, na)), np.cumsum(dl, 0)]); lo /= lo[-1]
    q_ = np.linspace(0, 1, ns); R_ = np.stack([np.interp(q_, lo[:, i], Rg[:, i]) for i in range(na)], 1); Z_ = np.stack([np.interp(q_, lo[:, i], Zg[:, i]) for i in range(na)], 1)
    c = np.minimum((q_*nc).astype(int), nc-1); fr = q_*nc-c; RM = np.array([R_[c == k].mean() for k in range(nc)]); nt = np.maximum(SE.NB, np.round(2*pi*RM/.50/SE.NB)*SE.NB); ar = a[None]/(2*pi)*nt[c][:, None]+.5*(c[:, None] % 2); it = np.floor(ar); lx = ar-it
    h = .024*(1-fr)[:, None]-.020*np.exp(-((np.minimum(lx, 1-lx)*.50)/.016)**2)+.006*np.sin(lx*pi); dR, dZ = np.gradient(R_, axis=0), np.gradient(Z_, axis=0); m = np.hypot(dR, dZ)+1e-9; nR, nZ = dZ/m, -dR/m; R_ = R_+nR*h; Z_ = Z_+nZ*h
    v = np.stack([np.cos(a)[None]*R_, np.sin(a)[None]*R_, Z_], -1).reshape(-1, 3); i = np.arange(na*ns).reshape(ns, na); f = np.stack([i[:-1], np.roll(i[:-1], -1, 1), np.roll(i[1:], -1, 1), i[1:]], -1).reshape(-1, 4); d = bpy.data.meshes.new('Tejas'); d.from_pydata(v.tolist(), [], f.tolist()); d.materials.append(teja_m); d.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    key = (np.sin(it*12.9898+c[:, None]*78.233)*43758.5453) % 1; pal = np.array([T['lin'](x) for x in PAL]); col = pal[(key*len(PAL)).astype(int) % len(PAL)]; alto = np.clip(Z_/8, 0, 1)[..., None]; col = col*(1-.34*alto)+np.array(T['lin']('#e6c8a2'))*.34*alto
    at = d.attributes.new('teja', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([col, np.ones(col.shape[:2]+(1,))], -1).reshape(-1).astype('f4')); o = bpy.data.objects.new('Tejas', d); sc.collection.objects.link(o)
def P_(a, R, z): return V((cos(a)*R, sin(a)*R, z))
TT = [sin(pi/2*x) for x in np.linspace(-1, 1, 97)]
def orilla(k, t): a = (0 if k == SE.KE else BA[k])+t*SE.UM*MB; r, z = SE.borde(np.array(t*SE.UM*.99999), float(k == SE.KE)); return P_(a, float(r), float(z) if abs(t) < 1 else .05)
RW = lambda t: float(SE.borde(np.array(t*SE.UM*.99999), 1.)[0])-2.05                  # wall of the way in: the same line as its arch, two metres behind
def adentro(k, t):
    if k == SE.KE: return P_(t*.75*MB, RW(t), float(SE.arco(np.array(t), 3.95)))
    return P_(BA[k]+t*SE.UI*MB, SE.RV, float(SE.arco(np.array(t), 3.80)))
def barrido(ps, nor, perfil, m):
    """A beam whose section is `perfil`: (out, up) pairs round the line."""
    k, n = len(ps), len(perfil); v = []
    for i in range(k): d = (ps[min(i+1, k-1)]-ps[max(i-1, 0)]).normalized(); n_ = (nor[i]-nor[i].dot(d)*d).normalized(); w = n_.cross(d); v += [ps[i]+n_*a+w*b for a, b in perfil]
    f = [(i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j) for i in range(k-1) for j in range(n)]+[tuple(range(n)), tuple((k-1)*n+j for j in reversed(range(n)))]; return T['liso_por_angulo'](malla('Borde', v, f, m), 40)
RED = [(.20*(1 if cos(t) > 0 else -1)*abs(cos(t))**.55, .24*(1 if sin(t) > 0 else -1)*abs(sin(t))**.55) for t in [2*pi*i/20 for i in range(20)]]
def _arco(K=0):
    """One arch, made round angle 0: edge beam, the cave behind it, its line of light."""
    orilla_, adentro_ = globals()["orilla"], globals()["adentro"]; orilla = lambda _, t: orilla_(K, t); adentro = lambda _, t: adentro_(K, t); ps = [orilla(0, t) for t in TT]; ps = [ps[0]-V((0, 0, .45))]+ps+[ps[-1]-V((0, 0, .45))]; no = [V((cos(a), sin(a), 0)) for a in [0]+[t*SE.UM*MB for t in TT]+[0]]; barrido(ps, no, RED, ceram)
    n = 26; v = []; ba_ = V((0, 0, -.5))
    for j in range(n+1): s = j/n; f_ = [orilla(0, t).lerp(adentro(0, t), s)+V((0, 0, .34*sin(pi*s)*(1-t*t))) for t in TT]; v += [f_[0]+ba_]+f_+[f_[-1]+ba_]          # its sides go down into the ground
    N_ = len(TT)+2; malla('Cueva', v, [(j*N_+i, (j+1)*N_+i, (j+1)*N_+i+1, j*N_+i+1) for j in range(n) for i in range(N_-1)], cueva); tt = [x*.86 for x in TT]; tubo([orilla(0, t).lerp(adentro(0, t), .20)+V((0, 0, .34*sin(pi*.2)*(1-t*t)-.02)) for t in tt], .035, luz_l, 8); [barra(orilla(0, t).lerp(adentro(0, t), .2)+V((0, 0, .2*(1-t*t)+.12)), orilla(0, t).lerp(adentro(0, t), .2)+V((0, 0, .2*(1-t*t)-.06)), .05, grafito, 10) for t in [x*.8 for x in (-1, -.5, 0, .5, 1)]]
    for s in (-1, 1): a = s*SE.UM*MB; p = P_(a, 14.75, 0); caja(p+V((0, 0, .02)), (1.1, .95, .36), basalto, .05, Matrix.Rotation(a, 3, 'Z')); [torno([(.045, 0), (.045, .05), (.028, .06), (.028, .13), (0, .14)], acero, 8, p+Matrix.Rotation(a, 3, 'Z')@V((x, y, .2))) for x in (-.42, .42) for y in (-.36, .36)]
VEN = [(0, 1., 2.40), (-1.28, 1., 2.38), (1.28, 1., 2.38), (-2.44, .60, 1.98), (2.44, .60, 1.98)]        # along the wall, how tall, middle
def _pared(hueca=True):
    """The wall of metal that holds the air, with its windows: small, because each holds the whole push of the air."""
    nx, nz = (220, 80) if BORR else (420, 150); v = []; to = [-1+2*i/nx for i in range(nx+1)]
    for j in range(nz+1): v += [P_(t*SE.UI*MB, SE.RV, -.2+(float(SE.arco(np.array(t), 3.84))+.2)*j/nz) for t in to]
    def sirve(i, j):
        if not hueca: return True
        p = (v[j*(nx+1)+i]+v[(j+1)*(nx+1)+i+1])/2; x = atan2(p.y, p.x)*SE.RV; return not any((abs(x-b)/(FM.AV+.03))**4+(abs(p.z-z)/(FM.HV*h+.03))**4 < 1 for b, h, z in VEN)
    malla('Pared', v, [(j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i) for j in range(nz) for i in range(nx) if sirve(i, j)], ceram); barrido([P_(t*SE.UI*MB, SE.RV+.05, float(SE.arco(np.array(t), 3.74))) for t in TT], [V((cos(t*SE.UI*MB), sin(t*SE.UI*MB), 0)) for t in TT], [(a*.35, b*.35) for a, b in RED], grafito)
    if not hueca: return
    for b, h, z in VEN:
        a = b/SE.RV; M = Matrix.Translation(P_(a, SE.RV+.015, z))@Matrix.Rotation(a+pi/2, 4, 'Z')@Matrix.Diagonal((1, 1, h, 1)); an = set(sc.objects); ventana_(vid); anillo_m([(-.01, .10), (-.01, -.07), (.03, -.10), (.10, -.07), (.13, .02)], ceram); [o.data.transform(M) for o in sc.objects if o not in an]
    ba = [P_(x/SE.RV, SE.RV+.30, 1.05) for x in np.linspace(-2.7, 2.7, 40)]; tubo(ba, .024, naranja, 8); [barra(P_(x/SE.RV, SE.RV+.30, 1.05), P_(x/SE.RV, SE.RV-.02, 1.05), .016, naranja, 8) for x in np.linspace(-2.7, 2.7, 6)]
def _vacia(): _pared(False)
def _arco_e(): _arco(SE.KE)
# ---- the way in: the same wall, the same outline as the windows, under the same roof
def contorno(e, n=96, w=.62, h=1.02): return [((w+e)*abs(cos(t))**.5*(1 if cos(t) > 0 else -1), (h+e)*abs(sin(t))**.5*(1 if sin(t) > 0 else -1)) for t in [2*pi*(i+.5)/n for i in range(n)]]
def aro(ps, m, M, w=.62, h=1.02, ang_=35): Q = [[V((x, y, z)) for x, z in contorno(e, w=w, h=h)] for e, y in ps]; n = 96; o = T['liso_por_angulo'](malla('Aro', [p for q_ in Q for p in q_], [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for k in range(len(ps)-1) for i in range(n)], m), ang_); o.data.transform(M); return o
ZH = .95+1.10                                                                 # middle of the door over the ground
def _entrada10():
    nx, nz = 200, 70; to = [-1+2*i/nx for i in range(nx+1)]; v = [P_(t*.75*MB, RW(t), -.2+(float(SE.arco(np.array(t), 3.99))+.2)*j/nz) for j in range(nz+1) for t in to]; malla('Pared', v, [(j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i) for j in range(nz) for i in range(nx)], ceram)
    barrido([P_(t*.75*MB, RW(t)+.05, float(SE.arco(np.array(t), 3.89))) for t in TT], [V((1, 0, 0))]*len(TT), [(a*.35, b*.35) for a, b in RED], grafito); R_ = RW(0); M = Matrix.Translation((R_, 0, ZH))@Matrix.Rotation(pi/2, 4, 'Z')
    aro([(.0, .30), (.0, -.10), (.05, -.16), (.15, -.16), (.20, -.10), (.22, .1)], ceram, M); aro([(-.005, -.02), (-.005, -.085), (-.035, -.085), (-.035, -.02)], grafito, M); aro([(-.035, -.04), (-.05, -.075), (-.09, -.085), (-.30, -.10), (-.56, -.105)], ceram, M); malla('Hoja', [M@V((x, -.10, z)) for x, z in contorno(-.50)], [tuple(range(96))], ceram, False)
    [perno(M@V((x, -.16, z)), (1, 0, 0), .014, acero) for x, z in contorno(.10)[::4]]; f = M@V((0, -.10, .48)); torno([(.20, -.01), (.20, .035), (.165, .05), (.155, .02)], grafito, 48, f, (1, 0, 0), True); torno([(.157, .022), (0, .028)], lampara, 48, f, (1, 0, 0), True); [perno(f+V((.03, cos(a)*.182, sin(a)*.182)), (1, 0, 0), .007, acero) for a in [2*pi*i/16 for i in range(16)]]
    rc = M@V((0, -.10, -.12)); rueda(rc, (1, 0, 0), .20, rojo); [barra(rc+V((.03, 0, 0)), M@V((x, -.095, z)), .014, acero, 8) for x, z in ((-.50, -.12), (.50, -.12), (-.36, -.80), (.36, -.80))]
    barra(M@V((-.40, -.20, -.30)), M@V((-.40, -.20, .22)), .018, naranja, 10); [barra(M@V((-.40, -.20, z)), M@V((-.40, -.09, z)), .014, naranja, 8) for z in (-.28, .20)]                # it opens inwards, so the air shuts it: no hinge to be seen, only a handle
    for s_ in (-1, 1):
        a = s_*2.05/15.6; t = a/(.75*MB); r_ = RW(t); no = V((cos(a), sin(a), 0)); da_ = .01; tg = (P_(a+da_, RW((a+da_)/(.75*MB)), 0)-P_(a-da_, RW((a-da_)/(.75*MB)), 0)).normalized(); gi = atan2(tg.y, tg.x); M2 = Matrix.Translation(P_(a, r_+.03, 2.35))@Matrix.Rotation(gi, 4, 'Z')@Matrix.Diagonal((1, 1, .62, 1)); an = set(sc.objects); ventana_(lampara if 0 else vidrio_c); anillo_m([(-.01, .10), (-.01, -.07), (.03, -.10), (.10, -.07), (.13, .02)], ceram); [o.data.transform(M2) for o in sc.objects if o not in an]
    # a ramp with a landing, closed below: dust that falls from the boots is swept off it, it does not fall through
    L0, L1 = R_+1.75, R_+1.75+5.6; an = set(sc.objects); w = .95
    malla('Rampa', [V((x, y*w, z)) for y in (-1, 1) for x, z in ((R_-.02, .90), (L0, .90), (L1, .02), (L1, -.25), (R_-.02, -.25))], [(0, 1, 6, 5), (1, 2, 7, 6), (2, 3, 8, 7), (4, 3, 2, 1, 0), (5, 6, 7, 8, 9)], cueva, False)
    for i in range(1, 27): x = L0+(L1-L0)*i/27; z = .90-.88*i/27; barra((x, -w+.14, z+.006), (x, w-.14, z+.006), .012, grafito, 6)
    for y in (-w, w): pr = [V((R_, y, .90)), V((L0, y, .90)), V((L1, y, .03))]; viga([p+V((0, 0, .02)) for p in pr], [V((0, 0, 1))]*3, .16, .16, ceram); al = curva([pr[0]+V((.25, 0, .92)), pr[1]+V((-.25, 0, .92)), pr[1]+V((.35, 0, .87)), pr[2]+V((-.30, 0, .97)), pr[2]+V((-.02, 0, .85)), pr[2]+V((.0, 0, .55)), pr[2]+V((-.28, 0, .48))], 8); tubo(al, .026, naranja, 10); [barra((x, y, zr), (x, y, zr+.92), .020, naranja, 8) for x, zr in [(R_+.25, .9), (R_+1.1, .9)]+[(L0+.25+q3*1.27, .90-.88*(.25+q3*1.27)/5.6) for q3 in range(5)]]
# ---- what is seen from outside through the glass
def cuarto(): an = set(sc.objects); da = .70*MB; pf = [(12.497, .86), (8.5, .86), (8.0, 1.3), (7.9, 2.6), (8.3, 3.9), (9.4, 4.7), (11.2, 4.75), (12.497, 4.4)]; n = 30; [malla('Cuarto', [P_(-da+2*da*i/n, r, z) for r, z in pf[j:j+2] for i in range(n+1)], [(i, i+1, n+2+i, n+1+i) for i in range(n)], madera if j == 0 else crema) for j in range(7)]; [malla('Lado', [P_(s*da, r, z) for r, z in pf], [tuple(range(8))], forro, False) for s in (-1, 1)]; return an
def planta_(p, r, s=0):
    g = Random(s); torno([(.13*r, 0), (.17*r, .26*r), (.15*r, .27*r), (0, .25*r)], ladrillo, 24, p)
    for i in range(16): a = i*2.4; e = V((cos(a), sin(a), g.uniform(.8, 2.2))).normalized(); b = p+V((0, 0, .25*r)); q2 = b+e*r*g.uniform(.5, .95); w = e.cross(V((0, 0, 1))).normalized()*.13*r; m_ = b.lerp(q2, .6); barra(b, q2, .008*r, hoja[1], 5); malla('Hoja', [b.lerp(q2, .3), m_+w, q2+V((0, 0, -.06*r)), m_-w], [(0, 1, 2, 3)], hoja[i % 3])
def lampara_(p, L): barra(p, p+V((0, 0, L)), .008, grafito, 6); torno([(.04, .20), (.10, .16), (.24, .0), (.22, .0), (.0, .10)], mostaza, 32, p, None, True); torno([(0, .02), (.07, .05), (0, .13)], luzc, 16, p, None, True)
def _sala10():
    cuarto(); c = P_(0, 11.0, .86); torno([(.28, 0), (.28, .03), (.05, .06), (.05, .68), (.70, .70), (.72, .74), (0, .745)], madera, 48, c); [torno([(.02, 0), (.19, .0), (.20, .36), (.21, .44), (0, .46)], (teja, mostaza, ladrillo, teja)[i], 28, c+V((cos(a)*1.02, sin(a)*1.02, 0))) for i, a in enumerate((.4, 1.9, 3.5, 5.2))]
    lampara_(c+V((0, 0, 1.75)), 2.1); planta_(P_(-.16, 11.6, .86), 1.15, 1); planta_(P_(.19, 11.2, .86), 1.4, 2); torno([(.05, 0), (.06, .10), (0, .10)], coral, 16, c+V((.3, .2, .745))); torno([(.15, 0), (.20, .07), (.18, .07), (0, .02)], ceram, 24, c+V((-.15, -.1, .745)))
    for z in (1.9, 2.35, 2.8): viga([P_(x, 8.18, z) for x in np.linspace(-.16, .16, 9)], [V((0, 0, 1))]*9, .28, .035, madera); g = Random(int(z*10)); [caja(P_(x, 8.25, z+.14), (.17, .045, .24+g.uniform(-.05, .03)), g.choice((teja, mostaza, ladrillo, crema, coral)), .004, Matrix.Rotation(x, 3, 'Z')) for x in np.arange(-.14, .14, .0075) if g.random() > .25]
def _huerta10():
    cuarto()
    for R_, z0 in ((11.7, .95), (9.2, 1.1)):
        for k in range(3 if R_ < 10 else 1):
            z = z0+.95*k; viga([P_(x, R_, z) for x in np.linspace(-.2, .2, 11)], [V((0, 0, 1))]*11, .5, .12, blanco); [planta_(P_(x, R_+y, z), .62, int(x*100)+k*7) for x in np.linspace(-.18, .18, 9) for y in (-.1, .12)]
            if R_ < 10: viga([P_(x, R_, z+.86) for x in np.linspace(-.2, .2, 11)], [V((0, 0, 1))]*11, .12, .04, cultivo)
    [barra(P_(x, 9.2, .86), P_(x, 9.2, 4.2), .03, acero, 8) for x in (-.21, 0, .21)]
def _cuarto10():
    cuarto(); c = P_(0, 10.7, .86); R_ = Matrix.Rotation(0, 3, 'Z'); caja(c+V((0, 0, .22)), (1.3, 2.2, .40), madera, .06); caja(c+V((0, 0, .50)), (1.24, 2.1, .22), crema, .09); caja(c+V((0, -.25, .60)), (1.30, 1.5, .12), teja, .05); caja(c+V((0, .82, .68)), (.72, .42, .16), mostaza, .07); planta_(P_(-.19, 11.4, .86), 1.3, 5); lampara_(P_(.17, 11.0, 2.55), 2.1)
# ---- over the garden: a dome of cushions, held down by the weight of the ring
RG, HG = 6.50, 5.9; RSF = (RG**2+HG**2)/(2*HG)
def _cupula():
    na, ns, g_ = (360, 110, 24) if BORR else (720, 220, 24); v = []; z0 = 6.97; fm = asin(RG/RSF) if HG < RG else pi-asin(RG/RSF); rn = [0, .30, .54, .74, .89, 1.]
    def punto(a, s, e=0): f_ = fm*s; r = RSF+e; return V((cos(a)*sin(f_)*r, sin(a)*sin(f_)*r, z0+HG-RSF+cos(f_)*r))
    for j in range(ns+1):
        s = .09+.91*j/ns; k = next(i for i in range(5) if s <= rn[i+1]+1e-9); b = sin(pi*(s-rn[k])/(rn[k+1]-rn[k]))
        for i in range(na): a = 2*pi*i/na; c = abs(sin(a*g_/2)); v.append(punto(a, s, .26*(max(0, b)*c)**.55))
    malla('Cojines', v, [(j*na+i, (j+1)*na+i, (j+1)*na+(i+1) % na, j*na+(i+1) % na) for j in range(ns) for i in range(na)], hielo_m)
    for i in range(g_): a = 2*pi*i/g_; ps = [punto(a, .12+.88*j/40, .03) for j in range(41)]; cinta(ps, [p-V((0, 0, z0+HG-RSF)) for p in ps], .10, .02, correa); p = punto(a, 1., .05); e = V((cos(a), sin(a), 0)); torno([(.07, -.1), (.07, .12), (.045, .13), (.045, .22), (0, .23)], acero, 14, p+e*.10, e)
    for s in rn[1:5]: ps = [punto(2*pi*i/180, s, .025) for i in range(180)]; cinta(ps, [p-V((0, 0, z0+HG-RSF)) for p in ps], .08, .018, correa, True)
    torno([(6.35, 6.65), (6.95, 6.65), (6.95, 7.01), (6.80, 7.13), (6.50, 7.13), (6.35, 7.01)], ceram, 220, None, None, True); [perno(V((cos(a)*6.87, sin(a)*6.87, 7.07)), (cos(a), sin(a), 1), .022, acero) for a in [2*pi*i/96 for i in range(96)]]; zt = z0+HG; torno([(1.02, zt-.16), (1.10, zt-.10), (1.10, zt+.10), (.95, zt+.20), (.55, zt+.34), (.55, zt+.62), (.48, zt+.70), (0, zt+.74)], ceram, 72, None, None, True); [torno([(.05, 0), (.05, .03), (0, .04)], lampara, 14, (cos(a)*.55, sin(a)*.55, zt+.48), (cos(a), sin(a), 0)) for a in [2*pi*i/8 for i in range(8)]]
def _subida10():
    """Steps along the back of a foot, and a way round the dome: from here one sweeps the dust off it."""
    R_ = np.linspace(15.2, 7.9, 400); z = SE.techo(np.ones(400), np.minimum(R_, 14.7)); z = np.where(R_ > 14.7, 0, z); ps = [V((r, 0, max(0, h))) for r, h in zip(R_, z)]; n = 34
    for k in range(1, n+1): h = 7.80*k/n*.985; i = int(np.argmax(z >= h)); i = i or 399; caja((R_[i]-.05, 0, h+.05), (.34, 1.0, .05), grafito, .008); [barra((R_[i]-.05, y, h-.20), (R_[i]-.05, y, h+.04), .022, acero, 6) for y in (-.42, .42)]
    k = [ps[i] for i in range(0, 400, 9) if ps[i].z > .1]
    for y in (-.52, .52):
        no = []; [no.append((k[min(i+1, len(k)-1)]-k[max(i-1, 0)]).cross(V((0, 1, 0))).normalized()) for i in range(len(k))]; no = [x if x.z > 0 else -x for x in no]; pa = [p+V((0, y, .10)) for p in k]; viga(pa, no, .05, .14, grafito); al = [p+x*.45+V((0, 0, .55)) for p, x in zip(pa, no)]; tubo(al, .024, naranja, 8); tubo([p.lerp(q2, .55) for p, q2 in zip(pa, al)], .018, naranja, 8); [barra(pa[i], al[i], .020, naranja, 8) for i in range(0, len(k), 3)]; barra(pa[-1], al[-1], .020, naranja, 8)
    baranda(circ(7.75, 5.5, 354.5, 110), float(SE.techo(np.array(0.), np.array(7.75)))-.02, alto=1.0, paso=1.5); torno([(7.05, 6.90), (7.05, 7.30), (7.80, 7.35), (7.80, 7.05)], grafito, 200, None, None, True)
def _mastil10(): celosia(7.0, 11.8, .36, .22, .42, blanco, .013); barra((0, 0, 11.7), (0, 0, 12.7), .012, acero, 8); torno([(.05, 0), (.05, .12), (0, .15)], rojo, 14, (0, 0, 12.7)); barra((-.5, 0, 11.0), (.5, 0, 11.0), .018, acero, 8); [torno([(.05, 0), (.05, .12), (0, .16)], negro, 14, (s*.5, 0, 11.0)) for s in (-1, 1)]; plato_antena((.0, -.55, 9.6), (-.35, -.85, .55), .62); barra((0, 0, 9.55), (0, -.5, 9.6), .035, acero, 10)
def _pie10():
    """On the face of one foot: pipes of water and air that go in, their valves, a lamp, the number of the house."""
    R_ = lambda z: float(next(r for r in np.linspace(15.3, 11, 900) if SE.techo(np.array(1.), np.array(min(r, 14.74))) >= z or r < 11.1)); q0 = lambda y, z, e=.0: V((R_(z)+e, y, z))
    for y, rr, m in ((-.52, .075, azul), (-.30, .075, aisla), (-.10, .05, amarillo)):
        ps = [V((15.9, y, -.15)), V((15.62, y, .05)), V((15.35, y, .45))]+[q0(y, z, .17) for z in (1.1, 1.8, 2.5, 3.0)]+[q0(y, 3.35, .02), q0(y, 3.45, -.25)]; tubo(curva(ps, 10), rr, m, 16)
        for z in (1.25, 2.3): c = q0(y, z, .17); torno([(rr+.035, -.03), (rr+.035, .03)], grafito, 20, c, q0(y, z+.2)-q0(y, z)); barra(c, q0(y, z, -.10), .02, acero, 8)
        torno([(rr*2.1, 0), (rr*2.1, .04), (rr, .05)], ceram, 24, q0(y, 3.38, -.02), (1, 0, .35))
    for y in (-.52, -.30): c = q0(y, 1.75, .17); barra(c, c+V((.20, 0, .03)), .02, acero, 8); rueda(c+V((.20, 0, .03)), (1, 0, .1), .10, rojo)
    M = lambda y, z: Matrix.Translation(q0(y, z, .05))@Matrix.Rotation(pi/2, 4, 'Z')@Matrix.Rotation(-atan2(R_(z-.3)-R_(z+.3), .6), 4, 'X'); an = set(sc.objects); caja((0, 0, 0), (.95, .05, .62), ceram, .02); letras('01', .50, coral, Matrix.Translation((0, -.03, 0))@Matrix.Rotation(pi/2, 4, 'X')); [perno(V((x, -.02, z)), (0, -1, 0), .013, acero) for x in (-.41, .41) for z in (-.25, .25)]; [caja((x, .10, 0), (.06, .22, .3), acero, .01) for x in (-.3, .3)]; [o.data.transform(M(.52, 2.05)) for o in sc.objects if o not in an]
    c = q0(.52, 2.95, .12); torno([(.10, -.02), (.10, .05), (.05, .11), (0, .12)], lampara, 20, c, (.7, 0, -.7)); barra(c, q0(.52, 3.05, -.12), .03, grafito, 10)
