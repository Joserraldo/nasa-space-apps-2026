"""Bakes what the game will show: folds as relief on the light garments, everything small in one picture, the skin in another. Then weights for the small things, and counts.
blender -b tess-armada.blend -P hornea.py -- <folder>      writes tess-juego.blend and the pictures in <folder>/tex"""
import bpy, bmesh, sys, os, time, json, numpy as np; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from mueve import *; from mathutils.bvhtree import BVHTree as BT; import cara
S = sys.argv[sys.argv.index('--')+1]; X_ = S+'/tex'; os.makedirs(X_, exist_ok=True); sc = bpy.context.scene; ob = bpy.data.objects; R = ob['Huesos']; t0 = time.time(); LUG = json.load(open(S+'/lugares.json')); cosas = [ob[n] for n in json.loads(sc['cosas'])]; cu, cue = ob['Cuerpo'], ob['Cuerpo entero']
r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; pf = bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type = 'OPTIX'; pf.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pf.devices]; cy.device = 'GPU'; cy.samples = 16; cy.use_denoising = False
for m in cu.modifiers:
    if m.type == 'SUBSURF': m.show_render = m.show_viewport = False
lin = lambda h: tuple((lambda x: x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4)(int(h[k:k+2], 16)/255) for k in (1, 3, 5)); cara.iris(bpy.data.materials['Ojo de Tess'], lin)
for m in bpy.data.materials:                                                    # a metal has no colour of its own for the bake, and came out black; and the grease on her cheek was a row of dots
    for n in (m.node_tree.nodes if m.node_tree else []):
        if n.type == 'BSDF_PRINCIPLED':
            for l in list(n.inputs['Metallic'].links): m.node_tree.links.remove(l)
            n.inputs['Metallic'].default_value = 0
        if n.type == 'MAP_RANGE' and n.inputs[0].links and n.inputs[0].links[0].from_node.type == 'VECT_MATH' and n.inputs[0].links[0].from_node.operation == 'DISTANCE': n.inputs[2].default_value < .012 and (setattr(n.inputs[3], 'default_value', 1.), setattr(n.inputs[4], 'default_value', 1.))      # cara.py paints it again
def mira_afuera(me):                                                            # a closed piece whose faces look inwards disappears in the game
    c = sum((v.co for v in me.vertices), V())/len(me.vertices); v = sum((me.vertices[p.vertices[0]].co-c).dot((me.vertices[p.vertices[i]].co-c).cross(me.vertices[p.vertices[i+1]].co-c)) for p in me.polygons for i in range(1, len(p.vertices)-1)); v < 0 and me.flip_normals(); return v < 0
print('TURNED outwards', [o.name for o in cosas if o.name.split('.')[0] in ('R hair_ponytail', 'R hair_strand', 'Melena', 'Suela', 'Cinta', 'Placa', 'R hairband') and mira_afuera(o.data)])
for o in sc.objects: o.hide_render = True; o.hide_viewport = False; o.hide_set(False)
def imagen(n, w, h, datos=False): i = bpy.data.images.new(n, w, h, alpha=False, float_buffer=datos); i.colorspace_settings.name = 'Non-Color' if datos else 'sRGB'; return i
def destino(o, im):                                                             # the picture every material of o writes to
    for m in o.data.materials: t = m.node_tree; n = t.nodes.get('HORNO') or t.nodes.new('ShaderNodeTexImage'); n.name = 'HORNO'; n.image = im; t.nodes.active = n; [setattr(x, 'select', x == n) for x in t.nodes]
def hornea(altos, bajo, im, tipo, ext=.004, margen=12, limpia=True, **k):
    for o in sc.objects: o.select_set(False); o.hide_render = True
    for o in [*altos, bajo]: o.hide_render = False; o.select_set(True)
    bpy.context.view_layer.objects.active = bajo; destino(bajo, im); bpy.ops.object.bake(type=tipo, use_selected_to_active=bool(altos), cage_extrusion=ext, max_ray_distance=ext*2.5, margin=margen, use_clear=limpia, **k)
def lee(im): a = np.empty(im.size[0]*im.size[1]*4, 'f4'); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[..., :3]
def escribe(a, n, color):
    i = bpy.data.images.new(n, a.shape[1], a.shape[0], alpha=False); i.colorspace_settings.name = 'sRGB' if color else 'Non-Color'; q = np.ones((*a.shape[:2], 4), 'f4'); q[..., :3] = np.clip(a, 0, 1); i.pixels.foreach_set(q.ravel()); i.filepath_raw = f'{X_}/{n}.png'; i.file_format = 'PNG'; i.save(); return i
lin2s = lambda a: np.where(a <= .0031308, a*12.92, 1.055*np.maximum(a, 1e-9)**(1/2.4)-.055)
def rellena(a, fijo=None):                                                      # half the size, and where nothing was found the colour of what is beside it
    w = (a.sum(2) > 1e-5).astype('f4'); m = lambda x: (x[::2, ::2]+x[1::2, ::2]+x[::2, 1::2]+x[1::2, 1::2])/4; A, W = m(a*w[..., None]), m(w); A = np.where(W[..., None] > 0, A/np.maximum(W, 1e-6)[..., None], 0); k = W > 0
    for _ in range(14):
        S_, N_ = np.zeros_like(A), np.zeros_like(W)
        for d, e in ((1, 0), (-1, 0), (1, 1), (-1, 1)): S_ += np.roll(A*k[..., None], d, e); N_ += np.roll(k, d, e)
        n = ~k & (N_ > 0); A[n] = S_[n]/N_[n][:, None]; k = k | n
    if fijo: A[~k] = fijo
    return A
def material(n, col, nor=None, rug=.9, spec=.25, sss=0., rugim=None, fuerza=1.):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']; p.inputs['Roughness'].default_value = rug; p.inputs['Specular IOR Level'].default_value = spec; i = t.nodes.new('ShaderNodeTexImage'); i.image = col; t.links.new(i.outputs[0], p.inputs['Base Color'])
    if nor: j = t.nodes.new('ShaderNodeTexImage'); j.image = nor; k = t.nodes.new('ShaderNodeNormalMap'); k.inputs['Strength'].default_value = fuerza; t.links.new(j.outputs[0], k.inputs['Color']); t.links.new(k.outputs[0], p.inputs['Normal'])
    if rugim: j = t.nodes.new('ShaderNodeTexImage'); j.image = rugim; t.links.new(j.outputs[0], p.inputs['Roughness'])
    if sss: p.inputs['Subsurface Weight'].default_value = sss; p.inputs['Subsurface Radius'].default_value = (.012, .005, .003); p.inputs['Subsurface Scale'].default_value = 1.
    return m
def solo(o, m): o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', np.zeros(len(o.data.polygons), 'i4')); o.data.update()      # a face that keeps the number of a material that is gone is never baked
# ---- garments: the folds, and over them the weave and the stitches painted in millimetres
src = (Path(__file__).resolve().parent/'liviana.py').read_text(encoding='utf8'); exec(src[src.index('ATLAS = {'):].split('\n')[0])
for n in ('Pantalon', 'Sueter', 'Franela'):
    alto, bajo = ob[n+'-alto'], ob[n]; _, _, k, W, H = ATLAS[n.lower()]; v = bpy.data.materials.new('v'); v.use_nodes = True; solo(bajo, v); solo(alto, v); im = imagen('h', W, H, True); hornea([alto], bajo, im, 'NORMAL', ext=.0045); N = lee(im)*2-1; im2 = imagen('a', W//2, H//2, True); cy.samples = 64; sc.world = sc.world or bpy.data.worlds.new('w'); hornea([alto], bajo, im2, 'AO', ext=.0045); cy.samples = 16; A = lee(im2)[..., 0].repeat(2, 0).repeat(2, 1)
    for _ in range(3): A = (A+np.roll(A, 1, 0)+np.roll(A, -1, 0)+np.roll(A, 1, 1)+np.roll(A, -1, 1))/5
    h = np.load(f'{S}/{n.lower()}-alto.npy')*.001*k; dx, dy = (np.roll(h, -1, 1)-np.roll(h, 1, 1))/2, (np.roll(h, -1, 0)-np.roll(h, 1, 0))/2; malo = N[..., 2] < .15; N[malo] = (0, 0, 1); KA = 0.
    if n == 'Sueter':                                                           # the armpit opens when the arm goes up: no fold of the arm at rest is engraved there, only the knit
        PD = np.load(S+'/patron-sueter.npz'); ux, uz = np.meshgrid((np.arange(W)+.5)/k+ATLAS['sueter'][0], (np.arange(H)+.5)/k+ATLAS['sueter'][1]); ax_, aw_ = float(PD['axila'][0]), float(PD['axila'][1]); d_ = np.minimum(np.hypot(np.abs(ux)-ax_, uz-aw_), np.hypot(np.abs(ux)-ax_, uz-aw_-.475)); KA = 1-np.clip((d_-.050)/.055, 0, 1); KA = KA*KA*(3-2*KA); N = N*(1-KA[..., None])+np.array([0, 0, 1.])*KA[..., None]; A = A*(1-KA)+.8*KA
    F_ = {'Pantalon': .75, 'Sueter': .80, 'Franela': .7}[n]; N = np.stack([N[..., 0]-dx*F_, N[..., 1]-dy*F_, N[..., 2]], -1); N /= np.linalg.norm(N, axis=2, keepdims=True); c = bpy.data.images.load(f'{S}/{n.lower()}-color0.png', check_existing=False); C = lee(c); 
    for _ in range(14 if n == 'Franela' else 0): A = (A+np.roll(A, 2, 0)+np.roll(A, -2, 0)+np.roll(A, 2, 1)+np.roll(A, -2, 1))/5
    som = np.clip(A*1.25, 0, 1); som = np.maximum(som, .55) if n == 'Franela' else som; som = np.where(som < .02, 1, som); C = C*(.58+.42*som)[..., None]*((1.03, 1., .93) if n == 'Sueter' else (1., 1., 1.))
    solo(bajo, material(n, escribe(C, n.lower()+'-color', True), escribe(N*.5+.5, n.lower()+'-relieve', False), {'Pantalon': .86, 'Sueter': .97, 'Franela': .95}[n], .2)); ob.remove(alto); print(n, 'baked, points without folds %', round(100*float(malo.mean()), 1), round(time.time()-t0), 's', flush=True)
# ---- the small things: a light copy of each, all in one
CLASE = lambda n: 0 if n in ('Bota', 'Melena', 'Funda', 'Cinturilla', 'R eyes', 'Bolsillo', 'Correa de reloj', 'Correa de pierna') else 1 if n in ('Correa', 'Vincha', 'R hairband', 'Tapa', 'Funda, bolsillos', 'Suela', 'R hair_strand', 'Trabilla', 'R eyelashes') else 2 if n != 'Cinta' else 3      # what touches is baked apart: otherwise the hair takes the colour of the headband
SUAVE = ('Melena', 'R hair_strand', 'R hair_ponytail')                         # the outline of the hair has to be round: made smooth first, and light after
RALA = {'Bota': 2, 'Cinta': 2, 'R hairband': 2, 'R eyes': 2, 'Vincha': 2, 'Collar de bota': 2, 'Cinturilla': 2, 'Correa': 2, 'Correa de pierna': 2}      # one ring of every two is taken out (un-subdivide): the net stays in squares. Collapsing edges, as before, broke it
altos, bajos = [], []
for o in cosas:
    n = o.name.split('.')[0]
    if n in ('R eye_cornea', 'R eye_dots', 'Ceja'): continue
    mn = o.data.materials[0].name if o.data.materials else ''
    if not mn.startswith('Hilo'):
        b = o.copy(); b.data = o.data.copy(); sc.collection.objects.link(b); sua = any(m.type == 'SUBSURF' for m in b.modifiers); [b.modifiers.remove(m) for m in list(b.modifiers) if m.type == 'SUBSURF' or m.type == 'BEVEL' and n != 'Placa']      # the hard pieces keep their bevel, one cut, as they should
        if n in SUAVE:                                                          # the net of the studio, each point brought to the smooth surface it stands for
            m = b.modifiers.new('S', 'SUBSURF'); m.levels = m.render_levels = 1; x = b.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q = [x.vertices[i].co.copy() for i in range(len(b.data.vertices))]; b.modifiers.remove(m); [setattr(v, 'co', p) for v, p in zip(b.data.vertices, q)]
        if n == 'R eyes': bm_ = bmesh.new(); bm_.from_mesh(b.data); bmesh.ops.delete(bm_, geom=[f for f in bm_.faces if f.calc_center_median().y > -.086], context='FACES'); bm_.to_mesh(b.data); bm_.free()      # nobody sees the back of the ball
        if n in RALA and len(b.data.polygons) > 60: d = b.modifiers.new('D', 'DECIMATE'); d.decimate_type = 'UNSUBDIV'; d.iterations = RALA[n]
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(b.evaluated_get(dg)); ob.remove(b); bm_ = bmesh.new(); bm_.from_mesh(me); [bm_.verts.layers.deform.remove(l) for l in list(bm_.verts.layers.deform)]; bm_.to_mesh(me); bm_.free(); b = ob.new('b '+o.name, me);      # the weights of Rain's own bones go, or her bun stays behind
        sc.collection.objects.link(b); me.shade_smooth(); g = LUG[o.name]
        if g.startswith('bota'): l = g[-1]; g1, g2 = b.vertex_groups.new(name='pierna'+l), b.vertex_groups.new(name='pie'+l); [(lambda k: (k > 0 and g1.add([v.index], k, 'REPLACE'), k < 1 and g2.add([v.index], 1-k, 'REPLACE')))(ss(.085, .145, v.co.z)) for v in me.vertices]
        else: b.vertex_groups.new(name=g).add(list(range(len(me.vertices))), 1, 'REPLACE')
        co_ = me.attributes.new('correa', 'INT', 'POINT'); co_.data.foreach_set('value', np.full(len(me.vertices), 1 if n == 'Correa de pierna' or n == 'Placa' and g == 'musloD' else 4 if n == 'Funda' else 5 if n == 'Bolsillo' else 2 if g == 'musloD' else 3 if g == 'musloI' else 0, 'i4')); at = me.attributes.new('clase', 'INT', 'FACE'); at.data.foreach_set('value', np.full(len(me.polygons), CLASE(n), 'i4')); bajos.append(b)
    altos.append(o)
ju = []                                                                         # the fine ones in one piece: one by one the bake took minutes
for o in altos:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()), preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get()); 'material_index' in me.attributes or me.attributes.new('material_index', 'INT', 'FACE'); q = ob.new('a', me); sc.collection.objects.link(q); ju.append((CLASE(o.name.split('.')[0]), q))
ALT = {}
for c in range(4):
    L = [q for k, q in ju if k == c]; bpy.ops.object.select_all(action='DESELECT'); [b.select_set(True) for b in L]; bpy.context.view_layer.objects.active = L[0]; len(L) > 1 and bpy.ops.object.join(); ALT[c] = bpy.context.view_layer.objects.active
altos = list(ALT.values()); print('fine joined', [len(a.data.polygons) for a in altos], round(time.time()-t0), 's', flush=True)
bpy.ops.object.select_all(action='DESELECT'); [b.select_set(True) for b in bajos]; bpy.context.view_layer.objects.active = bajos[0]; bpy.ops.object.join(); co = bpy.context.view_layer.objects.active; co.name = co.data.name = 'Cosas'
for u in list(co.data.uv_layers): co.data.uv_layers.remove(u)
co.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.reveal(); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0025, area_weight=.3, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0022, rotate=True, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); print('packed', len(co.data.polygons), round(time.time()-t0), 's', flush=True); v = bpy.data.materials.new('v2'); v.use_nodes = True; solo(co, v); L = {}
PARTE = {}
for c in range(4):
    p = co.copy(); p.data = co.data.copy(); sc.collection.objects.link(p); bm = bmesh.new(); bm.from_mesh(p.data); k = bm.faces.layers.int['clase']; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[k] != c], context='FACES'); bm.to_mesh(p.data); bm.free(); PARTE[c] = p
for tipo, n, d in (('DIFFUSE', 'cosas-color', False), ('NORMAL', 'cosas-relieve', True), ('ROUGHNESS', 'cosas-rugoso', True)):
    im = imagen(n, 4096, 4096, d)                                               # twice as fine, and then averaged: or the edges of thin things come out like a saw
    for c in range(4): hornea([ALT[c]], PARTE[c], im, tipo, ext=.0035, margen=6, limpia=c == 0, **({'pass_filter': {'COLOR'}} if tipo == 'DIFFUSE' else {}))
    L[tipo] = escribe(rellena(lee(im), (.5, .5, 1.) if tipo == 'NORMAL' else None), n, tipo == 'DIFFUSE')
[ob.remove(p) for p in PARTE.values()]
solo(co, material('Cosas', L['DIFFUSE'], L['NORMAL'], .7, .35, rugim=L['ROUGHNESS'])); print('things baked', round(time.time()-t0), 's', flush=True)
# ---- the skin: only where it is seen
def arbol(o): return BT.FromPolygons([tuple(v.co) for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])
TR = [arbol(ob[n]) for n in ('Pantalon', 'Sueter')]+[BT.FromPolygons([tuple(v.co) for o in cosas if o.name.startswith('Bota') for v in o.data.vertices], (lambda L: L)([tuple(i+b for i in p.vertices) for o, b in zip([o for o in cosas if o.name.startswith('Bota')], np.cumsum([0]+[len(o.data.vertices) for o in cosas if o.name.startswith('Bota')])) for p in o.data.polygons]))]
am_ = [m for m in cu.modifiers if m.type == 'ARMATURE'][0]; am_.show_viewport = False; ms_ = cu.modifiers.new('L', 'SUBSURF'); ms_.levels = 1; x_ = cu.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q_ = [x_.vertices[i].co.copy() for i in range(len(cu.data.vertices))]; cu.modifiers.remove(ms_); [setattr(v, 'co', p) for v, p in zip(cu.data.vertices, q_)]; am_.show_viewport = True      # the net of the studio as it is, each point on the smooth surface: round ears without one more face
bm = bmesh.new(); bm.from_mesh(cu.data); bm.normal_update(); tapa = set(); seguro = set(); q0 = len(bm.faces)
for f in bm.faces:
    p, n = f.calc_center_median(), f.normal
    if p.z > 1.300 and hypot(p.x, p.y+.015) < .066 or p.z > 1.335: continue
    t = n.orthogonal().normalized(); b = n.cross(t); ds = [n]+[(n+(t*cos(k*pi/3)+b*sin(k*pi/3))*.8).normalized() for k in range(6)]
    if p.z < 1.315 and abs(p.x) < .175 and p.z > .95 and (p.z < 1.285 or hypot(p.x, p.y+.015) > .060): seguro.add(f)
    if p.z < .95 and abs(p.x) < .2 and p.z > .22 or p.z < .22 or sum(any(T.ray_cast(p+n*.0005, d, .16)[0] for T in TR) for d in ds) >= 6: tapa.add(f)
tapa = {f for f in tapa if p.z < .95 or all(g in tapa for e in f.edges for g in e.link_faces)} if True else tapa
bmesh.ops.delete(bm, geom=list(tapa | seguro), context='FACES'); bm.verts.ensure_lookup_table(); vis = set(); islas = []
for v in bm.verts:
    if v in vis: continue
    pi_, g = [v], []; vis.add(v)
    while pi_:
        x = pi_.pop(); g.append(x)
        for e in x.link_edges:
            y = e.other_vert(x)
            if y not in vis: vis.add(y); pi_.append(y)
    islas.append(g)
bmesh.ops.delete(bm, geom=[v for g in islas if len(g) < 260 for v in g], context='VERTS'); print('SKIN faces', q0, '->', len(bm.faces), 'islands', [len(g) for g in islas]); 
def dentro(f):                                                                  # the bag of the mouth and the back of the eyes: nobody sees them
    p, n = f.calc_center_median(), f.normal; t = n.orthogonal().normalized(); b = n.cross(t); return all(TC.ray_cast(p+d*.0015, d, .11)[0] for d in [n]+[(n+(t*cos(k*pi/4)+b*sin(k*pi/4))*a).normalized() for a in (.7, 1.6) for k in range(8)])
TC = BT.FromBMesh(bm); fu = [f for f in bm.faces if f.calc_center_median().z > 1.33 and dentro(f)]; bmesh.ops.delete(bm, geom=fu, context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
print('SKIN unseen inside the head', len(fu))
bm.to_mesh(cu.data); bm.free(); cu.name = 'Piel'
me = cu.data; print('SKIN triangles', sum(len(p.vertices)-2 for p in me.polygons))
uv0 = cu.data.uv_layers.active.name
bpy.ops.object.select_all(action='DESELECT'); cu.select_set(True); bpy.context.view_layer.objects.active = cu
for m in cu.data.materials:
    for nd in m.node_tree.nodes:
        if nd.type == 'UVMAP' and not nd.uv_map or nd.type == 'TEX_IMAGE' and not nd.inputs[0].links: u = m.node_tree.nodes.new('ShaderNodeUVMap') if nd.type == 'TEX_IMAGE' else nd; u.uv_map = uv0; nd.type == 'TEX_IMAGE' and m.node_tree.links.new(u.outputs[0], nd.inputs[0])
nu = cu.data.uv_layers.new(name='juego'); cu.data.uv_layers.active = nu; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.reveal(); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT'); u_ = cu.data.uv_layers['juego'].data; [setattr(u_[l], 'uv', u_[l].uv*1.7) for p in cu.data.polygons if p.center.z > 1.2 for l in p.loop_indices]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.pack_islands(margin=.004, rotate=False, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); im = imagen('piel-color', 2048, 2048); hornea([], cu, im, 'DIFFUSE', pass_filter={'COLOR'}); ip = imagen('pos', 2048, 2048, True); hornea([], cu, ip, 'POSITION', margen=0); s2l = lambda a: np.where(a <= .04045, a/12.92, ((a+.055)/1.055)**2.4); PO = lee(ip)/16; np.save(S+'/pos.npy', PO); CO_ = s2l(lee(im)); np.save(S+'/piel0.npy', CO_)      # Blender 5.3 writes sixteen times the place: measured against her own size
print('WHERE', PO.min((0, 1)).round(3), PO.max((0, 1)).round(3)); P = escribe(lin2s(cara.tizne(cara.cejas(CO_, PO), PO)), 'piel-color', True); solo(cu, material('Piel', P, None, .52, .35, .10))
for u in [u.name for u in cu.data.uv_layers if u.name != 'juego']: cu.data.uv_layers.remove(cu.data.uv_layers[u])
cu.data.uv_layers[0].name = 'UVMap'; [cu.modifiers.remove(m) for m in list(cu.modifiers) if m.type != 'ARMATURE']
cn = next(o for o in cosas if o.name.startswith('R eye_cornea')); cn.name = 'Cornea'; d = cn.modifiers.new('D', 'DECIMATE'); d.decimate_type = 'UNSUBDIV'; d.iterations = 2; [cn.modifiers.remove(m) for m in list(cn.modifiers) if m.type == 'SUBSURF']; me = bpy.data.meshes.new_from_object(cn.evaluated_get(bpy.context.evaluated_depsgraph_get())); cn.modifiers.clear(); cn.data = me; me.shade_smooth(); cn.vertex_groups.clear(); cn.vertex_groups.new(name='cabeza').add(list(range(len(me.vertices))), 1, 'REPLACE'); cosas.remove(cn)
for o in cosas+altos: ob.remove(o)
ob.remove(cue)
for o in [o for o in sc.objects if o.type == 'MESH']:
    o.hide_render = False; o.parent = R
    if not any(m.type == 'ARMATURE' for m in o.modifiers): m = o.modifiers.new('Huesos', 'ARMATURE'); m.object = R
    for m in o.modifiers: m.use_deform_preserve_volume = True
    o['cosa'] = 'tess'; print('MESH', o.name, 'triangles', sum(len(p.vertices)-2 for p in o.data.polygons), 'materials', len(o.data.materials))
import controles; controles.pon(R); controles.prueba(R)
for o in [o for o in sc.objects if o.type == 'MESH']: bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
print('TOTAL triangles', sum(len(p.vertices)-2 for o in sc.objects if o.type == 'MESH' for p in o.data.polygons)); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=S+'/tess-juego.blend', compress=True); print('SAVED', round(time.time()-t0), 's')
