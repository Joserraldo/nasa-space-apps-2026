"""Layer 3, in Blender: the same poses on any person with bones. How much of the cloth near the joint is drawn out more than 1.3 times, with Blender's common way and with the one that keeps volume.
blender -b --disable-autoexec <file.blend> -P en_blender.py -- <out.json> <nina|tess>      nothing is saved in the file"""
import bpy, sys, json, numpy as np; from mathutils import Matrix, Vector
out, quien = sys.argv[sys.argv.index('--')+1:]; nina = quien == 'nina'
ar = bpy.data.objects['Rig' if nina else 'Huesos']; PB = ar.pose.bones; N = (lambda h: dict(muslo='muslo.R', pierna='pierna.R', brazo='brazo.R', ante='antebrazo.R', mano='mano.R', pie='pie.R')[h]) if nina else (lambda h: h+'D')
obs = [bpy.data.objects[n] for n in (['Nina'] if nina else ['Pantalon', 'Sueter'])]
for b in PB:
    for c in b.constraints: c.mute = True
    b.matrix_basis = Matrix.Identity(4)
for a in (ar, *obs):
    a.animation_data and setattr(a.animation_data, 'action', None)
    if a.type == 'MESH' and a.data.shape_keys: a.data.shape_keys.animation_data and a.data.shape_keys.animation_data_clear(); [setattr(k, 'value', 0) for k in a.data.shape_keys.key_blocks]
bpy.context.view_layer.update(); W = ar.matrix_world; cab = lambda h: W @ PB[N(h)].bone.head_local
# her own axes, whatever way she is turned in the file: from the shoulder of one side to the other, and up
d_ = Vector(((1, 0, 0) if cab('brazo').x > 0 else (-1, 0, 0))); up = Vector((0, 0, 1)); del_ = up.cross(d_); HIJO = dict(muslo='pierna', pierna='pie', brazo='ante', ante='mano')
def malla():
    dg = bpy.context.evaluated_depsgraph_get(); r = []
    for o in obs:
        e = o.evaluated_get(dg); m = e.to_mesh(); v = np.empty(len(m.vertices)*3); m.vertices.foreach_get('co', v); M = np.array(o.matrix_world); r.append(v.reshape(-1, 3)@M[:3, :3].T+M[:3, 3]); e.to_mesh_clear()
    return r
T = []
for o in obs:
    o.data.calc_loop_triangles(); t = np.empty(len(o.data.loop_triangles)*3, int); o.data.loop_triangles.foreach_get('vertices', t); t = t.reshape(-1, 3); k = np.empty(len(t), int); o.data.loop_triangles.foreach_get('material_index', k); T.append(t[np.isin(k, [i for i, m in enumerate(o.data.materials) if m.name.split('.')[0] in ('Cargo', 'Campera')])] if nina else t)
X0 = malla(); A = {h: np.array(cab(h)) for h in ('muslo', 'pierna', 'brazo', 'ante')}; talla = np.linalg.norm(A['muslo']-A['pierna'])
def mide(X, h):
    a = b = 0; todos = []
    for x0, x, t in zip(X0, X, T):
        t = t[np.linalg.norm(x0[t].mean(1)-A[h], axis=1) < .55*talla]
        if not len(t): continue
        e1, e2 = x0[t[:, 1]]-x0[t[:, 0]], x0[t[:, 2]]-x0[t[:, 0]]; f1, f2 = x[t[:, 1]]-x[t[:, 0]], x[t[:, 2]]-x[t[:, 0]]; d = lambda p, q: (p*q).sum(1); E, F, H = d(e1, e1), d(e1, e2), d(e2, e2); D = np.maximum(E*H-F*F, 1e-18); p, q, r = d(f1, f1), d(f1, f2), d(f2, f2); tr = (H*p-2*F*q+E*r)/D; de = (p*r-q*q)/D; l = np.sqrt(np.maximum(0, tr/2+np.sqrt(np.maximum(0, tr*tr/4-de)))); s = np.sqrt(D)/2; a += s[l > 1.3].sum(); b += s.sum(); todos.append(np.c_[l, s])
    q = np.concatenate(todos); q = q[q[:, 0].argsort()]; c = q[:, 1].cumsum()/q[:, 1].sum(); return dict(malo=round(100*a/b, 1), p95=round(float(q[np.searchsorted(c, .95), 0]), 2), p99=round(float(q[np.searchsorted(c, .99), 0]), 2))
CASOS = [('muslo gira 45', 'muslo', 'eje', 45), ('muslo adelante 45', 'muslo', 'x', 45), ('muslo adelante 80', 'muslo', 'x', 80), ('muslo atras 20', 'muslo', 'x', -20), ('rodilla 60', 'pierna', 'x', -60), ('rodilla 100', 'pierna', 'x', -100), ('brazo gira 90', 'brazo', 'eje', 90), ('brazo adelante 90', 'brazo', 'x', 90), ('brazo al costado 75', 'brazo', 'y', 75), ('codo 90', 'ante', 'x', 90)]
FORMA = {'muslo adelante 45': ('caderaD', .56), 'muslo adelante 80': ('caderaD', 1), 'muslo atras 20': ('atrasD', 1), 'rodilla 60': ('rodillaD', .6), 'rodilla 100': ('rodillaD', 1), 'brazo adelante 90': ('frenteD', 1), 'brazo al costado 75': ('ladoD', 1), 'codo 90': ('codoD', 1)}
R = {}
for n, h, ej, g in CASOS:
    eje = {'x': d_, 'y': -del_, 'eje': (cab(HIJO[h])-cab(h)).normalized()}[ej]; p = PB[N(h)]; c = cab(h); M = Matrix.Translation(c) @ Matrix.Rotation(np.radians(g), 4, eje) @ Matrix.Translation(-c); p.matrix = W.inverted() @ M @ W @ p.bone.matrix_local; bpy.context.view_layer.update(); dz = (W @ PB[N(HIJO[h])].head)-cab(HIJO[h])
    f = R[n] = {'hijo se mueve (adelante, arriba)': [round(dz.dot(del_), 3), round(dz.z, 3)]}
    for m, v in (('comun', False), ('guarda volumen', True)):
        for o in obs: next(q for q in o.modifiers if q.type == 'ARMATURE').use_deform_preserve_volume = v
        bpy.context.view_layer.update(); f[m] = mide(malla(), h)
        if not nina and n in FORMA:
            K = [o.data.shape_keys.key_blocks.get(FORMA[n][0]) for o in obs]; [setattr(k, 'value', FORMA[n][1]) for k in K if k]; bpy.context.view_layer.update(); f[m+' + formas'] = mide(malla(), h); [setattr(k, 'value', 0) for k in K if k]
    p.matrix_basis = Matrix.Identity(4); bpy.context.view_layer.update()
json.dump(R, open(out, 'w')); [print('>>', quien, n, r) for n, r in R.items()]
