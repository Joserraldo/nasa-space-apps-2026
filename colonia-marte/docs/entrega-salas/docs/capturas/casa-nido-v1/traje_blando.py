"""Her suit, soft and white: from the drawing of the intro (intro-viva-v2/2-nina-traje-blanco.png) and from the pencil drawing of Maria Paula (dibujos-maria-paula/personaje-traje.jpg):
a puffed body, the box of buttons, the moon, two stripes a sleeve, red knees, fat boots, a yellow pack and two ribbed hoses. Made in the rest pose and tied to her bones. Runs inside nido.py or ficha.py."""
from mathutils.bvhtree import BVHTree
GRUPO = ['']
def brazo_o_cuerpo(p, l, J, seg, TR, perfil, x0, x1):
    """0 for the trunk and the legs, 1 for the sleeve: near the shoulder they blend, and lower down each point goes with whichever it is nearer to."""
    k = lambda x, a, b: (lambda t: t*t*(3-2*t))(max(0, min(1, (x-a)/(b-a)))); alto = k(abs(p.x), x0, x1)
    if p.z < .40: return 0.
    dis = {}
    for a, b, pf, nm, ll in seg:
        if ll == l: t = max(0, min(1, (p-a).dot(b-a)/(b-a).length_squared)); g = 'b' if nm in ('brazo', 'ante') else 'c'; dis[g] = min(dis.get(g, 9), (p-a.lerp(b, t)).length-perfil(pf, t)[0])
    if p.z > .50: rx, ry, cy = perfil(TR, max(TR[0][0], min(TR[-1][0], p.z))); dis['c'] = min(dis['c'], (hypot(p.x/rx, (p.y-cy)/ry)-1)*rx)
    bajo = k(dis['c']-dis['b'], -.005, .005); f = k(p.z, .665, .735); return bajo*(1-f)+alto*f
def vestir(ni, arm, sucio=1.):                                             # `sucio`: how much of Mars she brings on her
    HU = {b.name: b.head_local.copy() for b in arm.data.bones}; quita = ('Campera', 'Cargo', 'Cano', 'Aro', 'Refuerzo', 'Mochila', 'Luz', 'Correa', 'Punto', 'Luna', 'NZapato'); ma = [m.name.replace('Nia ', '').split('.')[0] for m in ni.data.materials]
    bm = bmesh.new(); bm.from_mesh(ni.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if ma[f.material_index] in quita], context='FACES'); bm.to_mesh(ni.data); bm.free()
    tela = mat('Traje', '#f7f0e3', '#ebe1d0', fino=520, rel=.45, esc=7, suc=.55); rojo = mat('Traje rojo', '#e2583a', '#cd4a2e', fino=520, rel=.45, esc=9, suc=.4); teal = mat('Bota', '#2f8f91', '#247678', rough=.55, fino=160, rel=.2, esc=8, suc=.45); suela = mat('Suela', '#1f5557', rough=.8); amar = mat('Mochila blanda', '#efb52e', '#dd9f1f', fino=420, rel=.45, esc=8, suc=.45); celes = mat('Cuello', '#8fc3cf', '#76aebd', rough=.4, rel=.05, suc=.35); gris = mat('Manguera', '#cfd3d6', '#b5bbc0', rough=.5, rel=.05, suc=.6)
    sep = lambda l, x: V((x if l == 'D' else -x, 0, 0)); J = {l: (HU['brazo'+l], HU['ante'+l], HU['mano'+l], HU['muslo'+l]+sep(l, .006), HU['pierna'+l]+sep(l, .013), HU['pie'+l]+sep(l, .016)) for l in 'DI'}
    def cuerpo(bolas, voxel, alisa, nombre, m):                             # many soft balls become one skin
        bm = bmesh.new()
        for c, r in bolas: bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*r, 1)))
        d = bpy.data.meshes.new(nombre); bm.to_mesh(d); bm.free(); d.materials.append(m); o = bpy.data.objects.new(nombre, d); sc.collection.objects.link(o); r_ = o.modifiers.new('R', 'REMESH'); r_.mode = 'VOXEL'; r_.voxel_size = voxel; r_.use_smooth_shade = True; s_ = o.modifiers.new('S', 'SMOOTH'); s_.factor = .5; s_.iterations = alisa
        d2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = d2; return o
    def perfil(ps, t):
        for (a, *x), (b, *y) in zip(ps, ps[1:]):
            if t <= b: k = (t-a)/(b-a); k = k*k*(3-2*k); return [p+(q_-p)*k for p, q_ in zip(x, y)]
        return ps[-1][1:]
    TR = ((.516, .080, .070, -.012), (.555, .101, .086, -.010), (.625, .099, .084, -.008), (.700, .103, .085, -.010), (.765, .102, .080, -.014), (.815, .082, .066, -.020), (.852, .060, .055, -.026)); bolas = []
    for k in range(60): z = .516+.336*k/59; rx, ry, cy = perfil(TR, z); bolas.append((V((0, cy, z)), (rx, ry, .022)))
    BR = ((0, .049), (.45, .055), (1, .046)); AN = ((0, .046), (.40, .052), (.86, .042), (1, .033)); MU = ((0, .060), (.35, .058), (1, .051)); PI = ((0, .051), (.45, .058), (.82, .054), (1, .042)); seg = []
    for l in 'DI':
        for a, b, pf, nm in ((J[l][0], J[l][1], BR, 'brazo'), (J[l][1], J[l][2]-(J[l][2]-J[l][1])*.10, AN, 'ante'), (J[l][3], J[l][4], MU, 'muslo'), (J[l][4], J[l][5]+V((0, .004, .080)), PI, 'pierna')):
            seg.append((a, b, pf, nm, l)); [bolas.append((a.lerp(b, k/26), [perfil(pf, k/26)[0]]*3)) for k in range(27)]
    o = cuerpo(bolas, .0042, 14, 'Traje', tela); d = o.data; d.calc_loop_triangles() if hasattr(d, 'calc_loop_triangles') else None
    raya = d.attributes.new('raya', 'FLOAT', 'POINT'); par = d.attributes.new('parche', 'FLOAT', 'POINT'); nor = [v.normal.copy() for v in d.vertices]; nuevo = []
    for i, v in enumerate(d.vertices):
        p = v.co; mej = None
        for a, b, pf, nm, l in seg:
            t = max(0, min(1, (p-a).dot(b-a)/(b-a).length_squared)); e = (p-a.lerp(b, t)).length-perfil(pf, t)[0]
            if mej is None or e < mej[0]: mej = (e, t, nm, l, (b-a).length)
        e, t, nm, l, L = mej; torso = abs(p.x) < .108 and p.z > .50 and nm in ('brazo', 'ante') and e > .012 or (nm == 'muslo' and p.z > .545); al = .0035*noise.noise(p*22)+.0016*noise.noise(p*55); r_ = 9.; pq = 9.
        if not torso and nm in ('brazo', 'ante', 'muslo', 'pierna'):
            junta = {'brazo': t, 'ante': 1-t, 'muslo': t, 'pierna': 1-t}[nm]; cerca = max(0, (junta-.60)/.40); s_ = t*L                    # cloth gathers near elbow and knee, and at the end of each limb
            al += .0036*cerca*sin(2*pi*s_/.021+3*noise.noise(p*14))*(.6+.6*noise.noise(p*11)+.4); fin_ = max(0, (t-.72)/.28) if nm in ('ante', 'pierna') else 0; al += .0024*fin_*sin(2*pi*s_/.0165+2*noise.noise(p*16))
            if nm == 'brazo': r_ = min(abs(t-.52), abs(t-.78))/.060
        elif p.z > .53: al += .0030*max(0, 1-abs(p.z-.575)/.030)*sin(2*pi*p.z/.017+4*noise.noise(p*9))                                # and round the waist
        if p.y > 0 and .47 < p.z < .60: al += .0027*max(0, 1-abs(p.x)/.085)*max(0, 1-abs(p.z-.525)/.065)*sin(2*pi*(p.z-.50-1.1*abs(p.x)+.012*noise.noise(p*17))/.0235)*(.55+.9*noise.noise(p*12+V((3, 0, 0))))      # the folds that leave the crotch
        for s_ in (-1, 1):
            k = J['D' if s_ > 0 else 'I'][4]; dx, dz = (p.x-k.x)/.040, (p.z-k.z-.002)/.043
            if p.y > k.y: u = (abs(dx)**3.2+abs(dz)**3.2)**(1/3.2); pq = min(pq, u)
        if pq < 1.25: al = al*(.3 if pq < 1 else 1)+.0070*max(0, min(1, (1.10-pq)/.18))
        raya.data[i].value = r_; par.data[i].value = pq; nuevo.append(p+nor[i]*al)
    for v, p in zip(d.vertices, nuevo): v.co = p
    t_ = tela.node_tree; pb = t_.nodes['Principled BSDF']; de_ = pb.inputs['Base Color'].links[0].from_socket
    for at, hasta in (('raya', 1), ('parche', 1.0)):
        a_ = t_.nodes.new('ShaderNodeAttribute'); a_.attribute_name = at; mr = t_.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = hasta-.05; mr.inputs[2].default_value = hasta+.03; mr.inputs[3].default_value = 1; mr.inputs[4].default_value = 0; t_.links.new(a_.outputs['Fac'], mr.inputs[0]); mx = t_.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; t_.links.new(mr.outputs[0], mx.inputs[0]); t_.links.new(de_, mx.inputs[6]); mx.inputs[7].default_value = (*lin('#e2583a'), 1); de_ = mx.outputs[2]
    def polvo(ob, m, z0, k0):
        at = ob.data.attributes.new('polvo', 'FLOAT', 'POINT')
        for i, v in enumerate(ob.data.vertices): at.data[i].value = max(0, min(.72, sucio*k0*(1-v.co.z/z0)*(1.05+1.3*noise.noise(v.co*19)+.5*noise.noise(v.co*60))+(.30*sucio*max(0, noise.noise(v.co*13+V((4, 0, 0)))-.05) if ob is o else 0)))
        if m.get('polvo'): return
        m['polvo'] = 1; g = m.node_tree; p_ = g.nodes['Principled BSDF']; a_ = g.nodes.new('ShaderNodeAttribute'); a_.attribute_name = 'polvo'; mx = g.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; g.links.new(a_.outputs['Fac'], mx.inputs[0]); g.links.new(p_.inputs['Base Color'].links[0].from_socket, mx.inputs[6]); mx.inputs[7].default_value = (*lin('#bd6f4a'), 1); g.links.new(mx.outputs[2], p_.inputs['Base Color'])
    t_.links.new(de_, pb.inputs['Base Color']); polvo(o, tela, .42, .62); BV = BVHTree.FromPolygons([v.co for v in d.vertices], [p.vertices for p in d.polygons]); piezas = {}
    def atar(o, pesos):                                                      # `pesos`: a bone, or a function of a point
        for h in (set(x for v in o.data.vertices for x in pesos(v.co)) if callable(pesos) else {pesos}): o.vertex_groups.new(name=h)
        for v in o.data.vertices:
            for h, w in (pesos(v.co).items() if callable(pesos) else ((pesos, 1.),)): o.vertex_groups[h].add([v.index], w, 'REPLACE')
        m_ = o.modifiers.new('Huesos', 'ARMATURE'); m_.object = arm; ms = o.modifiers
        while ms[0].type != 'ARMATURE' and len(ms) > 1 and False: pass
        o.parent = arm; return o
    sua = lambda x, a, b: (lambda k: k*k*(3-2*k))(max(0, min(1, (x-a)/(b-a))))
    def pesos(p):
        l = 'D' if p.x > 0 else 'I'; B, A, M_, Mu, Pi, Pe = J[l]; w = {}; out = brazo_o_cuerpo(p, l, J, seg, TR, perfil, .085, .118)
        ta = (p-B).dot(A-B)/(A-B).length_squared; an = sua(ta, .80, 1.20); 
        if out > 0: w['brazo'+l] = out*(1-an); w['ante'+l] = out*an
        r = 1-out
        if r > 0:
            pn = 1-sua(p.z, .475, .560); lado = 1. if p.z < .490 else sua(p.x if l == 'D' else -p.x, -.018, .018); ro = 1-sua(p.z, Pi.z-.035, Pi.z+.035); to = {'pecho': sua(p.z, .66, .74), 'cintura': 0, 'cadera': 1-sua(p.z, .575, .65)}; to['cintura'] = 1-to['pecho']-to['cadera']
            for h, x in to.items(): w[h] = w.get(h, 0)+r*(1-pn)*x
            for ll, q_ in ((l, lado), ('I' if l == 'D' else 'D', 1-lado)): w['muslo'+ll] = w.get('muslo'+ll, 0)+r*pn*q_*(1-ro); w['pierna'+ll] = w.get('pierna'+ll, 0)+r*pn*q_*ro
        return {h: x for h, x in w.items() if x > .001}
    atar(o, pesos); piezas['Traje'] = o
    def aplica(o):                                                           # modifiers of shape go into the mesh before the bones
        d_ = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); d_.transform(o.matrix_world); n = bpy.data.objects.new(o.name, d_); sc.collection.objects.link(n); bpy.data.objects.remove(o); return n
    def suma(f, h):
        antes_ = set(sc.objects); f(); q_ = [atar(aplica(x), h) for x in list(sc.objects) if x not in antes_]; [x.__setitem__('g', GRUPO[0]) for x in q_]; return q_
    def toca(desde, dir_): c, n, _, _ = BV.ray_cast(V(desde), V(dir_).normalized()); return c, n
    # neck ring, wrists and boot tops
    aro = lambda c, rx, ry, r, m, eje=None: tubo([V(c)+(Matrix.Identity(3) if eje is None else V(eje).to_track_quat('Z', 'Y').to_matrix())@V((rx*cos(a*pi/30), ry*sin(a*pi/30), 0)) for a in range(60)], r, m, 12, True)
    suma(lambda: (aro((0, -.024, .862), .081, .076, .0135, celes), aro((0, -.024, .846), .078, .073, .010, gris)), 'pecho')
    for l in 'DI':
        a, b = J[l][1], J[l][2]; e_ = (b-a).normalized(); suma(lambda: (aro(a.lerp(b, .905), .0365, .0365, .0085, celes, e_)), 'ante'+l)
        P_ = J[l][5]; s_ = 1 if l == 'D' else -1; x0 = P_.x+s_*.004
        bot = [(V((x0, -.030, .046)), (.043, .050, .046)), (V((x0+s_*.002, .010, .042)), (.046, .056, .042)), (V((x0+s_*.005, .058, .039)), (.050, .052, .038))]+[(V((x0, -.028-.006*k/10, .050+.095*k/10)), (.053+.007*k/10, .054+.007*k/10, .016)) for k in range(11)]
        bo = cuerpo(bot, .0035, 10, 'Bota', teal)
        for v in bo.data.vertices:
            v.co.z = max(v.co.z, .012)
            if .085 < v.co.z < .14: v.co += V((v.co.x-x0, v.co.y+.026, 0)).normalized()*.0022*sin(2*pi*v.co.z/.020)
        polvo(bo, teal, .15, .42); atar(bo, lambda p, l=l: (lambda k: {'pierna'+l: k, 'pie'+l: 1-k})(sua(p.z, .055, .115)))
        so = cuerpo([(c-V((0, 0, c.z-.013)), (r[0]*1.05, r[1]*1.05, .013)) for c, r in bot[:3]], .003, 4, 'Suela', suela); [setattr(v.co, 'z', max(v.co.z, .001)) for v in so.data.vertices]; atar(so, 'pie'+l); suma(lambda: (aro((x0, -.034, .150), .0605, .0610, .0105, celes), aro((x0, -.0325, .128), .0592, .0600, .0050, suela), aro((x0, -.0315, .112), .0580, .0592, .0050, suela)), 'pierna'+l)
    # the box of buttons, tilted as the chest is
    c, n = toca((.026, .3, .712), (0, -1, 0)); n = V((0, n.y, n.z)).normalized(); X = V((-1, 0, 0)); Z = n.cross(X); Z = Z if Z.z > 0 else -Z; Mb = Matrix((X, Z, n)).transposed(); en = lambda x, z, h: c+Mb@V((x, z, h))
    def tabla(x, z, h, t, m, w): o_ = caja((0, 0, 0), t, m, w); o_.data.transform(Matrix.Translation(en(x, z, h)) @ Mb.to_4x4()); return o_
    def botones():
        tabla(0, 0, .004, (.082, .106, .028), tela2, .010); tabla(0, 0, .0195, (.070, .094, .004), gris, .003)
        for k, m in enumerate((rojo, amar, teal)): z = .029-.029*k; torno([(0, .0125), (.0055, .0118), (.0092, .0075), (.0098, .001), (.0098, -.002)], m, en(.019, z, .0215), n, 28); torno([(.0125, 0), (.0125, .0022), (.0098, .0022)], celes, en(.019, z, .0215), n, 28)
        for z, h_, m in ((.022, .034, noche_), (-.021, .036, noche_)): tabla(-.0145, z, .0225, (.030, h_, .005), tela2, .002); tabla(-.0145, z, .0250, (.024, h_-.007, .002), m, .001)
        la = [(-.024, 0), (-.019, 0), (-.0165, .008), (-.0135, -.007), (-.011, .003), (-.009, 0), (-.0045, 0)]; tubo([en(x, .022+z, .0268) for x, z in la], .0008, luzv, 6)                     # her heart; and under it, the air that is left
        [tabla(-.0225+.0055*k, -.0285+.0022*k, .0264, (.0036, .006+.0044*k, .0012), luzv if k > 0 else luzr, .0002) for k in range(4)]
    noche_ = mat('Pantalla', '#1c2b3d', '#17222f', rough=.2, rel=.02); luzv = mat('Luz verde', '#7df0c8', luz=2.2); luzr = mat('Luz roja', '#ff7a4a', luz=2.2)
    tela2 = mat('Caja', '#f3ebdc', '#e6dbc8', rough=.55, rel=.1, suc=.5); suma(botones, 'pecho')
    # the moon: a thick patch, sewn on her left
    lc, ln = toca((-.040, .3, .752), (0, -1, 0)); y_ = ln.cross(V((0, 0, 1))).normalized(); z_ = y_.cross(ln); z_ = z_ if z_.z > 0 else -z_
    def luna():
        ex = [(.0175*cos(a), .0175*sin(a)) for a in [radians(50+k*260/24) for k in range(25)]]; cx_ = .0080; xe, ye = ex[-1]; ri = hypot(xe-cx_, ye); a0_ = atan2(ye, xe-cx_); it = [(cx_+ri*cos(a), ri*sin(a)) for a in [a0_-(2*pi+2*a0_)*k/16 for k in range(1, 16)]]; pts = ex+it; N_ = len(pts); q_ = lambda x, z, h: lc+ln*h+y_*(-x)+z_*z; bisel(malla('Luna', [q_(x, z, -.004) for x, z in pts]+[q_(x, z, .0095) for x, z in pts], [tuple(range(N_))[::-1], tuple(range(N_, 2*N_))]+[(k, (k+1) % N_, N_+(k+1) % N_, N_+k) for k in range(N_)], amar, False), .0018)
    suma(luna, 'pecho')
    # the pack, soft, with a flap; its straps lie on the shoulders
    def saco(cen, t, m, nn=30):
        def pt(u, w): a, b_ = (u-.5)*2*pi, (w-.5)*pi; f = lambda x, e: (abs(x)**e)*(1 if x >= 0 else -1); return V(cen)+V((t[0]/2*f(cos(b_), .45)*f(cos(a), .55), t[1]/2*f(cos(b_), .45)*f(sin(a), .55), t[2]/2*f(sin(b_), .55)))+V((noise.noise(V((a, b_*2, 1))), noise.noise(V((a, b_*2, 5))), 0))*.0022
        return red('Mochila', pt, nn*2, nn, m)
    def pack(): saco((0, -.130, .712), (.176, .080, .200), amar); saco((0, -.136, .772), (.182, .086, .080), amar); saco((0, -.174, .676), (.104, .030, .070), amar); tabla_ = caja((0, -.190, .690), (.030, .006, .012), celes, .002); [torno([(0, 0), (.009, 0), (.009, .05), (.006, .058), (0, .058)], gris, (s*.098, -.128, .678), n=20) for s in (-1, 1)]
    GRUPO[0] = 'mochila'; suma(pack, 'pecho')
    def tirantes():
        for s in (-1, 1):
            ps, ns = [], []
            for k in range(30):
                a = radians(-58+k*232/29); x = s*(.072-.004*sin(pi*k/29)); ce = V((x, -.014, .752)); d_ = V((0, cos(a), sin(a))); c_, n_ = toca(ce+d_*.25, -d_)
                if c_: ps.append(c_); ns.append(d_)
            for _ in range(8): ps = [ps[0]]+[(ps[k-1]+ps[k]*2+ps[k+1])/4 for k in range(1, len(ps)-1)]+[ps[-1]]
            ps = [p+n_*.0022 for p, n_ in zip(ps, ns)]; N_ = len(ps); vv = [];
            for i, (p, n_) in enumerate(zip(ps, ns)): vv += [p-X*.011+n_*.0005, p-X*.010+n_*.0062, p+X*.010+n_*.0062, p+X*.011+n_*.0005]
            malla('Tirante', vv, [(i*4+j, (i+1)*4+j, (i+1)*4+j+1, i*4+j+1) for i in range(N_-1) for j in range(3)], amar)
    suma(tirantes, 'pecho'); GRUPO[0] = ''
    # the two hoses of her drawing, from the belly to the pack
    fierro_ = mat('Traba', '#9aa0a5', rough=.35, metal=.7, rel=.05)
    def mangueras():
        for s in (-1, 1):
            c_, n_ = toca((s*.056, .3, .632), (0, -1, 0)); torno([(.0205, -.004), (.0205, .004), (.0170, .008), (.0125, .008), (.0125, .013), (0, .013)], celes, c_, n_, 32); torno([(.0165, .0082), (.0150, .0100), (.0130, .0100)], fierro_, c_, n_, 32); g = curva([c_+n_*.008, c_+n_*.020+V((s*.010, 0, -.006)), V((s*.092, .082, .585)), V((s*.130, .035, .560)), V((s*.134, -.045, .580)), V((s*.092, -.112, .640))], 30); N_ = len(g); v, f = [], []
            for i in range(N_):
                dd = (g[min(i+1, N_-1)]-g[max(i-1, 0)]).normalized(); u = dd.orthogonal().normalized() if i == 0 else (u-u.dot(dd)*dd).normalized(); w = dd.cross(u); r = .0098+.0019*sin(2*pi*i/4); v += [g[i]+r*(cos(2*pi*j/14)*u+sin(2*pi*j/14)*w) for j in range(14)]
            malla('Manguera', v, [(i*14+j, i*14+(j+1) % 14, (i+1)*14+(j+1) % 14, (i+1)*14+j) for i in range(N_-1) for j in range(14)], gris)
    suma(mangueras, 'cintura'); 
    # ---- what makes it hers
    GRUPO[0] = 'suyo'
    X_ = V((1, 0, 0)); marr = mat('Cuero', '#8a5534', '#744426', rough=.6, fino=120, rel=.35, suc=.5); madera = mat('Mango', '#c79a62', '#a97c48', rough=.6, esc=30, rel=.2); fierro = mat('Fierro', '#8d9196', '#6f7378', rough=.35, metal=.8, rel=.08)
    def pega(c, n, forma, m, alto=.0016, uv=None, filo=None, pasos=5):        # a cloth that follows the suit: outline `forma`, in metres, laid along the ray `n`
        n = V(n).normalized(); a = n.cross(V((0, 0, 1))).normalized(); a = -a; b_ = a.cross(n); b_ = b_ if b_.z > 0 else -b_; N_ = len(forma); vv, uvs = [], []
        def en_(x, z, h): p = V(c)+a*x+b_*z; q_, nn, _, _ = BV.ray_cast(p+n*.05, -n); return (q_ if q_ else p)+n*h
        for k in range(pasos+1):
            for x, z in forma: t = k/pasos; vv.append(en_(x*t, z*t, alto if k < pasos else -.001)); uvs.append((x*t, z*t))
        ob = malla('Parche', vv, [(k*N_+j, k*N_+(j+1) % N_, (k+1)*N_+(j+1) % N_, (k+1)*N_+j) for k in range(pasos) for j in range(N_)], m)
        if uv is not None:
            L_ = max(abs(v) for q_ in forma for v in q_); la = ob.data.uv_layers.new()
            for lp in ob.data.loops: x, z = uvs[lp.vertex_index]; la.data[lp.index].uv = ((uv % 4+.5+.49*x/L_)/4, 1-(uv//4+.5-.49*z/L_)/4)
        if filo: tubo([en_(x, z, .0012) for x, z in forma], .0019, filo, 6, True)
        return en_
    circ_ = lambda r, n=40: [(r*cos(2*pi*k/n), r*sin(2*pi*k/n)) for k in range(n)]; est_ = lambda r: [((r if k % 4 == 0 else r*.47 if k % 4 == 2 else r*.72)*sin(2*pi*k/20), (r if k % 4 == 0 else r*.47 if k % 4 == 2 else r*.72)*cos(2*pi*k/20)) for k in range(20)]
    def puntadas(en_, forma, m, paso=.0062):                                  # stitches by hand: none the same
        pts = forma+forma[:1]; L = 0; k = 0
        for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
            d_ = hypot(x1-x0, z1-z0); n_ = max(1, round(d_/paso))
            for j in range(n_): t0, t1 = (j+.18+.1*q.random())/n_, (j+.70+.1*q.random())/n_; tubo([en_(x0+(x1-x0)*t0, z0+(z1-z0)*t0, .0014), en_(x0+(x1-x0)*t1, z0+(z1-z0)*t1, .0014)], .0011, m, 5)
    azulm = mat('Hilo', '#2d3f66', rel=.05)
    for l in 'DI':                                                           # knees: one mended with a star, the other with a cloth of her quilt
        k = J[l][4]; f = [(.0345*max(-1, min(1, 1.25*cos(a))), .037*max(-1, min(1, 1.25*sin(a)))) for a in [2*pi*j/32 for j in range(32)]]; c_ = V((k.x, k.y+.075, k.z+.002))
        def rod_(l=l, c_=c_, f=f):
            e_ = pega(c_, (0, 1, 0), circ_(.001, 6), rojo, -.004); puntadas(e_, f, crema)
            if l == 'I': e2 = pega(c_+V((.002, 0, .002)), (0, 1, 0), est_(.026), amar, .0030); puntadas(e2, [(x*.80, z*.80) for x, z in est_(.026)], azulm, .009)
            else: g_ = [(-.013, -.015), (.017, -.012), (.014, .016), (-.016, .013)]; e2 = pega(c_+V((.008, 0, -.008)), (0, 1, 0), [(a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t) for a, b in zip(g_, g_[1:]+g_[:1]) for t in (0, .25, .5, .75)], azulm, .0030); puntadas(e2, g_, crema, .008)
        suma(rod_, 'pierna'+l)
    BL, AL = J['I'][0], J['I'][1]; pm = BL.lerp(AL, .30); suma(lambda: pega(pm+V((-.05, 0, .008)), (-1, .10, .28), circ_(.0235), lm, .0024, 10, rojo), 'brazoI')              # the patch of the mission, drawn by her
    BR_, AR_ = J['D'][0], J['D'][1]; pd = BR_.lerp(AR_, .30); suma(lambda: pega(pd+V((.05, 0, .008)), (1, .10, .28), circ_(.0215), lm, .0024, 7, teal), 'brazoD')              # and her dog, on the other arm
    # seams: a yoke, and one down the front
    def costuras():
        for y_s, r0 in ((1, 0), (-1, 0)):
            ps = []
            for k in range(25): a = radians(-52+104*k/24); d_ = V((sin(a), y_s*cos(a), 0)); c_, n_, _, _ = BV.ray_cast(V((0, -.014, .796)), d_); c_ and ps.append(c_+d_*.0008)
            tubo(ps, .0017, celes, 6)
    suma(costuras, 'pecho')
    # the belt of a small geologist: hammer, bag of stones, crayons
    def cinto():
        def alr(a, z, h=0): d_ = V((sin(a), cos(a), 0)); c_, n_, _, _ = BV.ray_cast(V((0, -.012, z)), d_); return (c_ or V((0, 0, z))+d_*.1)+d_*h, d_
        N_ = 72; vv = []
        for k in range(N_):
            a = 2*pi*k/N_; z = .588+.004*cos(a)
            for dz, h in ((-.0105, .000), (-.0095, .0052), (.0095, .0052), (.0105, .000)): vv.append(alr(a, z+dz, h)[0])
        malla('Cinto', vv, [(k*4+j, k*4+j+1, ((k+1) % N_)*4+j+1, ((k+1) % N_)*4+j) for k in range(N_) for j in range(3)], marr)
        c_, d_ = alr(0, .588, .007); caja(c_, (.030, .006, .024), amar, .003); caja(c_+V((0, .003, 0)), (.016, .004, .012), marr, .002)
        c_, d_ = alr(radians(48), .562, .016); saco(c_, (.050, .034, .056), marr, 16); saco(c_+d_*.004+V((0, 0, .018)), (.054, .038, .024), marr, 14); bola(c_+d_*.022+V((0, 0, .012)), .0055, amar, sub=2)
        for j, m in enumerate((rojo, teal, amar, azulm)): cc = alr(radians(-40-9*j), .578, .010)[0]; torno([(.0052, 0), (.0052, .050), (.0018, .062), (0, .062)], m, cc-V((0, 0, .028+.004*(j % 2))), (0.02*j-.03, 0, 1), 12)
        c0 = alr(radians(-54), .566, .017)[0]; caja(c0, (.052, .012, .034), celes, .005, radians(54))
    suma(cinto, 'cadera')
    def martillo():
        c_ = BV.ray_cast(V((.06, -.02, .50)), V((.92, .28, 0)).normalized())[0]+V((.010, .003, .008)); tubo([c_+V((.002, 0, .055)), c_+V((.004, 0, -.085))], .0056, madera, 12); caja(c_+V((.002, .004, .062)), (.014, .052, .015), fierro, .003); torno([(.0075, 0), (.0015, .026), (0, .026)], fierro, c_+V((.002, -.022, .062)), (0, -1, -.15), 4); tubo([c_+V((0, 0, .040)), c_+V((-.010, 0, .046)), c_+V((-.012, 0, .066))], .003, marr, 8)
    suma(martillo, 'cadera')
    # the pack: a rolled quilt under it, stickers, a star that hangs, and a pennant cut from the parachute
    def mas():
        nar_ = mat('Banderin', '#f0672b', '#de5520', fino=700, rel=.15, suc=.3); cq = (azul, crema, oxido, mosta, crema, azul, mosta, oxido)
        for k in range(8):
            x0 = -.092+.023*k; torno([(.0, 0), (.0305, 0), (.0325, .003), (.0325, .020), (.0305, .023), (0, .023)], cq[k], (x0, -.132, .592), (1, 0, 0), 36)
        for s in (-1, 1): aro((s*.050, -.132, .592), .0345, .0345, .0035, marr, (1, 0, 0)); tubo(curva([(s*(.0935), -.132+.004*k*cos(k*1.3), .592+.004*k*sin(k*1.3)) for k in range(1, 8)]), .0016, crema, 6)
        def pegatina(c, r, i): o_ = torno([(0, 0), (r, 0), (r, .0016), (0, .0016)], blanco, c, (0, -1, 0), 32); d_ = malla('Pegatina', [V(c)+V((x, -.0020, z)) for x, z in circ_(r*.93, 32)], [tuple(range(32))], lm, False); la = d_.data.uv_layers.new(); [setattr(la.data[k], 'uv', ((i % 4+.5-.47*x/(r*.93))/4, 1-(i//4+.5-.47*z/(r*.93))/4)) for k, (x, z) in enumerate(circ_(r*.93, 32))]
        pegatina((.044, -.1810, .776), .019, 6); pegatina((-.046, -.1810, .770), .016, 1)
        pr = curva([(.074, -.128, .770), (.078, -.130, .86), (.085, -.137, .95), (.098, -.146, 1.03)]); tubo(pr, .0022, fierro, 8); tp = pr[-1]; bola(tp, .0055, amar, sub=2); red('Banderin', lambda u, w: tp+V((.0+.004*sin(u*8)*u, -.095*u, -.004-.050*w*(1-u)-.025*u+.004*sin(u*6))), 20, 6, nar_, [nar_, crema], lambda u, w: 1 if .34 < u < .56 else 0, .0012)
        tubo([(-.052, -.150, .632), (-.056, -.156, .616), (-.057, -.160, .604)], .0012, crema, 6); ce = V((-.057, -.168, .588)); e_ = est_(.017); bisel(malla('Estrella', [ce+V((x, -.004, z)) for x, z in e_]+[ce+V((x, .004, z)) for x, z in e_], [tuple(range(20)), tuple(range(20, 40))[::-1]]+[(k, 20+k, 20+(k+1) % 20, (k+1) % 20) for k in range(20)], amar, False), .0015)
    GRUPO[0] = 'mochila suya'; suma(mas, 'pecho'); GRUPO[0] = ''
    print('SUIT', len(o.data.polygons)); return piezas
def ropa_casa(ni, arm):
    HU = {b.name: b.head_local.copy() for b in arm.data.bones}; quita = ('Campera', 'Cargo', 'Cano', 'Aro', 'Refuerzo', 'Mochila', 'Luz', 'Correa', 'Punto', 'Luna', 'NZapato'); ma = [m.name.replace('Nia ', '').split('.')[0] for m in ni.data.materials]
    bm = bmesh.new(); bm.from_mesh(ni.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if ma[f.material_index] in quita], context='FACES'); bm.to_mesh(ni.data); bm.free()
    pij = mat('Pijama', '#8c93c9', '#7a81ba', fino=480, rel=.45, esc=7, suc=.5); nar_ = mat('Chaleco', '#f0672b', '#de5520', fino=700, rel=.25, esc=5, suc=.55); cre = mat('Ribete', '#f6ead2', '#e8d9bb', fino=480, rel=.45, suc=.5); pan = mat('Pantufla', '#b8492c', '#9e3b23', fino=300, rel=.6, suc=.5); amar = mat('Boton', '#efb52e', rough=.5, rel=.05); est = mat('Estrella crema', '#f7e6b4', '#eed99c', fino=480, rel=.3, suc=.3)
    sep = lambda l, x: V((x if l == 'D' else -x, 0, 0)); J = {l: (HU['brazo'+l], HU['ante'+l], HU['mano'+l], HU['muslo'+l]+sep(l, .002), HU['pierna'+l]+sep(l, .006), HU['pie'+l]+sep(l, .008)) for l in 'DI'}; sua = lambda x, a, b: (lambda k: k*k*(3-2*k))(max(0, min(1, (x-a)/(b-a))))
    def cuerpo(bolas, voxel, alisa, nombre, m):
        bm = bmesh.new()
        for c, r in bolas: bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*r, 1)))
        d = bpy.data.meshes.new(nombre); bm.to_mesh(d); bm.free(); d.materials.append(m); o = bpy.data.objects.new(nombre, d); sc.collection.objects.link(o); r_ = o.modifiers.new('R', 'REMESH'); r_.mode = 'VOXEL'; r_.voxel_size = voxel; r_.use_smooth_shade = True; s_ = o.modifiers.new('S', 'SMOOTH'); s_.factor = .5; s_.iterations = alisa
        d2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = d2; return o
    def perfil(ps, t):
        for (a, *x), (b, *y) in zip(ps, ps[1:]):
            if t <= b: k = (t-a)/(b-a); k = k*k*(3-2*k); return [p+(q_-p)*k for p, q_ in zip(x, y)]
        return ps[-1][1:]
    def miembros(extra):
        seg = []
        for l in 'DI':
            for a, b, pf, nm in ((J[l][0], J[l][1], ((0, .040), (.5, .038), (1, .033)), 'brazo'), (J[l][1], J[l][2]-(J[l][2]-J[l][1])*.04, ((0, .033), (.55, .035), (.86, .031), (1, .026)), 'ante'), (J[l][3], J[l][4], ((0, .058), (.4, .053), (1, .044)), 'muslo'), (J[l][4], J[l][5]+V((0, 0, .030)), ((0, .044), (.5, .046), (.85, .043), (1, .034)), 'pierna')): seg.append((a, b, pf, nm, l))
        return seg
    TR = ((.516, .078, .068, -.014), (.560, .092, .077, -.014), (.640, .084, .072, -.012), (.710, .086, .074, -.012), (.770, .084, .068, -.016), (.815, .066, .054, -.024), (.838, .050, .046, -.030)); tor = [(V((0, perfil(TR, .516+.322*k/59)[2], .516+.322*k/59)), (*perfil(TR, .516+.322*k/59)[:2], .020)) for k in range(60)]
    seg = miembros(0); bolas = tor+[(a.lerp(b, k/26), [perfil(pf, k/26)[0]]*3) for a, b, pf, nm, l in seg for k in range(27)]; o = cuerpo(bolas, .0042, 10, 'Pijama', pij); d = o.data; nor = [v.normal.copy() for v in d.vertices]; mv = []
    for i, v in enumerate(d.vertices):
        p = v.co; e, t, nm, L = min(((p-a.lerp(b, (t_ := max(0, min(1, (p-a).dot(b-a)/(b-a).length_squared))))).length-perfil(pf, t_)[0], t_, nm, (b-a).length) for a, b, pf, nm, l in seg); al = .0035*noise.noise(p*20)+.0014*noise.noise(p*52)
        if e < .010:
            junta = t if nm in ('brazo', 'muslo') else 1-t; cerca = max(0, (junta-.62)/.38); al += .0030*cerca*sin(2*pi*t*L/.0185+3*noise.noise(p*13)); fin_ = max(0, (t-.70)/.30) if nm in ('ante', 'pierna') else 0; al += .0034*fin_*sin(2*pi*t*L/.0175+2*noise.noise(p*15))
        if p.y > 0 and .46 < p.z < .59: al += .0030*max(0, 1-abs(p.x)/.080)*max(0, 1-abs(p.z-.52)/.06)*sin(2*pi*(p.z-.50-1.1*abs(p.x))/.019)
        mv.append(p+nor[i]*al)
    for v, p in zip(d.vertices, mv): v.co = p
    def atar(o, pesos):
        for h in (set(x for v in o.data.vertices for x in pesos(v.co)) if callable(pesos) else {pesos}): o.vertex_groups.new(name=h)
        for v in o.data.vertices:
            for h, w in (pesos(v.co).items() if callable(pesos) else ((pesos, 1.),)): o.vertex_groups[h].add([v.index], w, 'REPLACE')
        o.modifiers.new('Huesos', 'ARMATURE').object = arm; o.parent = arm; return o
    def pesos(p):
        l = 'D' if p.x > 0 else 'I'; B, A, M_, Mu, Pi, Pe = J[l]; w = {}; out = brazo_o_cuerpo(p, l, J, seg, TR, perfil, .078, .106); an = sua((p-B).dot(A-B)/(A-B).length_squared, .82, 1.18)
        if out > 0: w['brazo'+l] = out*(1-an); w['ante'+l] = out*an
        r = 1-out
        if r > 0:
            pn = 1-sua(p.z, .475, .560); lado = 1. if p.z < .490 else sua(p.x if l == 'D' else -p.x, -.016, .016); ro = 1-sua(p.z, Pi.z-.030, Pi.z+.030); to = {'pecho': sua(p.z, .66, .74), 'cintura': 0, 'cadera': 1-sua(p.z, .575, .65)}; to['cintura'] = 1-to['pecho']-to['cadera']
            for h, x in to.items(): w[h] = w.get(h, 0)+r*(1-pn)*x
            for ll, q_ in ((l, lado), ('I' if l == 'D' else 'D', 1-lado)): w['muslo'+ll] = w.get('muslo'+ll, 0)+r*pn*q_*(1-ro); w['pierna'+ll] = w.get('pierna'+ll, 0)+r*pn*q_*ro
        return {h: x for h, x in w.items() if x > .001}
    atar(o, pesos); BV = BVHTree.FromPolygons([v.co for v in d.vertices], [p.vertices for p in d.polygons])
    def aplica(o): d_ = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); d_.transform(o.matrix_world); n = bpy.data.objects.new(o.name, d_); sc.collection.objects.link(n); bpy.data.objects.remove(o); return n
    def suma(f, h): antes_ = set(sc.objects); f(); return [atar(aplica(x), h) for x in list(sc.objects) if x not in antes_]
    aro = lambda c, rx, ry, r, m, eje=None: tubo([V(c)+(Matrix.Identity(3) if eje is None else V(eje).to_track_quat('Z', 'Y').to_matrix())@V((rx*cos(a*pi/30), ry*sin(a*pi/30), 0)) for a in range(60)], r, m, 12, True)
    est_ = lambda r, g: [((r if k % 4 == 0 else r*.47 if k % 4 == 2 else r*.72)*sin(2*pi*k/20+g), (r if k % 4 == 0 else r*.47 if k % 4 == 2 else r*.72)*cos(2*pi*k/20+g)) for k in range(20)]
    def pega(BV_, c, n, forma, m, alto=.0010, pasos=3):
        n = V(n).normalized(); a = -n.cross(V((0, 0, 1))).normalized(); b_ = a.cross(n); b_ = b_ if b_.z > 0 else -b_; N_ = len(forma)
        def en_(x, z, h): p = V(c)+a*x+b_*z; q_ = BV_.ray_cast(p+n*.06, -n)[0]; return (q_ if q_ else p)+n*h
        malla('Aplique', [en_(x*k/pasos, z*k/pasos, alto) for k in range(pasos+1) for x, z in forma], [(k*N_+j, k*N_+(j+1) % N_, (k+1)*N_+(j+1) % N_, (k+1)*N_+j) for k in range(pasos) for j in range(N_)], m); return en_
    g = Random(12)                                                           # stars all over: sleeves and legs
    for a, b, pf, nm, l in seg:
        n_ = {'brazo': 9, 'ante': 9, 'muslo': 13, 'pierna': 13}[nm]; e_ = (b-a).normalized()
        for k in range(n_):
            t = (k+.5)/n_*(.86 if nm in ('ante', 'pierna') else .95)+.04; an = k*2.4+g.random()*.6; u = e_.orthogonal().normalized(); w = e_.cross(u); d_ = u*cos(an)+w*sin(an); c_ = a.lerp(b, t)
            if d_.x*(1 if l == 'D' else -1) < -.25 or nm == 'muslo' and t < .14: continue
            suma(lambda: pega(BV, c_+d_*perfil(pf, t)[0], d_, est_(g.uniform(.0085, .0130), g.random()*1.2), est), {'brazo': 'brazo', 'ante': 'ante', 'muslo': 'muslo', 'pierna': 'pierna'}[nm]+l)
    # the waistcoat: puffed between its seams, open arms, cream edges
    ch = cuerpo([(c, (r[0]+.0135+.022*(1-sua(c.z, .545, .625)), r[1]+.0145+.006*(1-sua(c.z, .545, .625)), r[2])) for c, r in tor if c.z > .548 and c.z < .812], .0042, 8, 'Chaleco', nar_); nr = [v.normal.copy() for v in ch.data.vertices]
    for v, n_ in zip(ch.data.vertices, nr):
        if v.co.z < .545 or v.co.z > .822: continue
        s_ = abs(sin(pi*(v.co.z-.548)/.0445))**.55; v.co += n_*(.0075*s_-.0035+.0016*noise.noise(v.co*30))*sua(v.co.z, .545, .560)*(1-sua(v.co.z, .800, .822)); v.co += V((0, -.0045*max(0, 1-abs(v.co.x)/.005), 0)) if v.co.y > 0 else V((0, 0, 0))
    bm = bmesh.new(); bm.from_mesh(ch.data); Bs = [HU['brazoD']+V((-.004, 0, -.006)), HU['brazoI']+V((.004, 0, -.006))]
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if any(hypot(f.calc_center_median().y-b.y, (f.calc_center_median().z-b.z)*.82) < .043 and abs(f.calc_center_median().x) > .062 for b in Bs)], context='FACES'); bm.to_mesh(ch.data); bm.free(); BC = BVHTree.FromPolygons([v.co for v in ch.data.vertices], [p.vertices for p in ch.data.polygons])
    atar(ch, lambda p: {'pecho': sua(p.z, .66, .74), 'cintura': 1-sua(p.z, .66, .74)-(1-sua(p.z, .575, .65)), 'cadera': 1-sua(p.z, .575, .65)})
    def ribetes():
        for b, s_ in zip(Bs, (1, -1)):
            ps = []
            for k in range(44): a = 2*pi*k/44; p = V((s_*.2, b.y+.0445*cos(a), b.z+.0445/.82*sin(a))); c_ = BC.ray_cast(p, V((-s_, 0, 0)))[0]; ps.append(c_+V((s_*.001, 0, 0)) if c_ and abs(c_.x) > .045 else V((s_*.078, p.y, p.z)))
            for _ in range(3): ps = [(ps[k-1]+ps[k]*2+ps[(k+1) % 44])/4 for k in range(44)]
            tubo(ps, .0050, cre, 8, True)
        cz = [(lambda c_: (c_ or V((0, .06, z)))+V((0, .0012, 0)))(BC.ray_cast(V((0, .3, z)), V((0, -1, 0)))[0]) for z in [.560+.236*k/30 for k in range(31)]]; tubo(cz, .0030, cre, 6)
    suma(ribetes, 'pecho')
    def cosas():
        [torno([(0, .005), (.0055, .0045), (.0072, .001), (.0072, -.002)], amar, BC.ray_cast(V((.012, .3, z)), V((0, -1, 0)))[0]+V((0, .001, 0)), (0, 1, 0), 24) for z in (.612, .656, .700, .744)]
        ex = [(.0200*cos(a), .0200*sin(a)) for a in [radians(50+k*260/24) for k in range(25)]]; cx_ = .0092; ri = hypot(ex[-1][0]-cx_, ex[-1][1]); a0_ = atan2(ex[-1][1], ex[-1][0]-cx_); lu = ex+[(cx_+ri*cos(a), ri*sin(a)) for a in [a0_-(2*pi+2*a0_)*k/16 for k in range(1, 16)]]; N_ = len(lu); q_ = [BC.ray_cast(V((-.043-x, .3, .738+z)), V((0, -1, 0)))[0] or V((-.043-x, .06, .738+z)) for x, z in lu]; bisel(malla('Luna', q_+[p+V((0, .0045, 0)) for p in q_], [tuple(range(N_)), tuple(range(N_, 2*N_))[::-1]]+[(k, N_+k, N_+(k+1) % N_, (k+1) % N_) for k in range(N_)], est, False), .0012)
        for s_ in (-1, 1):
            f = [(.022*max(-1, min(1, 1.3*cos(a))), .021*max(-1, min(1, 1.3*sin(a)))) for a in [2*pi*j/28 for j in range(28)]]; e_ = pega(BC, (s_*.052, .06, .618), (s_*.35, 1, 0), f, cre, .0045); tubo([e_(-.022+.044*k/10, .0195, .0058) for k in range(11)], .0024, nar_, 6)
        [torno([(.0045, 0), (.0045, .036), (.0014, .046), (0, .046)], m, BC.ray_cast(V((.046+.010*j, .3, .634)), V((0, -1, 0)))[0]+V((0, .001, -.012)), (.10*j, .05, 1), 12) for j, m in enumerate((est, pan, azul))]
    suma(cosas, 'cintura')
    aro_ = suma(lambda: aro((0, -.028, .834), .0520, .0490, .0085, cre), 'pecho')
    for l in 'DI':
        a, b = J[l][1], J[l][2]; e_ = (b-a).normalized(); suma(lambda: aro(a.lerp(b, .94), .0268, .0268, .0062, cre, e_), 'ante'+l); P_ = J[l][5]; x0 = P_.x; s_ = 1 if l == 'D' else -1; suma(lambda: aro((x0, P_.y+.004, .092), .0345, .0345, .0065, cre), 'pierna'+l)
        med = cuerpo([(V((x0, P_.y+.002-.002*k, .035+.007*k)), (.029, .030, .012)) for k in range(9)], .0035, 6, 'Media', cre); atar(med, lambda p, l=l: (lambda k: {'pierna'+l: k, 'pie'+l: 1-k})(sua(p.z, .05, .09)))
        pt = cuerpo([(V((x0, -.036, .030)), (.034, .036, .029)), (V((x0+s_*.002, .004, .029)), (.036, .046, .028)), (V((x0+s_*.005, .042, .027)), (.040, .040, .026))], .0032, 8, 'Pantufla', pan)
        for v in pt.data.vertices: v.co.z = max(.007, v.co.z)
        atar(pt, 'pie'+l); su = cuerpo([(V((x0, -.036, .007)), (.036, .038, .007)), (V((x0+s_*.002, .004, .007)), (.038, .048, .007)), (V((x0+s_*.005, .042, .007)), (.042, .042, .007))], .0028, 3, 'Suela', cre); [setattr(v.co, 'z', max(v.co.z, .001)) for v in su.data.vertices]; atar(su, 'pie'+l)
        BP = BVHTree.FromPolygons([v.co for v in pt.data.vertices], [p.vertices for p in pt.data.polygons]); ps = [BP.ray_cast(V((x0+s_*.001+.0270*cos(a*pi/16), -.026+.0290*sin(a*pi/16), .3)), V((0, 0, -1)))[0] for a in range(32)]; suma(lambda: tubo([p+V((0, 0, .002)) for p in ps if p], .0055, cre, 8, True), 'pie'+l); suma(lambda: pega_z(BP, (x0+s_*.005, .040), est_(.013, .2), est), 'pie'+l)
    print('HOME', len(d.polygons))
def pega_z(BV_, c, forma, m, pasos=3): N_ = len(forma); malla('Aplique', [(BV_.ray_cast(V((c[0]+x*k/pasos, c[1]+z*k/pasos, .3)), V((0, 0, -1)))[0] or V((c[0], c[1], .05)))+V((0, 0, .0012)) for k in range(pasos+1) for x, z in forma], [(k*N_+j, k*N_+(j+1) % N_, (k+1)*N_+(j+1) % N_, (k+1)*N_+j) for k in range(pasos) for j in range(N_)], m)
def sin_ceja(ni, archivo):
    for m in ni.data.materials:
        for n in (m.node_tree.nodes if m and m.use_nodes else ()):
            if n.type == 'TEX_IMAGE' and 'BaseColor' in n.image.name and 'Character2' in n.image.name: n.image = bpy.data.images.load(archivo)
