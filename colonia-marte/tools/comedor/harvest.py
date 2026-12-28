"""Piloto aislado: imprimir con Python y montar con Blender sobre una copia de v26."""
from pathlib import Path
from math import sin, cos, tau
import sys

lab = Path(__file__).resolve().parents[2]/'docs/capturas/comedor/laboratorio'
out = lab/'prueba27'
out.mkdir(exist_ok=True)
label = out/'Jezero-Harvest.png'


def imprimir(product='Tomato'):
    from PIL import Image, ImageDraw, ImageFont
    from random import Random
    rng = Random(73)
    paper, gold = '#ffebbc','#ffa93d'
    ink,red = {
        'Tomato':('#103d40','#ac3024'), 'Peas':('#125447','#a8492b'),
        'Carrot':('#732930','#b43b12'), 'Wheat':('#213962','#a94b1f'),
        'Berries':('#502451','#9c2443'), 'Kale':('#123e50','#287645'),
    }[product]
    image = Image.new('RGB',(1024,512),paper)
    d = ImageDraw.Draw(image)

    def text(x,y,s,size,color=ink,font='FRADMCN'):
        f = ImageFont.truetype(f'C:/Windows/Fonts/{font}.TTF',size)
        d.text((x,y),s,font=f,fill=color,anchor='mm')

    def star(x,y,r,color):
        d.polygon([(x+cos(i*tau/8)*(r if i%2==0 else r*.28),
                    y+sin(i*tau/8)*(r if i%2==0 else r*.28)) for i in range(8)],color)

    # Paisaje continuo a dos tintas, con el sol tras el invernadero.
    d.ellipse((528,152,688,312),gold)
    for i in range(7):
        y=218+i*11
        d.line((525,y,690,y),paper,i+1)
    for x,y,r in [(357,123,11),(680,104,6),(655,139,13),(392,173,6),(729,168,5)]:
        star(x,y,r,red)
    for level,color in enumerate(('#ea8451','#ba4531','#762830',ink)):
        points=[(x,245+level*38+18*sin(tau*x/256+level)+11*cos(tau*x/128)+rng.uniform(-4,4))
                for x in range(0,1025,8)]
        d.polygon(points+[(1024,512),(0,512)],color)
    for x,y,r in [(326,291,46),(383,292,25),(678,286,34)]:
        d.pieslice((x-r,y-r,x+r,y+r),180,360,paper,ink,3)
        for w in [r//3,2*r//3]:
            d.arc((x-w,y-r,x+w,y+r),180,360,ink,2)
        d.line((x-r,y,x+r,y),ink,4)
    for i in range(260):
        x,y=rng.randrange(1024),rng.randrange(307,360)
        d.line((x,y,x+rng.randrange(2,18),y),gold,1)

    def leaf(x,y,a,length):
        def p(u,v):
            return x+length*(u*cos(a)-v*sin(a)),y+length*(u*sin(a)+v*cos(a))
        edge=[(0,0),(.21,-.19),(.3,-.13),(.46,-.275),(.53,-.21),(.72,-.23),(1,0)]
        for sign,c in [(-1,'#105143'),(1,'#438449')]:
            d.polygon([p(u,v*sign) for u,v in edge],c)
            for j in (.24,.42,.61):
                d.line([p(j,0),p(j+.19,-.15*sign)],'#95ae50',2)
        d.line([p(0,0),p(.93,0)],'#d2c96d',2)

    def tomato(x,y,r):
        for dx,dy,scale,c in [(0,0,1.05,ink),(0,0,1,'#9e2021'),(-.06,-.09,.92,'#e13c23'),
                              (-.18,-.23,.68,'#ff5b29')]:
            a,b,s=x+dx*r,y+dy*r,r*scale
            d.ellipse((a-s,b-s*.93,a+s,b+s*.93),c)
        for _ in range(700):
            a=rng.uniform(-.5,2.9)
            t=r*rng.uniform(.66,.96)
            u,v=x+t*cos(a),y+t*.92*sin(a)
            d.point((u,v),rng.choice([gold,red,'#ff7950']))
        d.arc((x-r*.81,y-r*.68,x+r*.38,y+r*.7),198,239,paper,max(3,int(r*.07)))
        d.ellipse((x-r*.69,y-r*.09,x-r*.60,y),gold)
        for i in range(5):
            leaf(x,y-r*.77,i*tau/5+.26,r*(.62 if i!=1 else .34))

    def seed(x,y,r,colors):
        for c,offset,scale in zip(colors,(0,0,-.13,-.34),(1,.91,.71,.18)):
            a,b,s=x+offset*r,y+offset*r,r*scale
            d.ellipse((a-s,b-s,a+s,b+s),c)

    if product=='Tomato':
        leaf(496,272,-2.58,118)
        leaf(520,262,-.68,122)
        leaf(538,298,.23,107)
        leaf(483,272,-1.89,96)
        tomato(485,280,91)
        tomato(567,315,58)
    elif product=='Peas':
        leaf(527,263,-1.92,100)
        leaf(530,268,-1.04,108)
        for i in range(2):
            x,y=386+i*38,282+i*53
            d.polygon([(x,y),(x+26,y-44),(x+154,y-59),(x+236,y-98),
                       (x+201,y-34),(x+138,y+16),(x+52,y+31)],'#0d4434',ink,4)
            for j in range(4):
                seed(x+40+j*43,y-17-j*j*4,25,(ink,'#6fa635','#b6d454',paper))
            d.line([(x,y),(x+52,y+25),(x+137,y+8),(x+200,y-39),(x+236,y-98)],'#72ac46',9)
    elif product=='Carrot':
        for x,y in [(485,231),(555,259)]:
            for a in (-2,-1.28,-.56,-.12):
                leaf(x+20,y,a,73)
            d.polygon([(x-68,y+110),(x-34,y-4),(x-7,y-26),(x+32,y-28),
                       (x+55,y-5),(x+41,y+34)],'#cc4617','#752529',5)
            d.polygon([(x-64,y+104),(x-30,y-2),(x,y-21),(x+35,y-16)],'#ff8b19')
            for j in range(4):
                u,v=x-24-9*j,y+18*j
                d.line((u,v,u+19,v+8),paper,4)
    elif product=='Wheat':
        for x,y,a in [(503,355,-.48),(508,359,.51),(517,369,.05)]:
            def stalk(u,v):
                return (x+u*cos(a)+v*sin(a),y+u*sin(a)-v*cos(a))
            d.line([stalk(0,0),stalk(0,191)],ink,6)
            for j in range(5):
                for s in (-1,1):
                    h=39+j*24
                    d.line([stalk(23*s,h+29),stalk(31*s,h+52)],ink,3)
                    grain=[stalk(s*u,h+v) for u,v in ((0,0),(20,6),(29,36),(9,26))]
                    d.polygon(grain,'#ffb324',ink,3)
                    d.line([stalk(s*8,h+10),stalk(s*23,h+28)],paper,3)
    elif product=='Berries':
        for a in (-2.74,-2,-1.11,-.35):
            leaf(503,264,a,111)
        for x,y,r in [(474,266,54),(558,253,48),(432,317,39),(573,314,51),(506,313,56)]:
            seed(x,y,r,('#32173b','#731743','#cc3052','#ffb48b'))
            star(x+9,y-17,14,ink)
    else:
        for a in (-2.94,-.2,-2.48,-.75,-1.61):
            for j in range(5):
                u=62+j*19
                x,y=512+u*cos(a),336+u*sin(a)
                seed(x,y,34,(ink,'#29764b','#6ba243','#96c454'))
            leaf(512,357,a,157)
    for y,w,c in [(0,12,ink),(16,4,red),(378,4,gold),(468,3,gold),(489,23,red)]:
        d.rectangle((0,y,1023,y+w-1),c)
    text(512,76,'Jezero',74,ink,'COOPBL')
    text(512,138,'H A R V E S T',29,red)
    text(512,421,product,60,paper,'COOPBL')
    for x in (365,659):
        star(x,421,13,gold)
    for x in (182,842):
        d.ellipse((x-69,59,x+69,197),outline=ink,width=4)
        d.ellipse((x-62,66,x+62,190),outline=red,width=2)
        text(x,99,'JEZERO',20)
        text(x,130,'03',39,red,'COOPBL')
        text(x,162,'COLONY',18)
        text(x,413,'GREENHOUSE  01',25,paper)
        text(x,445,'•   SOL  127   •',18,gold)
    for x in (0,1023):
        d.line((x,0,x,511),ink,7)
    pixels=image.load()
    for y in range(512):
        for x in range(1024):
            n=int(rng.gauss(0,6))
            pixels[x,y]=tuple(max(0,min(255,v+n)) for v in pixels[x,y])
    return image


def montar():
    import bpy, bmesh
    target=lab/'Jezero-Comedor-juego-v27.blend'
    assert Path(bpy.data.filepath).stem=='Jezero-Comedor-juego-v26' and not target.exists()
    x,y,z=11.07,-9.5,1.876
    mesh=bpy.data.objects['Latas'].data
    bm=bmesh.new()
    bm.from_mesh(mesh)
    old=[v for v in bm.verts if abs(v.co.x-x)<.081]
    assert len(old)==128 and all(abs(v.co.y-y)<.081 for v in old)
    bmesh.ops.delete(bm,geom=old,context='VERTS')
    bm.to_mesh(mesh)
    bm.free()
    # Un solo cascarón cerrado: engarces, cuello y tapa empotrada.
    profile=[(0,.072),(.004,.08),(.012,.081),(.016,.079),(.022,.079),
             (.259,.079),(.265,.079),(.271,.081),(.286,.081),(.291,.078),
             (.291,.073),(.285,.071),(.285,.063),(.282,.061)]
    n=32
    verts=[]
    faces=[]
    for h,r in profile:
        for i in range(n):
            a=tau*(i/n-.5)-.665
            verts.append((x-r*sin(a),y+r*cos(a),z+h))
    for j in range(len(profile)-1):
        for i in range(n):
            a,b=j*n+i,j*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))])
    can=bpy.data.meshes.new('Jezero Harvest')
    can.from_pydata(verts,[],faces)
    can.update()
    bpy.context.scene.collection.objects.link(bpy.data.objects.new('Tomato_Harvest',can))
    for name,color,metal,rough in [('Harvest print',(1,1,1,1),0,.54),
                                    ('Harvest tin',(.57,.48,.34,1),.78,.29)]:
        mat=bpy.data.materials.new(name)
        mat.use_nodes=True
        tree=mat.node_tree
        bs=tree.nodes.get('Principled BSDF')
        bs.inputs['Metallic'].default_value=metal
        bs.inputs['Roughness'].default_value=rough
        bs.inputs['Base Color'].default_value=color
        if not metal:
            tex=tree.nodes.new('ShaderNodeTexImage')
            tex.image=bpy.data.images.load(str(label))
            tex.image.pack()
            tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
        can.materials.append(mat)
    uv=can.uv_layers.new()
    for f in can.polygons:
        j,i=divmod(f.index,n)
        f.material_index=0 if j==4 else 1
        f.use_smooth=j==4
        if j==4:
            for k,idx in enumerate(f.loop_indices):
                uv.data[idx].uv=((i+int(k in (1,2)))/n,int(k>=2))
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(target))
    assert bpy.data.images[label.name].packed_file
    for name in ('Latas','Tomato_Harvest'):
        bm=bmesh.new()
        bm.from_mesh(bpy.data.objects[name].data)
        assert all(e.is_manifold for e in bm.edges) and bm.calc_volume(signed=True)>0
        print('CHECK',name,len(bm.faces),flush=True)
        bm.free()
    for o in bpy.context.scene.objects:
        o.hide_set(False)
        o.hide_render=False
        o.select_set(o.type=='FONT')
        if o.type=='FONT':
            bpy.context.view_layer.objects.active=o
    bpy.ops.object.convert(target='MESH')
    for o in bpy.context.scene.objects:
        o.select_set(o.type=='MESH' and not o.name.startswith('Caja_'))
    bpy.ops.export_scene.gltf(filepath=str(out/'piloto.glb'),use_selection=True,
                              export_format='GLB',export_apply=True,export_animations=False)


if __name__=='__main__':
    montar() if 'bpy' in sys.modules else imprimir().save(label)
