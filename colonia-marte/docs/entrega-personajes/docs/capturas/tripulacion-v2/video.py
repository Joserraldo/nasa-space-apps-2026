"""Films Tess walking, the mesh of the game with the walk of the game.   blender -b tess-camina.blend -P video.py -- <folder> <name> <degrees> <first> <last> [step]      degrees: 0 in front, 90 her left side, 180 behind"""
import bpy, sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from foto import *
S, NOM, G, A, Z, *p = sys.argv[sys.argv.index('--')+1:]; G, A, Z, P = float(G), int(A), int(Z), int(p[0]) if p else 1; R = bpy.data.objects['Huesos']; sc, ca = escena('color', 24); sc.render.resolution_x, sc.render.resolution_y = 640, 960
t = bpy.data.materials['Piso'].node_tree; b = t.nodes.new('ShaderNodeTexBrick'); b.offset = 0; [setattr(b.inputs[n], 'default_value', v) for n, v in (('Color1', (.47, .44, .41, 1)), ('Color2', (.44, .41, .385, 1)), ('Mortar', (.30, .28, .265, 1)), ('Scale', 1.), ('Mortar Size', .006), ('Brick Width', .5), ('Row Height', .5))]; c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], b.inputs['Vector']); t.links.new(b.outputs['Color'], t.nodes['Principled BSDF'].inputs['Base Color'])      # slabs of half a metre: a foot that slides would show
for n, a in (('sol', -36), ('contra', 150)): d = V((sin(radians(G+a)), -cos(radians(G+a)), 1. if n == 'sol' else .7)); bpy.data.objects[n].rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
Y = []
for f in (1, 150): sc.frame_set(f); Y.append((R.matrix_world @ R.pose.bones['cadera'].head).y)
sc.render.use_persistent_data = True
for f in range(A, Z+1, P): sc.frame_set(f); y = (R.matrix_world @ R.pose.bones['cadera'].head).y; y = Y[0]+(Y[1]-Y[0])*(f-1)/149*.5+y*.5 if 0 else y; mira(ca, G, .84, 1.86, (0, y)); sc.render.filepath = f'{S}/v/{NOM}-{f:04d}.png'; bpy.ops.render.render(write_still=True)
print('FILMED', NOM)
