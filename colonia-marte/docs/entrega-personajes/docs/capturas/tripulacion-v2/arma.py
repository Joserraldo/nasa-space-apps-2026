"""The bones of Tess and the weights of her body. The weights are the ones Blender Studio painted for Rain, gathered from 106 bones into the joints of the girl of the game; four bones for each point at most.
blender -b <tess.blend> -P arma.py -- <folder>      reads esqueleto.json, rain-partes.blend, camina.json; writes tess-huesos.blend: 'Huesos', 'Cuerpo entero' (the whole body, only for collisions and weights) and 'Cuerpo'
Rain (c) Blender Foundation, CC BY 4.0"""
import bpy, sys, json, re, numpy as np; from math import *; from mathutils import Vector as V, Quaternion as Q, Matrix; from mathutils.kdtree import KDTree
S = sys.argv[sys.argv.index('--')+1]; sc = bpy.context.scene; E = json.load(open(S+'/esqueleto.json')); J, P, C = E['juntas'], E['padres'], E['colas']; ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(max(0, min(1, (x-a)/(b-a))))
with bpy.data.libraries.load(S+'/rain-partes.blend') as (a, b): b.objects = ['R body', 'R head']
ent = b.objects[0]; cab = b.objects[1]; ent.name = 'Cuerpo entero'; sc.collection.objects.link(ent)
A = bpy.data.armatures.new('Huesos'); R = bpy.data.objects.new('Huesos', A); sc.collection.objects.link(R); bpy.context.view_layer.objects.active = R; bpy.ops.object.mode_set(mode='EDIT')
for n in J: b = A.edit_bones.new(n); b.head = J[n]; b.tail = C[n]; b.length < .012 and setattr(b, 'length', .02)
for n, p in P.items():
    if p: A.edit_bones[n].parent = A.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
def reparte(nom, co):                                                           # which joints a bone of Rain stands for
    l = 'I' if nom.endswith('.L') else 'D'; z = co.z
    if not nom.startswith('DEF'): return {}
    if re.search(r'Pelvis|Spine', nom): a, b_ = ss(.895, 1.005, z), ss(1.02, 1.15, z); return {'cadera': 1-a, 'cintura': a*(1-b_), 'pecho': a*b_}
    if 'Neck' in nom: return {'cuello': 1}
    if 'Clavicle' in nom: return {'hombro'+l: 1}
    if re.search(r'COR-Upperarm_(Top|Front)', nom): return {'hombro'+l: .5, 'brazo'+l: .5}
    if re.search(r'COR-(Upperarm_Bot|Forearm)', nom) and 'Front_Bot' not in nom: return {'brazo'+l: .5, 'ante'+l: .5}
    if 'Forearm_Front_Bot' in nom: return {'ante'+l: .5, 'mano'+l: .5}
    if 'Upperarm' in nom: return {'brazo'+l: 1}
    if 'Forearm' in nom: return {'ante'+l: 1}
    m = re.match(r'DEF-(Index|Middle|Ring|Pinky)(\d)', nom)
    if m: i = ['Index', 'Middle', 'Ring', 'Pinky'].index(m[1]); k = int(m[2]); return {f'd{i}{k-2}{l}' if k > 1 else 'mano'+l: 1}
    m = re.match(r'DEF-Thumb(\d)', nom) or re.match(r'DEF-COR-Thumb_(\d)', nom)
    if m: return {f'p{int(m[1])-1}{l}': 1}
    if 'Hand' in nom: return {'mano'+l: 1}
    if re.search(r'COR-(Shin_Top|ShinCap|Thigh_Back)', nom): return {'muslo'+l: .5, 'pierna'+l: .5}
    if re.search(r'COR-Hip|Thigh', nom): return {'muslo'+l: 1}
    if re.search(r'COR-(Shin_Bot|Ankle)', nom): return {'pierna'+l: .5, 'pie'+l: .5}
    if 'Shin' in nom: return {'pierna'+l: 1}
    if 'Foot' in nom: return {'pie'+l: 1}
    if 'Toe' in nom: return {'punta'+l: 1}
    return {'cabeza': 1}
def pesos(o, cabeza=False):
    d = o.data; nom = {g.index: g.name for g in o.vertex_groups}; L = []
    for v in d.vertices:
        w = {}
        for g in v.groups:
            if g.weight > 1e-4:
                for k, x in reparte(nom[g.group], v.co).items(): w[k] = w.get(k, 0)+x*g.weight
        L.append(w)
    return L
def pone(o, L):
    o.vertex_groups.clear(); g = {n: o.vertex_groups.new(name=n) for n in J}; m = 0
    for i, w in enumerate(L):
        q = sorted(w.items(), key=lambda x: -x[1])[:4]; s = sum(x for _, x in q); m += s < 1e-6
        for n, x in q: x/s > .004 and g[n].add([i], x/s, 'REPLACE')
    print('WEIGHTS', o.name, len(L), 'points without a bone', m)
def ata(o): m = o.modifiers.new('Huesos', 'ARMATURE'); m.object = R; m.use_deform_preserve_volume = True; o.parent = R; o.modifiers.move(len(o.modifiers)-1, 0)
Le, Lc = pesos(ent), pesos(cab); pone(ent, Le); ata(ent)
K = KDTree(len(Le)+len(Lc)); TO = Le+Lc; [K.insert(v.co, i) for i, v in enumerate(list(ent.data.vertices)+list(cab.data.vertices))]; K.balance()
cu = bpy.data.objects['Cuerpo']; L = []; far = []
for v in cu.data.vertices:                                                      # her face was reshaped: the nearest four points of Rain give the weight
    q = K.find_n(v.co, 4); far.append(q[0][2]); w = {}
    if q[0][2] < 1e-5: L.append(TO[q[0][1]]); continue
    for _, i, r in q:
        for n, x in TO[i].items(): w[n] = w.get(n, 0)+x/(r+1e-4)
    L.append(w)
far = np.array(far); print('FAR from Rain, mm: median', round(float(np.median(far))*1000, 2), 'max', round(float(far.max())*1000, 1)); pone(cu, L); ata(cu)
bpy.data.objects.remove(cab); ent.hide_render = True; bpy.ops.wm.save_as_mainfile(filepath=S+'/tess-huesos.blend', compress=True); print('SAVED')
