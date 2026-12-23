"""Python y Blender: -- english para ambos monitores sobre v9."""
import math
import random
import sys
from pathlib import Path

folder = Path(__file__).resolve().parents[2]/'docs/capturas/comedor/laboratorio'
english = sys.argv[-1]=='english'
water = sys.argv[-1]=='riego' or english
version,base,station = ('v10','v9','Agua') if water else ('v9','v8b','Huerto')
def texture(station):
    suffix = '-en' if english else ''
    return folder/f'{station}-crayola-{version}{suffix}.png'


def draw(water):
    from PIL import Image, ImageDraw
    rng = random.Random(27)
    rand = rng.uniform
    sin, cos, pi = math.sin, math.cos, math.pi
    paper = (255,241,207)
    img = Image.new('RGB',(2048,1152),paper)
    pen = ImageDraw.Draw(img,'RGBA')
    blue,sky,red,gold = '194984','189ac7','da4524','f5a312'
    leaf,lime,forest = '4eaa37','bddb32','087343'

    def line(points,c=blue,w=5,passes=3):
        for _ in range(passes):
            path=[]
            for (x,y),(a,b) in zip(points,points[1:]):
                n=max(1,int(math.hypot(a-x,b-y)/4))
                for j in range(n):
                    path.append((2*(x+(a-x)*j/n+rand(-1.1,1.1)),2*(y+(b-y)*j/n+rand(-1.1,1.1))))
            path.append((2*a,2*b))
            pen.line(path,'#'+c+'88',max(1,int(w*rand(1,2.2))),joint='curve')

    def shape(p,c,edge=blue,slant=.45,step=4):
        # Barridos desiguales entre los bordes; se conserva la veta del papel.
        q=[(x,y+x*slant) for x,y in p]
        y=min(v for _,v in q)
        while y<max(v for _,v in q):
            hits=sorted(x+(y-v)*(a-x)/(b-v) for (x,v),(a,b) in zip(q,q[1:]+q[:1])
                        if min(v,b)<=y<max(v,b))
            for x,a in zip(hits[::2],hits[1::2]):
                line([(x+rand(-3,2),y-x*slant),((x+a)/2,y-(x+a)*slant/2+rand(-3,3)),
                      (a+rand(-2,4),y-a*slant)],c,rand(4,8),2)
            y+=rand(.55,1.3)*step
        if edge:
            line(p+[p[0]],edge,4)

    def oval(x,y,w,h,c,edge=blue):
        shape([(x+cos(i*pi/16)*w+rand(-1.5,1.5),y+sin(i*pi/16)*h+rand(-1.5,1.5))
               for i in range(32)],c,edge,step=2 if c=='f6b06f' else 4)

    # Alfabeto propio en papel cuadriculado imaginario.
    letters = {
        'M':'09 00 35 60 69','i':'23 29/20 21','p':'03 0c/04 23 43 55 48 29 09',
        'r':'03 09/05 23 43','m':'03 09/04 23 34 39/34 53 64 69',
        'e':'06 56 43 23 04 08 29 58','a':'53 23 04 07 19 38 54 59',
        'l':'10 19 29','c':'53 23 04 07 29 58','h':'00 09/05 23 43 55 59',
        'u':'03 08 29 48 53 59','g':'54 33 13 05 08 29 48 53 5b 3c 1b',
        'L':'00 09 59','n':'03 09/04 33 54 59','S':'60 31 11 03 24 55 68 49 09',
        'o':'33 14 06 18 39 58 54 33','2':'02 10 40 52 44 09 59','7':'00 60 29',
        'E':'60 00 09 69/04 44','s':'53 23 04 15 46 58 39 09',
        '8':'32 10 01 03 55 58 39 19 07 15 53 51 30 12',
        'y':'03 29 53/29 1b 0c','f':'50 30 21 29/04 44','t':'20 28 39 59/04 54',
        'W':'00 19 45 69 80','b':'00 09/05 33 54 58 39 09','k':'00 09/53 06 59',
    }

    def words(text,x,y,k,c):
        for ch in text:
            if ch==' ':
                x+=4*k
                continue
            paths=letters[ch].split('/')
            top=y+rand(-.5,.5)*k
            lean=rand(-.17,.09)
            for path in paths:
                line([(x+(int(a)+lean*int(b,16))*k,top+int(b,16)*k) for a,b in path.split()],c,k*.96)
            x+=(max(int(pair[0]) for path in paths for pair in path.split())+rand(2.3,3))*k

    def finish():
        grain(img,paper,rng)
        img.save(texture('Agua' if water else 'Huerto'))

    if water:
        words('Water goes back' if english else 'El agua regresa',82,35,6.8,blue)
        line([(507,119),(621,126),(747,120)],gold,6)
        for x,y in [(62,172),(319,158),(953,321),(901,77)]:
            shape([(x+18*cos(i*4*pi/5-1.5),y+18*sin(i*4*pi/5-1.5))
                   for i in range(5)],gold,gold)
        # El agua sale por la bomba y regresa por el conducto inferior.
        for points in ([(204,374),(267,374),(267,246),(507,243),(507,323)],
                       [(817,385),(814,470),(149,476),(149,405)]):
            line(points,blue,32,5)
            line(points,sky,21,5)
        for x,y,s in [(340,245,1),(438,243,1),(632,472,-1),(386,474,-1)]:
            line([(x-19*s,y-22),(x+10*s,y),(x-19*s,y+23)],red,9)
        shape([(62,307),(289,303),(281,428),(73,432)],'89d7e4')
        line([(66,336),(105,327),(144,336),(196,330),(242,337),(284,334)],sky,6)
        oval(201,380,32,31,gold,red)
        for i in range(3):
            a=i*2*pi/3
            line([(201,380),(201+21*cos(a),380+21*sin(a))],red,7)
        # Gota protagonista.
        shape([(176,144),(199,185),(233,226),(239,255),(224,281),(187,294),
               (151,289),(126,266),(124,239),(149,194)],sky)
        line([(140,237),(146,220),(157,207)],'fffaca',6)
        for x in (169,209):
            oval(x,237,4,6,blue)
        line([(171,258),(184,267),(199,265),(208,255)],blue,4)
        shape([(469,309),(875,306),(860,416),(478,418)],'76dbe0',blue,.13)
        line([(477,342),(548,336),(623,343),(722,337),(794,342),(867,335)],sky,5)
        for j in range(-3,4):
            x=680+j*10
            line([(x,302),(x+j*5,343),(x+j*13-7,369),(x+j*17,397)],'ae682d',4)
            line([(x+j*5,343),(x+j*10+12,354)],'ae682d',3)
        for j in (-2,2,-1,1,0):
            a=j*.62
            length=rand(127,161)
            def tip(t,v):
                return (680+length*(t*sin(a)+v*cos(a)),301+length*(-t*cos(a)+v*sin(a)))
            shape([tip(.5-.5*cos(i*pi/12),rand(.18,.32)*sin(i*pi/12))
                   for i in range(24)],(leaf,lime,'87c832')[j%3],forest,rand(-1,1),3)
            line([tip(0,0),tip(.86,0)],forest,4)
            for v in (-1,1):
                for t in (.32,.58):
                    line([tip(t,0),tip(t+.17,v*.15)],forest,2)
        line([(627,307),(730,305)],red,10)
        words('Leo   Sol 28',655,514,3.8,red)
        finish()
        return

    words('My first' if english else 'Mi primera',53,43,6.2,blue)
    words('lettuce' if english else 'lechuga',449 if english else 501,43,6.2,blue)
    line([(508,132),(589,128),(669,131),(759,126)],gold,6)
    for x,y,r in [(33,151,17),(353,147,13),(783,180,18),(946,147,16),(956,264,23),(469,156,14)]:
        shape([(x+r*cos(i*4*pi/5-1.5),y+r*sin(i*4*pi/5-1.5)) for i in range(5)],gold,gold)
    oval(867,155,47,45,sky)
    shape([(830,144),(847,119),(868,118),(861,141),(879,151),(860,169),(854,187),(844,162)],leaf,forest)
    shape([(896,144),(911,156),(896,183),(890,169),(885,155)],lime,forest)
    # Pequeña exploradora y su regadera.
    shape([(32,282),(98,267),(115,389),(40,406)],gold,red)
    shape([(91,399),(173,404),(164,491),(120,490),(125,444),(94,487),(52,478)],'a4d8df')
    for x,y in [(46,465),(118,477)]:
        shape([(x,y),(x+43,y+6),(x+66,y+25),(x+59,y+34),(x-7,y+24)],red)
    shape([(85,304),(176,307),(195,409),(66,416)],'c2e4e0')
    shape([(104,349),(159,346),(164,386),(100,388)],sky)
    for x in (115,137,151):
        oval(x,368,4,5,gold,red)
    shape([(174,312),(205,346),(244,311),(263,333),(219,384),(181,367)],'aad4de')
    oval(142,233,92,94,'9cdce8')
    oval(148,237,73,69,blue)
    oval(155,242,56,52,'f6b06f','803923')
    for x,y in [(107,221),(118,206),(134,194),(153,197),(174,193),(190,207)]:
        oval(x,y,13,12,'6d3726','73381e')
    for x in (143,182):
        oval(x,240,3,6,blue)
    line([(143,260),(154,267),(169,266),(178,257)],red,4)
    line([(65,215),(70,196),(86,179)],'fffdf1',8)
    oval(57,245,12,22,red)
    oval(267,297,32,29,'f0cc83',red)
    shape([(250,281),(308,262),(322,280),(367,256),(373,269),(331,307),(346,331),(273,352)],gold,red)
    oval(249,310,16,19,'8fd2e5')
    for x,y in [(380,290),(398,313),(370,328)]:
        shape([(x,y-9),(x-6,y+5),(x+2,y+10),(x+7,y+6)],sky,sky)
    # Canal de cultivo y tres etapas.
    shape([(336,419),(860,413),(837,499),(359,496)],'69cdd4',blue,.18)
    for x,s in [(410,49),(541,85),(733,144)]:
        for j in range(5):
            line([(x,427),(x+7*j-15,449),(x+12*j-24,462),(x+9*j-21,rand(468,491))],'fff1aa',3)
        for j in [-2,2,-1,1,0]:
            angle=j*.57
            length=s*rand(.82,1.12)
            def pt(t,w):
                return (x+length*(t*sin(angle)+w*cos(angle)),411+length*(-t*cos(angle)+w*sin(angle)))
            contour=[pt(0,0)]
            for k in range(1,24):
                t=k*pi/12
                contour.append(pt((1-cos(t))*.5,-sin(t)*rand(.16,.31)))
            shape(contour,[leaf,lime,'84c22b','51a735','9dcd32'][j+2],forest,rand(-1,1),3)
            line([pt(.02,0),pt(.43,.02),pt(.85,0)],forest,3)
            if s>60:
                for v in [-1,1]:
                    for u in (.35,.57):
                        line([pt(u,0),pt(u+.16,v*.15)],forest,2)
        line([(x-29,416),(x+29,416)],blue,8)
    for x,y in [(432,231),(575,182)]:
        line([(x,y),(x+32,y-21),(x+67,y-15),(x+87,y+2)],red,6)
        line([(x+84,y-24),(x+87,y+2),(x+61,y+3)],red,5)
    words('Luna   Sol 27',592,520,3.6,red)
    finish()
    if english:
        # La traducción solo sustituye el encabezado del piloto aprobado.
        original=Image.open(folder/'Huerto-crayola-v9.png').convert('RGB')
        original.paste(img.crop((0,0,1600,243)),(0,0))
        original.save(texture('Huerto'))


def grain(img,paper,rng):
    # Grano de cera y fibras sin añadir geometría a la escena.
    pixels=img.load()
    for y in range(img.height):
        for x in range(img.width):
            color=pixels[x,y]
            noise=rng.randrange(-10,8)
            if color==paper:
                pixels[x,y]=tuple(min(255,c+noise) for c in paper)
            else:
                f=rng.random()**8*.87
                pixels[x,y]=tuple(max(0,min(255,int(c+(p-c)*f)+noise)) for c,p in zip(color,paper))


def render():
    import bpy
    from mathutils import Vector
    dest=folder/f'Jezero-Comedor-cultivo-{version}.blend'
    assert Path(bpy.data.filepath).samefile(folder/f'Jezero-Comedor-cultivo-{base}.blend')
    assert not dest.exists()
    targets=('Agua','Huerto') if english else (station,)
    for name in targets:
        obj=bpy.data.objects['Arte_'+name]
        mat=obj.active_material.copy()
        obj.active_material=mat
        mat.name='Cuaderno de Leo' if name=='Agua' else 'Cuaderno de Luna'
        nodes=mat.node_tree.nodes
        tex,=[n for n in nodes if n.type=='TEX_IMAGE']
        tex.image=bpy.data.images.load(str(texture(name)))
        tex.image.pack()
        shader=nodes.get('Principled BSDF')
        shader.inputs['Emission Strength'].default_value=.28
    bpy.context.scene.render.filepath=str(folder/f'mesa-{version}.png')
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(dest))
    scene=bpy.context.scene
    for name in targets:
        obj=scene.objects['Arte_'+name]
        tex,=[n for n in obj.active_material.node_tree.nodes if n.type=='TEX_IMAGE']
        assert tex.image.packed_file and tex.image.size[0]==2048 and tex.image.name==texture(name).name
    dg=bpy.context.evaluated_depsgraph_get()
    print('Mesh triangles:',sum(len(o.evaluated_get(dg).data.loop_triangles) for o in scene.objects
                               if o.type=='MESH' and not o.hide_render))
    bpy.ops.render.render(write_still=True)
    for name in targets:
        obj=scene.objects['Arte_'+name]
        center=obj.matrix_world @ (sum((v.co for v in obj.data.vertices),Vector())/len(obj.data.vertices))
        camera=scene.camera
        camera.location=center+Vector((.26,3.24,-.31))
        camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.lens=36
        scene.render.filepath=str(folder/f'{name}-detalle-{version}.png')
        bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    if 'bpy' in sys.modules:
        render()
    else:
        draw(water)
        if english:
            draw(False)
