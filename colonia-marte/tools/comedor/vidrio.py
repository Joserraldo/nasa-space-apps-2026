"""Respuesta rasante del laminado del invernadero, desde el recorrido C3."""
from pathlib import Path
import bpy
from mathutils import Vector

base = Path(bpy.data.filepath)
assert base.name == 'Jezero-C3-amanecer-v3.blend'
dest = base.with_name('Jezero-C3-vidrio-v3.blend')
assert not dest.exists()
s = bpy.context.scene
s.frame_set(-95)
cam = s.camera
with bpy.data.libraries.load(str(base.with_name('Jezero-NW02-v3b.blend'))) as (src, dst):
    dst.objects = ['Camera']
original = dst.objects[0]
cam.location = original.location.copy()
cam.rotation_euler = original.rotation_euler.copy()
cam.data.lens = original.data.lens
bpy.data.objects.remove(original,do_unlink=True)
mat = bpy.data.materials['NW-02 | Laminado solar']
panes = [o for o in s.objects if o.active_material == mat]
assert len(panes)==9
nodes = mat.node_tree.nodes
link = mat.node_tree.links.new
mix = next(n for n in nodes if n.type=='MIX_SHADER')
coat = nodes['Principled BSDF']
coat.inputs['Base Color'].default_value = (.09,.25,.33,1)
coat.inputs['Metallic'].default_value = .68
coat.inputs['Roughness'].default_value = .14
coat.inputs['Emission Color'].default_value = (.085,.21,.31,1)
coat.inputs['Emission Strength'].default_value = .66
angle = nodes.new('ShaderNodeLayerWeight')
angle.location = (-850,420)
ramp = nodes.new('ShaderNodeValToRGB')
ramp.location = (-600,420)
ramp.color_ramp.elements[0].color = (.13,.13,.13,1)
ramp.color_ramp.elements[1].color = (.38,.38,.38,1)
link(angle.outputs['Facing'],ramp.inputs[0])
link(ramp.outputs[0],mix.inputs[0])
# Dos brillos oblicuos de bordes suaves, anclados al vidrio y no a la cámara.
geo = nodes.new('ShaderNodeNewGeometry')
geo.location = (-1250,-320)
dot = nodes.new('ShaderNodeVectorMath')
dot.operation = 'DOT_PRODUCT'
dot.inputs[1].default_value = (.228,.104,-.134)
dot.location = (-1030,-320)
link(geo.outputs['Position'],dot.inputs[0])
frac = nodes.new('ShaderNodeMath')
frac.operation = 'FRACT'
frac.location = (-820,-320)
link(dot.outputs['Value'],frac.inputs[0])
glint = nodes.new('ShaderNodeValToRGB')
glint.location = (-580,-320)
bands = glint.color_ramp
bands.interpolation = 'EASE'
for stop in bands.elements:
    stop.color = (.085,.21,.31,1)
for pos,level in [(.17,0),(.194,.54),(.241,.38),(.258,0),(.276,0),(.283,.42),(.294,0),(.66,0),(.73,.14),(.79,0)]:
    bands.elements.new(pos).color = (.085+level,.21+level,.31+level,1)
link(frac.outputs[0],glint.inputs[0])
link(glint.outputs[0],coat.inputs['Emission Color'])
mix.location = (330,140)
nodes['Material Output'].location = (570,140)
s.render.filepath = str(dest.with_suffix('.png'))
s.cycles.samples = 24
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s = bpy.context.scene
print('CAM',tuple(s.camera.location),s.camera.data.lens)
assert (s.camera.location-Vector((8.28,-14.39,1.46))).length<.001
bpy.ops.render.render(write_still=True)
