"""The same bends made by the rig of Blender Studio, to compare. Rain is posed as Tess is at rest and then her own controls lift the arms, seat her, and bend an elbow.
blender -b --disable-autoexec rain_v34.blend -P rain_dobla.py -- <folder> [clavicle share]      writes rd-<pose>.png and rain-juntas.json (where her joints end). Rain (c) Blender Foundation, CC BY 4.0"""
import sys, json; from pathlib import Path; AQ = Path(__file__).resolve().parent; sys.path.insert(0, str(AQ)); A_ = sys.argv[sys.argv.index('--')+1:]; sys.argv = ['x', A_[0]]
s = (AQ.parent/'tripulacion-v1'/'rain_partes.py').read_text(encoding='utf8'); s = s[:s.index('hue = {')]; exec(compile(s, 'pose', 'exec')); import numpy as np
print('NAMES', [b.name for b in r.pose.bones if b.name.startswith('FK-') and any(k in b.name for k in ('Clav', 'Thigh', 'Shin', 'Hip', 'Spine', 'Chest', 'Pelvis'))], [b.name for b in r.pose.bones if 'lavicle' in b.name or 'houlder' in b.name][:12])
for k in [k for k in pr.keys() if k.startswith('ik_')]:
    if isinstance(pr[k], (int, float)): pr[k] = type(pr[k])(0)
r.update_tag(); bpy.context.view_layer.update(); base = {b.name: b.matrix_basis.copy() for b in r.pose.bones}; W = r.matrix_world; geo = [o for o in sc.objects if o.type == 'MESH' and o.name.startswith('GEO-rain') and o.visible_get() and not any(k in o.name for k in ('cornea', 'scarf'))]
for o in geo:
    for m in o.modifiers:
        if m.type in ('SUBSURF', 'MASK', 'SOLIDIFY'): m.show_viewport = m.show_render = False
def vuelve(): [setattr(b, 'matrix_basis', base[b.name]) for b in r.pose.bones]; bpy.context.view_layer.update()
def saca():
    dg = bpy.context.evaluated_depsgraph_get(); out = []
    for o in geo: d = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); d.transform(o.matrix_world); d.shade_smooth(); out.append(d)
    return out, {n: list(W @ r.pose.bones[n].head) for n in ('DEF-Clavicle.L', 'DEF-Upperarm1.L', 'DEF-Forearm1.L', 'DEF-Hand.L', 'DEF-Thigh1.L', 'DEF-Shin1.L', 'DEF-Foot.L')}
CL = next((n for n in ('FK-Clavicle', 'Clavicle', 'MSTR-Clavicle') if n+'.L' in r.pose.bones), None); print('CLAVICLE control', CL); P = {}
def brazos(tipo, cl=0):
    for l, sg in (('L', 1), ('R', -1)):
        if CL and cl: gira(f'{CL}.{l}', (0, 1, 0), -cl*sg)
        if tipo == 'lado': gira('FK-Upperarm.'+l, (0, 1, 0), -(66-cl)*sg if cl else -66*sg)
        else: gira('FK-Upperarm.'+l, (1, 0, 0), -80)
vuelve(); brazos('lado'); P['lado'] = saca(); vuelve(); brazos('frente'); P['frente'] = saca(); vuelve()
E = json.load(open(S+'/esqueleto.json'))['juntas']; from math import cos, sin
gx = lambda d, g: V((d.x, d.y*cos(radians(g))-d.z*sin(radians(g)), d.y*sin(radians(g))+d.z*cos(radians(g))))
for _ in range(3):
    for l, q in (('L', 'I'), ('R', 'D')): u, w = V(E['pierna'+q])-V(E['muslo'+q]), V(E['pie'+q])-V(E['pierna'+q]); apunta('FK-Thigh.'+l, 'FK-Shin.'+l, gx(u, -82)); apunta('FK-Shin.'+l, 'FK-Foot.'+l, gx(w, 6))
P['sentada'] = saca(); vuelve(); np.savez(S+'/rain-cuerpo-poses.npz', **{k: np.array([v.co for v in next(d for o, d in zip(geo, v_[0]) if o.name == 'GEO-rain-body').vertices]) for k, v_ in P.items()}); json.dump({k: v[1] for k, v in P.items()}, open(S+'/rain-juntas.json', 'w'))
for o in list(sc.objects): o.hide_render = True
from foto import *; sc2 = bpy.data.scenes.new('foto'); bpy.context.window.scene = sc2; sc, ca = escena('color', 20); sc.render.resolution_x = sc.render.resolution_y = 600
for k, (ms, _) in P.items():
    os_ = []
    for d in ms: o = bpy.data.objects.new('q', d); sc.collection.objects.link(o); m = o.modifiers.new('S', 'SUBSURF'); m.render_levels = 1; os_.append(o)
    vis, z = {'lado': (0, 1.15), 'frente': (50, 1.15), 'sentada': (55, .66)}[k]; mira(ca, vis, z, .80); d = V((sin(radians(vis-36)), -cos(radians(vis-36)), 1.)); bpy.data.objects['sol'].rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{S}/rd-{k}.png'; bpy.ops.render.render(write_still=True); [bpy.data.objects.remove(o) for o in os_]
print('DONE')
