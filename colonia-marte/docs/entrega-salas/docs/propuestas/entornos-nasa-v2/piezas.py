"""The parts of the town: the approved ones (colonia-exterior-v1/edificios.py) and the new ones, made with the same hands, colours and ways through (middle 2.0 m over the ground, 1.10 m of radius).
Every part is made once, joined, and set down as many times as it is needed. X right, Y away, Z up, metres. Runs inside colonia.py."""
import types
def tubos_de_lado(): pass
PROTO = {}
def arma(nombre, f):
    """Runs f, joins all that it made into one mesh, and puts it away."""
    antes = set(sc.objects); f(); ob = [o for o in sc.objects if o not in antes]; dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); ms = []
    for o in ob:
        if o.type != 'MESH': continue
        e = o.evaluated_get(dg); d = bpy.data.meshes.new_from_object(e); d.transform(o.matrix_world); mapa = []
        for m in d.materials:
            if m not in ms: ms.append(m)
            mapa.append(ms.index(m))
        for p in d.polygons: p.material_index = mapa[p.material_index] if mapa else 0
        bm.from_mesh(d); bpy.data.meshes.remove(d)
    d = bpy.data.meshes.new(nombre); bm.to_mesh(d); bm.free(); [d.materials.append(m) for m in ms]
    for o in ob: bpy.data.objects.remove(o)
    PROTO[nombre] = d; return d
def pon(nombre, x, y, z=0., giro=0., cosa=None, esc=(1, 1, 1)):
    o = bpy.data.objects.new(cosa or nombre, PROTO[nombre]); sc.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler.z = radians(giro); o.scale = esc; o['cosa'] = cosa or nombre; VISTOS.add(o); return o
# ---- the approved colony, as it is in the game
def aprobada():
    ed_ = (CAP/'colonia-exterior-v1/edificios.py').read_text(encoding='utf8').splitlines(); im = next(i for i, l in enumerate(ed_) if l.startswith("if QUE == 'metal'")); ie = next(i for i, l in enumerate(ed_) if l.startswith('else:')); fi = next(i for i, l in enumerate(ed_) if l.startswith('print('))
    T.update(hornear=lambda *a, **k: None, SAL='', RAPIDO=True, QUE='metal'); T.setdefault('q', Random(4)); T['PARTE'][0] = ''
    for a, b in ((im+1, ie), (ie+1, fi)):
        antes = set(sc.objects); exec('\n'.join(l[4:] for l in ed_[a:b]), T); partes = {}
        for o in [o for o in sc.objects if o not in antes]: partes.setdefault(o['parte'], []).append(o)
        cen = {'modulo': (12, 0), 'tunel': (19, 0), 'invernadero': (9, 0), 'saco0': (16, -3), 'saco1': (16, 0), 'saco2': (16, 3)}
        for p, ob in partes.items():
            dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); ms = []
            for o in ob:
                d = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); d.transform(Matrix.Translation((-cen.get(p, (0, 0))[0], -cen.get(p, (0, 0))[1], 0))); mapa = []
                for m in d.materials:
                    if m not in ms: ms.append(m)
                    mapa.append(ms.index(m))
                for q_ in d.polygons: q_.material_index = mapa[q_.material_index]
                bm.from_mesh(d); bpy.data.meshes.remove(d)
            d = bpy.data.meshes.new(p); bm.to_mesh(d); bm.free(); [d.materials.append(m) for m in ms]; PROTO[p] = d
            for o in ob: bpy.data.objects.remove(o)
def casa_dorada(ruta, color):                                                # the first house, the one that is filled in chapter 2: its own model and picture
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=ruta); nu = [o for o in bpy.data.objects if o not in antes]; m = bpy.data.materials.new('Casa del juego'); m.use_nodes = True; t = m.node_tree; i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(color); p = t.nodes['Principled BSDF']; g = t.nodes.new('ShaderNodeMix'); g.data_type = 'RGBA'; g.blend_type = 'MULTIPLY'; g.inputs[0].default_value = 1; g.inputs[7].default_value = (.95, .90, .82, 1); t.links.new(i.outputs[0], g.inputs[6]); t.links.new(g.outputs[2], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .6
    bm = bmesh.new()
    for o in nu:
        if o.type != 'MESH' or o.name.split('.')[0] in ('puesto', 'aguja', 'palanca', 'Icosphere'): continue
        d = o.data.copy(); d.transform(o.matrix_world); d.materials.clear()
        for a in list(d.color_attributes): d.color_attributes.remove(a)
        bm.from_mesh(d)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -3.82 or (v.co.y < -2.6 and v.co.z < .80 and abs(v.co.x) > 1.2) or abs(v.co.x) > 1.92], context='VERTS')
    print('CASA', [round(min(v.co[k] for v in bm.verts), 2) for k in range(3)], [round(max(v.co[k] for v in bm.verts), 2) for k in range(3)]); d = bpy.data.meshes.new('casa'); bm.to_mesh(d); bm.free(); d.materials.append(m); PROTO['casa'] = d
    for p_ in d.polygons: p_.material_index = 0
    for o in nu: bpy.data.objects.remove(o)
# ---- small things
def baranda(ps, z, m=naranja, alto=.95, paso=1.2):
    ps = [V((x, y, z)) for x, y in ps]; [tubo([p+V((0, 0, h)) for p in ps], .022, m, 8) for h in (alto, alto*.52)]; ac = 0.
    for a, b in zip(ps, ps[1:]):
        L_ = (b-a).length; n = max(1, round(L_/paso)); [barra(a.lerp(b, i/n), a.lerp(b, i/n)+V((0, 0, alto)), .020, m, 8) for i in range(n+1)]
def circ(r, a0=0., a1=360., n=48, cx=0., cy=0.): return [(cx+cos(radians(a0+(a1-a0)*i/n))*r, cy+sin(radians(a0+(a1-a0)*i/n))*r) for i in range(n+1)]
def plato_antena(c, e, r=1.1):
    c, e = V(c), V(e).normalized(); torno([(r*k/10, .30*r*(k/10)**2) for k in range(11)]+[(r*k/10, .30*r*(k/10)**2-.04) for k in range(10, -1, -1)], blanco, 48, c, e, True); a = e.orthogonal().normalized(); b = e.cross(a); f = c+e*r*.85; [barra(c+(a*cos(t)+b*sin(t))*r*.80+e*r*.19, f, .018, acero, 8) for t in (0, 2.09, 4.19)]; torno([(.0, -.02), (.10*r, 0), (.07*r, .16*r), (0, .17*r)], naranja, 20, f, e, True); barra(c-e*.30, c+e*.02, .10, acero, 16)
def patas(r, n, z=.6, a0=.2): [pata(r*cos(a), r*sin(a), z, (.2*cos(a), .2*sin(a))) for a in [2*pi*i/n+a0 for i in range(n)]]
def faldon_redondo(r, z): falda([V((r*cos(a), r*sin(a), 0)) for a in [2*pi*i/144 for i in range(144)]], z)
def boca(dirs, r, collar=True):                                             # ways through at the height of the others
    for g, tapa in dirs: a = radians(g); e = V((cos(a), sin(a), 0)); puerto(e*r+V((0, 0, 2.0)), e, 1.10, tapa, fondo=.9)
def anillo(r, z, h=.16, d=.05, n=144, m=None): torno([(r-.02, z), (r+d, z+.01), (r+d, z+h-.01), (r-.02, z+h)], m or blanco, n, (0, 0, 0), None, True); [perno(V((cos(a)*(r+d), sin(a)*(r+d), z+h/2)), (cos(a), sin(a), 0), .016, acero) for a in [2*pi*i/48 for i in range(48)]]
def carpa(per, NG, bulto=.14, m=None, mc=None, hoops=(.30, .58, .80), nv=70, ancho=.10, vert=None):
    """Cloth full of air between straps. per(t) -> (r, z)."""
    R = max(per(i/40)[0] for i in range(41)); m = m or tela; mc = mc or correa
    def b_(a, v): r, z = per(v); s = abs(sin(a*NG/2)); chico = min(1, r/R*1.1); h = bulto*s**.62*chico*min(1, v*7)*min(1, (1-v)*9); return h*(abs(sin(pi*v*vert))**.45 if vert else 1)
    def f(u, v): a = 2*pi*u; r, z = per(v); r2, z2 = per(min(1, v+.01)); r1, z1 = per(max(0, v-.01)); nr, nz = z2-z1, -(r2-r1); l = hypot(nr, nz) or 1; w = b_(a, v)+.010*noise.noise(V((cos(a)*r, sin(a)*r, z))*2.2)+.02*sin(v*70+noise.noise(V((u*30, v*4, 1)))*5)*(1-abs(sin(a*NG/2)))**2.2*min(1, r/R); return V((cos(a)*(r+nr/l*w), sin(a)*(r+nr/l*w), z+nz/l*w))
    manto(f, NG*8, nv, m)
    for k in range(NG): a = 2*pi*k/NG; ps = [per(i/50) for i in range(51)]; no = []; [no.append((lambda p, q_: V((cos(a)*(q_[1]-p[1]), sin(a)*(q_[1]-p[1]), -(q_[0]-p[0]))))(ps[max(0, i-1)], ps[min(50, i+1)])) for i in range(51)]; cinta([V((cos(a)*r, sin(a)*r, z))+n_.normalized()*.022 for (r, z), n_ in zip(ps, no)], no, ancho, .014, mc)
    for t in hoops: n = NG*8; r, z = per(t); r2, z2 = per(min(1, t+.01)); nr, nz = z2-z, -(r2-r); l = hypot(nr, nz) or 1; cinta([V((cos(a)*(r+nr/l*(b_(a, t)+.014)), sin(a)*(r+nr/l*(b_(a, t)+.014)), z+nz/l*(b_(a, t)+.014))) for a in [2*pi*i/n for i in range(n)]], [(cos(a)*nr/l, sin(a)*nr/l, nz/l) for a in [2*pi*i/n for i in range(n)]], ancho*.8, .010, mc, True)
def cascaron(R, z0, zm, H, r0, rt):                                          # a tent: belly, shoulder, crown
    def per(t):
        if t < .22: k = t/.22; return r0+(R-r0)*sin(k*pi/2), z0+(zm-z0)*k
        k = (t-.22)/.78; return rt+(R-rt)*max(0, cos(k*pi/2))**.80, zm+(H-zm)*sin(k*pi/2)**.95
    return per
# ---- each kind of place has its colour, as NASA asks for one code for every place (NASA-STD-3001 v2, V2 8010); which colour, we chose
def franja(r, z, m, h=.30, n=144, c=(0, 0, 0), eje=(0, 0, 1)): torno([(r-.01, 0), (r+.016, .01), (r+.016, h-.01), (r-.01, h)], m, n, V(c)+V(eje)*z, eje, True)
def _banda_salud(): [franja(2.15, y, m, h, c=(0, 0, 2.28), eje=(0, 1, 0)) for y, m, h in ((-1.95, coral, .34), (1.60, coral, .34))]
def _baliza():
    torno([(.10, 0), (.10, .05), (.025, .08), (.025, 1.25), (.05, 1.27), (.05, 1.45), (0, 1.48)], acero, 12, None); torno([(.056, 1.28), (.056, 1.42)], lampara, 12, None, None, True); malla('Banderin', [(0.02, 0, 1.22), (.02, 0, .92), (.46, .05, 1.07)], [(0, 1, 2), (2, 1, 0)], naranja, False)
def _cajas():
    for x, y, z, t, m in ((0, 0, .45, (1.4, 1.0, .9), azul), (1.5, .1, .45, (1.2, .9, .9), blanco), (.6, .05, 1.26, (1.1, .8, .7), naranja), (-.2, 1.3, .35, (.9, .9, .7), mostaza)): caja((x, y, z), t, m, .04); [caja((x, y, z+s*t[2]*.3), (t[0]+.02, t[1]+.02, .05), acero, .005) for s in (-1, 1)]
# ---- the new buildings
def _mando():
    """Control: metal below, two decks of cloth, and on top a round cabin that sees everything (Artemis surface habitat turned into a tower)."""
    torno([(2.3, .45), (2.6, .55), (2.6, 3.55), (2.45, 3.7)], blanco, 144, None, None, True); [anillo(2.6, z) for z in (.60, 3.38)]; [barra(V((cos(a)*2.605, sin(a)*2.605, .76)), V((cos(a)*2.605, sin(a)*2.605, 3.38)), .012, gris, 6) for a in [2*pi*i/16+.1 for i in range(16)]]; patas(2.3, 8); faldon_redondo(2.35, .5)
    per = lambda t: (2.45+1.05*sin(min(1, t/.16)*pi/2) if t < .16 else (3.5 if t < .84 else 2.6+.9*cos((t-.84)/.16*pi/2)), 3.6+6.2*t); carpa(per, 16, .16, hoops=(.16, .5, .84), vert=2)
    for z in (5.25, 8.15): [ojo_buey(V((cos(a)*3.60, sin(a)*3.60, z)), (cos(a), sin(a), 0), .30) for a in [2*pi*(i+.5)/16*2 for i in range(8)]]
    torno([(2.55, 9.7), (2.75, 9.75), (2.75, 10.0), (4.05, 12.0), (4.20, 12.08), (4.20, 12.40), (4.0, 12.5), (2.2, 12.95), (2.1, 13.05), (0, 13.1)], blanco, 144, None, None, True); anillo(4.2, 12.12, .22); anillo(2.75, 9.78, .18)
    n_ = V((2.0, 0, -1.3)).normalized()
    for i in range(12): a = 2*pi*i/12+.13; e = V((cos(a)*n_.x, sin(a)*n_.x, n_.z)); ojo_buey(V((cos(a)*3.40, sin(a)*3.40, 11.0)), e, .56, pantalla)
    baranda(circ(3.6), 12.62); plato_antena((-1.3, .6, 13.75), (-.7, .1, .7), 1.25); barra((-1.3, .6, 13.0), (-1.3, .6, 13.6), .12, acero, 16); [barra((x, y, 13.0), (x, y, 13.0+h), .03, acero, 10, .010) for x, y, h in ((1.2, .9, 3.6), (1.6, -.6, 2.2), (.4, 1.6, 2.6))]; torno([(.08, 0), (.08, .1), (0, .14)], rojo, 16, (1.2, .9, 16.6)); rueda((.6, -.6, 13.08), (0, 0, 1), .3, rojo)
    # the lift, outside, with its own small windows: one sees who goes up
    torno([(1.0, 0.05), (1.0, 11.6), (.9, 11.9), (0, 12.0)], blanco, 64, (-4.35, 0, 0), None, True); [torno([(1.0, z), (1.05, z+.01), (1.05, z+.13), (1.0, z+.14)], acero, 64, (-4.35, 0, 0), None, True) for z in (.3, 3.1, 5.9, 8.7, 11.4)]; [ojo_buey((-4.35, -1.0, z), (0, -1, 0), .30) for z in (2.0, 4.6, 7.4, 10.1)]
    for z in (2.0, 5.2, 8.2): barra((-3.5, 0, z), (-2.3, 0, z), .75, tela, 32)
    franja(2.6, 2.95, azul); boca(((-90, True), (90, True), (0, True)), 2.62)
def _huerta():
    """Vertical garden: five decks of trays under lamps, machines at the foot."""
    R = 4.0; torno([(3.7, .45), (R, .55), (R, 3.4), (3.9, 3.5)], blanco, 160, None, None, True); [anillo(R, z) for z in (.60, 3.24)]; patas(3.7, 10); faldon_redondo(3.75, .5); [barra(V((cos(a)*(R+.005), sin(a)*(R+.005), .76)), V((cos(a)*(R+.005), sin(a)*(R+.005), 3.24)), .012, gris, 6) for a in [2*pi*i/20+.08 for i in range(20)]]
    for k in range(5):
        z0 = 3.4+3.05*k; f = lambda u, v: (lambda a: (lambda r: V((cos(a)*r, sin(a)*r, z0+3.0*v)))(R-.06+.42*max(0, sin(pi*v))**.55+.05*abs(sin(a*12))**.6*sin(pi*v)+.010*noise.noise(V((cos(a)*9, sin(a)*9, v*6+k)))))(2*pi*u); manto(f, 192, 22, tela); anillo(R, z0+2.95, .20, .07)
        for j in range(24): a = 2*pi*j/24; cinta([V((cos(a)*r, sin(a)*r, z0+3.0*v)) for r, v in [(R-.045+.42*max(0, sin(pi*i/14))**.55, i/14) for i in range(15)]], [(cos(a), sin(a), 0)]*15, .08, .012, correa)
        for j in range(12): a = 2*pi*(j+.25)/12; ojo_buey(V((cos(a)*(R+.47), sin(a)*(R+.47), z0+1.5)), (cos(a), sin(a), 0), .50, rosa)
    zt = 3.4+3.05*5; torno([(R, zt), (R, zt+.25), (3.4, zt+.75), (1.6, zt+1.15), (1.5, zt+1.3), (0, zt+1.35)], blanco, 144, None, None, True); baranda(circ(3.5), zt+.68)
    for j in range(8): a = 2*pi*j/8+.2; caja((cos(a)*2.5, sin(a)*2.5, zt+1.75), (1.7, .06, 1.7), blanco, .02, Matrix.Rotation(a, 3, 'Z')); [barra((cos(a)*r, sin(a)*r, zt+.75), (cos(a)*r, sin(a)*r, zt+1.0), .03, acero, 8) for r in (1.9, 3.1)]
    torno([(.9, zt+1.3), (.95, zt+1.4), (.95, zt+3.0), (.7, zt+3.3), (0, zt+3.35)], tanque_m, 48, None, None, True)
    for i, (m, r_) in enumerate(((azul, .09), (amarillo, .06), (azul, .09))): a = radians(-118-7*i); r = R+.62; tubo(curva([V((cos(a)*(R-.1), sin(a)*(R-.1), 1.5)), V((cos(a)*(r-.1), sin(a)*(r-.1), 1.7)), V((cos(a)*r, sin(a)*r, 2.6)), V((cos(a)*r, sin(a)*r, 9)), V((cos(a)*r, sin(a)*r, zt-.6)), V((cos(a)*(r-.15), sin(a)*(r-.15), zt+.2)), V((cos(a)*(R-.6), sin(a)*(R-.6), zt+.62))], 10), r_, m, 12); [barra(V((cos(a)*(R-.02), sin(a)*(R-.02), 3.4+3.05*k)), V((cos(a)*(r+.02), sin(a)*(r+.02), 3.4+3.05*k)), .04, acero, 8) for k in range(1, 5)]
    franja(R, 2.86, verde); franja(R, zt+.02, verde, .22); boca(((-90, True), (90, True), (0, True), (180, True)), R+.02)
def _casas(alto=99., pisos=3):
    """Homes under the ground of Mars: three terraces of soil laid bead by bead over cloth, windows deep in the wall."""
    TR = ((8.2, 0., 0.), (6.5, 3.35, .75), (4.8, 6.7, 1.5))
    for k, (r, z, dy) in enumerate(TR[:pisos]):
        cy = dy; h = 3.35; ul = k == 2
        pf = [(r+.35, z-.02 if k else 0.), (r+.12, z+.9), (r, z+2.5), (r-.10, z+3.0), (r-.34, z+3.30), (r-.60, z+3.36)]+([(r-1.5, z+3.42), (0, z+3.44)] if not ul else [(r*c_, z+3.36+1.25*s_) for c_, s_ in [(cos(t*pi/20)*.88, sin(t*pi/20)) for t in range(1, 10)]]+[(0, z+4.61)]); torno([(a_*(1), b_) for a_, b_ in pf], tierra, 160, (0, cy, 0), None, True)
        n = (9, 7, 5)[k]
        for i in range(n):
            g = -90+(i-(n-1)/2)*(150/(n-1)); 
            if k == 0 and abs(g+90) < 9: continue
            a = radians(g); e = V((cos(a), sin(a), 0)); c = V((0, cy, z+1.62))+e*(r-.02); torno([(.88, -.5), (.90, .20), (.84, .30), (.66, .32), (.52, .02), (.50, -.35)], canto_m if False else blanco, 56, c, e, True); torno([(.60, .14), (0, .18)], lampara, 40, c, e, True); [barra(c+e*.21+V((-sin(a), cos(a), 0))*x, c+e*.21+V((-sin(a), cos(a), 0))*x2, .022, acero, 8) for x, x2 in ((-.56, .56),)]; barra(c+e*.21+V((0, 0, -.56)), c+e*.21+V((0, 0, .56)), .022, acero, 8)
        franja(r+.0, z+2.50, mostaza, .20, c=(0, cy, 0), n=160)
        if not ul: r2 = TR[k+1][0]; baranda([(x, y+cy) for x, y in circ(r-.55, -168, -12, 60)], z+3.36)
    if pisos == 3: torno([(.7, 11.1), (.75, 11.3), (.75, 11.6), (.4, 11.8), (0, 11.82)], blanco, 40, (0, 1.5, 0), None, True); [torno([(.12, 0), (.12, .5), (.2, .55), (.2, .7), (0, .8)], acero, 20, (x, 2.6, 10.9)) for x in (-1.5, 1.5)]
    e = V((0, -1, 0)); puerto(V((0, -8.42, 2.0)), e, 1.10, True, fondo=1.4)
    for g in (0, 180, 90): a = radians(g); e = V((cos(a), sin(a), 0)); puerto(e*8.42+V((0, 0, 2.0)), e, 1.10, True, fondo=1.6)
def _salon():
    """The great hall: ice held in cloth, so that the light of day comes in where everybody meets. Two decks."""
    per = cascaron(10.6, .55, 3.2, 10.8, 10.1, 1.5); carpa(per, 24, .34, hielo_m, correa, hoops=(.22, .44, .64, .82), nv=96, ancho=.16, vert=5)
    torno([(9.6, .10), (10.4, .12), (10.45, .20), (10.45, .62), (10.2, .75), (9.9, .75)], blanco, 200, None, None, True); [perno(V((10.45*cos(a), 10.45*sin(a), .42)), (cos(a), sin(a), 0), .03, acero) for a in [2*pi*i/96 for i in range(96)]]; torno([(1.6, 10.6), (1.7, 10.75), (1.7, 11.0), (1.3, 11.25), (.7, 11.4), (0, 11.45)], blanco, 72, None, None, True); baranda(circ(1.45), 11.05); franja(10.46, .26, teja, .26, 200); torno([(10.35, .14), (10.75, .0)], tierra, 160, None, None, True)
    for i in range(24):
        a = 2*pi*(i+.5)/24
        if min(abs((degrees_(a)-g+180) % 360-180) for g in range(0, 360, 60)) < 12: continue
        ojo_buey(V((cos(a)*10.82, sin(a)*10.82, 2.55)), (cos(a), sin(a), 0), .55)
    boca([(g, True) for g in range(0, 360, 60)], 10.9); [torno([(1.20, -1.0), (1.42, -.7), (1.40, -.2), (1.24, .0)], tela, 72, V((cos(radians(g))*10.9, sin(radians(g))*10.9, 2.0)), (cos(radians(g)), sin(radians(g)), 0), True) for g in range(0, 360, 60)]
degrees_ = lambda a: a*180/pi
def _cafeteria():
    """Kitchen and long table: a wide tent, with the chimneys of the kitchen air."""
    carpa(cascaron(5.6, .60, 2.2, 5.6, 5.2, 1.1), 28, .16, nv=64, ancho=.10); torno([(4.8, .42), (5.32, .44), (5.36, .52), (5.36, .68), (5.2, .74)], blanco, 160, None, None, True); franja(5.37, .50, verde, .16, 160); patas(4.9, 14, .5); faldon_redondo(4.95, .45); torno([(1.2, 5.45), (1.3, 5.55), (1.3, 5.75), (.9, 5.95), (0, 6.05)], blanco, 64, None, None, True)
    [(torno([(.26, 0), (.26, 1.3), (.42, 1.35), (.42, 1.62), (.12, 1.85), (0, 1.86)], m, 32, (x, y, 4.95))) for x, y, m in ((-1.9, .9, naranja), (-2.1, -.4, acero))]
    for i in range(14):
        g = 360*(i+.5)/14
        if min(abs((g-k+180) % 360-180) for k in (0, 90, 180, 270)) < 14: continue
        a = radians(g); ojo_buey(V((cos(a)*5.66, sin(a)*5.66, 2.75)), (cos(a), sin(a), .12), .42)
    boca([(g, True) for g in (0, 90, 180, 270)], 5.72); [torno([(1.20, -.8), (1.36, -.5), (1.34, -.15), (1.24, .0)], tela, 72, V((cos(radians(g))*5.72, sin(radians(g))*5.72, 2.0)), (cos(radians(g)), sin(radians(g)), 0), True) for g in (0, 90, 180, 270)]
def _ciencia():
    """Laboratory: a long metal body with two decks; outside, the rack where stones wait without touching the air."""
    R, H, L = 3.0, 3.3, 6.2; Yy = V((0, 1, 0)); pf = [(0, -L-1.3)]+[(1.2+(R-1.2)*cos(t*pi/2)**.7, -L-1.3*sin(t*pi/2)) for t in [k/14 for k in range(14, 0, -1)]]+[(R, -L), (R+.05, -L+.01), (R+.05, -L+.2), (R, -L+.21), (R, -2.1), (R+.04, -2.09), (R+.04, -1.93), (R, -1.92), (R, 1.92), (R+.04, 1.93), (R+.04, 2.09), (R, 2.1), (R, L-.21), (R+.05, L-.2), (R+.05, L-.01), (R, L)]+[(1.2+(R-1.2)*cos(t*pi/2)**.7, L+1.3*sin(t*pi/2)) for t in [k/14 for k in range(1, 15)]]+[(0, L+1.3)]
    torno(pf, blanco, 144, (0, 0, H), Yy, True); [perno(V((cos(a)*(R+.05), y, H+sin(a)*(R+.05))), (cos(a), 0, sin(a)), .016, acero) for y in (-L+.1, L-.1) for a in [2*pi*i/56 for i in range(56)]]; [barra(V((cos(a)*R, y0, H+sin(a)*R)), V((cos(a)*R, y1, H+sin(a)*R)), .012, gris, 6) for a in [2*pi*i/16+.1 for i in range(16)] for y0, y1 in ((-L+.2, -2.1), (-1.92, 1.92), (2.1, L-.2))]
    for s in (-1, 1):
        for y in (-5, -3.6, -.9, .9, 3.6, 5): [ojo_buey(V((s*cos(b)*R, y, H+sin(b)*R)), (s*cos(b), 0, sin(b)), .30) for b in ((.52,) if abs(y) < 1.5 else (-.12, .52))]
    [franja(R, y, violeta, .34, c=(0, 0, H), eje=(0, 1, 0)) for y in (-2.55, 2.2)]; [puerto(V((0, s*(L+1.32), 2.0)), (0, s, 0), 1.10, True, fondo=.9) for s in (-1, 1)]; [puerto(V((s*(R-.10), 0, 2.0)), (s, 0, 0), 1.10, True, fondo=.7) for s in (-1, 1)]
    for y in (-5, -2.5, 2.5, 5): [pata(s*1.6, y, .95, (s*.3, 0)) for s in (-1, 1)]; manto(lambda u, v: V(((R+.03)*sin((u-.5)*2.0), y+(v-.5)*.4, H-(R+.03)*cos((u-.5)*2.0))), 40, 1, acero, False)
    [caja(V((0, y, H+R+.5)), (2.4, 1.9, .05), blanco, .01) for y in (-4.4, -2.2, 2.2, 4.4)]; [barra((x, y, H+R-.2), (x, y, H+R+.49), .03, acero, 8) for y in (-4.4, -2.2, 2.2, 4.4) for x in (-.7, .7)]; n = 60; falda([V((2.0, -6+12*i/n, 0)) for i in range(n)]+[V((2.0-4*i/20, 6, 0)) for i in range(20)]+[V((-2.0, 6-12*i/n, 0)) for i in range(n)]+[V((-2.0+4*i/20, -6, 0)) for i in range(20)], .9)
def _estante():                                                             # stones in closed tubes, as those of Perseverance, and one that is too big
    [barra((x, y, 0), (x, y, 1.5), .04, acero, 10) for x in (-1.3, 1.3) for y in (-.35, .35)]; [caja((0, 0, z), (2.7, .8, .05), gris, .01) for z in (.35, .85, 1.35)]
    for z in (.38, .88): [torno([(.07, 0), (.07, .34), (.05, .38), (0, .39)], (blanco, naranja, azul)[i % 3], 16, (-1.15+i*.23, 0, z)) for i in range(11)]
    [roca((-.8+.8*i, 0, 1.38+.13), .24, i+3) for i in range(3)]
def roca(c, r, s=0):
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=3, radius=r); [setattr(v, 'co', V((v.co.x*1.25, v.co.y, v.co.z*.66))*(1+.45*noise.noise(v.co*(1.5/r)+V((s*7.3, 0, 0))))) for v in b.verts]; d = bpy.data.meshes.new('Roca'); b.to_mesh(d); b.free(); d.materials.append(roca_m); [setattr(p, 'use_smooth', True) for p in d.polygons]; o = bpy.data.objects.new('Roca', d); sc.collection.objects.link(o); o.location = c; return o
def _garaje():
    """Garage and workshop: a vault with a round door that rolls aside. When it is shut, it is filled with air and one mends without a suit."""
    R, H, L = 4.6, 2.6, 6.0; a0 = -.58; A = lambda u: a0+(pi-2*a0)*u; Q = lambda u, y, r: V((cos(A(u))*r, y, H+sin(A(u))*r))
    manto(lambda u, v: Q(u, -L+2*L*v, R), 96, 24, tierra, False); manto(lambda u, v: Q(u, -L+.1+(2*L-.2)*v, R-.55), 96, 2, forro, False); [cinta([Q(i/80, y, R+.02) for i in range(81)], [Q(i/80, y, 1)-Q(i/80, y, 0) for i in range(81)], .42, .06, acero) for y in (-L+.25, -2, 2, L-.25)]
    def tapa(y, s, rb):                                                     # end wall, with a round mouth of radius rb
        n = 96; e1 = [Q(i/n, y, R) for i in range(n+1)]+[V((R*cos(a0)*(-1+2*i/20), y, H+sin(a0)*R)) for i in range(1, 20)]; c = V((0, y, 2.95)); e2 = [c+(p-c).normalized()*rb for p in e1]; m_ = len(e1); malla('Tapa', e1+e2, [(i, (i+1) % m_, m_+(i+1) % m_, m_+i) for i in range(m_)], blanco, False)
    tapa(-L, -1, 2.75); torno([(2.75, -.3), (2.75, .22), (2.95, .24), (3.15, .20), (3.15, 0)], naranja, 96, (0, -L, 2.95), (0, -1, 0), True); [caja(V((cos(t)*2.96, -L-.24, 2.95+sin(t)*2.96)), (.28, .02, .28), blanco, 0, Matrix.Rotation(-t, 3, 'Y')) for t in [2*pi*i/20 for i in range(20)]]
    e1 = [Q(i/60, L, R) for i in range(61)]; malla('Fondo', e1, [tuple(range(61))], blanco, False); puerto((0, L+.02, 2.0), (0, 1, 0), 1.10, True, fondo=.8); caja((0, -.2, .10), (7.6, 2*L-.6, .20), gris, .02); malla('Rampa', [(-2.6, -L-3.2, .0), (2.6, -L-3.2, .0), (2.4, -L+.2, .22), (-2.4, -L+.2, .22), (-2.6, -L-3.2, -.1), (2.6, -L-3.2, -.1), (2.4, -L+.2, -.1), (-2.4, -L+.2, -.1)], [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (3, 2, 6, 7), (0, 3, 7, 4)], gris, False)
    torno([(0, -.12), (2.7, -.12), (2.78, -.05), (2.78, .12), (2.6, .2), (1.5, .3), (.5, .34), (0, .34)], blanco, 96, (6.1, -L-.45, 2.95), (0, -1, 0), True); rueda((6.1, -L-.78, 2.95), (0, -1, 0), .55, rojo, 6, .035); [barra((6.1+cos(t)*.75, -L-.80, 2.95+sin(t)*.75), (6.1+cos(t)*2.5, -L-.68, 2.95+sin(t)*2.5), .05, acero, 8) for t in [2*pi*i/6 for i in range(6)]]; caja((3.4, -L-.45, .09), (11.0, .26, .18), acero, .02); caja((5.8, -L-.10, 5.95), (5.0, .5, .16), acero, .02); [barra((x, -L-.45, .1), (x, -L-.1, 5.95), .09, acero, 12) for x in (8.95,)]; ojo_buey((6.1+1.0, -L-.74, 4.0), (0, -1, 0), .30, vidrio)
    [caja((x, L-1.2, .62), (1.3, .7, .85), m, .02) for x, m in ((-2.4, azul), (-1.0, naranja), (2.3, azul))]; [farol((x, -L-.12, 6.35), (0, -.6, -1)) for x in (-1.6, 0, 1.6)]; caja((0, 0, H+R-.80), (.5, 2*L-1, .10), lampara, .01)
def _rover():
    """The rover with a cabin of the great hangar (hangar-v1), at its size: 6.2 m, six wheels."""
    ST = [(-2.98, .92, 1.10, .80, 1.24, 1.42, 1.66, 1.80), (-2.62, 1.02, 1.42, 1.02, 1.16, 1.40, 2.02, 2.24), (-1.86, 1.05, 1.52, 1.16, 1.14, 1.40, 2.66, 3.20), (-1.30, 1.05, 1.54, 1.20, 1.14, 1.40, 2.76, 3.34), (2.35, 1.05, 1.54, 1.20, 1.14, 1.40, 2.76, 3.34), (2.72, .95, 1.40, 1.05, 1.24, 1.46, 2.62, 3.14)]; vs = [V((x*c[k], c[0], c[z])) for c in ST for x, k, z in ((-1, 1, 4), (-1, 2, 5), (-1, 2, 6), (-1, 3, 7), (1, 3, 7), (1, 2, 6), (1, 2, 5), (1, 1, 4))]
    T['fin'](malla('Casco', vs, [(i*8+j, i*8+(j+1) % 8, i*8+8+(j+1) % 8, i*8+8+j) for i in range(5) for j in range(8)]+[tuple(range(8)), tuple(range(40, 48))], blanco, False), .06, 3); n = V((0, -.785, .62)).normalized(); a, b = V((0, -2.56, 2.31)), V((0, -1.94, 3.10)); malla('Sello', [a+V((x, 0, -.04))+n*.02 for x in (-1.0, 1.0)]+[b+V((x, 0, .04))+n*.02 for x in (1.1, -1.1)], [(0, 1, 2, 3)], negro, False); [malla('Vidrio', [a+V((x0, 0, 0))+n*.035, a+V((x1, 0, 0))+n*.035, b+V((x1*1.1, 0, 0))+n*.035, b+V((x0*1.1, 0, 0))+n*.035], [(0, 1, 2, 3)], oro, False) for x0, x1 in ((-.93, -.36), (-.33, .33), (.36, .93))]
    caja((0, .05, 1.06), (1.6, 5.3, .3), acero, .04); caja((0, -2.92, 1.02), (2.3, .22, .34), acero, .05)
    for s in (-1, 1):
        caja((s*1.555, .7, 1.46), (.03, 3.2, .06), naranja, .005); caja((s*1.56, -.78, 2.06), (.06, .85, 1.15), gris, .02); [caja((s*1.555, .22+k*.74, 2.1), (.03, .68, 1.1), blanco, .01) for k in range(3)]; [torno([(0, 0), (.13, 0), (.13, .1), (0, .11)], lampara, 18, (s*(.66+.3*k), -2.1, 3.28), (0, -1, -.1)) for k in range(2)]; torno([(0, 0), (.13, 0), (.13, .08), (0, .09)], lampara, 18, (s*.78, -2.98, 1.52), (0, -1, 0))
        for y in (-1.86, .02, 1.90):
            c = V((s*1.62, y, .74)); torno([(.60, -.28), (.71, -.28), (.74, -.18), (.74, .18), (.71, .28), (.60, .28), (.60, -.28)], negro, 40, c, (1, 0, 0), True); torno([(.20, -.27), (.20, .27)], acero, 24, c, (1, 0, 0)); [barra(c+V((e, cos(t)*.2, sin(t)*.2)), c+V((e, cos(t+.4)*.62, sin(t+.4)*.62)), .022, acero, 6) for t in [2*pi*i/12 for i in range(12)] for e in (-.16, .16)]; [caja(c+V((0, cos(t)*.745, sin(t)*.745)), (.57, .05, .04), negro, 0, Matrix.Rotation(t-pi/2, 3, 'X')) for t in [2*pi*(i+.5)/28 for i in range(28)]]; barra((s*.78, y, 1.0), (s*1.4, y, .74), .08, acero, 12); torno([(0, 0), (.13, 0), (.10, .06), (0, .06)], naranja, 16, c+V((s*.27, 0, 0)), (s, 0, 0))
    caja((-.1, 1.15, 3.44), (.95, .75, .22), gris, .03); barra((-.72, -1.42, 3.3), (-.72, -1.42, 3.9), .035, acero, 10); plato_antena((-.72, -1.42, 4.1), (.35, -.55, .76), .38); [barra((s*1.0, 2.4, 3.2), (s*1.0, 2.4, 4.6), .014, negro, 6) for s in (-1, 1)]
def _tanques():
    """Air and water, each with its shape and colour, and the pipe that joins them."""
    for x, m, h, r in ((-3.2, tanque_m, 4.6, 1.15), (0, tanque_m, 4.6, 1.15)): torno([(.6, .55), (r, 1.0), (r, h), (r*.8, h+.45), (.3, h+.65), (0, h+.67)], m, 64, (x, 0, 0), None, True); [torno([(r, z), (r+.05, z+.01), (r+.05, z+.14), (r, z+.15)], acero, 64, (x, 0, 0), None, True) for z in (1.3, 2.7, 4.1)]; [barra((x+cos(a)*r*.9, sin(a)*r*.9, 0), (x+cos(a)*r*.9, sin(a)*r*.9, 1.3), .07, acero, 12) for a in (.8, 2.4, 3.9, 5.5)]
    torno([(1.35*sin(pi*k/24), 2.1-1.35*cos(pi*k/24)) for k in range(1, 24)], blanco, 64, (3.4, 0, 0), None); torno([(1.35, 2.0), (1.42, 2.01), (1.42, 2.19), (1.35, 2.2)], amarillo, 64, (3.4, 0, 0), None, True); [barra((3.4+cos(a)*1.25, sin(a)*1.25, 0), (3.4+cos(a)*1.32, sin(a)*1.32, 2.1), .07, acero, 12) for a in (.8, 2.4, 3.9, 5.5)]
    tubo(curva([V((-3.2, -1.1, 1.2)), V((-3.2, -1.5, 1.0)), V((-2.6, -1.8, .8)), V((0, -1.8, .8)), V((2.8, -1.8, .8)), V((3.4, -1.6, 1.1)), V((3.4, -1.2, 1.7))], 8), .08, azul, 12); tubo(curva([V((0, -1.1, 1.2)), V((0, -1.5, 1.05)), V((0, -1.78, .85))], 6), .08, azul, 12); [barra((x, -1.8, 0), (x, -1.8, .8), .05, acero, 10) for x in (-1.6, 1.6)]
    for i in range(3): caja((-2.6+i*2.6, 1.9, 1.8), (2.2, .08, 2.8), blanco, .02); [barra((-2.6+i*2.6+x, 1.9, 0), (-2.6+i*2.6+x, 1.9, .5), .05, acero, 10) for x in (-.8, .8)]; [caja((-2.6+i*2.6, 1.85, .6+.27*k), (2.1, .02, .02), acero, 0) for k in range(10)]
def _torre():
    """Mast of 15 m on three feet: from there a rover is heard as far as 10 km (colonia-plano-v1)."""
    p = lambda k, z: V((cos(2*pi*k/3+.5)*(1.5-1.15*z/15), sin(2*pi*k/3+.5)*(1.5-1.15*z/15), z)); [barra(p(k, 0), p(k, 15), .07, acero, 12, .05) for k in range(3)]; [torno([(.35, 0), (.35, .05), (.12, .2)], acero, 24, p(k, 0)) for k in range(3)]; zs = [15*(i/9)**.92 for i in range(10)]
    for a, b in zip(zs, zs[1:]): [(barra(p(k, a), p((k+1) % 3, b), .028, acero, 8), barra(p(k, b), p((k+1) % 3, b), .028, acero, 8)) for k in range(3)]
    [cinta([p(k, z) for z in (z0, z0+1.5)], [p(k, 0)-V((0, 0, 0))]*2, .16, .08, naranja) for k in range(3) for z0 in (6, 12)]; torno([(.6, 15), (.6, 15.1), (0, 15.12)], gris, 32, None, None, True); barra((0, 0, 15.1), (0, 0, 16.2), .14, acero, 16); plato_antena((0, 0, 16.5), (.45, -.35, .8), 1.7); [plato_antena(p(k, 10)+p(k, 0).normalized()*.45, p(k, 0), .5) for k in (0, 2)]; [barra(p(k, 10), p(k, 10)+p(k, 0).normalized()*.4, .06, acero, 10) for k in (0, 2)]; barra((.4, .3, 15.1), (.4, .3, 18.2), .03, acero, 8, .01); torno([(.09, 0), (.09, .1), (0, .15)], rojo, 16, (.4, .3, 18.2))
def _panel():
    """Solar tracker: cells that turn towards the Sun, a brush to take off the dust."""
    Rm = Matrix.Rotation(radians(38), 3, 'X') ; c = V((0, 0, 2.05)); torno([(.4, 0), (.4, .06), (.14, .12), (.12, 1.7), (.2, 1.75), (.2, 1.95), (0, 1.96)], acero, 28, None); caja(c, (4.4, 2.5, .07), blanco, .01, Rm)
    for i in range(4):
        for j in range(2): caja(c+Rm@V((-1.62+i*1.08, -.6+j*1.2, .045)), (1.02, 1.14, .02), celda, .002, Rm)
    caja(c+Rm@V((.7, 0, .10)), (.10, 2.6, .10), naranja, .01, Rm)
def _impresora():
    """The machine that lays the ground of Mars, bead by bead: the next house, half made."""
    n = 150; 
    def muro(u, v): a = radians(-100+290*u); r = 8.3; h = 2.9-1.6*max(0, (u-.72)/.28); return V((cos(a)*(r-(.55 if v > .5 else -.35*(1-min(1, v*2)))), sin(a)*(r-(.55 if v > .5 else 0)), h*(min(1, v*2) if v <= .5 else max(0, 2-2*v))))
    vs = [(cos(a)*r, sin(a)*r, z) for a, h in [(radians(-100+290*i/n), 2.9-round(12*max(0, (i/n-.55)/.45))/12*2.5) for i in range(n+1)] for r, z in ((8.6, 0), (8.45, h*.5), (8.35, h), (7.55, h), (7.45, h*.5), (7.45, 0))]; malla('Muro', vs, [(i*6+j, i*6+6+j, i*6+7+j, i*6+j+1) for i in range(n) for j in range(5)]+[tuple(range(6)), tuple(range(n*6+5, n*6-1, -1))], tierra, True)
    b = V((0, 0, 0)); torno([(1.3, 0), (1.3, .25), (.7, .35), (.55, 1.2), (.55, 1.5), (0, 1.5)], naranja, 48, None); barra((0, 0, 1.5), (0, 0, 7.6), .30, blanco, 24, .22); torno([(.4, 7.4), (.4, 7.9), (0, 7.95)], naranja, 32, None); a = radians(186); e = V((cos(a), sin(a), 0)); p1 = V((0, 0, 7.6)); p2 = e*8.0+V((0, 0, 6.6)); barra(p1, p2, .20, naranja, 20, .13); barra(V((0, 0, 7.6)), -e*2.4+V((0, 0, 7.9)), .20, naranja, 20); caja(-e*2.4+V((0, 0, 7.7)), (.9, .9, .9), acero, .05); barra(p2+V((0, 0, .25)), V((p2.x, p2.y, 1.9)), .11, acero, 16); torno([(.05, 0), (.22, .5), (.22, .95), (.1, 1.0)], naranja, 24, (p2.x, p2.y, 1.0)); tubo(curva([V((.5, .2, 1.3)), V((.8, .3, 3)), V((.4, .2, 6.6)), p1+e*1.2+V((0, 0, .35)), p1.lerp(p2, .55)+V((0, 0, .26)), p2+V((0, 0, .5))], 10), .07, negro, 10)
def _nave():
    """The ship of the families, far on its landing place: a plain lander, not one of a company."""
    torno([(3.6, 3.0), (4.4, 3.6), (4.4, 13.0), (4.1, 15.0), (3.0, 17.2), (1.2, 18.6), (0, 18.9)], blanco, 96, None, None, True); [torno([(4.4, z), (4.5, z+.05), (4.5, z+.35), (4.4, z+.4)], naranja, 96, None, None, True) for z in (4.2, 12.4)]; [torno([(.35, 0), (.9, -1.4)], acero, 32, (cos(a)*1.8, sin(a)*1.8, 3.1), None, True) for a in (.5, 2.6, 4.7)]; torno([(3.6, 3.0), (0, 3.05)], acero, 64, None, None, True)
    for k in range(4): a = pi/4+k*pi/2; e = V((cos(a), sin(a), 0)); barra(e*4.2+V((0, 0, 5.5)), e*7+V((0, 0, .5)), .28, acero, 16); barra(e*3.6+V((0, 0, 3.2)), e*7+V((0, 0, .5)), .18, acero, 16); torno([(1.1, 0), (1.1, .15), (.4, .5)], acero, 32, e*7)
    [ojo_buey(V((cos(a)*4.42, sin(a)*4.42, z)), (cos(a), sin(a), 0), .5) for z in (9, 11) for a in [2*pi*i/8 for i in range(8)]]
def _tramo():
    """A stretch of 12 m of the long street: a vault of printed ground, a strip of ice above for the light of day, lamps at both sides."""
    R, L = 3.6, 6.0; a0 = 0; f = lambda u, v: (lambda a, y: V((cos(a)*(R+1.2*max(0, 1-abs(sin(a))*1.15)**1.4), y, .0+sin(a)*(R+1.4)*(1+.0*y))))(pi*u, -L+2*L*v)
    manto(lambda u, v: f(u, v), 72, 40, tierra, False); [cinta([f(i/72, v)+(f(i/72, v)-V((0, f(i/72, v).y, 1))).normalized()*.03 for i in range(73)], [(f(i/72, v)-V((0, f(i/72, v).y, 1))) for i in range(73)], .5, .10, blanco) for v in (.02, .98)]
    for y in (-3.9, -1.3, 1.3, 3.9): torno([(1.02, -.35), (1.04, .22), (.98, .32), (.86, .34), (.80, .20)], blanco, 48, (0, y, R+1.38), (0, 0, 1), True); torno([(.84, .16), (.6, .34), (.3, .42), (0, .45)], hielo_m, 40, (0, y, R+1.38), (0, 0, 1), True)
    for s in (-1, 1):
        for y in (-3.4, 0, 3.4): b = .52; p = V((s*cos(b)*(R+1.2*max(0, 1-sin(b)*1.15)**1.4), y, sin(b)*(R+1.4))); e = V((s*cos(b), 0, sin(b)*.35)).normalized(); torno([(.70, -.6), (.72, .24), (.66, .32), (.52, .33), (.42, .05)], blanco, 48, p, e, True); torno([(.56, .20), (0, .24)], lampara, 32, p, e, True)
def _tapa_calle():
    R = 3.6; f = lambda u: (lambda a: V((cos(a)*(R+1.2*max(0, 1-abs(sin(a))*1.15)**1.4), 0, sin(a)*(R+1.4))))(pi*u); malla('Tapa', [f(i/72) for i in range(73)], [tuple(range(73))], blanco, False); puerto((0, -.02, 2.0), (0, -1, 0), 1.10, True, fondo=.3); [ojo_buey((x, -.02, 3.95), (0, -1, 0), .32) for x in (-1.1, 0, 1.1)]
def _fachada():
    """One home in the cliff: a room of cloth pushed into the rock; only its round front looks out."""
    torno([(2.65, -1.6), (2.65, .55), (2.85, .60), (2.90, .45), (2.90, -1.6)], tierra, 96, (0, 0, 2.55), (0, -1, 0), True); torno([(2.64, .30), (2.3, .42), (1.55, .62), (1.40, .66), (1.36, .50)], blanco, 96, (0, 0, 2.55), (0, -1, 0), True); torno([(1.40, .46), (0, .50)], lampara, 64, (0, 0, 2.55), (0, -1, 0), True); [barra((x, -.60, 2.55-sqrt(1.96-x*x)), (x, -.60, 2.55+sqrt(1.96-x*x)), .035, acero, 8) for x in (-.5, .5)]; barra((-1.4, -.60, 2.55), (1.4, -.60, 2.55), .035, acero, 8); [perno(V((cos(t)*2.0, -.52, 2.55+sin(t)*2.0)), (0, -1, 0), .03, acero) for t in [2*pi*i/24 for i in range(24)]]
def _cabina():
    """Cabin of the inclined lift."""
    caja((0, 0, 1.5), (2.4, 2.4, 2.4), naranja, .5, None, 5); [ojo_buey(V((x, y, 1.75)), (x, y, 0), .6) for x, y in ((0, -1.21), (1.21, 0), (-1.21, 0))]; caja((0, 0, .15), (2.0, 2.6, .3), acero, .04); torno([(.3, 2.68), (.3, 2.9), (0, 2.95)], acero, 24, None)
def _ascensor_torre(): pass
def hacer(cuales):
    for n in cuales: arma(n, globals()['_'+n]); print('PIEZA', n, len(PROTO[n].polygons), flush=True)
