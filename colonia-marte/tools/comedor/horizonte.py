"""Revisión de la envolvente de Alba v3b desde el lado del cultivo."""
import bpy, sys
from math import sin, cos, exp, pi
from mathutils import noise
from pathlib import Path

s=bpy.context.scene
src=Path(bpy.data.filepath)
assert src.parent.name=='alba-v3b'
out=src.parents[1]/sys.argv[-1]
out.mkdir(exist_ok=False)
g=bpy.data.collections.new('Alba | Horizonte')
s.collection.children.link(g)
ivory,ink,green,silver,seal=[bpy.data.materials['Alba | '+k] for k in
    ('Marfil','Grafito','Salvia','Aluminio','Junta')]

def paint(o,m):
    o.material_slots[0].link='OBJECT'
    o.material_slots[0].material=m

def profile(name,x,y,z,w,d,h,r,m):
    pts=[]
    for k in range(4):
        for i in range(6):
            t=(k+i/5)*pi/2
            pts.append((x+(1 if k in (0,3) else -1)*(w/2-r)+r*cos(t),
                        z+(1 if k<2 else -1)*(h/2-r)+r*sin(t)))
    faces=[tuple(range(24)),tuple(reversed(range(24,48)))]
    faces.extend((i,i+24,(i+1)%24+24,(i+1)%24) for i in range(24))
    me=bpy.data.meshes.new(name)
    me.from_pydata([(a,b,c) for b in (y-d,y) for a,c in pts],[],faces)
    me.materials.append(m)
    o=bpy.data.objects.new(name,me)
    g.objects.link(o)
    return o

rock=bpy.data.materials['Arenisca al sol'].copy()
rock.name='Horizonte | Arcilla estratificada'
tree=rock.node_tree
attr=tree.nodes.new('ShaderNodeVertexColor')
attr.layer_name='Sedimento'
bs=tree.nodes['Principled BSDF']
for slot in ('Base Color','Emission Color'):
    tree.links.new(attr.outputs[0],bs.inputs[slot])
for o in list(s.objects):
    if o.hide_render: continue
    key=o.name.split('.')[0]
    if key in ('Carenado','Cinturón','Retén','Terraza erosionada','Canal de techo'):
        o.hide_render=o.hide_viewport=True
    if key in ('Dorso cerámico','Casco'): paint(o,ivory)
    if key in ('Cubierta lateral','Vierteaguas'): paint(o,seal)
    if key=='Aislante de cubierta': paint(o,green)
    if key=='Difusor C3' and abs(o.location.y+12.53)<.1:
        o.data=o.data.copy()
        o.data.size=.48
        o.data.energy=.3
    if key=='Ladera':
        o.data=o.data.copy()
        for v in o.data.vertices:
            x,y,z=v.co
            a=1 if x>8 else -1
            u=abs(x-8)
            if u<6: continue
            # Un cañón oblicuo y una cresta quebrada, sin bloques repetidos.
            t=y+13+.31*(u-12)*a
            n=noise.noise((x*.32,y*.32,.76))
            wall=u-14-2.3*sin(.53*t)-n*1.5
            delta=exp(-((t-3*a)/6.2)**2)*exp(-((u-16)/7)**2)
            step=max(0,min(1,wall*1.65))
            v.co.z+=min(1,(u-6)/5)*(delta*(1.65+1.45*step+.55*n)+
                1.65*exp(-((u-25+.45*t)/3.6)**2)+.28*n)
        o.data.materials.clear()
        o.data.materials.append(rock)
        colors=o.data.color_attributes.new(name='Sedimento',type='FLOAT_COLOR',domain='POINT')
        for v,c in zip(o.data.vertices,colors.data):
            x,y,z=v.co
            t=max(0,min(1,(abs(x-8)-10)/17))
            k=.89+.09*sin(5*z+.26*y)+.07*cos(y+2*x)
            c.color=(k*(.65-.4*t),k*(.182-.08*t),k*(.082+.121*t),1)
        for p in o.data.polygons:
            p.use_smooth=True
            p.material_index=0
        o.data.update()

# Los módulos laterales descansan en las ménsulas existentes. Juntas horizontales.
for a in (-1,1):
    x=8+a*5.075
    profile('Placa dorsal',x,-10.114,1.27,4.72,.058,2.46,.16,seal)
    profile('Zócalo térmico',x,-10.172,.51,4.62,.051,.79,.12,green)
    profile('Capota',x,-10.172,2.31,4.62,.057,.29,.097,silver)
    for j in (-1,1):
        xx=x+1.16*j
        profile('Cerco exterior',xx,-10.172,1.536,2.27,.061,1.15,.18,silver)
        profile('Pleno',xx,-10.233,1.536,2.19,.009,1.072,.15,ink)
        for k in range(8):
            profile('Lama solar',xx,-10.242,1.084+k*.129,2.01,.049,.053,.024,green)
    profile('Guía de inspección',x,-10.223,.72,4.49,.014,.04,.017,ivory)

dest=out/'Alba.blend'
s.frame_set(10)
s.camera=s.objects['Mirador']
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s=bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
dg=bpy.context.evaluated_depsgraph_get()
print('TRIS',sum(len(o.evaluated_get(dg).data.loop_triangles) for o in s.objects if o.type=='MESH' and not o.hide_render))
for key,cam,f in [('frente','Niño',-45),('lateral','Mirador',10),('entrada','Umbral',10)]:
    s.frame_set(f)
    s.camera=s.objects[cam]
    s.render.filepath=str(out/(key+'.png'))
    bpy.ops.render.render(write_still=True)
