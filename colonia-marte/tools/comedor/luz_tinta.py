"""Alba v4b: componer la luz en el espacio, sin filtros de cámara."""
from pathlib import Path
import sys
import bpy
from mathutils import Vector
from math import sin

src=Path(bpy.data.filepath)
assert src.parent.name=='alba-v4b'
out=src.parents[1]/sys.argv[-1]
dest=out/'Alba.blend'
assert not dest.exists()
s=bpy.context.scene
s.frame_set(10)
def count():
    dg=bpy.context.evaluated_depsgraph_get()
    return sum(len(o.evaluated_get(dg).data.loop_triangles) for o in s.objects if o.type=='MESH' and not o.hide_render)
before=count()
atlas=bpy.data.images.load(str(out/'cosecha.png'))
atlas.pack()

def tint(o,m):
    o.material_slots[0].link='OBJECT'
    o.material_slots[0].material=m

def color(name,base,glow=0):
    m=bpy.data.materials['Alba | Marfil'].copy()
    m.name='Cosecha | '+name
    b=m.node_tree.nodes['Principled BSDF'].inputs
    b['Base Color'].default_value=(*base,1)
    b['Emission Color'].default_value=(*base,1)
    b['Emission Strength'].default_value=glow
    return m

def print_on(o,m,uv):
    # La tinta acompaña a cada pieza, incluso durante el traslado.
    mesh=o.data
    assert mesh.users==1
    layer=mesh.uv_layers.new(name='Ilustración')
    for p in mesh.polygons:
        for i in p.loop_indices:
            pos=o.matrix_world@mesh.vertices[mesh.loops[i].vertex_index].co
            layer.data[i].uv=uv(pos,o.matrix_world.to_3x3()@p.normal)
    tint(o,m)

def enamel(name,base):
    m=color(name,base,.14)
    tree=m.node_tree
    uv=tree.nodes.new('ShaderNodeUVMap')
    uv.uv_map='Ilustración'
    tex=tree.nodes.new('ShaderNodeTexImage')
    tex.image=atlas
    tex.extension='CLIP'
    tree.links.new(uv.outputs[0],tex.inputs[0])
    mix=tree.nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value=(*base,1)
    tree.links.new(tex.outputs[1],mix.inputs[0])
    tree.links.new(tex.outputs[0],mix.inputs[2])
    b=tree.nodes['Principled BSDF'].inputs
    for k in ('Base Color','Emission Color'): tree.links.new(mix.outputs[0],b[k])
    return m

print_on(s.objects['Carro'],enamel('Carrito',(.036,.255,.277)),
         lambda p,n: (.5+(p.x-8)/.74,.25+(p.z-.754)/.37) if n.y<-.95 else (-1,-1))
cab=enamel('Atardecer',(.062,.209,.233))
for o in s.objects:
    if o.name.startswith('Frente enrasado'):
        print_on(o,cab,lambda p,n: ((-p.y-12.49)/1.515,.5+(p.z-.113)/.88)
                 if abs(n.x)>.98 and (8-p.x)*n.x>0 else (-1,-1))

# La luz rasante del ventanal cruza el marco y las hojas en un solo plano.
def wash(name,stops):
    m=bpy.data.materials['Alba | '+name]
    tree=m.node_tree
    pos=tree.nodes.new('ShaderNodeNewGeometry')
    angle=tree.nodes.new('ShaderNodeVectorMath')
    angle.operation='DOT_PRODUCT'
    angle.inputs[1].default_value=(-.45,.11,1)
    tree.links.new(pos.outputs['Position'],angle.inputs[0])
    unit=tree.nodes.new('ShaderNodeMapRange')
    unit.inputs[1].default_value=-4.95
    unit.inputs[2].default_value=-2.1
    tree.links.new(angle.outputs['Value'],unit.inputs[0])
    ramp=tree.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation='EASE'
    els=ramp.color_ramp.elements
    els.remove(els[1])
    for i,(p,c) in enumerate(stops):
        el=els.new(p) if i else els[0]
        el.color=(*c,1)
    tree.links.new(unit.outputs[0],ramp.inputs[0])
    b=tree.nodes['Principled BSDF'].inputs
    tree.links.new(ramp.outputs[0],b['Base Color'])
    b['Emission Strength'].default_value=.075
    b['Emission Color'].default_value=(.19,.18,.48,1)

wash('Carcasa',[(0,(.124,.154,.30)),(.38,(.28,.329,.54)),(.411,(.53,.439,.47)),
                (.44,(.87,.687,.456)),(.55,(.94,.81,.64)),(.60,(.53,.56,.66)),(1,(.76,.67,.63))])
wash('Marfil',[(0,(.225,.196,.446)),(.38,(.51,.43,.58)),(.422,(.959,.65,.422)),
               (.55,(1,.84,.65)),(.61,(.7,.59,.66)),(.93,(1,.787,.575))])
slate=color('Berenjena',(.068,.063,.135),.17)
glow=color('Lino',(1,.63,.315),.31)
leaf=None
for o in s.objects:
    if o.hide_render: continue
    key=o.name.split('.')[0]
    if key=='Vena de luz': tint(o,glow)
    if key in ('Empuñadura','Cubierta lateral','Pleno'): tint(o,slate)
    if key=='Ladera':
        colors=o.data.color_attributes['Sedimento']
        for v,c in zip(o.data.vertices,colors.data):
            x,y,z=v.co
            t=max(0,min(1,(abs(x-8)-10)/12))
            k=.93+.095*sin(5*z+y*.52)+.04*sin(x*4-y)
            c.color=(k*(.69-.50*t),k*(.195-.116*t),k*(.082+.166*t),1)
    if key in ('Caja_Lima','Caja_Salvia','Caja_Albahaca'):
        if leaf is None:
            leaf=o.active_material.copy()
            leaf.name='Cosecha | Hojas'
            tree=leaf.node_tree
            b=tree.nodes['Principled BSDF'].inputs
            tex=b['Base Color'].links[0].from_socket
            tree.links.new(tex,b['Emission Color'])
            b['Emission Strength'].default_value=.32
            b['Roughness'].default_value=.79
        tint(o,leaf)
    if key=='Rescate': tint(o,glow)
    if o.type!='LIGHT': continue
    if key in ('Atardecer en el vidrio','Rebote de concha','Lámpara cenital','Difusor C3','Reflejo del ocaso'):
        o.data=o.data.copy()
        if key=='Atardecer en el vidrio':
            o.data.energy=31
            o.data.color=(1,.47,.205)
        elif key=='Lámpara cenital' and o.location.y<-12:
            o.data.color=(1,.765,.46)
            o.data.energy=4.4
            o.data.spread=1.17
            o.rotation_euler=(Vector((8,-12.86,.96))-o.location).to_track_quat('-Z','Y').to_euler()
        elif key=='Reflejo del ocaso':
            o.data.energy=260 if o.location.x>8 else 70
            o.data.color=(1,.495,.217) if o.location.x>8 else (.37,.46,1)
        else:
            o.data.color=(.42,.47,1)
            o.data.energy*=.68

s.camera=s.objects['Umbral']
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s=bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
print('TRIS',before,count())
assert before==count()
for key,cam,f in [('entrada','Umbral',10),('frente','Niño',-45),('lateral','Mirador',10),('mueble','Estiba',-45)]:
    s.frame_set(f)
    s.camera=s.objects[cam]
    s.render.filepath=str(out/(key+'.png'))
    bpy.ops.render.render(write_still=True)
