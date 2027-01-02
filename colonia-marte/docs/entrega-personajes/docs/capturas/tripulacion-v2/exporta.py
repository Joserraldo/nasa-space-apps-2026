"""The file for the game.   blender -b tess-juego.blend -P exporta.py -- <out.glb>"""
import bpy, sys, os
S = sys.argv[-1]; sc = bpy.context.scene; bpy.ops.object.select_all(action='DESELECT')
for o in sc.objects: o.hide_set(False); o.select_set(o.type in ('MESH', 'ARMATURE'))
m = bpy.data.objects['Cornea'].data; m.materials.clear(); k = bpy.data.materials.new('Cornea'); k.use_nodes = True; p = k.node_tree.nodes['Principled BSDF']; p.inputs['Alpha'].default_value = .06; p.inputs['Roughness'].default_value = .03; k.surface_render_method = 'BLENDED'; m.materials.append(k)
for i in bpy.data.images:                                                        # colour at full size; relief and shine at half, where nobody tells the difference
    if i.size[0] > 1100 and any(k in i.name for k in ('relieve', 'rugoso')): i.scale(i.size[0]//2, i.size[1]//2)
for o in sc.objects:
    if o.type == 'MESH': bpy.context.view_layer.objects.active = o; bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
bpy.data.objects['Huesos'].data.pose_position = 'REST'; bpy.ops.export_scene.gltf(filepath=S, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=82, export_animations=False, export_skins=True, export_all_influences=False, export_influence_nb=4, export_apply=False, export_yup=True, export_tangents=False, export_def_bones=True); print('GLB MB', round(os.path.getsize(S)/1e6, 2))
