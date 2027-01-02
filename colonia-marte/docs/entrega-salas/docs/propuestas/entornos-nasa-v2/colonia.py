"""Three ways to put the whole town together, seen from the same height and under the same Sun. The parts are in piezas.py; the first colony, the one that is already played, is in the three with its own sizes.
blender -b -P colonia.py -- <plaza|ladera|calle> <out.png> <width> <samples> <folder with casa.glb and nina_traje.blend> [save] [cam=x,y,z,tx,ty,tz,lens]"""
import sys, json
from pathlib import Path
AQ2 = Path(__file__).resolve().parent; A2 = sys.argv[sys.argv.index('--')+1:]; IDEA, OUT2, W2, S2, CARP = A2[:5]; V1 = AQ2.parent/'entornos-nasa-v1/casas.py'; GLB = 'public/models/jezero/casa-color.webp'
_t = V1.read_text(encoding='utf8'); __file__ = str(V1); sys.argv = ['x', '--', 'A', OUT2, W2, S2, CARP+'/nina.glb']; exec(_t[:_t.index('# ---- furniture, the same in the three')]); __file__ = str(AQ2/'colonia.py'); arg = A2
from random import Random; import numpy as np
celda = mat('Cells', '#1c2f5c', '#22386a', '#3c558c', polvo=.45, escala=5); [o for o in [bpy.data.objects.remove(o) for o in list(sc.objects)] if o]
rosa = mat('Grow pink', '#ff4fb0', brilla=True, fuerza=1.5); lampara = mat('Window', '#ffb765', brilla=True, fuerza=1.7); T['lampara'], T['rosa'] = lampara, rosa; T['ojo_buey'].__defaults__ = (lampara,); pantalla = mat('Control', '#6fd0e6', brilla=True, fuerza=1.3); verde = mat('Band green', '#5f9a4a', '#4c833a', escala=5, polvo=.5); violeta = mat('Band violet', '#7d5f9e', '#694d88', escala=5, polvo=.5); coral = mat('Band coral', '#d2492f', '#b93d26', escala=5, polvo=.4); hielo_m = hielo('Ice town', '#d3e2e7', '#b4cfda', .62)
oro = mat('Visor', '#c8953c', '#a87527', '#f0d28c', polvo=.2, escala=14, relieve=.05, rough=.25, metal=.6)
exec((AQ2/'piezas.py').read_text(encoding='utf8')); VISTOS.clear(); MARCAS, HUELLAS, CAMINOS, CABLES = [], [], [], []; aprobada(); T['O'][0] = V((0, 0, 0)); casa_dorada(CARP+'/casa.glb', GLB)
def marca(n, x, y, z): MARCAS.append((n, x, y, z))
NT = [0]
def tunel2(p, q, z=0.):                                                     # as many lengths of the approved way as are needed, each stretched a little
    p, q = V((*p, 0)), V((*q, 0)); L = (q-p).length; n = max(1, round(L/2.15)); g = degrees_(atan2((q-p).y, (q-p).x))-90
    for i in range(n): c = p.lerp(q, (i+.5)/n); pon('tunel', c.x, c.y, z, g, f'tunel {NT[0]}', (1, L/n/2.15, 1)); HUELLAS.append((c.x, c.y, 1.6))
    NT[0] += 1
def pol(d, g, c=(0, 0)): return (c[0]+cos(radians(g))*d, c[1]+sin(radians(g))*d)
def nucleo(x, y):
    """The colony of chapters 2 to 4, with the places and sizes that it has in the game."""
    P2 = lambda a, b: (x+a, y+b); pon('sala', x, y, cosa='sala comun'); pon('entrada', *P2(0, -7.91)); tunel2(P2(0, -3.41), P2(0, -5.57)); pon('modulo', *P2(-7.63, -7.91), 0, 90, 'primer taller'); tunel2(P2(-2.34, -7.91), P2(-4.50, -7.91)); tunel2(P2(3.41, 0), P2(5.56, 0)); pon('invernadero', *P2(11.21, 0), 0, 90)
    tunel2(P2(0, 3.41), P2(0, 5.56)); pon('modulo', *P2(0, 8.69), 0, 0, 'soporte de vida'); tunel2(P2(-3.41, 0), P2(-5.56, 0)); pon('casa', *P2(-9.38, 0), -.02, 90, 'primera casa')
    cx, cy = P2(-5.35, 8.69); k = 0                                          # the shelter: sacks in rings, up to a crown
    for h in range(13):
        z = .0+h*.262; r = 2.75*cos(min(1.45, (z/3.3)*1.45))**.72 if z < 3.3 else .3; n = max(1, int(2*pi*r/.93))
        for i in range(n):
            a = 2*pi*(i+.5*(h % 2))/n
            if r > 1.2 and abs(a-2*pi*round(a/(2*pi))) < .46 and z < 3.0 and h < 11: continue
            o = pon(f'saco{(i+h) % 3}', cx+cos(a)*r, cy+sin(a)*r, z, degrees_(a)+90+q.uniform(-3, 3), 'refugio'); o.scale = (1.0, 1.35, 1.0)
    PROTO.setdefault('nucleo_ref', arma('nucleo_ref', lambda: torno([(2.45*cos(k*pi/24)**.8, 3.15*sin(k*pi/24)) for k in range(0, 12)]+[(0, 3.15)], saco, 48, None, None, True))); pon('nucleo_ref', cx, cy, 0, 0, 'refugio')
    for a, b, r in ((0, 0, 3.6), (0, -7.9, 2.6), (-7.6, -7.9, 3.4), (8.5, 0, 3.6), (13.5, 0, 3.8), (0, 8.7, 3.5), (-9.4, 0, 3.8), (-5.3, 8.7, 3.2), (0, -11, 1.6)): HUELLAS.append((x+a, y+b, r))
    marca(10, x, y-7.9, 5.6); marca(12, x-9.4, y, 4.6); marca(11, cx, cy, 4.4); marca(6, x, y+8.7, 5.4)
def huella(x, y, r): HUELLAS.append((x, y, r))
_LISTA = ['mando', 'huerta', 'casas', 'salon', 'cafeteria', 'ciencia', 'estante', 'garaje', 'rover', 'tanques', 'torre', 'panel', 'impresora', 'nave', 'banda_salud', 'baliza', 'cajas']+dict(calle=['tramo', 'tapa_calle'], ladera=['fachada', 'cabina'], plaza=[])[IDEA]; hacer(_LISTA)
TERR = lambda x, y: 0.                                                      # big shape of the ground; every idea has its own
exec((AQ2/'ideas.py').read_text(encoding='utf8')); globals()['idea_'+IDEA]()
# ---- the girl, with her round helmet
with bpy.data.libraries.load(CARP+'/nina_traje.blend') as (a_, b_): b_.objects = ['NinaTraje']
ni = b_.objects[0]; sc.collection.objects.link(ni); NX_, NY_, NG = NINA2; ni.location = (NX_, NY_, 0); ni.rotation_euler.z = radians(NG); ni['cosa'] = 'nina'; cr_ = bpy.data.materials.new('Casco'); cr_.use_nodes = True; p_ = cr_.node_tree.nodes['Principled BSDF']; p_.inputs['Alpha'].default_value = .14; p_.inputs['Roughness'].default_value = .08; arma('casco', lambda: torno([(.205*sin(pi*k/20), -.205*cos(pi*k/20)) for k in range(4, 21)], cr_, 40, None, None, True)); pon('casco', NX_, NY_, .94, 0, 'nina'); marca(0, NX_, NY_, 1.5); huella(NX_, NY_, 1.2)
# ---- one Mars: flat under what is built, tracks where the wheels go
def ejes(a, b, paso, lejos, k=1.13):
    v = list(np.arange(a, b+paso/2, paso)); s = paso
    while v[-1] < lejos: s *= k; v.append(v[-1]+s)
    s = paso
    while v[0] > -lejos: s *= k; v.insert(0, v[0]-s)
    return np.array(v)
xs, ys = ejes(*LIM[0], .30, 2600), ejes(*LIM[1], .30, 2600); X, Y = np.meshgrid(xs, ys, indexing='ij'); libre = np.full(X.shape, 1e9)
for hx, hy, r in HUELLAS: libre = np.minimum(libre, np.hypot(X-hx, Y-hy)-r)
cam_ = np.full(X.shape, 1e9); rod = np.full(X.shape, 1e9)
for ps in CAMINOS:
    ps = [tuple(p) for p in curva([(a, b, 0) for a, b in ps], 10)]
    for (x0, y0, _), (x1, y1, _) in zip(ps, ps[1:]):
        dx, dy = x1-x0, y1-y0; l2 = dx*dx+dy*dy or 1e-9; t = np.clip(((X-x0)*dx+(Y-y0)*dy)/l2, 0, 1); d = np.hypot(X-x0-t*dx, Y-y0-t*dy); cam_ = np.minimum(cam_, d)
rod = np.abs(np.abs(cam_)-1.62); sm = lambda a, b, v: (lambda t: t*t*(3-2*t))(np.clip((v-a)/(b-a), 0, 1)); k_ = sm(.4, 7, np.minimum(libre, cam_-2.4)); lej = sm(60, 400, np.hypot(X, Y))
nz = np.vectorize(lambda x, y: .42*noise.noise(V((x*.09, y*.09, 3)))+.13*noise.noise(V((x*.42, y*.42, 1)))+.04*noise.noise(V((x*1.5, y*1.5, 5))), otypes=[float])(X, Y); nl = np.vectorize(lambda x, y: noise.noise(V((x*.004, y*.004, 9)))*14+noise.noise(V((x*.013, y*.013, 2)))*5, otypes=[float])(X, Y)*lej
def ALT(x, y):                                                              # height between the four corners, not at the nearest one
    i, j = min(max(np.searchsorted(xs, x)-1, 0), len(xs)-2), min(max(np.searchsorted(ys, y)-1, 0), len(ys)-2); u, v = (x-xs[i])/(xs[i+1]-xs[i]), (y-ys[j])/(ys[j+1]-ys[j]); return float((Z[i, j]*(1-u)+Z[i+1, j]*u)*(1-v)+(Z[i, j+1]*(1-u)+Z[i+1, j+1]*u)*v)
Z = np.vectorize(TERR, otypes=[float])(X, Y)+nz*k_+nl-.035*(1-sm(.12, .40, rod))-.002
nx, ny = len(xs), len(ys); me = bpy.data.meshes.new('Suelo'); vv = np.stack([X, Y, Z], -1).reshape(-1, 3); ii = np.arange(nx*ny).reshape(nx, ny); fa = np.stack([ii[:-1, :-1], ii[1:, :-1], ii[1:, 1:], ii[:-1, 1:]], -1).reshape(-1, 4); me.from_pydata(vv.tolist(), [], fa.tolist()); me.materials.append(suelo_m); me.polygons.foreach_set('use_smooth', np.ones(len(fa), bool)); at = me.attributes.new('camino', 'FLOAT', 'POINT'); at.data.foreach_set('value', ((1-sm(2.2, 3.4, cam_))*.75).reshape(-1).astype('f4')); a2 = me.attributes.new('rueda', 'FLOAT', 'POINT'); a2.data.foreach_set('value', (1-sm(.16, .42, rod)).reshape(-1).astype('f4')); a3 = me.attributes.new('pared', 'FLOAT', 'POINT'); gx, gy = np.gradient(Z, xs, ys); a3.data.foreach_set('value', sm(.5, 1.4, np.hypot(gx, gy)).reshape(-1).astype('f4')); o = bpy.data.objects.new('Suelo', me); sc.collection.objects.link(o); o['cosa'] = 'suelo'
t = suelo_m.node_tree; L = t.links.new; pb = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); c0 = pb.inputs['Base Color'].links[0].from_socket
def mez(f, a, b): x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; L(f, x.inputs[0]); L(a, x.inputs[6]); (L(b, x.inputs[7]) if hasattr(b, 'links') else setattr(x.inputs[7], 'default_value', b)); return x.outputs[2]
def atr(n): x = t.nodes.new('ShaderNodeAttribute'); x.attribute_name = n; return x.outputs[2]
ge = t.nodes.new('ShaderNodeNewGeometry'); se = t.nodes.new('ShaderNodeSeparateXYZ'); L(ge.outputs['Position'], se.inputs[0]); no_ = t.nodes.new('ShaderNodeTexNoise'); no_.inputs['Scale'].default_value = .16; L(ge.outputs['Position'], no_.inputs['Vector']); ma = t.nodes.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = 1.6; L(no_.outputs[0], ma.inputs[0]); L(se.outputs[2], ma.inputs[2]); cb = t.nodes.new('ShaderNodeCombineXYZ'); L(ma.outputs[0], cb.inputs[2]); n1 = t.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 1.15; n1.inputs['Detail'].default_value = 4; L(cb.outputs[0], n1.inputs['Vector']); cr = t.nodes.new('ShaderNodeValToRGB'); E_ = cr.color_ramp.elements; E_[0].position, E_[0].color = .36, (*T['lin']('#7c4a3a'), 1); E_[1].position, E_[1].color = .64, (*T['lin']('#c18a63'), 1); L(n1.outputs[0], cr.inputs[0])
fi = t.nodes.new('ShaderNodeTexNoise'); fi.inputs['Scale'].default_value = 1.6; fi.inputs['Detail'].default_value = 9; fi.inputs['Roughness'].default_value = .72; L(ge.outputs['Position'], fi.inputs['Vector']); f2 = t.nodes.new('ShaderNodeMapRange'); f2.inputs[1].default_value = .42; f2.inputs[2].default_value = .66; f2.inputs[4].default_value = .55; L(fi.outputs[0], f2.inputs[0]); c0 = mez(f2.outputs[0], c0, (*T['lin']('#7f4c3a'), 1)); bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = .12; L(fi.outputs[0], bu.inputs['Height']); L(bu.outputs[0], pb.inputs['Normal']); c1 = mez(atr('camino'), c0, (*T['lin']('#c99973'), 1)); c1 = mez(atr('rueda'), c1, (*T['lin']('#8a5a44'), 1)); c1 = mez(atr('pared'), c1, cr.outputs[0]); L(c1, pb.inputs['Base Color'])
# ---- stones: at the sides of the ways, moved there by hand, and everywhere else as they fell
for i in range(7): arma(f'roca{i}', lambda: roca((0, 0, 0), 1., i))
for o in sc.objects:                                                        # the ship stands on the ground, on its own round place
    if o.get('cosa') == 'nave': o.location.z = ALT(o.location.x, o.location.y)-.05; arma('pista', lambda: torno([(24, -2), (24, .25), (0, .3)], gris, 64, None)); pon('pista', o.location.x, o.location.y, o.location.z-.2, 0, 'nave'); break
for o in sc.objects:                                                        # what stands alone follows the ground
    if o.get('cosa') in ('paneles', 'antena'): o.location.z = ALT(o.location.x, o.location.y)-.03
for k, ps in enumerate(CABLES):                                             # power goes along the ground, from one box to another
    ps = curva([(x, y, 0) for x, y in ps], 16); a, b = ps[0], ps[-1]; tb = tubo([V((p.x, p.y, ALT(p.x, p.y)+.07)) for p in ps], .09, negro, 10); tb.name = 'Cable'; tb['cosa'] = f'cable {k}'; VISTOS.add(tb); permite(f'cable {k}', 'suelo', .25, 'el cable apoya en la tierra')
    for p in (a, b): arma('cajae', lambda: (caja((0, 0, .45), (.9, .6, 1.1), gris, .04), caja((0, -.31, .6), (.5, .02, .4), amarillo, .005))); pon('cajae', p.x, p.y, ALT(p.x, p.y), 0, f'cable {k}'); huella(p.x, p.y, .8)
def libre_en(x, y, r): return all(hypot(x-a, y-b) > c+r+.4 for a, b, c in HUELLAS)
for ps in CAMINOS:
    ps = curva([(a, b, 0) for a, b in ps], 14); ac = 0
    for a, b in zip(ps, ps[1:]):
        ac += (b-a).length
        if ac < 1.5: continue
        ac = 0; e = (b-a).normalized()
        for s in (-1, 1):
            x, y = a.x-e.y*s*3.4, a.y+e.x*s*3.4; r = q.uniform(.14, .26); i, j = np.abs(xs-x).argmin(), np.abs(ys-y).argmin()
            if libre_en(x, y, r) and cam_[i, j] > 3.0: pon(f'roca{q.randrange(7)}', x, y, ALT(x, y)-r*.02, q.random()*360, 'suelo', (r, r, r))
for ps in CAMINOS:
    ps = curva([(a, b, 0) for a, b in ps], 14); ac = 0
    for a, b in zip(ps, ps[1:]):
        ac += (b-a).length
        if ac < 9: continue
        ac = 0; e = (b-a).normalized(); x, y = a.x-e.y*3.0, a.y+e.x*3.0; i, j = np.abs(xs-x).argmin(), np.abs(ys-y).argmin()
        if libre_en(x, y, .2) and cam_[i, j] > 2.7: pon('baliza', x, y, ALT(x, y)-.02, 25, 'baliza')
n = 0
while n < 900:
    x, y = q.uniform(LIM[0][0]-30, LIM[0][1]+30), q.uniform(LIM[1][0]-10, LIM[1][1]+45); r = q.choice((.12, .16, .2, .3, .45, .8)); i, j = np.abs(xs-x).argmin(), np.abs(ys-y).argmin(); n += 1
    if libre_en(x, y, r) and cam_[i, j] > 3.4+r and hypot(gx[i, j], gy[i, j]) < .5 and hypot(x-CAMARA[0], y-CAMARA[1]) > 14: pon(f'roca{q.randrange(7)}', x, y, ALT(x, y)-r*.22, q.random()*360, 'suelo', (r, r, r))
def niebla(col): m = bpy.data.materials.new('Lejos'); m.use_nodes = True; e = m.node_tree.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*T['lin'](col), 1); m.node_tree.links.new(e.outputs[0], m.node_tree.nodes['Material Output'].inputs[0]); return m
for k, (d, h, f, col) in enumerate(((1700, 62, .0042, '#c98d6f'), (2100, 125, .0026, '#d39f80'), (2500, 215, .0017, '#dbb091'))):
    n = 420; an = [radians(-40+260*i/n) for i in range(n+1)]; to = [h*(.55+.50*noise.fractal(V((a*d*f+k*31, 0, 0)), 1., 2., 6)+.18*sin(a*d*f*1.3+k*2)) for a in an]; o = malla('Fondo lomas', [V((cos(a)*d, sin(a)*d, -40)) for a in an]+[V((cos(a)*d, sin(a)*d, max(8, z))) for a, z in zip(an, to)], [(i, i+1, n+2+i, n+1+i) for i in range(n)], niebla(col), False); o['cosa'] = 'fondo'
# ---- haze: Mars has air, and dust in it
for m in bpy.data.materials:
    if not m.use_nodes or m.name.startswith('Lejos'): continue
    t = m.node_tree; ou = next((n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'), None)
    if not ou or not ou.inputs[0].links: continue
    s0 = ou.inputs[0].links[0].from_socket; cd = t.nodes.new('ShaderNodeCameraData'); a = t.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; a.inputs[1].default_value = -1/2300; t.links.new(cd.outputs['View Distance'], a.inputs[0]); b = t.nodes.new('ShaderNodeMath'); b.operation = 'EXPONENT'; t.links.new(a.outputs[0], b.inputs[0]); c = t.nodes.new('ShaderNodeMath'); c.operation = 'SUBTRACT'; c.inputs[0].default_value = 1; t.links.new(b.outputs[0], c.inputs[1]); lp = t.nodes.new('ShaderNodeLightPath'); g = t.nodes.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; t.links.new(c.outputs[0], g.inputs[0]); t.links.new(lp.outputs['Is Camera Ray'], g.inputs[1]); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*T['lin']('#d8a27e'), 1); x = t.nodes.new('ShaderNodeMixShader'); t.links.new(g.outputs[0], x.inputs[0]); t.links.new(s0, x.inputs[1]); t.links.new(e.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], ou.inputs[0])
# ---- the same light as the approved arrival, the same height of the eye
i0 = _t.index("w = bpy.data.worlds.new('W')"); i1 = _t.index("cc = [a for a in arg if a.startswith('cam=')]"); exec(_t[i0:i1].replace('(.46, .36, .66, 1)', '(.42, .33, .72, 1)').replace('S.energy = 4.7', 'S.energy = 5.2').replace('(.86, .42, -.44)', '(.86, .44, -.40)'))
cc = [a for a in arg if a.startswith('cam=')]; v = [float(x) for x in cc[0][4:].split(',')] if cc else CAMARA; cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = v[:3]; cam.rotation_euler = (V(v[3:6])-V(v[:3])).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = v[6]; cam.data.clip_end = 5000
# ---- contacts that are meant, each with its reason
MIAS = {o['cosa'] for o in sc.objects if o.get('cosa') and o['cosa'] not in ('suelo', 'fondo')}; TU = [c for c in MIAS if c.startswith('tunel')]
for c in MIAS:
    if f'{c}|suelo' not in PER and f'suelo|{c}' not in PER: permite(c, 'suelo', dict(garaje=.20, nave=.6).get(c, .09), 'apoya en la tierra' if c not in ('garaje', 'nave') else 'el piso y la rampa, o la pista, van emparejados en la tierra')
    if not c.startswith('tunel'): [permite(c, u, .05, 'la boca del tunel entra en su marco') for u in TU]
PERMISOS(MIAS); sc['permitido'] = json.dumps(PER); W_, S_, OUT = W2, S2, OUT2; i2 = _t.index("r = sc.render; r.engine = 'CYCLES'"); i3 = _t.index("if 'save' in arg"); exec(_t[i2:i3].replace('.86)', '.5)').replace('AgX - Medium High Contrast', 'AgX - High Contrast').replace('exposure = .22', 'exposure = .10'))
sc.render.use_persistent_data = False; bpy.context.view_layer.update(); from bpy_extras.object_utils import world_to_camera_view as wv
json.dump([(n, *[round(c, 4) for c in wv(sc, cam, V((x, y, z)))]) for n, x, y, z in MARCAS], open(OUT2.replace('.png', '.json'), 'w'))
if 'save' in arg: bpy.ops.wm.save_as_mainfile(filepath=OUT2.replace('.png', '.blend'))
if int(W2) > 9: bpy.ops.render.render(write_still=True)
print('DONE', IDEA, len(sc.objects))
