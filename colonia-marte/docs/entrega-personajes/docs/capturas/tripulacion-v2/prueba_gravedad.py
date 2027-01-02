"""Does the cloth of Blender fall as on Mars? A loose square falls: its drop against g t2 / 2.    blender -b -P prueba_gravedad.py
Found on 1 Jan 2027: Blender moves cloth .0319 s in each frame whatever the frame rate, so time_scale has to be 1 / (fps * .0319)."""
import bpy
for fps in (24, 30, 60):
    for ts in (1., 1/(fps*.0319)):
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = fps; sc.gravity = (0, 0, -3.71); bpy.ops.mesh.primitive_grid_add(x_subdivisions=20, y_subdivisions=20, size=.3, location=(0, 0, 5)); o = bpy.context.object; o.rotation_euler = (1.5708, 0, 0); c = o.modifiers.new('T', 'CLOTH'); c.settings.air_damping = 0; c.settings.time_scale = ts; c.settings.quality = 10; c.point_cache.frame_end = 80; z = []
        for f in range(1, fps//2+2): sc.frame_set(f); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); z.append(sum((o.matrix_world @ v.co).z for v in e.vertices)/len(e.vertices))
        print('FALL', fps, 'fps, time_scale', round(ts, 3), '| half a second:', round(5-z[-1], 3), 'm | should be', round(3.71*.25/2, 3))
