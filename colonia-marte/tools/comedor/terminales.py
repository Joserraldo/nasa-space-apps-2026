"""Generar las texturas con Python y aplicar en Blender sobre una copia de v7b."""
import math
import random
import sys
from pathlib import Path

out = Path(__file__).resolve().parents[2] / 'docs/capturas/comedor/laboratorio'
names = ('Huerto', 'Agua')


def texture(name):
    from PIL import Image, ImageDraw, ImageFont
    img = Image.new('RGB', (1920, 1080))
    d = ImageDraw.Draw(img)
    rng = random.Random(24)
    cyan, white, amber = '#60eee1', '#eefaff', '#ffbd65'
    water = name == 'Agua'
    for y in range(1080):
        t = math.sin(math.pi*y/1080)
        d.line((0,y,1920,y), (6, int(19+18*t), int(37+23*t)))

    def label(x,y,text,size,color=white,anchor='lm'):
        font = ImageFont.truetype('C:/Windows/Fonts/seguisb.ttf',size)
        d.text((x,y),text,font=font,fill=color,anchor=anchor)

    def plant(x,y,s,count):
        # Hojas curvadas: dos caras con luz distinta y nervaduras que siguen el pliegue.
        for i in sorted(range(count),key=lambda j:-abs(j-(count-1)/2)):
            angle = (i/(count-1)-.5)*(1.28 if count==2 else 2.42)
            length = s*(1-.24*abs(angle)) * rng.uniform(.89,1.1)
            if count>6 and abs(angle)<.4:
                length *= .79
            def point(u,v):
                width = math.sin(math.pi*u)**.68 * (.19+.15*u)
                width *= 1+.075*math.sin(31*u+i)
                a = length*(u*math.sin(angle)+v*width*math.cos(angle))
                b = length*(u*math.cos(angle)-v*width*math.sin(angle)+.21*u*(1-u))
                return (x+a,y-b)
            for j in range(70):
                u = j/70
                for side in (-1,1):
                    light = .5+.43*u+.08*math.sin(11*u+i)+.11*side
                    color = (int(190*light**2),int(231*light),int(95*light+12))
                    d.polygon([point(u,0),point(u,side),point((j+1)/70,side),point((j+1)/70,0)],color)
            for u in (.2,.34,.48,.62,.76):
                for side in (-1,1):
                    d.line([point(u,0),point(u+.16,side*.85)],'#a5d368',2)
            d.line([point(k/40,0) for k in range(40)],'#d2ed90',max(3,int(s*.013)))

    def arrow(x,y,sign):
        d.line([(x-17*sign,y-23),(x+7*sign,y),(x-17*sign,y+23)],white,9)

    d.line((90,156,1830,156),'#37607a',3)
    d.rounded_rectangle((90,72,112,116),9,cyan)
    label(142,92,'JEZERO    /    CULTIVO',46,cyan)
    label(1830,92,'02    AGUA' if water else '01    HUERTO',46,white,'rm')
    if water:
        label(92,321,'Riego',125)
        label(95,465,'Agua con',72,cyan)
        label(95,551,'nutrientes',72,cyan)
        # Circuito cerrado con impulsión desde el depósito y retorno por gravedad.
        d.rounded_rectangle((380,645,1660,914),58,outline='#267991',width=32)
        d.rounded_rectangle((380,645,1660,914),58,outline=cyan,width=8)
        for x in (663,837):
            arrow(x,657,1)
            arrow(x,899,-1)
        d.rounded_rectangle((140,725,574,963),52,'#123d5b',white,7)
        d.rounded_rectangle((159,793,555,943),35,'#137595')
        label(357,862,'Depósito',58,white,'mm')
        d.rounded_rectangle((976,592,1750,805),45,'#0e354b','#8edce3',7)
        for y in range(657,787):
            d.line((997,y,1729,y),(14,165-(y-657)//2,188-(y-657)//2))
        d.line((997,657,1729,657),cyan,6)
        for k in range(36):
            xx = 1360+rng.uniform(-86,86)
            drift = (xx-1360)*1.26
            points = [(xx+drift*j/40+9*math.sin(j*.34+k),573+j*5) for j in range(rng.randrange(24,42))]
            d.line(points,'#fff1bd',rng.randint(2,5))
        plant(1360,558,351,9)
        d.polygon([(1210,531),(1510,531),(1473,607),(1247,607)],'#58798d')
        d.rounded_rectangle((1183,519,1537,551),15,'#d3e2ee')
        label(1380,986,'El agua vuelve al depósito',49,cyan,'mm')
    else:
        label(92,272,'La lechuga',107)
        # Reservar el lateral que oculta la estantería al mirar desde la mesa.
        for i,(x,s,leaves,title) in enumerate([(301,131,2,'Brote'),(793,257,5,'Crecimiento'),(1340,417,11,'Cosecha')]):
            d.ellipse((x-218,680,x+218,789),'#123f51','#327e89',4)
            d.ellipse((x-156,705,x+156,758),'#0a202d')
            plant(x,716,s,leaves)
            d.rounded_rectangle((x-98,700,x+98,733),15,'#8ca8af')
            label(x,913,title,69,amber if i==2 else white,'mm')
        for x in (542,1010):
            arrow(x,645,1)
    img.save(out/f'{name}-v8b.png')


def apply():
    import bpy
    from mathutils import Vector
    base = out/'Jezero-Comedor-cultivo-v7b.blend'
    dest = out/'Jezero-Comedor-cultivo-v8b.blend'
    assert Path(bpy.data.filepath).samefile(base) and not dest.exists()
    def triangles():
        graph = bpy.context.evaluated_depsgraph_get()
        return sum(len(o.evaluated_get(graph).data.loop_triangles)
                   for o in bpy.context.scene.objects if o.type=='MESH' and not o.hide_render)
    before = triangles()
    for name in names:
        obj = bpy.data.objects['Arte_'+name]
        mat = obj.active_material.copy()
        obj.active_material = mat
        mat.name = 'Terminal '+name
        nodes = mat.node_tree.nodes
        tex, = [n for n in nodes if n.type=='TEX_IMAGE']
        tex.image = bpy.data.images.load(str(out/f'{name}-v8b.png'))
        tex.image.pack()
        shader = nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = .32
        shader.inputs['Specular IOR Level'].default_value = .18
        shader.inputs['Emission Strength'].default_value = .86
    bpy.context.scene.render.filepath = str(out/'mesa-v8b.png')
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(dest))
    scene = bpy.context.scene
    assert triangles()==before
    print('Mesh triangles before/after:',before,triangles(),flush=True)
    for name in names:
        obj = bpy.data.objects['Arte_'+name]
        tex, = [n for n in obj.active_material.node_tree.nodes if n.type=='TEX_IMAGE']
        assert tex.image.packed_file and tex.image.size[0]==1920
    bpy.ops.render.render(write_still=True)
    for name in names:
        obj = bpy.data.objects['Arte_'+name]
        center = obj.matrix_world @ (sum((v.co for v in obj.data.vertices),Vector())/len(obj.data.vertices))
        camera = scene.camera
        camera.location = center+Vector((.26,3.24,-.31))
        camera.rotation_euler = (center-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.lens = 36
        scene.render.filepath = str(out/f'{name}-detalle-v8b.png')
        bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    if 'bpy' in sys.modules:
        apply()
    else:
        for name in names:
            texture(name)
