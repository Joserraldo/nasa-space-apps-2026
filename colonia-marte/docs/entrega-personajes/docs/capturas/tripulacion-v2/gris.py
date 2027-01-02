"""A garment in grey clay, by its four sides, on the body: the folds are approved before colour.
blender -b tess-huesos.blend -P gris.py -- <folder> <picture name> <frame or -1> <garment> [garment ...]   env ZOOM=x,z,width  VISTAS=0,90,180,270  CUERPO=0|1"""
import bpy, sys, os, numpy as np; from math import *; from mathutils import Vector as V; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from mueve import *
S, NOM, FR, *PRS = sys.argv[sys.argv.index('--')+1:]; FR = int(FR); sc = bpy.context.scene; R = bpy.data.objects['Huesos']; C = Cuerpo(R, S)
ver = ('Cuerpo', 'Bota', 'Suela', 'Collar de bota', 'Melena', 'R eyes', 'R hair_strand', 'R hair_ponytail', 'Ceja', 'Correa', 'Vincha') if os.environ.get('CUERPO', '1') == '1' else ()
N0 = int(os.environ.get('N0', 0))
if N0 and FR >= N0: q, c = C.paso(40+2*(FR-N0+1)); C.pon(q, c)
bpy.context.view_layer.update()
for o in list(sc.objects):
    if o.type in ('LIGHT', 'CAMERA') or o.type == 'MESH' and (o.name.split('.')[0] not in ver): o.hide_render = True
def mat(n, c, r=.75): m = bpy.data.materials.new(n); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*c, 1); p.inputs['Roughness'].default_value = r; return m
gr, pi_ = mat('gris', (.42, .44, .47)), mat('cuerpo', (.20, .17, .16)); gr2 = mat('gris2', (.50, .46, .40))
for o in sc.objects:
    if o.type == 'MESH' and not o.hide_render:
        o.data.materials.clear(); o.data.materials.append(pi_)
        for m in o.modifiers:
            if m.type == 'SUBSURF': m.render_levels = 1
cen = V((0, 0, 0))
for k, pr in enumerate(PRS):
    D = np.load(f'{S}/patron-{pr}.npz', allow_pickle=True); P = np.load(f'{S}/caida-{pr}.npy')[FR]; n = len(P); CO = D['C']; id_ = np.arange(n)
    for _ in range(4): a, b = id_[CO[:, 0]], id_[CO[:, 1]]; m = np.minimum(a, b); np.minimum.at(id_, CO[:, 0], m); np.minimum.at(id_, CO[:, 1], m); id_ = id_[id_]
    s = np.zeros((n, 3)); w = np.zeros(n); np.add.at(s, id_, P); np.add.at(w, id_, 1); P = (s/np.maximum(w, 1)[:, None])[id_]; F = [tuple(id_[list(f)]) for f in D['F']]; me = bpy.data.meshes.new(pr); me.from_pydata(P.tolist(), [], F); me.shade_smooth(); o = bpy.data.objects.new('G '+pr, me); sc.collection.objects.link(o); me.materials.append(gr if k == 0 else gr2); x = o.modifiers.new('S', 'SUBSURF'); x.levels = x.render_levels = 1; x = o.modifiers.new('G', 'SOLIDIFY'); x.thickness = .0016; x.offset = 1; cen = V(P.mean(0))
r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; cy.samples = 48; cy.use_denoising = True
try:
    pf = bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type = 'OPTIX'; pf.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pf.devices]; cy.device = 'GPU'
except Exception as e: print('no gpu', e)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .11, .13, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.6; r.film_transparent = False; sc.view_settings.view_transform = 'AgX'; zx, zz, wd = map(float, os.environ.get('ZOOM', '0,.52,1.0').split(',')); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = wd; su = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); sc.collection.objects.link(su); su.data.energy = 3.2; su.data.angle = .12
if hasattr(r.image_settings, 'media_type'): r.image_settings.media_type = 'IMAGE'
r.image_settings.file_format = 'PNG'; r.use_compositing = r.use_sequencer = False; r.resolution_percentage = 100; r.resolution_x, r.resolution_y = int(os.environ.get('ANCHO', 480)), 900; cam.data.sensor_fit = 'VERTICAL'; an = [float(x) for x in os.environ.get('VISTAS', '0,35,90,180,215').split(',')]; L = []
for i, g in enumerate(an):
    a = radians(g); d = V((sin(a), -cos(a), .06)).normalized(); t = V((cen.x if N0 else zx, cen.y if N0 else -.02, zz)); cam.location = t+d*3; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); l = V((sin(a-.9), -cos(a-.9), .75)); su.rotation_euler = (-l).to_track_quat('-Z', 'Y').to_euler(); r.filepath = f'{S}/g{i}.png'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(r.filepath, check_existing=False); q = np.empty(im.size[0]*im.size[1]*4, 'f4'); im.pixels.foreach_get(q); L.append(q.reshape(im.size[1], im.size[0], 4))
J = np.concatenate(L, 1); im = bpy.data.images.new('j', J.shape[1], J.shape[0]); im.pixels.foreach_set(J.ravel().astype('f4')); im.filepath_raw = f'{S}/{NOM}.png'; im.file_format = 'PNG'; im.save(); print('PICTURE', NOM)
