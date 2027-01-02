"""The armpits from near, on the way up.   blender -b tess-juego.blend -P axila.py -- <folder>      writes axila.jpg parts ax-*.png"""
import bpy, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from foto import *
S = sys.argv[-1]; sc, ca = escena('color', 32); ob = bpy.data.objects; C = Cuerpo(ob['Huesos'], S); sc.render.resolution_x = sc.render.resolution_y = 560
for r, (t, vi, x) in enumerate((('lado', 0, .13), ('frente', 70, .02), ('lado', 180, .13))):
    for j, k in enumerate((.15, .45, .75, 1.)):
        q = alza(C, t, k); C.pon(q, C.J['cadera']); z = claves(C, q); [setattr(ob[n].data.shape_keys.key_blocks[a], 'value', z[a]) for n in CLAVES for a in CLAVES[n]]; bpy.context.view_layer.update(); mira(ca, vi, 1.17, .40, (x, 0)); d = V((sin(radians(vi-36)), -cos(radians(vi-36)), .75)); ob['sol'].rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{S}/ax-{r}-{j}.png'; bpy.ops.render.render(write_still=True)
