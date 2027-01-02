"""The suit from four sides, on paper. blender -b -P ficha.py -- <girl.glb> <out.png> <width> <samples>"""
import sys; from pathlib import Path
AQ = Path(__file__).resolve().parent; src = (AQ/'nido.py').read_text(encoding='utf8'); a4 = sys.argv[sys.argv.index('--')+1:]; sys.argv = sys.argv[:sys.argv.index('--')+1]+[a4[0], '', str(AQ/'laminas.png')]+a4[1:]
exec(src[:src.index("def lamina(c, nor")]); exec((AQ/'traje_blando.py').read_text(encoding='utf8'))
antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=NINA); nuevos = [o for o in bpy.data.objects if o not in antes]; arm = next(o for o in nuevos if o.type == 'ARMATURE')
i0 = src.index("[bpy.data.objects.remove(o) for o in nuevos if o.name.startswith('Icosphere')]"); pin = src[i0:src.index("AQ_ = __import__")]; exec(pin); (ropa_casa if 'casa' in arg else vestir)(ni, arm); sin_ceja(ni, str(AQ/'piel-sin-ceja.png'))
import json; GI = json.loads((AQ/'postura.json').read_text())['giros']; j0 = src.index("EJES = Matrix("); exec(src[j0:src.index("def gira(h, eje, g):")])
exec(src[src.index("def gira(h, eje, g):"):src.index("fr = V((-sin(radians(28))")]); exec(src[src.index("JT = lambda h:"):src.index("def pierna(l, T, hacia)")])
for l, s_ in (('D', 1), ('I', -1)): gira('muslo'+l, (0, 1, 0), -s_*3.2); gira('pie'+l, (0, 1, 0), s_*3.2); gira('pie'+l, (0, 0, 1), -s_*9)
fondo = mat('Papel fondo', '#efe2c8', '#ead9bb', rel=.05, suc=.5); malla('Piso', [(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [(0, 1, 2, 3)], fondo, False)
hijos = [o for o in sc.objects if o.parent == arm or o == arm]; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
GI_ = (180, 222, 138, 270, 0); 
def foto(): bpy.context.view_layer.update(); g_ = bpy.context.evaluated_depsgraph_get(); q_ = []; [(q_.append(bpy.data.meshes.new_from_object(o.evaluated_get(g_))), q_[-1].transform(o.matrix_world)) for o in hijos if o.type == 'MESH']; return q_
base = foto()                                                              # and the first one, as in the drawing: a hand that greets, the other on the hip
def rumbo(h, h2, d): lleva(h, JT(h2)-JT(h), V(d))
rumbo('brazoD', 'anteD', (.80, .10, -.42)); rumbo('anteD', 'manoD', (.34, .16, .92)); rumbo('brazoI', 'anteI', (-.80, -.22, -.60)); rumbo('anteI', 'manoI', (.52, .30, -.62)); eje_ = JT('manoD')-JT('anteD'); gira('manoD', eje_, float(next((a[4:] for a in a4 if a.startswith('gir=')), 90))); gira('cabeza', (0, 1, 0), 5); saluda = foto()
for o in hijos: o.hide_render = True
for k, g in enumerate(GI_):
    for d in (saluda if k == 0 else base): o = bpy.data.objects.new('Copia', d); sc.collection.objects.link(o); o.matrix_world = Matrix.Translation(V(((k-2)*.56, 0, 0))) @ Matrix.Rotation(radians(g), 4, 'Z')
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.93, .84, .70, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
luz('AREA', (-2.2, -3, 3), (0, 0, .5), 130, (1, .93, .82), 1.6); luz('AREA', (2.6, -1.4, 1.6), (0, 0, .6), 28, (.75, .85, 1), 1.6)
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = (0, -5, .82); cam.rotation_euler = (V((0, 0, .56))-cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 62
i1 = src.index("r = sc.render; r.engine = 'CYCLES'"); i2 = src.index("if 'save' in arg"); arg = arg+['capas']; exec(src[i1:i2].replace('9//16', '46//100'))
