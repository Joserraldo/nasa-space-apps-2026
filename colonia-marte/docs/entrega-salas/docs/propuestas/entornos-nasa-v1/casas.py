"""Three directions for the house, cut open as a doll's house: same camera, same Sun, same furniture. Made with the hands, colours and parts of the approved colony (colonia-exterior-v1/edificios.py)
and the girl of the game in her indoor clothes (casa-nido-v1). X right, Y away from the camera, Z up, metres.
blender -b -P casas.py -- <A|B|C> <out.png> <width> <samples> <nina.glb> [save] [cam=x,y,z,tx,ty,tz,lens]"""
import bpy, bmesh, sys, json
from pathlib import Path
from math import sin, cos, pi, sqrt, atan2, radians, hypot
from mathutils import Vector as V, Matrix, Quaternion, noise
from random import Random
arg = sys.argv[sys.argv.index('--')+1:]; CUAL, OUT, W_, S_, NINA = arg[:5]; AQ = Path(__file__).resolve().parent; CAP = AQ.parents[1]/'capturas'
# ---- two sets of hands: the girl's (nido.py) and the colony's (taller.py, edificios.py)
N = {'__file__': str(CAP/'casa-nido-v1/nido.py'), '__name__': 'nido'}; src = (CAP/'casa-nido-v1/nido.py').read_text(encoding='utf8'); sys.argv = ['x', '--', NINA, str(CAP/'casa-nido-v1/cielo.png'), str(CAP/'casa-nido-v1/laminas.png'), OUT, W_, S_]; exec(src[:src.index('# ---- the shell: quilted')], N); sc = bpy.context.scene
T = {'__name__': 'taller'}; exec((CAP/'colonia-exterior-v1/taller.py').read_text(encoding='utf8'), T); crudo = T['mat']
def mat(nombre, color, otro=None, gasto='#cfc8be', brilla=False, fuerza=2.2, rough=.8, metal=0., pasa=0., baja=None, **k):
    """The approved colour, wear and dust, now under real light instead of baked."""
    m = crudo(nombre, color, otro, gasto, brilla=brilla, **k); t = m.node_tree; L = t.links.new; e = t.nodes[m['color']]; out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
    if brilla: e.inputs[1].default_value = fuerza; return m
    baja = {'Shell': .74, 'Cloth': .74, 'Strap': .62, 'Metal': .70}.get(nombre, 1) if baja is None else baja      # baked colour is light already spent: under a real Sun it needs room
    if baja < 1: g = t.nodes.new('ShaderNodeMix'); g.data_type = 'RGBA'; g.blend_type = 'MULTIPLY'; g.inputs[0].default_value = 1; L(e.inputs[0].links[0].from_socket, g.inputs[6]); g.inputs[7].default_value = (baja, baja*.965, baja*.90, 1); L(g.outputs[2], e.inputs[0])
    p = t.nodes.new('ShaderNodeBsdfPrincipled'); L(e.inputs[0].links[0].from_socket, p.inputs['Base Color']); L(t.nodes[m['relieve']].inputs['Normal'].links[0].from_socket, p.inputs['Normal']); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if pasa: tr = t.nodes.new('ShaderNodeBsdfTranslucent'); L(e.inputs[0].links[0].from_socket, tr.inputs[0]); mx = t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = pasa; L(p.outputs[0], mx.inputs[1]); L(tr.outputs[0], mx.inputs[2]); L(mx.outputs[0], out.inputs[0])
    else: L(p.outputs[0], out.inputs[0])
    return m
T['mat'] = mat; ed = (CAP/'colonia-exterior-v1/edificios.py').read_text(encoding='utf8').splitlines(); i0 = next(i for i, l in enumerate(ed) if l.startswith('blanco = mat(')); i1 = next(i for i, l in enumerate(ed) if l.startswith("if QUE == 'metal'"))
exec('\n'.join(ed[i0:i1]), T); globals().update({k: T[k] for k in ('caja', 'torno', 'barra', 'tubo', 'curva', 'cinta', 'perno', 'malla', 'rueda', 'puerto', 'pata', 'ojo_buey', 'manto', 'falda', 'farol', 'pasamano', 'blanco', 'acero', 'negro', 'naranja', 'vidrio', 'gris', 'amarillo', 'lampara', 'azul', 'rojo', 'tela', 'correa', 'faldon', 'saco', 'PISO')}); q = Random(5)
limpia = dict(polvo=0.); forro = mat('Liner', '#f1e9d8', '#e4d9c3', escala=2.2, relieve=.12, **limpia); madera = mat('Bamboo', '#c08a50', '#a06c3a', escala=5, relieve=.2, rough=.5, **limpia); piso_m = mat('Deck', '#b9aa98', '#a79784', escala=5, relieve=.1, **limpia); corte = mat('Cut', '#d9973a', '#c58430', escala=5, relieve=.05, **limpia)
teja = mat('Quilt teal', '#3f8f8c', '#2f7a78', trama=90., relieve=.4, **limpia); mostaza = mat('Quilt mustard', '#dfa437', '#cb9029', trama=90., relieve=.4, **limpia); ladrillo = mat('Quilt brick', '#b8452c', '#a03a24', trama=90., relieve=.4, **limpia); crema = mat('Cream', '#f0e4cc', '#e2d3b6', trama=90., relieve=.3, **limpia)
tanque_m = mat('Water tank', '#6f93ad', '#5f839e', escala=3, relieve=.03, rough=.45, **limpia); hoja = [mat(f'Leaf {i}', a, b, escala=14, relieve=.2, pasa=.35, **limpia) for i, (a, b) in enumerate((('#6fa544', '#4f8434'), ('#8fbb55', '#6d9a3e'), ('#4d8a4a', '#36703a')))]; cultivo = mat('Grow lamp', '#fff0e2', brilla=True, fuerza=3.); luzc = mat('Warm lamp', '#ffd59a', brilla=True, fuerza=5.); pantalla = mat('Screen', '#9fd8e0', brilla=True, fuerza=1.1)
tierra = mat('Printed soil', '#ad7250', '#935b3e', escala=2.0, relieve=.5, gasto='#c97a52', polvo=.35); suelo_m = mat('Mars', '#b98663', '#a67355', escala=.55, relieve=.25, polvo=0.); saco = mat('Sack red', '#a8714d', '#8e5b3d', trama=210., gasto='#b9835f', escala=2.6, relieve=.5, polvo=.35); canto_m = mat('Edge', '#8a868c', '#827e85', gasto='#a7a3a6', escala=3, relieve=.03, **limpia); oro = mat('Restraint', '#cf9a45', '#be8936', trama=200., escala=5, relieve=.1, **limpia); espuma = mat('Foam', '#f3ead9', '#e8dcc6', escala=7, relieve=.1, **limpia); roca_m = mat('Rock', '#8e5a4a', '#6d4238', escala=2, relieve=.5)
def bandas(m, paso):                                                       # the nozzle leaves a bead every `paso` metres: colour and relief
    t = m.node_tree; L = t.links.new; g = t.nodes.new('ShaderNodeNewGeometry'); s = t.nodes.new('ShaderNodeSeparateXYZ'); L(g.outputs['Position'], s.inputs[0]); k = t.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = pi/paso; L(s.outputs[2], k.inputs[0]); n = t.nodes.new('ShaderNodeMath'); n.operation = 'SINE'; L(k.outputs[0], n.inputs[0]); a = t.nodes.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'; L(n.outputs[0], a.inputs[0])
    p = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'); r = t.nodes.new('ShaderNodeMapRange'); r.inputs[2].default_value = .55; r.inputs[3].default_value = .50; L(a.outputs[0], r.inputs[0]); mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; c = p.inputs['Base Color'].links[0].from_socket; L(c, mx.inputs[6]); L(r.outputs[0], mx.inputs[7]); L(mx.outputs[2], p.inputs['Base Color'])
bandas(tierra, .11)
def hielo(nombre, a, b, pasa):                                             # ice in closed cloth cells: milky, never glass
    m = bpy.data.materials.new(nombre); m.use_nodes = True; t = m.node_tree; L = t.links.new; p = t.nodes['Principled BSDF']; g = t.nodes.new('ShaderNodeNewGeometry'); z = t.nodes.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 1.7; z.inputs['Detail'].default_value = 7; L(g.outputs['Position'], z.inputs['Vector']); r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .36, .66; r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*T['lin'](b), 1), (*T['lin'](a), 1); L(z.outputs[0], r.inputs[0]); L(r.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .42; p.inputs['Subsurface Weight'].default_value = .35; p.inputs['Subsurface Radius'].default_value = (.5, .8, 1); L(r.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .16
    tr = t.nodes.new('ShaderNodeBsdfTranslucent'); L(r.outputs[0], tr.inputs[0]); mx = t.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = pasa; L(p.outputs[0], mx.inputs[1]); L(tr.outputs[0], mx.inputs[2]); L(mx.outputs[0], t.nodes['Material Output'].inputs[0]); return m
hielo_m = hielo('Ice', '#f8fcfc', '#cfe5ee', .5); hielo_c = hielo('Ice cut', '#eaf6fa', '#a9d3e4', .2)
# ---- every object says which thing it belongs to (revisar_escena.py)
VISTOS, PER = set(sc.objects), {}
def es(cosa):
    for o in sc.objects:
        if o not in VISTOS: o['cosa'] = cosa; VISTOS.add(o)
def permite(a, b, m, por): PER['|'.join(sorted((a, b)))] = [m, por]
A0, A1 = radians(-14), radians(194)                                        # the front is open: what is left of every round wall
def pared(per_f, per_d, m, m_d, m_c, na=180, nv=60, fh=lambda a, v: 0., fd=lambda a, v: 0., nombre='Pared', m_top=None):
    """A thick round wall with its cut faces. per(v) -> (r, z), outside and inside; fh swells the outside."""
    f = lambda a, v, p: (lambda r, z: V((cos(a)*r, sin(a)*r, z)))(*p(v)); aa = [A0+(A1-A0)*i/na for i in range(na+1)]; vv = [j/nv for j in range(nv+1)]; w = nv+1
    def fuera(a, v): r, z = per_f(v); h = fh(a, v)*1.35; r2, z2 = per_f(min(1, v+.01)); r1, z1 = per_f(max(0, v-.01)); nr, nz = (z2-z1), -(r2-r1); l = hypot(nr, nz) or 1; r = max(0, r+nr/l*h); return V((cos(a)*r, sin(a)*r, z+nz/l*h))
    ex = [fuera(a, v) for a in aa for v in vv]; di = [(lambda r, z, h: V((cos(a)*max(0, r-h), sin(a)*max(0, r-h), z-h*.4)))(*per_d(v), fd(a, v)) for a in aa for v in vv]; ca = lambda n, s: [((i*w+j, i*w+j+1, (i+1)*w+j+1, (i+1)*w+j), ((i+1)*w+j, (i+1)*w+j+1, i*w+j+1, i*w+j))[s] for i in range(na) for j in range(n)]
    malla(nombre, ex, ca(nv, 1), m); malla(nombre, di, ca(nv, 0), m_d)
    for i, s in ((0, 0), (na, 1)): 
        for k0, k1, mc in (m_c if isinstance(m_c, list) else [(0, 1, m_c)]): e_, d_ = ex[i*w:(i+1)*w], di[i*w:(i+1)*w]; fr = [a.lerp(b, k0) for a, b in zip(e_, d_)]+[a.lerp(b, k1) for a, b in zip(e_, d_)]; malla(nombre+' corte', fr, [((j, j+1, w+j+1, w+j), (w+j, w+j+1, j+1, j))[s] for j in range(nv)], mc, False)
    for j in (0, nv): malla(nombre+' borde', [p for i in range(na+1) for p in (ex[i*w+j], di[i*w+j])], [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(na)], m_c[0][2] if isinstance(m_c, list) else m_c, False)
def piso(r, z, g=.12, hueco=None, m=piso_m, y0=None, canto=canto_m, x0=None):
    """A deck: the back of a disc, cut straight in front; with a round hole for the ladder."""
    y0 = r*sin(A0) if y0 is None else y0; b0 = atan2(y0, sqrt(r*r-y0*y0)); ps = [(cos(b0+(pi-2*b0)*i/90)*r, sin(b0+(pi-2*b0)*i/90)*r) for i in range(91)]
    if x0 is not None: ps = [p for p in ps if p[0] >= x0]; ps = ps+[(x0, sqrt(r*r-x0*x0)), (x0, y0)]
    bm = bmesh.new(); vs = [bm.verts.new((x, y, 0)) for x, y in ps]; es_ = [bm.edges.new((vs[i], vs[(i+1) % len(vs)])) for i in range(len(vs))]
    if hueco: cx, cy, hr = hueco; h = [bm.verts.new((cx+cos(2*pi*i/40)*hr, cy+sin(2*pi*i/40)*hr, 0)) for i in range(40)]; es_ += [bm.edges.new((h[i], h[(i+1) % 40])) for i in range(40)]
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=es_); ext = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces)); bmesh.ops.translate(bm, verts=[v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, -g)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); d = bpy.data.meshes.new('Piso'); bm.to_mesh(d); bm.free(); d.materials.append(m); o = bpy.data.objects.new('Piso', d); sc.collection.objects.link(o); o.location.z = z
    x = [p[0] for p in ps if abs(p[1]-y0) < 1e-4]; caja(((min(x)+max(x))/2, y0-.02, z-g/2), (max(x)-min(x), .04, g+.02), canto, .008)
    if hueco: tubo([V((hueco[0]+cos(2*pi*i/40)*hueco[2], hueco[1]+sin(2*pi*i/40)*hueco[2], z+.005)) for i in range(40)], .022, naranja, 8, True)
# ---- furniture, the same in the three
def mesa(x, y, z, r=.52, h=.58):
    torno([(r, 0), (r+.012, .012), (r+.012, .028), (r, .04)], madera, 64, (x, y, z+h-.04)); [barra((x+cos(a)*r*.62, y+sin(a)*r*.62, z), (x+cos(a)*r*.45, y+sin(a)*r*.45, z+h-.03), .022, madera, 12) for a in (.6, 2.2, 3.8, 5.4)]; es('mesa')
    torno([(.034, 0), (.040, .085), (.034, .085), (.030, .01), (0, .01)], ladrillo, 24, (x-.18, y-.16, z+h+.001)); es('taza'); torno([(.05, 0), (.10, .045), (.094, .045), (.045, .008), (0, .008)], crema, 32, (x+.16, y-.10, z+h+.001)); es('plato')
    for k in range(4): caja((x-.02+.0*k, y+.16, z+h+.0095+.017*k), (.20-.012*k, .14, .016), (azul, mostaza, crema, ladrillo)[k], .003)
    es('libros')
def taburete(x, y, z, m, n): torno([(.15, 0), (.165, .02), (.165, .05), (.13, .07), (.12, .22), (.15, .26), (.17, .27)], madera, 40, (x, y, z)); torno([(0, .268), (.165, .268), (.18, .30), (.165, .335), (.09, .35), (0, .352)], m, 40, (x, y, z)); es(f'taburete {n}')
def lechuga(c, r, k):
    for i in range(13):
        a = i*2.4; l = r*(.55+.45*(1-i/13)); al = .35+.75*i/13; pt = lambda u, w: V(c)+Matrix.Rotation(a, 3, 'Z')@V((l*u*cos(al)*(1.1-.2*u), (w-.5)*l*.95*sin(pi*min(1, .12+u*.86))**.6, l*u*sin(al)+.10*l*abs(w-.5)*2+.015*sin(w*17+i)*u)); malla('Hoja', [pt(i_/6, j/6) for i_ in range(7) for j in range(7)], [(i_*7+j, i_*7+j+1, i_*7+j+8, i_*7+j+7) for i_ in range(6) for j in range(6)], hoja[(i+k) % 3])
def huerta(x, y, z, giro=0., ancho=1.15, pisos=3, n=1):
    """Shelf of channels: water runs by itself to the tray below (COLONIA-REAL.md, 3)."""
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z'); P = lambda a, b, c: M @ V((a, b, c)); R = Matrix.Rotation(giro, 3, 'Z'); al = .16+.46*pisos
    for sx in (-1, 1):
        for sy in (-1, 1): barra(P(sx*(ancho/2-.02), sy*.15, 0), P(sx*(ancho/2-.02), sy*.15, al+.02), .014, acero, 10)
    caja(P(0, 0, .10), (ancho-.064, .32, .16), tanque_m, .02, R)
    for k in range(pisos):
        h = .30+.46*k; caja(P(0, 0, h), (ancho, .30, .07), blanco, .012, R); caja(P(0, 0, h+.415), (ancho-.05, .22, .018), acero, .004, R); caja(P(0, 0, h+.402), (ancho-.10, .16, .010), cultivo, .002, R)
        for i in range(5): lechuga(P(-ancho/2+.13+i*(ancho-.26)/4, 0, h+.028), .135, i+k)
    es(f'huerta {n}')
def cama(x, y, z, giro, m, m2, n, largo=1.62):
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z'); R = Matrix.Rotation(giro, 3, 'Z'); P = lambda a, b, c: M @ V((a, b, c)); caja(P(0, 0, .19), (largo, .72, .38), madera, .02, R); [caja(P(sx*largo*.24, -.366, .19), (largo*.42, .016, .26), blanco, .01, R) for sx in (-1, 1)]; [barra(P(sx*largo*.24-.07, -.385, .23), P(sx*largo*.24+.07, -.385, .23), .010, naranja, 8) for sx in (-1, 1)]
    caja(P(0, 0, .44), (largo-.06, .66, .13), crema, .05, R, 4)
    def cob(u, v): s = (v-.5)*2; a = -largo*.5+.05+u*largo*.66; b = s*.40; caida = max(0, abs(b)-.335); return P(a, b-(caida*.62 if b > 0 else -caida*.62), .522-caida*2.6+.010*noise.noise(V((a*5+n*7, b*6, 2)))*(1-caida*6)+.012*cos(u*9+n)*max(0, .3-abs(s))) if False else P(a, max(-.345, min(.345, b)), .518-max(0, abs(b)-.345)*2.4+.010*noise.noise(V((a*5+n*7, b*6, 2))))
    o = malla('Cobija', [cob(i/40, j/24) for i in range(41) for j in range(25)], [(i*25+j, i*25+j+1, i*25+j+26, i*25+j+25) for i in range(40) for j in range(24)], m); o.data.materials.append(m2); [setattr(p, 'material_index', int((k//24)//5 % 2)) for k, p in enumerate(o.data.polygons)]; s = o.modifiers.new('S', 'SOLIDIFY'); s.thickness = .018; s.offset = 1
    caja(P(largo*.36, 0, .545), (.30, .50, .10), crema, .045, R, 5); es(f'cama {n}')
def tanque(x, y, z, r=.34, h=1.15, n=1): torno([(r-.03, 0), (r, .03), (r, h*.30), (r+.012, h*.31), (r+.012, h*.34), (r, h*.35), (r, h*.64), (r+.012, h*.65), (r+.012, h*.68), (r, h*.69), (r, h-.06), (r*.72, h), (.12, h+.01), (.12, h+.06), (0, h+.065)], tanque_m, 56, (x, y, z)); [torno([(r+.001, h*k), (r+.010, h*k), (r+.010, h*k+.03), (r+.001, h*k+.03)], acero, 56, (x, y, z), None, True) for k in (.15, .82)]; es(f'tanque {n}')
def aplique(p, hacia, n):                                                 # wall lamp, warm
    p, e = V(p), V(hacia).normalized(); torno([(.075, -.03), (.075, .03), (.06, .045)], acero, 28, p, e); torno([(.058, .04), (.05, .075), (0, .09)], luzc, 28, p, e, True); L_ = bpy.data.lights.new('L', 'POINT'); L_.energy = 38; L_.color = (1, .66, .34); L_.shadow_soft_size = .12; o = bpy.data.objects.new('L', L_); o.location = p+e*.22; sc.collection.objects.link(o)
def luz_a(c, a, w, col, s): L_ = bpy.data.lights.new('LA', 'AREA'); L_.energy = w; L_.color = col; L_.size = s; o = bpy.data.objects.new('LA', L_); o.location = c; o.rotation_euler = (V(a)-V(c)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); return o
def alfombra(x, y, z, r, n=1):
    for k, m in enumerate((ladrillo, crema, teja, crema, mostaza, crema, ladrillo)[:7]): torno([(r*(1-k/7), 0), (r*(1-k/7), .012+.001*k), (max(0, r*(1-(k+1)/7)), .012+.001*k)], m, 64, (x, y, z), None, True)
    es(f'alfombra {n}')
def bolsillos(p, giro, n, cols=3, filas=2):                                # cloth pockets on the wall: what each one keeps
    R = Matrix.Rotation(giro, 3, 'Z'); P = lambda a, b, c: V(p)+R@V((a, b, c))
    for i in range(cols):
        for j in range(filas): m = (teja, mostaza, crema, ladrillo, azul)[(i*2+j*3+n) % 5]; caja(P((i-(cols-1)/2)*.36, 0, j*.40), (.33, .13, .35), m, .045, R, 4); caja(P((i-(cols-1)/2)*.36, -.066, j*.40+.10), (.30, .012, .10), correa, .004, R)
    es('casa')
def banderines(a, b, n=9):                                                # small flags sewn from what was left of the parachute
    a, b = V(a), V(b); ps = [a.lerp(b, k/40)-V((0, 0, .32*sin(pi*k/40)**1.)) for k in range(41)]; tubo(ps, .006, correa, 6)
    for i in range(n): k = 40*(i+.7)/(n+.4); c = ps[int(k)]; d = (b-a).normalized()*.085; malla('Bandera', [c-d, c+d, c-V((0, 0, .20))+V((0, -.02, 0))], [(0, 1, 2)], (ladrillo, crema, mostaza, teja)[i % 4], False)
    es('casa')
def tunel(x0, x1, y, z=2., giro=0., pega=None):
    """The approved way between buildings: hoops of metal, cloth in folds, a round lid at the end, four feet."""
    antes = set(sc.objects); RT, LT = 1.10, x1-x0; NA = max(3, round(LT/.43)); r_ = lambda t: RT+.02+.085*abs(sin(pi*t*NA))**.55
    def f(u, v): a = 2*pi*u; r = r_(v)+.012*noise.noise(V((cos(a)*3, sin(a)*3, v*9)))+.008*sin(a*23+v*40)*abs(sin(pi*v*NA)); xx = x0+v*LT; return V((max(xx, sqrt(max(0, pega**2-(cos(a)*r)**2))) if pega else xx, y+cos(a)*r, z+sin(a)*r))
    manto(f, 96, NA*10, tela); [torno([(RT+.02, -.028), (RT+.055, -.022), (RT+.055, .022), (RT+.02, .028)], acero, 96, (x0+k/NA*LT, y, z), (1, 0, 0), True) for k in range(1 if pega else 0, NA+1)]
    for k in range(8): a = 2*pi*k/8+.39; cinta([V((x0+v*LT, y+cos(a)*(r_(v)+.012), z+sin(a)*(r_(v)+.012))) for v in [i/50 for i in range(51)]], [(0, cos(a), sin(a))]*51, .05, .006, correa)
    puerto(V((x1, y, z)), (1, 0, 0), RT, True); [pata(x, y+s*.62, z-RT*.84, (0, s*.12)) for s in (-1, 1) for x in (x1-.35,)]; G_ = Matrix.Rotation(giro, 4, 'Z'); [o.data.transform(G_) for o in sc.objects if o not in antes and o.data]
SACOS = []
def sacos(ps):                                                            # sacks of the ground of Mars, the approved ones
    if not SACOS:
        for k in range(3):
            sx, sy, sz = .48, .27, .155
            def f3(u, v):
                a = 2*pi*u; t = sin((v-.5)*pi*.999); e = max(0, 1-abs(t)**5)**.5; c, d = cos(a), sin(a); y = abs(c)**.72*(1 if c > 0 else -1); z = abs(d)**.80*(1 if d > 0 else -1); w = 1+.16*noise.noise(V((t*1.7+k*9, y*1.3, z*1.2)))+.06*noise.noise(V((t*5+k*5, y*4, z*3))); pl = .011*sin(y*13+k*2)*abs(t)**4*(1-abs(t)**14)
                return V((t*sx*(1-.03*y*y), y*sy*(.80+.20*e)*(1+.05*noise.noise(V((t*3, k*7, y)))), .125+z*sz*(.03+.97*e)*w*(.70 if z < 0 else 1.05)+pl))
            o = manto(f3, 20, 14, saco); SACOS.append(o.data); bpy.data.objects.remove(o)
    for x, y, z, g in ps: o = bpy.data.objects.new('Saco', q.choice(SACOS)); sc.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (q.uniform(-.03, .03), q.uniform(-.03, .03), g+q.uniform(-.05, .05)); o.scale = (q.uniform(.94, 1.02), q.uniform(.95, 1.05), 1)
# ---- the girl
def nina(x, y, z, G, quieta=True):
    """She, in her indoor clothes, standing as the person recorded for the game. G: where she looks, degrees from +Y to the left."""
    i0 = src.index("antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=NINA)"); i1 = src.index("MD, MI = meta("); c = src[i0:i1].replace("arm.location = (.46, 2.93, .036)", f"arm.location = ({x}, {y}, {z})").replace("radians(28)", f"radians({G})"); exec(c, N); return N['arm']
def brazo(l, T_, codo, palma=None):                                        # shoulder to wrist, elbow towards `codo`
    JT, lleva = N['JT'], N['lleva']; H, K, A = JT('brazo'+l), JT('ante'+l), JT('mano'+l); l1, l2 = (K-H).length, (A-K).length; u = V(T_)-H; d = min(u.length, (l1+l2)*.998); falta = u.length-d; u.normalize(); c = (l1*l1-l2*l2+d*d)/(2*d); n = V(codo)-u*V(codo).dot(u); n.normalize(); K2 = H+u*c+n*sqrt(max(0, l1*l1-c*c)); lleva('brazo'+l, K-H, K2-H); K, A = JT('ante'+l), JT('mano'+l); lleva('ante'+l, A-K, H+u*d-K); print('ARM', l, 'short by', round(falta, 3))
def dedos(l, g):                                                          # closes the fingers about their own side axis
    for b in N['arm'].pose.bones:
        if b.name.startswith('d') and b.name.endswith(l) and b.name[1:-1].isdigit() and int(b.name[1:-1]) >= 10:
            M = N['arm'].matrix_world @ b.matrix; h = N['JT']('mano'+l); 
def pierna(l, T_, hacia): N['pierna'](l, (V(T_), (N['arm'].matrix_world @ N['arm'].pose.bones['pie'+l].matrix).to_3x3()), V(hacia))
def pisa(z): f = lambda: min((o.matrix_world @ v.co).z for o in sc.objects if o.parent == N['arm'] and o.type == 'MESH' and o.name.startswith('Suela') for v in o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices); N['arm'].location.z += z-f(); bpy.context.view_layer.update()
exec((AQ/f'casa_{CUAL}.py').read_text(encoding='utf8'))
# ---- the same Mars for the three
def alt(x, y): d = hypot(x, y*.9); k = max(0, min(1, (d-7.5)/9)); return k*(.55*noise.noise(V((x*.11, y*.11, 3)))+.16*noise.noise(V((x*.5, y*.5, 1))))-.002
NX, NY = 220, 200; X = lambda i: (i/NX*2-1)*60*abs(i/NX*2-1)**.8; Y = lambda j: -20+110*(j/NY)**1.7
malla('Suelo', [V((X(i), Y(j), alt(X(i), Y(j)))) for i in range(NX+1) for j in range(NY+1)], [(i*(NY+1)+j, (i+1)*(NY+1)+j, (i+1)*(NY+1)+j+1, i*(NY+1)+j+1) for i in range(NX) for j in range(NY)], suelo_m)
for k in range(150):
    x, y = q.uniform(-16, 16), q.uniform(-9, 30); r = q.choice((.05, .07, .09, .12, .2, .32))
    if hypot(x, y*.9) < 7.2 or (y < -6 and r > .15): continue
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=3, radius=r); s = q.random()*90; [setattr(v, 'co', V((v.co.x*1.25, v.co.y, v.co.z*.66))*(1+.45*noise.noise(v.co*(1.5/r)+V((s, 0, 0))))) for v in b.verts]; d = bpy.data.meshes.new('Roca'); b.to_mesh(d); b.free(); d.materials.append(roca_m); [setattr(p, 'use_smooth', True) for p in d.polygons]; o = bpy.data.objects.new('Roca', d); sc.collection.objects.link(o); o.location = (x, y, alt(x, y)+r*.12); o.rotation_euler.z = q.random()*6
es('suelo')
def niebla(col): m = bpy.data.materials.new('Lejos'); m.use_nodes = True; e = m.node_tree.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*T['lin'](col), 1); m.node_tree.links.new(e.outputs[0], m.node_tree.nodes['Material Output'].inputs[0]); return m
for k, (y, h, f, col) in enumerate(((62, 5.2, .050, '#c08066'), (88, 9.5, .030, '#cf987a'), (120, 15., .020, '#d9ab8a'))):
    n = 260; xs = [-120+240*i/n for i in range(n+1)]; to = [h*(.45+.55*noise.fractal(V((x*f+k*31, 0, 0)), 1., 2., 6)*1.1+.25*sin(x*f*1.3+k*2)) for x in xs]; malla('Fondo lomas', [V((x, y, -3)) for x in xs]+[V((x, y, max(.6, t))) for x, t in zip(xs, to)], [(i, i+1, n+2+i, n+1+i) for i in range(n)], niebla(col), False)
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; t = w.node_tree; L = t.links.new; bg = t.nodes['Background']; ge = t.nodes.new('ShaderNodeTexCoord'); se = t.nodes.new('ShaderNodeSeparateXYZ'); L(ge.outputs['Generated'], se.inputs[0]); cr = t.nodes.new('ShaderNodeValToRGB'); E_ = cr.color_ramp.elements; E_[0].position, E_[0].color = .0, (*T['lin']('#f0c48f'), 1); E_[1].position, E_[1].color = .42, (*T['lin']('#c0907a'), 1); L(se.outputs[2], cr.inputs[0]); lp = t.nodes.new('ShaderNodeLightPath'); b2 = t.nodes.new('ShaderNodeBackground'); b2.inputs[0].default_value = (.46, .36, .66, 1); b2.inputs[1].default_value = .62; L(cr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.; mx = t.nodes.new('ShaderNodeMixShader'); L(lp.outputs['Is Camera Ray'], mx.inputs[0]); L(b2.outputs[0], mx.inputs[1]); L(bg.outputs[0], mx.inputs[2]); L(mx.outputs[0], t.nodes['World Output'].inputs[0])
S = bpy.data.lights.new('Sol', 'SUN'); S.energy = 4.7; S.color = (1, .70, .43); S.angle = radians(1.2); o = bpy.data.objects.new('Sol', S); sc.collection.objects.link(o); o.rotation_euler = V((.86, .42, -.44)).to_track_quat('-Z', 'Y').to_euler()
cc = [a for a in arg if a.startswith('cam=')]; v = [float(x) for x in cc[0][4:].split(',')] if cc else (-9.6, -22.6, 8.3, .30, .9, 4.02, 66); cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = v[:3]; cam.rotation_euler = (V(v[3:6])-V(v[:3])).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = v[6]
sc['permitido'] = json.dumps(PER); r = sc.render; r.engine = 'CYCLES'; r.resolution_x = int(W_); r.resolution_y = int(int(W_)*.86); pr = bpy.context.preferences.addons['cycles'].preferences
for k in ('OPTIX', 'CUDA'):
    try: pr.compute_device_type = k; break
    except TypeError: pass
pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'; sc.cycles.samples = int(S_); sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .22; r.image_settings.file_format = 'PNG'; r.filepath = OUT
if 'save' in arg: bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.png', '.blend'))
if int(W_) > 9: bpy.ops.render.render(write_still=True)

print('DONE', CUAL, len(sc.objects))
