"""The check every scene passes before Maria Paula sees it: what overlaps, what floats, which cable reaches nothing.
Each object says which thing it belongs to: o['cosa'] = 'mesa'. Without that, the check fails: it cannot tell a drawer in its rack from a stool inside a leg.
A contact that is meant (a boot on the floor, a cushion that sinks) is declared, with its reason, in scene['permitido'] = json {"cojin|asiento": [.02, "el cojin se hunde"]}: metres, and why.
blender -b scene.blend -P revisar_escena.py -- [report.json]     exit code 1 if anything is wrong"""
import bpy, sys, json, numpy as np
from collections import defaultdict
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
SAL = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []; sc = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get(); PER = json.loads(sc.get('permitido', '{}')); CHOCA, FLOTA, SUELTO = .004, .006, .010
CABLE = ('Ducto', 'Tubo', 'Manguera', 'Cable'); obs = []; sin = 0
for o in sc.objects:
    if o.hide_render or o.type not in ('MESH', 'CURVE') or o.name.startswith(('Dia', 'Cielo', 'Fondo')): continue
    e = o.evaluated_get(dg); m = e.to_mesh()
    if not m or not m.polygons: continue
    M = o.matrix_world; co = np.empty(len(m.vertices)*3, 'f4'); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3)@np.array(M.to_3x3()).T+np.array(M.translation); m.calc_loop_triangles(); tr = np.empty(len(m.loop_triangles)*3, 'i4'); m.loop_triangles.foreach_get('vertices', tr); tr = tr.reshape(-1, 3)
    bocas = [V(co[list(p.vertices)].mean(0)) for p in m.polygons if len(p.vertices) > 5] if o.name.startswith(CABLE) else []
    if o.name.startswith(CABLE):                                             # an open end is an end too
        cu = defaultdict(int); [cu.__setitem__(k, cu[k]+1) for p in m.polygons for k in p.edge_keys]; bo = [k for k, n in cu.items() if n == 1]; ve = defaultdict(list); [(ve[a].append(b), ve[b].append(a)) for a, b in bo]; vis = set()
        for a in list(ve):
            if a in vis: continue
            pila, g = [a], []
            while pila:
                x = pila.pop()
                if x not in vis: vis.add(x); g.append(x); pila += ve[x]
            if len(g) > 4: bocas.append(V(co[g].mean(0)))
    c = o.get('cosa'); sin += c is None; obs.append(dict(n=o.name, cosa=c or 'SIN NOMBRE', co=co, tr=tr, lo=co.min(0), hi=co.max(0), bo=bocas)); e.to_mesh_clear()
def arbol(o):                                                               # made only when somebody comes near
    if 'bvh' not in o: o['bvh'] = BVHTree.FromPolygons(o['co'].tolist(), o['tr'].tolist())
    return o['bvh']
cerca = lambda a, b, d: bool((a['lo']-d <= b['hi']).all() and (b['lo']-d <= a['hi']).all()); choques, flota, sueltos = defaultdict(lambda: [0., None, '', '']), [], []
def hondo(a, b, ts):                                                         # how far the points of `a` go into `b`, past its skin
    d, w = 0., None; ids = np.unique(a['tr'][np.fromiter(ts, 'i4')])
    if len(ids) > 1500: ids = ids[:: len(ids)//1500]                       # enough points to find the deepest within a millimetre or two
    for i in ids:
        p = V(a['co'][i]); q, n, _, r = arbol(b).find_nearest(p)
        if q and (p-q).dot(n) < 0 and r > d and r < .5: d, w = r, p
    return d, w
for i, a in enumerate(obs):
    for b in obs[i+1:]:
        if a['cosa'] == b['cosa'] or not cerca(a, b, 0): continue
        pa = arbol(a).overlap(arbol(b))
        if not pa: continue
        k = '|'.join(sorted((a['cosa'], b['cosa']))); (d1, w1), (d2, w2) = hondo(a, b, {x for x, _ in pa}), hondo(b, a, {y for _, y in pa}); d, w = min(((d1, w1), (d2, w2)), key=lambda x: x[0]) if min(d1, d2) > 0 else max(((d1, w1), (d2, w2)), key=lambda x: x[0])
        if w and d > choques[k][0]: choques[k] = [d, [round(x, 2) for x in w], a['n'], b['n']]
for a in obs:
    ot = [b for b in obs if b is not a and cerca(a, b, .05)]
    if not any(arbol(a).overlap(arbol(b)) for b in sorted(ot, key=lambda b: len(b['tr']))):
        pts = a['co'][:: max(1, len(a['co'])//400)]; d = min((r for b in ot for p in pts for r in [arbol(b).find_nearest(V(p), .06)[3]] if r is not None), default=9)
        if d > FLOTA: flota.append((a['cosa'], a['n'], None if d == 9 else round(d*100, 1), [round(float(x), 2) for x in (a['lo']+a['hi'])/2]))
    for p in a['bo']:
        d = min((r for b in obs if b is not a and (b['lo']-.03 <= p).all() and (b['hi']+.03 >= p).all() for r in [arbol(b).find_nearest(p, .5)[3]] if r is not None), default=9); den = any((b['lo'] <= p).all() and (b['hi'] >= p).all() and (lambda q: q[0] and (p-q[0]).dot(q[1]) < 0)(arbol(b).find_nearest(p)) for b in obs if b is not a)
        if d > SUELTO and not den: sueltos.append((a['cosa'], a['n'], None if d == 9 else round(d*100, 1), [round(x, 2) for x in p]))
malos = sorted(((k, *v) for k, v in choques.items() if v[0] > PER.get(k, [CHOCA])[0]), key=lambda x: -x[1]); caras = sum(len(o['tr']) for o in obs)
print(f'REVISION: {len(obs)} objetos, {len({o["cosa"] for o in obs})} cosas, {caras} triangulos'); print(f'  SIN NOMBRE DE COSA: {sin}'); print(f'  SE ENCIMAN: {len(malos)}'); [print(f'    {k}: {d*100:.1f} cm en {w} ({x} / {y})') for k, d, w, x, y in malos[:40]]
print(f'  FLOTAN: {len(flota)}'); [print('   ', *f) for f in flota[:30]]; print(f'  CABLES Y TUBOS QUE NO LLEGAN: {len(sueltos)}'); [print('   ', *f) for f in sueltos[:30]]; print('  PERMITIDOS:', '; '.join(f'{k} ({v[0]*100:.0f} cm: {v[1]})' for k, v in PER.items()) or 'ninguno')
mal = bool(sin or malos or flota or sueltos); print('  RESULTADO:', 'NO SE MUESTRA' if mal else 'PASA')
if SAL: json.dump(dict(sin=sin, choques=malos, flotan=flota, sueltos=sueltos, triangulos=caras, pasa=not mal), open(SAL[0], 'w', encoding='utf8'), ensure_ascii=False, indent=1, default=float)
sys.exit(1 if mal else 0)
