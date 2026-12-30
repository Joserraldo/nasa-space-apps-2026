"""Estudio de relieve de C3. Blender -b --factory-startup -P tools/jezero.py -- v2"""
import json
import random
import sys
from math import sin, cos, hypot, exp
from pathlib import Path
import bpy
from mathutils import noise

sys.path.insert(0, str(Path(__file__).parent))
import escenarios as e


def smooth(t):
    t = max(0, min(1, t))
    return t*t*(3-2*t)


def elevation(x, y):
    r = hypot(x,y)
    if r <= 27:
        return 0
    def n(scale):
        return noise.noise((x/scale,y/scale,1.3))
    grain = n(4)+.44*n(1.6)
    fold = 5*n(16)+grain
    # Frente lobulado del delta, interrumpido por barrancos.
    edge = y-78-13*sin(x*.094)-fold*2
    delta = smooth((-x-12+fold)/32)*(13*smooth((edge+27)/34)+6*smooth(edge/4))
    delta *= 1+.27*n(23)-.36*exp(-((x+62+sin(.1*y)*4)/5)**2)
    # Testigo aislado con talud y una cornisa que se pierde al oeste.
    d = hypot((x-35+.28*(y-66))/1.65,y-66)+fold*.42
    butte = max(0,min(8,(24-d)*.55))+smooth((10-d)/1.9)*(2.8+.035*(x-35))
    ridge = 17*exp(-((x-105+.55*y+fold)/23)**2-((y-9)/67)**2)
    rim = smooth((r-103+fold)/65)*(12+10*n(58)+5*n(26)+fold*.45)
    base = 1.3*n(22)+.42*grain+.12*sin(.38*x+.85*y+n(11)*4)
    return smooth((r-27)/17)*(base+max(delta,butte,ridge,rim))


def terrain():
    e.s.render.resolution_x,e.s.render.resolution_y = 1440,810
    e.s.cycles.samples = 8
    e.section('Delta y borde del cráter')
    def axis(a,b):
        return [v for v in range(a,b) if abs(v)<110 or v%3==0]
    xs,ys = axis(-240,241),axis(-225,226)
    verts,faces = [],[]
    for j,y in enumerate(ys):
        for i,x in enumerate(xs):
            u,v = x+random.uniform(-.27,.27),y+random.uniform(-.27,.27)
            verts.append((9+.829*u-.56*v,-2+.56*u+.829*v,elevation(u,v)))
            if i and j:
                k,w = len(verts)-1,len(xs)
                faces.extend([(k-w-1,k-w,k),(k,k-1,k-w-1)])
    mesh = bpy.data.meshes.new('Cuenca')
    mesh.from_pydata(verts,[],faces)
    obj = bpy.data.objects.new('Jezero',mesh)
    e.group.objects.link(obj)
    m=e.mats[8].copy()
    m.name='Sedimentos'
    tree=m.node_tree
    shader=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
    colors=mesh.color_attributes.new(name='Arcilla',type='FLOAT_COLOR',domain='POINT')
    attr=tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name=colors.name
    tree.links.new(attr.outputs['Color'],shader.inputs['Base Color'])
    tree.links.new(attr.outputs['Alpha'],shader.inputs['Emission Strength'])
    shader.inputs['Emission Color'].default_value=(.95,.39,.23,1)
    mesh.materials.append(m)
    for v in mesh.vertices:
        x,y,z=v.co
        r=hypot(x-9,y+2)
        haze=smooth((r-62)/118)
        tone=.8+.13*noise.noise((x/11,y/11,3))+.07*sin(z*2+x*.07+y*.04)
        tone*=1-.57*smooth((.93-v.normal.z)*3)*smooth(z/5)
        colors.data[v.index].color=(.93*tone,.32*tone,.163*tone,.44*haze)
    for p in mesh.polygons:
        p.use_smooth=p.normal.z>.6
    bpy.context.view_layer.update()
    for i in range(520):
        x,y=random.uniform(-92,92),random.uniform(-48,93)
        if hypot(x-9,y+2)<20:
            continue
        hit,point,normal,_=obj.ray_cast((x,y,60),(0,0,-1))
        assert hit
        size=.09+random.random()**5*1.65
        o=e.part('Fragmento',8,*point,size,size*random.uniform(.36,.94),size*random.uniform(.38,.93),random.random()*6,n=5)
        o.rotation_euler.x=random.uniform(-.53,.53)
        o.rotation_euler.y=random.uniform(-.38,.38)


e.out=e.out.parent/'relieve'
e.out.mkdir(exist_ok=True)
e.exterior(json.loads((e.layouts/'colonies/c3.json').read_text()),'C3-'+sys.argv[-1],terrain)
scene=bpy.context.scene
scene.camera.location=(11,7,1.55)
scene.camera.rotation_euler=e.Vector((-.56,.829,.048)).to_track_quat('-Z','Y').to_euler()
scene.render.filepath=str(e.dest.with_name(e.dest.stem+'-valle.png'))
bpy.ops.render.render(write_still=True)
