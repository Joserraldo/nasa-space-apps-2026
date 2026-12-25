"""Estudio de luz de la primera cosecha. Copia independiente de NW-02."""
from pathlib import Path
from mathutils import Vector
import bpy
import bmesh

source = Path(bpy.data.filepath)
assert source.name == 'Jezero-NW02-v2.blend'
dest = source.with_name('Jezero-NW02-v3b.blend')
assert not dest.exists()
scene = bpy.context.scene
scene.frame_set(-95)
scene.view_settings.view_transform = 'Standard'
sky = scene.world.node_tree
mix = sky.nodes.new('ShaderNodeMixRGB')
mix.inputs[1].default_value = (.095,.13,.35,1)
height = sky.nodes.new('ShaderNodeSeparateXYZ')
sky.links.new(sky.nodes.new('ShaderNodeTexCoord').outputs['Normal'],height.inputs[0])
gradient = sky.nodes.new('ShaderNodeValToRGB')
gradient.color_ramp.elements[0].color = (1,.51,.29,1)
gradient.color_ramp.elements[1].position = .55
gradient.color_ramp.elements[1].color = (.14,.13,.35,1)
gradient.color_ramp.elements.new(.21).color = (.73,.24,.31,1)
invert = sky.nodes.new('ShaderNodeMath')
invert.operation = 'MULTIPLY'
invert.inputs[1].default_value = -1
sky.links.new(height.outputs[2],invert.inputs[0])
sky.links.new(invert.outputs[0],gradient.inputs[0])
sky.links.new(gradient.outputs[0],mix.inputs[2])
sky.links.new(sky.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
bg = sky.nodes.get('Background')
sky.links.new(mix.outputs[0],bg.inputs[0])
bg.inputs[1].default_value = .86
sun = scene.objects['Sun']
sun.rotation_euler = Vector((.9,-.2,-.29)).to_track_quat('-Z','Y').to_euler()
sun.data.energy,sun.data.angle,sun.data.color = 1.15,.18,(1,.43,.17)
for o in scene.objects:
    if o.type=='LIGHT' and o.name.startswith('Luz de cultivo'):
        o.data.energy = 9
        o.data.color = (.43,.53,1)

# Acabados mates, sombra azul y transiciones de pigmento en coordenadas locales.
def paint(name,base,shadow,glow=0):
    m = bpy.data.materials.new('Amanecer | '+name)
    m.use_nodes = True
    nodes,link = m.node_tree.nodes,m.node_tree.links.new
    p = nodes.get('Principled BSDF').inputs
    p['Roughness'].default_value = 1
    p['Specular IOR Level'].default_value = .06
    p['Emission Color'].default_value = (*shadow,1)
    p['Emission Strength'].default_value = glow or 1
    tex = nodes.new('ShaderNodeTexCoord')
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 8
    noise.inputs['Detail'].default_value = 4
    link(tex.outputs['Generated'],noise.inputs['Vector'])
    ramp = nodes.new('ShaderNodeValToRGB')
    for e,t,f in zip(ramp.color_ramp.elements,(.34,.66),(.84,1.08)):
        e.position,e.color = t,(*[v*f for v in base],1)
    link(noise.outputs[0],ramp.inputs[0])
    link(ramp.outputs[0],p['Base Color'])
    return m


dark = (.009,.013,.05)
palette = {
    'C3 | Marfil': ((.77,.58,.48),(.033,.037,.099)),
    'C3 | Piso': ((.18,.16,.28),dark),
    'C3 | Grafito': ((.065,.071,.17),(.005,.007,.022)),
    'C3 | Aluminio': ((.29,.26,.45),dark),
    'C3 | Salvia': ((.085,.39,.42),(.008,.03,.066)),
    'C3 | Luz de techo': ((.8,.58,.32),(.86,.56,.29)),
    'C3 | Guía': ((.27,.52,.63),(.13,.46,.54)),
    'C3 | Cosecha': ((.98,.36,.06),(.16,.034,.012)),
    'Ceramica': ((.91,.69,.45),(.065,.038,.056)),
    'Cobre': ((.89,.22,.035),(.17,.033,.009)),
}
for i in range(4):
    palette['Estrato'+str(i)] = ((.13,.068,.19),(.17+.034*i,.068+.021*i,.16+.023*i))
paints = {key:paint(key,*v) for key,v in palette.items()}
leaves = [paint('Follaje '+str(i),c,(.005,.034,.056)) for i,c in enumerate(
    ((.055,.28,.22),(.22,.49,.18),(.54,.68,.21),(.07,.38,.29)))]
group = bpy.data.collections['NW-02 | Invernadero']
plants = {}
for o in list(group.all_objects)+list(scene.objects['Traslado'].children_recursive):
    if o.type!='MESH':
        continue
    if o.name.startswith('Lechuga'):
        if o.data not in plants:
            mesh = o.data.copy()
            mesh.materials.clear()
            for m in leaves:
                mesh.materials.append(m)
            for face in mesh.polygons:
                face.material_index = (face.index//28+len(plants))%4
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.smooth_vert(bm,verts=list(bm.verts),factor=.63,use_axis_x=True,use_axis_y=True,use_axis_z=True)
            bm.to_mesh(mesh)
            bm.free()
            plants[o.data] = mesh
        o.data = plants[o.data]
        o.scale.z *= .86
        continue
    for slot in o.material_slots:
        mat = slot.material
        if mat and mat.name in paints:
            slot.link = 'OBJECT'
            slot.material = paints[mat.name]

# El travesaño ilumina la caja y deja las hileras laterales en penumbra.
def bar(name,size,z,mat):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        v.co = tuple(a*b for a,b in zip(v.co,size))
    data = bpy.data.meshes.new(name)
    bm.to_mesh(data)
    bm.free()
    data.materials.append(mat)
    obj = bpy.data.objects.new(name,data)
    group.objects.link(obj)
    obj.location = (8,-16.18,z)


bar('Puente del carro',(2.14,.24,.115),2.821,paints['C3 | Grafito'])
bar('Luz de recogida',(.86,.21,.028),2.75,paint('Miel',(1,.6,.2),(1,.65,.24),3))
light = bpy.data.lights.new('Cosecha','SPOT')
light.energy,light.color,light.shadow_soft_size = 265,(1,.64,.31),.30
light.spot_size,light.spot_blend = 1.64,.81
spot = bpy.data.objects.new('Cosecha',light)
group.objects.link(spot)
spot.location = (8,-16.18,2.72)
scene.render.filepath = str(dest.with_suffix('.png'))
scene.cycles.samples = 24
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
bpy.ops.render.render(write_still=True)
