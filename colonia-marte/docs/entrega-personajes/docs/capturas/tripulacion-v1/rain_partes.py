"""The pieces of Rain, posed by her own rig (arms down, elbows soft, hands at rest), with their topology and pictures, into <out>/rain-partes.blend without the rig.
"Rain Rig (c) Blender Foundation | cloud.blender.org", CC BY 4.0 (it is said in the ReadMe inside the file).   blender -b --disable-autoexec rain_v34.blend -P rain_partes.py -- <out folder>"""
import bpy, sys, json; from math import radians, degrees; from mathutils import Matrix, Vector as V
S = sys.argv[-1]; sc = bpy.context.scene; r = bpy.data.objects['RIG-rain']; sc.frame_set(1)
if r.animation_data: r.animation_data.action = None
pr = r.pose.bones['Properties_IKFK']
for k in ('ik_arm_left', 'ik_arm_right', 'ik_fingers_left', 'ik_fingers_right'): pr[k] = 0.
r.update_tag(); bpy.context.view_layer.update()
def gira(h, eje, g): b = r.pose.bones[h]; M = r.matrix_world @ b.matrix; l = M.to_translation(); b.matrix = r.matrix_world.inverted() @ Matrix.Translation(l) @ Matrix.Rotation(radians(g), 4, V(eje)) @ Matrix.Translation(-l) @ M; bpy.context.view_layer.update()
def apunta(h, hijo, d):                                                     # turns a bone until its child lies that way
    b, c = r.pose.bones[h], r.pose.bones[hijo]; M = r.matrix_world @ b.matrix; l = M.to_translation(); q = ((r.matrix_world @ c.head)-(r.matrix_world @ b.head)).rotation_difference(V(d)); b.matrix = r.matrix_world.inverted() @ Matrix.Translation(l) @ q.to_matrix().to_4x4() @ Matrix.Translation(-l) @ M; bpy.context.view_layer.update()
sc.frame_set(2); sc.frame_set(1)
for _ in range(3):
    for l, s, ab in (('L', 1, .40), ('R', -1, .44)): apunta('FK-Upperarm.'+l, 'FK-Forearm.'+l, (s*ab, .02, -.90)); apunta('FK-Forearm.'+l, 'FK-Hand.'+l, (s*.30, -.24, -.92))
def lleva(h, d):                                                            # turns a bone until it lies that way
    b = r.pose.bones[h]; M = r.matrix_world @ b.matrix; l = M.to_translation(); q = ((r.matrix_world @ b.tail)-(r.matrix_world @ b.head)).rotation_difference(V(d)); b.matrix = r.matrix_world.inverted() @ Matrix.Translation(l) @ q.to_matrix().to_4x4() @ Matrix.Translation(-l) @ M; bpy.context.view_layer.update()
CIERRA = {'Index': (9, 14, 10), 'Middle': (13, 18, 13), 'Ring': (17, 22, 15), 'Pinky': (20, 25, 17)}                          # at rest each finger is a little more closed than the one before
for l, s in (('L', 1), ('R', -1)):
    fa = r.pose.bones['FK-Forearm.'+l]; d = ((r.matrix_world @ r.pose.bones['FK-Hand.'+l].head)-(r.matrix_world @ fa.head)).normalized(); lleva('FK-Hand.'+l, (d+V((-s*.10, .02, 0))).normalized())             # the hand goes on where the forearm goes, and falls a little inwards
    for k, gs in CIERRA.items():
        for i, g_ in enumerate(gs): b = r.pose.bones[f'FK-{k}{i+1}.{l}']; b.rotation_mode = 'XYZ'; b.rotation_euler.x += radians(g_*(1 if s > 0 else 1.15))
    bpy.context.view_layer.update(); t = r.pose.bones['FK-Thumb1.'+l]; m = r.pose.bones['FK-Middle1.'+l]; dt = ((r.matrix_world @ t.tail)-(r.matrix_world @ t.head)).normalized(); dm = ((r.matrix_world @ m.head)-(r.matrix_world @ r.pose.bones['FK-Hand.'+l].head)).normalized(); lleva('FK-Thumb1.'+l, (dt*.52+dm*.48).normalized())
    h = r.pose.bones['FK-Hand.'+l]; print('WRIST', l, 'bend now', round(degrees(d.angle((r.matrix_world @ h.tail)-(r.matrix_world @ h.head))), 1))
bpy.context.view_layer.update()
hue = {n+l: [round(x, 4) for x in r.matrix_world @ r.pose.bones[b+'.'+l].head] for l in 'LR' for n, b in (('hombro', 'FK-Upperarm'), ('codo', 'FK-Forearm'), ('muneca', 'FK-Hand'))}; print('ARM', hue); json.dump(hue, open(S+'/rain-huesos.json', 'w'))
for o in sc.objects:
    if o.type == 'MESH':
        for m in o.modifiers:
            if m.type in ('SUBSURF', 'MASK', 'SOLIDIFY'): m.show_viewport = m.show_render = False
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); out = set()
for n in [o.name for o in sc.objects if o.type == 'MESH' and o.name.startswith('GEO-rain') and o.visible_get()]:
    o = bpy.data.objects[n]; d = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); d.transform(o.matrix_world); q = bpy.data.objects.new('R '+n.replace('GEO-rain-', ''), d); out.add(q); c = [v.co for v in d.vertices]; print('PART', q.name, len(d.polygons), [round(min(p[k] for p in c), 2) for k in range(3)], [round(max(p[k] for p in c), 2) for k in range(3)], [m.name for m in d.materials])
bpy.data.libraries.write(S+'/rain-partes.blend', out, fake_user=True); print('WROTE', len(out))
