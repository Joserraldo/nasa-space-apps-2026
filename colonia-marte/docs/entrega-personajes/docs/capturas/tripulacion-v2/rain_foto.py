"""Rain, of Blender Studio, in the same light and the same framing as Tess, to look at them side by side.   blender -b -P rain_foto.py -- <folder>      needs rain-partes.blend. Rain (c) Blender Foundation, CC BY 4.0"""
import bpy, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); S = sys.argv[-1]; bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(S+'/rain-partes.blend') as (a, b): b.objects = [n for n in a.objects if n.startswith('R ')]
for o in b.objects:
    bpy.context.scene.collection.objects.link(o); o.name == 'R eye_cornea' and setattr(o, 'name', 'Cornea'); m = o.modifiers.new('S', 'SUBSURF'); m.levels = m.render_levels = 1
from foto import *; sc, ca = escena('color', 48)
for i, (g, z, h, w_, h_) in enumerate(((-25, .83, 1.78, 600, 1050), (-20, 1.44, .50, 600, 600))): sc.render.resolution_x, sc.render.resolution_y = w_, h_; d = V((sin(radians(g-36)), -cos(radians(g-36)), 1.)); bpy.data.objects['sol'].rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); mira(ca, g, z, h); sc.render.filepath = f'{S}/rain-{i}.png'; bpy.ops.render.render(write_still=True)
print('RAIN')
