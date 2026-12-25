"""Añade el laboratorio sin regenerar las mallas aprobadas del comedor v2."""
from pathlib import Path
import sys
import bpy
from mathutils import Vector

here=Path(__file__).resolve().parent
out=here.parents[1]/'docs/capturas/comedor/laboratorio'
assert bpy.app.background and Path(bpy.data.filepath).resolve()==out/'base-v2.blend'
sys.path.insert(0,str(here))
import taller as t
import botanica
import estaciones

blend=out/'Jezero-Comedor-cultivo-v3.blend'
assert not blend.exists(), 'La revisión ya existe'
scene=bpy.context.scene
t.materials.update({m.name:m for m in bpy.data.materials})
for name,rgb in [
    ('Marfil',(.956,.848,.625)),('Nervio',(.617,.746,.303)),('Rosado',(.84,.123,.249)),
    ('Rojo',(.86,.162,.075)),('Dorado',(.986,.632,.087)),('Pinton',(.931,.369,.088)),('Verde',(.542,.651,.211)),
]:
    t.paint(name,rgb,0,.41 if name!='Nervio' else .72)
t.paint('Azul',(.061,.564,.759),.13,.18,emission=.56)
botanica.caja()
botanica.cosecha()
estaciones.surtidor()
estaciones.raices()
estaciones.conservas()
estaciones.marcos()
t.flush()
for obj in bpy.data.collections['Caja'].objects:
    obj.location=(9.48,-2.12,.88)


def lamina(name,x,d,h,w,l,front=False):
    material=bpy.data.materials.new(name)
    material.use_nodes=True
    tree=material.node_tree
    bsdf=tree.nodes.get('Principled BSDF')
    tex=tree.nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(out/(name+'.png')))
    tex.image.pack()
    tree.links.new(tex.outputs[0],bsdf.inputs['Base Color'])
    tree.links.new(tex.outputs[0],bsdf.inputs['Emission Color'])
    bsdf.inputs['Emission Strength'].default_value=.61
    bsdf.inputs['Roughness'].default_value=.82
    mesh=bpy.data.meshes.new('Arte_'+name)
    uv=[(0,0),(1,0),(1,1),(0,1)]
    mesh.from_pydata([(x+(a-.5)*w*(1 if front else -1),-d,h+(b-.5)*l) for a,b in uv],[],[(0,1,2,3)])
    mesh.materials.append(material)
    mapping=mesh.uv_layers.new()
    for i,pair in enumerate(uv):
        mapping.data[i].uv=pair
    obj=bpy.data.objects.new(mesh.name,mesh)
    bpy.data.collections['Marco'].objects.link(obj)


lamina('Agua',3.7,9.823,1.991,2.38,1.339)
lamina('Huerto',12.3,9.823,1.991,2.38,1.339)
lamina('Control',10.02,2.467,.494,1.578,.3945,True)
for x in [3.7,12.3]:
    bpy.ops.object.light_add(type='AREA',location=(x,-8.77,2.88))
    bulb=bpy.context.object
    bulb.data.energy=58
    bulb.data.shape='RECTANGLE'
    bulb.data.size,bulb.data.size_y=3.8,.49
    bulb.data.color=(1,.886,.772)
for obj in scene.objects:
    if obj.name.startswith(('Agua_','Chorro_','Maduro_')):
        obj.hide_render=True
        obj.hide_set(True)
scene.render.filepath=str(out/'comedor-v3.png')
bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(blend))
scene=bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
for name,loc,target in [('cultivo',(10.06,-3.62,1.51),(10,-2,.994)),
                        ('agua',(3.72,-7.07,1.55),(3.72,-9.49,1.72)),
                        ('alimentos',(12.33,-7.01,1.54),(12.31,-9.49,1.68))]:
    scene.camera.location=loc
    scene.camera.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    scene.camera.data.lens=20
    scene.render.filepath=str(out/('blender-'+name+'.png'))
    bpy.ops.render.render(write_still=True)
for obj in scene.objects:
    obj.hide_set(False)
    obj.hide_render=False
for caja,name in [(False,'habitat'),(True,'cosecha')]:
    for obj in scene.objects:
        obj.select_set(obj.type=='MESH' and obj.name.startswith('Caja_')==caja)
        if caja and obj.select_get():
            obj.location=(0,0,0)
    bpy.context.view_layer.update()
    glb=out/f'canteen-{name}.glb'
    count=sum(len(o.data.loop_triangles) for o in bpy.context.selected_objects)
    bpy.ops.export_scene.gltf(filepath=str(glb),use_selection=True,export_format='GLB',export_animations=False)
    print('LAB EXPORT',name,count,glb.stat().st_size,flush=True)
