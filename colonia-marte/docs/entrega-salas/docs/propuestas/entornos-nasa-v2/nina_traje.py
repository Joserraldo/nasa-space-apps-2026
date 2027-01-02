"""The girl in her outdoor suit, standing as the person recorded for the game, made one still mesh for the wide views, with her round helmet. Runs the approved ficha.py up to its first photo.
blender -b -P nina_traje.py -- <nina.glb> <out.blend>"""
import sys; from pathlib import Path
F = Path(__file__).resolve().parents[2]/'capturas/casa-nido-v1/ficha.py'; a = sys.argv[sys.argv.index('--')+1:]; sys.argv = sys.argv[:sys.argv.index('--')+1]+[a[0], 'x.png', '100', '4']; __file__ = str(F); t = F.read_text(encoding='utf8'); exec(t[:t.index("def rumbo(h, h2, d)")])
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
ob = [bpy.data.objects.new('n', d) for d in base]; [sc.collection.objects.link(o) for o in ob]
lo = min(v.co.z for d in base for v in d.vertices); hi = max(v.co.z for d in base for v in d.vertices); print('ALTO', round(hi-lo, 3))
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ob]; bpy.context.view_layer.objects.active = ob[0]; bpy.ops.object.join(); n = bpy.context.view_layer.objects.active; n.name = 'NinaTraje'; n.data.transform(Matrix.Translation((0, 0, -lo)))
for m in n.data.materials:
    if m: m.use_fake_user = True
bpy.data.libraries.write(a[1], {n}); print('OK', len(n.data.polygons))
