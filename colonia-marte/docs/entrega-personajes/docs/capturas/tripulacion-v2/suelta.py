"""Sews one garment and lets it fall on Tess, then makes her walk in it. In the order of the manual of Blender (Physics, Cloth, Examples, Cloth on Armature): bones first, the garment bound to them, the cloth after the armature, the body collides.
blender -b tess-huesos.blend -P suelta.py -- <folder> <garment> <frames at rest> <frames of walk> [colliding garment.npy ...]
reads patron-<garment>.npz; writes caida-<garment>.npy, one row of points for each frame at 30 a second"""
import bpy, sys, os, time, numpy as np; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from mueve import *
S, PR, N0, N1 = (lambda a: (a[0], a[1], int(a[2]), int(a[3])))(sys.argv[sys.argv.index('--')+1:]); sc = bpy.context.scene; FPS = 30; sc.render.fps = FPS; sc.render.fps_base = 1; sc.gravity = (0, 0, -3.71)
# the presets that come with Blender for each cloth (scripts/presets/cloth): kilos, tension, shear, bending, damping. Knit: [D], cotton that gives more and bends less easily, because it is thick
TELA = {'pantalon': dict(m=1.0, t=40, s=40, b=10, d=25), 'franela': dict(m=.30, t=15, s=15, b=.5, d=5), 'sueter': dict(m=.50, t=15, s=8, b=9., d=12)}[PR.split('-')[0]]
D = dict(np.load(f'{S}/patron-{PR}.npz', allow_pickle=True)); R = bpy.data.objects['Huesos']; C = Cuerpo(R, S); cue = bpy.data.objects['Cuerpo entero']
for o in sc.objects:
    if o.type == 'MESH' and o is not cue: o.hide_viewport = True
me = bpy.data.meshes.new(PR); me.from_pydata(D['V0'].tolist(), D['C'].tolist(), D['F'].tolist()); o = bpy.data.objects.new(PR, me); sc.collection.objects.link(o); o.shape_key_add(name='Basis'); k = o.shape_key_add(name='plano'); k.data.foreach_set('co', D['VF'].astype('f4').ravel()); k.value = 0
abre = float(D['abre']) if 'abre' in D else 0.                                 # how far the arms are lifted while it is sewn
lado = np.sign(D['V0'][:, 0]) if PR == 'pantalon' else None
if PR == 'franela': M, nom = np.ones((len(D['V0']), 1)), ['cadera']
elif 'pesos' in D: M, nom = D['pesos'], list(D['nombres'])
else: M, nom = copia_pesos(o, cue, lado)
if 'pierna' in D:                                                              # the hem goes with the shaft of the boot, that is, with the shin
    for l, sg in (('I', 1), ('D', -1)): q = D['pierna'] == sg; M[q] = 0; M[q, nom.index('pierna'+l)] = 1
if 'puja' in D:                                                                # it is sewn with the arms open: brought back to the pose of the bones, so that they open it again. The cuffs hold on to a joint of their own, that slides up the forearm
    bpy.context.view_layer.objects.active = R; bpy.ops.object.mode_set(mode='EDIT'); eb = R.data.edit_bones
    for l in 'ID': b = eb.new('puno'+l); b.head = eb['ante'+l].head; b.tail = eb['ante'+l].tail; b.roll = eb['ante'+l].roll; b.parent = eb['ante'+l]
    bpy.ops.object.mode_set(mode='OBJECT'); nom = ['pecho', 'brazoI', 'brazoD', 'punoI', 'punoD']; M = np.zeros((len(me.vertices), 5)); br = D['brazo']; M[br == 0, 0] = 1; X0 = D['V0'].copy()
    for l, sg, k0 in (('I', 1, 1), ('D', -1, 2)):
        q = br == sg; M[q, k0] = 1; q2 = q & (D['pin'] > 0); M[q2] = 0; M[q2, k0+2] = 1; h = np.array(C.J['brazo'+l]); an = np.radians(abre)*sg; d = X0[q]-h; X0[q] = h+np.stack([np.cos(an)*d[:, 0]+np.sin(an)*d[:, 2], d[:, 1], -np.sin(an)*d[:, 0]+np.cos(an)*d[:, 2]], -1)
        b = R.pose.bones['puno'+l]
        for f in range(1, N0+1): b.location = (0, -float(D['puja'])*ss(N0*.30, N0*.72, f), 0); b.keyframe_insert('location', frame=f)
    o.data.shape_keys.key_blocks[0].data.foreach_set('co', X0.astype('f4').ravel()); me.vertices.foreach_set('co', X0.astype('f4').ravel())
escribe_pesos(o, M, nom); g = o.vertex_groups.new(name='fija'); [g.add([int(i)], float(D['pin'][i]), 'REPLACE') for i in np.nonzero(D['pin'])[0]]; enc = D['encoge']
if enc.max() > 0: g2 = o.vertex_groups.new(name='encoge'); [g2.add([int(i)], float(enc[i]/enc.max()), 'REPLACE') for i in np.nonzero(enc)[0]]
m = o.modifiers.new('H', 'ARMATURE'); m.object = R; m.use_deform_preserve_volume = True
# what it falls on
bo = []
for x in [x for x in bpy.data.objects if x.name.split('.')[0] in ('Bota', 'Collar de bota')]: y = x.copy(); y.data = x.data.copy(); y.modifiers.clear(); y.hide_viewport = False; sc.collection.objects.link(y); l = 'I' if sum(v.co.x for v in y.data.vertices) > 0 else 'D'; y.vertex_groups.clear(); g3 = y.vertex_groups.new(name='pie'+l); g4 = y.vertex_groups.new(name='pierna'+l); [(lambda a, i: (g4.add([i], a, 'REPLACE'), g3.add([i], 1-a, 'REPLACE')))(ss(.075, .135, v.co.z), v.index) for v in y.data.vertices]; z = y.modifiers.new('H', 'ARMATURE'); z.object = R; bo.append(y)
cue.hide_viewport = False
for x in [cue]+bo: x.modifiers.new('C', 'COLLISION'); x.collision.thickness_outer = .0025; x.collision.thickness_inner = .02; x.collision.cloth_friction = 5; x.collision.damping = .2
if PR == 'sueter': ci = bpy.data.objects['Cinturilla']; ci.hide_viewport = False; ci.modifiers.clear(); g5 = ci.vertex_groups.new(name='cadera'); g5.add(list(range(len(ci.data.vertices))), 1, 'REPLACE'); z = ci.modifiers.new('H', 'ARMATURE'); z.object = R; bo = [ci]
if PR == 'franela':                                                             # it hangs over the trousers, as they fell
    A = np.load(S+'/pantalon-alto.npz'); q = bpy.data.meshes.new('pan'); q.from_pydata(A['X'].tolist(), [], [tuple(A['id'][list(f)]) for f in A['F']]); z = bpy.data.objects.new('pan', q); sc.collection.objects.link(z); M2, n2 = copia_pesos(z, cue, np.sign(A['X'][:, 0]+1e-9)); escribe_pesos(z, M2, n2); y = z.modifiers.new('H', 'ARMATURE'); y.object = R; bo = [z]
# her movement: at rest (arms coming down, if they were up), then the walk of the game
NC = N0
for f in range(1, N0+1): C.pon(C.brazos(abre*(1-ss(N0*.30, N0*.72, f))), C.J['cadera'], f)
POSES = os.environ.get('POSES', '').split(',') if os.environ.get('POSES') else []                # instead of walking: each pose, 34 frames going, 22 held, 24 coming back
if POSES:
    N1 = 0; f = N0
    for t in POSES:
        for kk in [ss(0, 34, i) for i in range(1, 35)]+[1.]*22+[1-ss(0, 24, i) for i in range(1, 25)]: f += 1; C.pon(alza(C, t, kk), C.J['cadera'], f)
    N0 = f
for f in range(1, N1+1): q, c = C.paso(40+2*f); c = V((c.x, c.y-C.F[40+2*f]['pos'][1], c.z)) if PR == 'franela' else c; q0 = C.brazos(0); k_ = ss(0, 12, f); C.pon(mezcla(q0, q, k_), V(C.J['cadera']).lerp(c, k_), N0+f)
c = o.modifiers.new('T', 'CLOTH'); st = c.settings; co = c.collision_settings; st.quality = int(os.environ.get("PASOS", 7)); st.time_scale = 1/(FPS*.0319); st.mass = TELA['m']*float(D.get('celda', .008))**0; st.tension_stiffness = st.compression_stiffness = TELA['t']; st.shear_stiffness = TELA['s']; st.bending_model = 'ANGULAR'; st.bending_stiffness = TELA['b']; st.tension_damping = st.compression_damping = st.shear_damping = TELA['d']; st.air_damping = 1; st.vertex_group_mass = 'fija'; st.use_sewing_springs = True; st.sewing_force_max = 0; st.rest_shape_key = k
if enc.max() > 0: st.vertex_group_shrink = 'encoge'; st.shrink_min = 0; st.shrink_max = float(enc.max())
co.collision_quality = int(os.environ.get("CHOQUE", 3)); co.distance_min = .0022; co.use_self_collision = True; co.self_distance_min = .0030; co.self_friction = 5; c.point_cache.frame_start = 1; c.point_cache.frame_end = N0+N1; sc.frame_end = N0+N1
P = np.empty((N0+N1, len(D['V0']), 3), 'f4'); t0 = time.time()
for f in range(1, N0+N1+1):
    sc.frame_set(f); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m_ = e.to_mesh(); m_.vertices.foreach_get('co', P[f-1].reshape(-1)); e.to_mesh_clear()
    if f % 5 == 0 or f < 3: v = np.linalg.norm(P[f-1]-P[max(0, f-2)], axis=1)*FPS; a, b = D['C'].T; print('FRAME', f, 'speed mm/s', round(float(np.median(v))*1000), 'max', round(float(v.max())*1000), '| open seam mm', round(float(np.linalg.norm(P[f-1][a]-P[f-1][b], axis=1).max())*1000, 1), '|', round(time.time()-t0), 's', flush=True)
np.save(f'{S}/{"poses" if POSES else "caida"}-{PR}.npy', P); print('SAVED', P.shape)
