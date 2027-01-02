"""Pictures of the finished Tess, the very mesh of the game: one key light, a soft sky, a floor that takes the shadow.
blender -b tess-juego.blend -P foto.py -- <folder> <name> <frame of the walk or -1 for rest> <mode: color|malla|gris> <view;view...>      each view: degrees,height of what is looked at,height of the picture in metres,width px,height px[,x]"""
import bpy, sys, os, numpy as np; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from mueve import *
def escena(modo='color', muestras=48):
    sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; cy.samples = muestras; cy.use_denoising = True
    try: pf = bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type = 'OPTIX'; pf.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pf.devices]; cy.device = 'GPU'; cy.denoiser = 'OPTIX'
    except Exception as e: print('no gpu', e)
    for o in list(sc.objects):
        if o.type in ('LIGHT', 'CAMERA') or o.name.startswith('Fondo'): bpy.data.objects.remove(o)
    w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.74, .80, .92, 1); b.inputs[1].default_value = .42; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .05
    me = bpy.data.meshes.new('Fondo'); n = 24; v = []
    for x in (-40, 40): v += [(x, -40, 0), (x, 30, 0)]
    me.from_pydata(v, [], [(0, 2, 3, 1)]); f = bpy.data.objects.new('Fondo', me); sc.collection.objects.link(f); m = bpy.data.materials.new('Piso'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (.46, .43, .40, 1); p.inputs['Roughness'].default_value = .85; me.materials.append(m)
    for n, d, e, a, c in (('sol', (-.55, -.75, .95), 3.6, .055, (1, .93, .84)), ('contra', (.6, .8, .7), 1.0, .35, (.80, .88, 1))): l = bpy.data.objects.new(n, bpy.data.lights.new(n, 'SUN')); sc.collection.objects.link(l); l.data.energy = e; l.data.angle = a; l.data.color = c; l.data.use_shadow = n == 'sol'; l['dir'] = d; l.rotation_euler = (-V(d)).to_track_quat('-Z', 'Y').to_euler()
    for o in sc.objects:
        if o.type == 'MESH' and o.name == 'Cornea': m = bpy.data.materials.new('Cornea'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Transmission Weight'].default_value = 1; p.inputs['Roughness'].default_value = .02; p.inputs['IOR'].default_value = 1.12; o.data.materials.clear(); o.data.materials.append(m); o.visible_shadow = False
    if modo != 'color':
        m = bpy.data.materials.new('arcilla'); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (.20, .21, .235, 1) if modo == 'gris' else (.42, .42, .44, 1); p.inputs['Roughness'].default_value = .7
        for o in [o for o in sc.objects if o.type == 'MESH' and not o.name.startswith('Fondo')]:
            if o.name == 'Cornea': o.hide_render = True; continue
            nm = o.data.materials[0]; im = next((n.image for n in nm.node_tree.nodes if n.type == 'TEX_IMAGE' and 'relieve' in n.image.name), None) if nm and modo == 'gris' else None; k = m.copy()
            if im: t = k.node_tree; i = t.nodes.new('ShaderNodeTexImage'); i.image = im; q = t.nodes.new('ShaderNodeNormalMap'); t.links.new(i.outputs[0], q.inputs['Color']); t.links.new(q.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
            o.data.materials.clear(); o.data.materials.append(k)
            if modo == 'malla': q = o.copy(); q.data = o.data.copy(); sc.collection.objects.link(q); w_ = q.modifiers.new('w', 'WIREFRAME'); w_.thickness = .0011; w_.offset = 1; w_.use_replace = True; w_.use_even_offset = False; z = bpy.data.materials.new('linea'); z.use_nodes = True; z.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.02, .05, .16, 1); q.data.materials.clear(); q.data.materials.append(z)
    if hasattr(r.image_settings, 'media_type'): r.image_settings.media_type = 'IMAGE'
    r.image_settings.file_format = 'PNG'; r.use_compositing = r.use_sequencer = False; r.resolution_percentage = 100; r.film_transparent = False; ca = bpy.data.objects.new('ca', bpy.data.cameras.new('ca')); sc.collection.objects.link(ca); sc.camera = ca; ca.data.lens = 85; ca.data.sensor_fit = 'VERTICAL'; return sc, ca
def mira(ca, g, z, alto, c=(0, 0), sube=.10): d = V((sin(radians(g)), -cos(radians(g)), sube)).normalized(); t = V((c[0], c[1], z)); D = alto/(ca.data.sensor_height/ca.data.lens); ca.location = t+d*D; ca.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
if __name__ == '__main__':
    S, NOM, FR, MODO, VI = sys.argv[sys.argv.index('--')+1:]; sc, ca = escena(MODO); R = bpy.data.objects['Huesos']; c0 = (0, 0)
    if int(FR) >= 0: C = Cuerpo(R, S); q, c = C.paso(int(FR)); C.pon(q, c); c0 = (c.x, c.y); bpy.context.view_layer.update()
    if MODO == 'color': cu = bpy.data.objects['Piel'].data.materials[0].node_tree.nodes['Principled BSDF']
    for i, v in enumerate(VI.split(';')):
        g, z, h, w_, h_, *x = map(float, v.split(',')); sc.render.resolution_x, sc.render.resolution_y = int(w_), int(h_); sg = bpy.data.objects['sol']; d = V((sin(radians(g-36)), -cos(radians(g-36)), 1.0)); sg.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); d = V((sin(radians(g+150)), -cos(radians(g+150)), .7)); bpy.data.objects['contra'].rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); mira(ca, g, z, h, (c0[0]+(x[0] if x else 0), c0[1])); sc.render.filepath = f'{S}/{NOM}-{i}.png'; bpy.ops.render.render(write_still=True)
    print('PICTURES', NOM)
