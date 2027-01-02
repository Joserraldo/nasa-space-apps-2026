"""Looks at it from near: blender -b scene.blend -P cerca.py -- <out folder> <width> <samples> name=x,y,z,tx,ty,tz,lens ..."""
import bpy, sys; from mathutils import Vector as V
a = sys.argv[sys.argv.index('--')+1:]; sc = bpy.context.scene; c = sc.camera; r = sc.render; r.resolution_x = int(a[1]); r.resolution_y = int(int(a[1])*.66); sc.cycles.samples = int(a[2]); r.use_persistent_data = True; c.data.shift_x = c.data.shift_y = 0
for s in a[3:]: n, v = s.split('='); v = [float(x) for x in v.split(',')]; c.location = v[:3]; c.rotation_euler = (V(v[3:6])-V(v[:3])).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = v[6]; r.filepath = f'{a[0]}/{n}.png'; bpy.ops.render.render(write_still=True)
