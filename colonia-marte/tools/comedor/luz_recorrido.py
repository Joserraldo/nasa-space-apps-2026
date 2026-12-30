"""C3: continuidad de la paleta de NW-02 hasta la mesa y la gaveta."""
from pathlib import Path
import bpy
from mathutils import Vector

source = Path(bpy.data.filepath)
assert source.name == 'Jezero-NW02-v3b.blend'
dest = source.with_name('Jezero-C3-amanecer-v3.blend')
assert not dest.exists()
scene = bpy.context.scene
garden = set(bpy.data.collections['NW-02 | Invernadero'].all_objects)
materials = bpy.data.materials


def tint(name, pigment, shade, strength=1):
    mat = materials['Amanecer | C3 | Marfil'].copy()
    mat.name = 'Encuentro | '+name
    nodes = mat.node_tree.nodes
    ramp = next(n.color_ramp for n in nodes if n.type=='VALTORGB')
    for stop, weight in zip(ramp.elements,(.87,1.06)):
        stop.color = (*[v*weight for v in pigment],1)
    shader = nodes.get('Principled BSDF').inputs
    shader['Emission Color'].default_value = (*shade,1)
    shader['Emission Strength'].default_value = strength
    return mat


palette = {m.name.removeprefix('Amanecer | '):m for m in materials if m.name.startswith('Amanecer | ')}
for key,ref in [('Titanio','Grafito'),('Aluminio','Aluminio'),('Goma','Grafito'),
                ('Ceramica','Marfil'),('Cubierta','Piso'),('Cobre','Funda cobre')]:
    if 'C3 | '+ref in palette:
        palette[key] = palette['C3 | '+ref]
palette.update({
    'Lona':tint('Tapizado',(.06,.34,.31),(.007,.029,.052)),
    'Ribete':tint('Costura',(.29,.59,.43),(.018,.056,.064)),
    'Fresno':tint('Madera miel',(.74,.35,.16),(.066,.022,.034)),
    'Difusor':tint('Plafón',(.74,.61,.68),(.61,.53,.63)),
    'Cultivo':tint('Semillero',(.66,.76,.53),(.69,.65,.44)),
    'Regolito':tint('Arena',(.29,.15,.19),(.18,.079,.127)),
})
for obj in scene.objects:
    if obj in garden or obj.type!='MESH':
        continue
    for slot in obj.material_slots:
        if not slot.material:
            continue
        key = slot.material.name
        target = palette.get(key)
        if key=='Difusor' and obj.name.startswith('Mesa_'):
            target = palette['Miel']
        if target:
            slot.link = 'OBJECT'
            slot.material = target

# Los difusores del pasaje hacen la transición del azul del huerto al ámbar.
warm = (1,.59,.29)
cool = (.44,.54,1)
for obj in scene.objects:
    if obj in garden or obj.type!='LIGHT' or obj.data.type!='AREA':
        continue
    lamp = obj.data
    if obj.name.startswith('Difusor C3'):
        t = min(1,max(0,(obj.location.y+13.6)/2.6))
        lamp.color = tuple(a*(1-t)+b*t for a,b in zip(cool,warm))
        lamp.energy = 18+12*t
    elif obj.name in ('Area','Area.001') or obj.name.startswith('Luz Distribución') and obj.location.z<2.7:
        lamp.color = warm
        lamp.energy *= 1.15
    elif obj.name=='Area.003':
        lamp.color = (1,.39,.25)
        lamp.energy = 220
    elif obj.name.startswith(('Luz Cocina','Luz Jardín','Luz Rincón')):
        lamp.color = (1,.71,.42)
        lamp.energy *= .72
    else:
        lamp.color = cool
        lamp.energy *= .61

# Proyectar desde el carril hacia la zona de descarga, sin bañar el pasillo.
key = scene.objects['Area.001']
key.hide_render = False
key.location = (9.6,-3.12,2.94)
key.rotation_euler = (Vector((9.74,-2.11,.88))-key.location).to_track_quat('-Z','Y').to_euler()
key.data.energy = 25
key.data.size = .86
key.data.spread = 1.24
for height in (1.40,2.04,2.68):
    strip = bpy.data.lights.new('Luz de semillero','AREA')
    strip.shape = 'RECTANGLE'
    strip.size,strip.size_y = 2.14,.21
    strip.color,strip.energy = (1,.84,.49),3.5
    fixture = bpy.data.objects.new('Encuentro | Balda',strip)
    bpy.data.collections['Hidroponia'].objects.link(fixture)
    fixture.location = (10.02,-1.49,height)

views = [
    ('pasaje',1,(8,-13.94,1.50),(8,-9.8,1.18),16),
    ('comedor',190,(7.63,-6.42,1.42),(7.72,-1.9,1.23),17),
    ('entrega',318,(8.44,-4.32,1.41),(9.52,-2.14,1.05),27),
]


def view(scene,shot):
    label,frame,eye,focus,lens = shot
    scene.frame_set(frame)
    camera = scene.camera
    camera.location = eye
    camera.rotation_euler = (Vector(focus)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    camera.data.lens = lens
    scene.render.filepath = str(dest.with_name(dest.stem+'-'+label+'.png'))


view(scene,views[1])
scene.cycles.samples = 16
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
scene = bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
assert all(scene.objects['Arte_'+name].active_material.name.startswith('Cuaderno') for name in ('Agua','Huerto'))
for shot in views:
    view(scene,shot)
    print('C3',shot[0],tuple(round(v,3) for v in scene.objects['Caja_Ceramica'].matrix_world.translation))
    bpy.ops.render.render(write_still=True)
