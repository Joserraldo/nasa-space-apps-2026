"""One house on the ground, printed with the soil of the place: waves that stiffen it, deep windows, cloth inside for the air, water over the head. Detail as real equipment has it. Runs inside exterior.py."""
import importlib.util as _u; _sp = _u.spec_from_file_location('forma9', str(AQ9/'forma.py')); FM = _u.module_from_spec(_sp); _sp.loader.exec_module(FM)
ZP = 6.05; _p6 = (AQ9.parent/'entornos-nasa-v6/piezas.py').read_text(encoding='utf8'); exec(_p6[_p6.index('def _nudo_base'):_p6.index('# ---- the tower:')]); exec(_p6[_p6.index('def _aleta'):_p6.index('# ---- power:')]); exec(_p6[_p6.index('def _cavador'):_p6.index('NUEVAS =')])
# ---- the wall: beds of colour, one over another, as in the delta of Jezero
muro_m = mat('Printed beds', '#c08a63', '#ab7650', escala=2.2, relieve=.35, gasto='#dcae88', polvo=.30); bandas(muro_m, .055)
def estratos(m, H_, capas):
    t = m.node_tree; L = t.links.new; pb = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); c0 = pb.inputs['Base Color'].links[0].from_socket; co = t.nodes.new('ShaderNodeTexCoord'); se = t.nodes.new('ShaderNodeSeparateXYZ'); L(co.outputs['Object'], se.inputs[0]); no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .5; L(co.outputs['Object'], no.inputs['Vector']); ma = t.nodes.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = .035; L(no.outputs[0], ma.inputs[0]); L(se.outputs[2], ma.inputs[2]); dv = t.nodes.new('ShaderNodeMath'); dv.operation = 'DIVIDE'; dv.inputs[1].default_value = H_+.3; L(ma.outputs[0], dv.inputs[0]); r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'LINEAR'; els = r.color_ramp.elements
    ps = []; z = 0.
    for g, c in capas: ps += [(z+.004, c), (z+g-.004, c)]; z += g
    while len(els) < min(32, len(ps)): els.new(.5)
    for e, (p, c) in zip(els, [(p/z, c) for p, c in ps]): e.position = p; e.color = (*T['lin'](c), 1)
    L(dv.outputs[0], r.inputs[0]); mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MIX'; mx.inputs[0].default_value = .50; L(c0, mx.inputs[6]); L(r.outputs[0], mx.inputs[7]); L(mx.outputs[2], pb.inputs['Base Color'])
_g = Random(21); _CO = ['#b98a68', '#a87558', '#caa17e', '#9b6a52', '#c19270', '#8d6150', '#d6b592', '#b07d5f', '#7b564a']; CAPAS = []      # fine beds, thicker below, with a few pale and a few dark ones
while sum(g for g, _ in CAPAS) < 1.: k = len(CAPAS); CAPAS.append((_g.uniform(.035, .11)*(1.25 if sum(g for g, _ in CAPAS) < .3 else 1), _CO[(k*4+_g.randrange(3)) % len(_CO)]))
estratos(muro_m, FM.H, CAPAS[:16])
vidrio_c = mat('Lit glass', '#ffc98a', brilla=True, fuerza=.95); vidrio_h = mat('Garden glass', '#f08cc4', brilla=True, fuerza=.95); vidrio_o = mat('Dark glass', '#1b2533', '#26364a', escala=2, relieve=.0, gasto='#4a6078', polvo=.15, rough=.08, metal=.2)
def _muro():
    nu, nv = 1440, 720; a = np.linspace(0, 2*pi, nu, endpoint=False); z = np.linspace(-.35, FM.H, nv); A_, Z_ = np.meshgrid(a, z); R_ = FM.radio(A_, Z_)
    v = np.stack([np.cos(A_)*R_, np.sin(A_)*R_, Z_], -1).reshape(-1, 3); i = np.arange(nu*nv).reshape(nv, nu); f = np.stack([i[:-1], np.roll(i[:-1], -1, 1), np.roll(i[1:], -1, 1), i[1:]], -1).reshape(-1, 4); d = bpy.data.meshes.new('Muro'); d.from_pydata(v.tolist(), [], f.tolist()); d.materials.append(muro_m); d.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); o = bpy.data.objects.new('Muro', d); sc.collection.objects.link(o)
def marco(e, n=72): return [((FM.AV+e)*abs(cos(t))**.5*(1 if cos(t) > 0 else -1), (FM.HV+e)*abs(sin(t))**.5*(1 if sin(t) > 0 else -1)) for t in [2*pi*(i+.5)/n for i in range(n)]]
def anillo_m(ps, m, ang_=35):
    """A ring that follows the outline of a window: each step is (bigger by, out by)."""
    R_ = [[V((x, y, z)) for x, z in marco(e)] for e, y in ps]; N = len(R_[0]); return T['liso_por_angulo'](malla('Marco', [p for r in R_ for p in r], [(k*N+i, k*N+(i+1) % N, (k+1)*N+(i+1) % N, (k+1)*N+i) for k in range(len(ps)-1) for i in range(N)], m), ang_)
def ventana_(m):
    """Glass in two leaves, its frame with the bolts all round, a bar to hold on. It looks to -Y."""
    anillo_m([(-.03, .0), (-.03, -.06), (-.11, -.06), (-.11, .02)], acero); q_ = marco(-.10); malla('Vidrio', [V((x, -.005, y)) for x, y in q_], [tuple(range(len(q_)))], m, False); caja((0, -.03, -.36), (2*FM.AV-.2, .05, .04), acero, .008); barra((-.33, -.12, -.36), (.33, -.12, -.36), .013, naranja, 8); [barra((x, -.12, -.36), (x, -.04, -.36), .010, acero, 6) for x in (-.28, .28)]
    p = marco(-.07); [perno(V((p[i][0], -.06, p[i][1])), (0, -1, 0), .011, acero) for i in range(1, len(p), 4)]
def _forro_v():
    """The lining of the opening: sheet of metal from the glass to the face of the wall, 1 m, to be made as long as it is needed; its lip throws the dust out."""
    anillo_m([(-.015, .0), (-.005, -1.0)], blanco); [caja((0, -.12-.25*k, -(FM.HV-.03)), (2*FM.AV-.34, .03, .015), gris, .002) for k in range(4)]
def _labio(): anillo_m([(-.01, .06), (-.01, -.05), (.03, -.07), (.085, -.05), (.10, .0), (.10, .08)], blanco); anillo_m([(.04, -.066), (.055, -.078), (.07, -.06)], acero)
def _vent_c(): ventana_(vidrio_c)
def _vent_h(): ventana_(vidrio_h)
def _vent_o(): ventana_(vidrio_o)
# ---- what closes it: ring that holds the cables of basalt, tank with its lid, and what goes on a real roof
def _techo():
    z = FM.H; R_ = 5.50; torno([(3.9, z-.05), (R_+.10, z-.02), (R_+.28, z+.06), (R_+.28, z+.34), (R_+.12, z+.42), (4.9, z+.46)], acero, 160, None, None, True)
    for k in range(FM.NR): a = 2*pi*k/FM.NR+float(FM.giro(z)); e = V((cos(a), sin(a), 0)); caja(e*(R_+.27)+V((0, 0, z+.20)), (.34, .20, .30), blanco, .02, Matrix.Rotation(a+pi/2, 3, 'Z')); torno([(.085, 0), (.085, .05), (.05, .06), (.05, .15), (0, .16)], acero, 18, e*(R_+.37)+V((0, 0, z+.20)), e); [perno(e*(R_+.37)+V((-sin(a), cos(a), 0))*s*.12+V((0, 0, z+.20+t)), e, .016, acero) for s in (-1, 1) for t in (-.09, .09)]
    pf = [(5.02, z+.40), (5.05, z+.55), (5.05, z+1.02), (4.98, z+1.12), (4.6, z+1.34), (3.6, z+1.66), (2.4, z+1.86), (1.15, z+1.95)]; torno(pf+[(1.0, z+1.96)], blanco, 160, None, None, True); torno([(1.15, z+1.93), (1.15, z+2.25), (1.08, z+2.32), (0, z+2.36)], blanco, 64, None, None, True)
    for k in range(24): a = 2*pi*k/24; tubo([V((cos(a)*r, sin(a)*r, h+.012)) for r, h in pf[3:]], .014, gris, 6)
    for z_ in (z+.58, z+1.0): torno([(5.05, z_-.03), (5.09, z_-.02), (5.09, z_+.02), (5.05, z_+.03)], acero, 160, None, None, True); [perno(V((cos(a)*5.09, sin(a)*5.09, z_)), (cos(a), sin(a), 0), .014, acero) for a in [2*pi*i/72 for i in range(72)]]
    baranda(circ(5.42, n=64), z+.44, alto=1.0, paso=1.35); [torno([(.30, 0), (.33, .02), (.33, .10), (.28, .13), (0, .14)], acero, 32, (cos(a)*3.1, sin(a)*3.1, z+1.72), (cos(a)*.3, sin(a)*.3, 1)) for a in (.6, 2.2, 4.0)]
    tubo(curva([(3.9, -1.6, z+1.42), (4.5, -1.85, z+1.55), (5.15, -2.1, z+1.3), (5.35, -2.2, z+.6)], 8), .07, azul, 14); tubo(curva([(3.7, -2.0, z+1.42), (4.3, -2.3, z+1.55), (4.95, -2.6, z+1.3), (5.15, -2.72, z+.6)], 8), .07, aisla, 14)
    # antennas and weather: dish, helix of the kind that talks with what is in orbit, and a mast with wind, pressure and dust sensors
    plato_antena((-1.9, -1.1, z+3.35), (-.45, -.75, .6), .78); barra((-1.9, -1.1, z+1.85), (-1.9, -1.1, z+3.25), .05, acero, 14); torno([(.20, 0), (.20, .04), (.07, .08)], acero, 20, (-1.9, -1.1, z+1.82))
    barra((1.5, .7, z+1.9), (1.5, .7, z+2.3), .05, acero, 12); torno([(.16, 0), (.16, .03), (0, .03)], blanco, 24, (1.5, .7, z+2.3)); tubo([V((1.5+.075*cos(t), .7+.075*sin(t), z+2.34+t*.0135)) for t in [i*.22 for i in range(150)]], .010, naranja, 6)
    mx, my = .3, -1.9; celosia(z+1.85, z+5.6, .34, .22, .42, blanco, .012, (mx, my)); barra((mx-.55, my, z+5.1), (mx+.55, my, z+5.1), .018, acero, 8); [torno([(.05, 0), (.05, .12), (.03, .16), (0, .16)], negro, 14, (mx+s*.55, my, z+5.1)) for s in (-1, 1)]; [torno([(.085, .02+.035*k), (.095, .03+.035*k), (.085, .04+.035*k)], blanco, 20, (mx+.3, my, z+5.15), None, True) for k in range(6)]; barra((mx, my, z+5.6), (mx, my, z+6.5), .010, acero, 8); torno([(.045, 0), (.045, .10), (0, .13)], rojo, 14, (mx, my, z+6.5))
    # small hoist for what goes up, folded along the rail
    a = radians(-50); e = V((cos(a), sin(a), 0)); w = V((-sin(a), cos(a), 0)); p0 = e*5.35; barra(p0+V((0, 0, z+.4)), p0+V((0, 0, z+2.0)), .07, amarillo, 14); viga([p0+V((0, 0, z+2.0)), p0+e*1.35+V((0, 0, z+2.35))], [(0, 0, 1)]*2, .10, .14, amarillo); barra(p0+V((0, 0, z+1.35)), p0+e*.8+V((0, 0, z+2.16)), .03, amarillo, 10); barra(p0+e*1.3+V((0, 0, z+2.3)), p0+e*1.3+V((0, 0, z+1.2)), .010, negro, 6); torno([(.05, 0), (.06, .05), (.03, .14), (0, .15)], rojo, 14, p0+e*1.3+V((0, 0, z+1.06)))
def _escala():
    """Service ladder with its cage, straight, held off the wall. It climbs along -Y."""
    R_ = 6.15; top = FM.H+1.45; [barra((x, -R_, 0), (x, -R_, top), .026, naranja, 10) for x in (-.24, .24)]; [barra((-.24, -R_, z), (.24, -R_, z), .015, acero, 8) for z in np.arange(.3, top-.9, .28)]
    for z in np.arange(2.5, top-.2, .80): tubo([V((.37*cos(t), -R_-.72*sin(t), z)) for t in [pi*i/16 for i in range(17)]], .015, naranja, 6)
    [barra((.37*cos(t), -R_-.72*sin(t), 2.5), (.37*cos(t), -R_-.72*sin(t), top-.4), .010, naranja, 6) for t in (.5, pi/2, pi-.5)]
    for z in np.arange(1.2, FM.H+.4, 2.4): [barra((x, -R_, z), (x, -4.5, z), .020, acero, 8) for x in (-.24, .24)]; barra((-.24, -R_+.5, z), (.24, -R_+1.1, z), .012, acero, 6)
    for z in (6.6, 11.6): caja((.62, -R_-.1, z), (.75, .8, .05), gris, .01); baranda([(.98, -R_-.5), (.98, -R_+.3)], z, alto=.95)
    caja((0, -R_, .03), (.9, .7, .14), gris, .02)
def _servicio():
    """Where air, water and power come in: pipes with flanges and valves, tray of cables, panel. Against the wall, towards -Y."""
    r = float(FM.base(1.2))+1.15
    for i, (x, rr, m, h) in enumerate(((-1.1, .085, azul, 3.3), (-.80, .085, rojo, 3.6), (-.48, .11, aisla, 3.9), (-.18, .05, amarillo, 3.0))): rb = float(FM.base(h)); tubo(curva([(x, -r-2.6, .42), (x, -r-.5, .42), (x, -r-.12, .62), (x, -r, 1.1), (x, -r+.10, h-.35), (x, -r+.30, h-.05), (x, -rb+.1, h)], 8), rr, m, 16); [torno([(rr, 0), (rr+.05, .01), (rr+.05, .05), (rr, .06)], acero, 20, (x, -r-d, .42), (0, 1, 0), True) for d in (2.3, 1.2)]; torno([(rr+.13, 0), (rr+.13, .05), (rr, .06)], acero, 24, (x, -rb-.42, h), (0, -1, 0), True); i < 3 and (barra((x, -r-1.7, .42+rr), (x, -r-1.7, .78), .018, acero, 8), rueda((x, -r-1.7, .78), (0, 0, 1), .11, rojo))
    for d in (.9, 2.1): caja((-.64, -r-d, .24), (1.5, .09, .07), acero, .01); [barra((x, -r-d, -.1), (x, -r-d, .24), .03, acero, 10) for x in (-1.3, .0)]
    for h in (1.5, 2.3): caja((-.62, -r+.03, h), (1.45, .06, .06), acero, .01); [barra((x, -r+.03, h), (x, -r+.95, h), .018, acero, 8) for x in (-1.25, .05)]
    caja((.75, -r+.10, 1.25), (.85, .30, 1.25), blanco, .03); caja((.75, -r-.06, 1.25), (.75, .02, 1.12), gris, .01); [caja((.55+.2*i, -r-.075, 1.62), (.12, .01, .10), (pantalla, amarillo, verde)[i], .002) for i in range(3)]; caja((1.03, -r-.08, 1.2), (.03, .03, .16), acero, .005); [barra((x, -r+.15, -.1), (x, -r+.15, .65), .035, acero, 10) for x in (.45, 1.05)]; [tubo(curva([(.5+.12*i, -r+.1, .62), (.5+.12*i, -r-.05, .3), (.6+.12*i, -r-.9, .05), (.6+.10*i, -r-2.6, .05)], 7), .022, negro, 8) for i in range(4)]
def _grupo():
    """Pumps and compressor in their box, with louvres, feet and lifting eyes."""
    caja((0, 0, .82), (1.7, 1.2, 1.25), blanco, .05); caja((0, 0, .12), (1.9, 1.35, .12), acero, .02); [barra((x, y, -.1), (x, y, .2), .05, acero, 10) for x in (-.75, .75) for y in (-.5, .5)]
    for x in (-.42, .42): caja((x, -.61, .85), (.66, .02, .86), gris, .008); [caja((x, -.63, .52+.095*i), (.56, .035, .03), acero, .004, Matrix.Rotation(-.5, 3, 'X')) for i in range(8)]; caja((x+.27, -.64, .85), (.03, .03, .12), negro, .005)
    [tubo([V((x+.07*cos(t), y, 1.47+.07*sin(t))) for t in [pi*i/10 for i in range(11)]], .014, amarillo, 6) for x in (-.7, .7) for y in (-.45, .45)]; torno([(.26, 0), (.26, .12), (.22, .14), (.22, .04)], acero, 32, (.3, .1, 1.44), None, True); torno([(.22, .05), (0, .06)], negro, 32, (.3, .1, 1.44), None, True); caja((-.35, .1, 1.5), (.5, .5, .12), celda, .01)
def _portal():
    """Ring of printed soil and metal where a way goes in."""
    torno([(1.14, -2.3), (1.14, .0), (1.34, .0), (1.36, .05), (1.36, .16), (1.30, .18), (1.14, .18)], acero, 72, (0, 0, 2.0), (0, -1, 0), True); [perno(V((cos(a)*1.25, -.18, 2.0+sin(a)*1.25)), (0, -1, 0), .016, acero) for a in [2*pi*i/32 for i in range(32)]]; torno([(1.34, -1.9), (1.72, -1.8), (1.70, -.40), (1.58, -.14), (1.34, -.08)], muro_m, 84, (0, 0, 2.0), (0, -1, 0), True)
def los(m): torno([(.56, -.25), (.56, .035), (.53, .05), (.40, .052), (.38, .044), (0, .044)], m, 6)
basalto = mat('Basalt plate', '#4a3a3c', '#372b30', escala=3, relieve=.25, gasto='#9a7565', polvo=.45, rough=.6)
def _loseta(): los(basalto)
def _botellas():
    """Rack of gas bottles, strapped."""
    for i in range(5): torno([(0, .12), (.13, .14), (.14, .2), (.14, 1.25), (.10, 1.38), (.035, 1.42), (.035, 1.50), (.05, 1.51), (.05, 1.57), (0, 1.58)], (blanco, blanco, azul, azul, blanco)[i], 24, (-.66+.33*i, 0, 0))
    for z in (.45, 1.1): caja((0, -.15, z), (1.75, .03, .06), correa, .005); caja((0, .17, z), (1.75, .05, .06), acero, .01)
    [barra((x, .17, 0), (x, .17, 1.5), .03, acero, 10) for x in (-.86, .86)]; caja((0, .02, .08), (1.85, .5, .08), acero, .02)
def _abanico():
    """Cells that open in a circle, as those of Phoenix and InSight, 2.1 m wide, here on a stand that can be wiped."""
    c = V((0, 0, 1.35)); e = V((0, -sin(radians(34)), cos(radians(34)))); b = V((1, 0, 0)); a = e.cross(b); [barra(V((x, y, 0)), c-e*.06, .03, acero, 10) for x, y in ((-.5, -.3), (.5, -.3), (0, .6))]; [torno([(.16, -.05), (.16, .03), (.04, .06)], acero, 18, (x, y, 0)) for x, y in ((-.5, -.3), (.5, -.3), (0, .6))]; torno([(.13, -.06), (.13, .05), (0, .06)], acero, 24, c, e)
    for i in range(10): t0, t1 = 2*pi*i/10+.015, 2*pi*(i+1)/10-.015; p = [c+(b*cos(t)+a*sin(t))*r for r, t in ((.14, t0), (1.05, t0), (1.05, t1), (.14, t1))]; o = malla('Gajo', p, [(0, 1, 2, 3)], celda, False); m = o.modifiers.new('S', 'SOLIDIFY'); m.thickness = .015; barra(c+(b*cos(t0-.015)+a*sin(t0-.015))*.12, c+(b*cos(t0-.015)+a*sin(t0-.015))*1.08, .012, acero, 6)
def _impresora():
    """The one that printed it: six wheels, hopper, folded arm with its nozzle. Parked."""
    caja((0, 0, 1.15), (1.9, 3.6, .5), blanco, .06); [caja((s*.98, 0, 1.0), (.12, 3.4, .22), acero, .02) for s in (-1, 1)]
    for s in (-1, 1):
        for y in (-1.45, 0, 1.45): torno([(0, -.2), (.44, -.2), (.55, -.15), (.56, .15), (.44, .2), (0, .2)], gris, 36, (s*1.28, y, .56), (1, 0, 0), True); torno([(.2, .2), (.17, .24), (0, .25)], acero, 24, (s*1.28, y, .56), (s, 0, 0), True); barra((s*1.0, y, .95), (s*1.24, y, .56), .05, acero, 10)
    v = [V((s*w, y, z)) for z, w, l in ((1.4, .45, .5), (2.3, .9, .95)) for s, y in ((-1, -l+.75), (1, -l+.75), (1, l+.75), (-1, l+.75))]; o = malla('Tolva', v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], acero, False); m = o.modifiers.new('S', 'SOLIDIFY'); m.thickness = .05; caja((0, .75, 2.12), (1.5, 1.55, .12), muro_m, .05)
    torno([(.36, 1.4), (.36, 1.6), (.26, 1.66), (.22, 3.0), (0, 3.05)], blanco, 32, (0, -.95, 0)); a, b, c = V((0, -.95, 2.95)), V((0, 1.9, 3.7)), V((0, -1.6, 4.35))
    for p, q_ in ((a, b), (b, c)):
        d = (q_-p).normalized(); u = V((1, 0, 0)); w = d.cross(u); k = [u*.13+w*.13, u*-.13+w*.13, w*-.15]; n = 9; [barra(p+i_, q_+i_, .022, amarillo, 8) for i_ in k]
        for j in range(n): x, y = p.lerp(q_, j/n), p.lerp(q_, (j+1)/n); [barra(x+k[i_], y+k[(i_+1) % 3], .012, amarillo, 6) for i_ in range(3)]
    for p in (a, b): torno([(0, -.2), (.16, -.2), (.16, .2), (0, .2)], acero, 24, p, (1, 0, 0), True)
    torno([(.10, 0), (.10, -.5), (.04, -.75), (0, -.76)][::-1], acero, 20, c); tubo(curva([a+V((.2, 0, .1)), a.lerp(b, .5)+V((.25, 0, .35)), b+V((.25, 0, .2)), b.lerp(c, .5)+V((.25, 0, .35)), c+V((.1, 0, .1))], 8), .045, negro, 10); [torno([(.05, 0), (.07, .08), (0, .09)], lampara, 16, (s*.7, -1.82, 1.25), (0, -1, 0)) for s in (-1, 1)]
def _poste(): barra((0, 0, -.2), (0, 0, 1.0), .022, acero, 10); torno([(.12, -.1), (.12, .03), (.03, .06)], basalto, 16); torno([(.035, 1.0), (.045, 1.01), (.045, 1.07), (0, 1.08)], lampara, 14); torno([(.024, .72), (.026, .73), (.026, .84), (.024, .85)], rojo, 12, None, None, True)
def letras(t, alto_, m, M):
    c = bpy.data.curves.new('Letras', 'FONT'); c.body = t; c.size = alto_; c.extrude = .006; c.align_x = c.align_y = 'CENTER'; o = bpy.data.objects.new('L', c); sc.collection.objects.link(o); bpy.context.view_layer.update(); d = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); d.materials.clear(); d.materials.append(m); d.transform(M); o = bpy.data.objects.new('Letras', d); sc.collection.objects.link(o)
def _numero():
    caja((0, 0, 0), (1.15, .03, .80), blanco, .02); letras('01', .62, coral, Matrix.Translation((0, -.022, 0))@Matrix.Rotation(pi/2, 4, 'X')); [perno(V((x, -.015, z)), (0, -1, 0), .014, acero) for x in (-.5, .5) for z in (-.33, .33)]; [barra((x, .0, z), (x, .9, z), .02, acero, 8) for x in (-.45, .45) for z in (-.25, .25)]
PIEZAS9 = ['nudo', 'cuello', 'tapa', 'muro', 'forro_v', 'labio', 'grupo', 'vent_c', 'vent_h', 'vent_o', 'techo', 'escala', 'servicio', 'portal', 'loseta', 'botellas', 'abanico', 'impresora', 'poste', 'numero', 'aleta', 'bomba', 'cavador']
