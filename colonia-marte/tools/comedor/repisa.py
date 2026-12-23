"""Una repisa Jezero Harvest. Python dibuja; Blender monta sobre v28."""
from math import atan2, cos, sin, tau
from pathlib import Path
import sys

lab = Path(__file__).resolve().parents[2]/'docs/capturas/comedor/laboratorio'
out = lab/'prueba29'
out.mkdir(exist_ok=True)
atlas = out/'Repisa.png'


def draw(full=False):
    from PIL import Image, ImageDraw, ImageFont
    from random import Random
    rng=Random(127)
    sheet=Image.new('RGB',(2048 if full else 1024,1536))
    products=[
        ('Kale','#aac0a4','#193f35'),('Tomato','#f7ebce','#8e3024'),
        ('Wheat','#b35d43','#fff1cf'),('Peas','#d7dfaf','#254938'),
        ('Carrot','#f1cb93','#763927'),('Berries','#dcc0bc','#592741')]
    for i,(food,paper,ink) in enumerate(products if full else products[:3]):
        tile=Image.new('RGB',(1024,512),paper)
        d=ImageDraw.Draw(tile)

        def text(y,s,size,font):
            f=ImageFont.truetype('C:/Windows/Fonts/'+font+'.TTF',size)
            d.text((512,y),s,fill=ink,font=f,anchor='mm')

        text(87,'Jezero',44,'COOPBL')
        text(129,'H A R V E S T',17,'FRADMCN')
        text(408,food,42,'BOOKOSB')
        # El lote queda en el lateral, fuera del campo de lectura frontal.
        d.text((130,411),f'JH  /  0{i+1}    SOL 127',font=ImageFont.truetype(
            'C:/Windows/Fonts/FRADMCN.TTF',19),fill=ink)
        if food=='Tomato':
            for x,y,r in [(489,265,66),(551,294,44)]:
                for dx,dy,k,c in [(0,0,1,'#a03422'),(-.05,-.08,.92,'#d54224'),
                                  (-.18,-.22,.72,'#ec5e31')]:
                    u,v=x+r*dx,y+r*dy
                    d.ellipse((u-k*r,v-.9*k*r,u+k*r,v+.9*k*r),c)
                for _ in range(340):
                    a=rng.uniform(-.5,2.7)
                    t=r*rng.uniform(.63,.96)
                    d.point((x+t*cos(a),y+.9*t*sin(a)),'#ffab62')
                d.arc((x-.78*r,y-.62*r,x+.4*r,y+.64*r),198,232,paper,4)
                d.polygon([(x+r*cos(j*tau/10)*(.66 if j%2==0 else .22),
                            y-r*.68+r*sin(j*tau/10)*(.38 if j%2==0 else .14))
                           for j in range(10)],'#28553a')
            d.line([(489,220),(499,189),(517,181)],'#28553a',6)
            d.polygon([(498,199),(519,176),(555,182),(539,198),(516,202)],'#4c753b')
        elif food=='Wheat':
            for x,a,h in [(514,-.38,133),(507,.34,116),(517,.04,161)]:
                def p(u,v):
                    return x+u*cos(a)+v*sin(a),350+u*sin(a)-v*cos(a)
                d.line([p(0,0),p(0,h)],ink,3)
                for j in range(4):
                    for s in (-1,1):
                        v=h-93+j*20
                        d.polygon([p(u*s,v+t) for u,t in [(2,0),(14,6),(18,25),(6,18)]],
                                  ink if s<0 else '#f6c47d')
                        d.line([p(s*17,v+23),p(s*21,v+36)],ink,2)
        elif food=='Peas':
            d.arc((533,184,596,241),190,484,ink,5)
            d.polygon([(411,308),(450,264),(530,231),(577,198),(577,260),
                       (546,300),(495,323),(443,324)],'#376c3e')
            for x,y in [(450,296),(488,282),(524,261),(554,235)]:
                d.ellipse((x-19,y-19,x+19,y+19),'#a2bc53',ink,2)
                d.arc((x-12,y-12,x+12,y+13),194,269,'#ebefa9',4)
            d.line([(414,310),(458,324),(505,319),(551,293),(578,252)],'#799742',6)
        elif food=='Carrot':
            for x,y in [(485,239),(556,257)]:
                for dx,dy in [(-9,-48),(27,-63),(54,-31)]:
                    d.polygon([(x,y),(x+dx-9,y+dy+12),(x+dx,y+dy),
                               (x+dx+8,y+dy+11)],'#426845')
                d.polygon([(x-55,y+106),(x-26,y+3),(x-12,y-15),(x+18,y-13),
                           (x+31,y+12),(x+23,y+31)],'#bc4620')
                d.polygon([(x-55,y+106),(x-22,y+4),(x-10,y-10),(x+17,y-8)],'#ec7828')
                for j in range(3):
                    a,b=x-22-j*7,y+9+j*19
                    d.line((a,b,a+16,b+6),paper,3)
        elif food=='Berries':
            d.polygon([(520,248),(473,235),(443,194),(496,203)],'#406044')
            d.polygon([(520,248),(535,206),(579,188),(565,230)],'#647946')
            for x,y,r in [(482,259,39),(550,263,42),(513,308,40)]:
                d.ellipse((x-r,y-r,x+r,y+r),'#742549',ink,2)
                d.ellipse((x-r+3,y-r+3,x+r-11,y+r-12),'#a23556')
                d.arc((x-29,y-29,x+22,y+20),202,246,'#f59e98',4)
                d.polygon([(x+9+cos(tau*j/10)*(11 if j%2 else 5),
                            y-9+sin(tau*j/10)*(11 if j%2 else 5)) for j in range(10)],ink)
        else:
            for a,h in [(-.84,109),(.76,120),(-.13,163)]:
                def p(u,v):
                    return 512+u*cos(a)+v*sin(a),344+u*sin(a)-v*cos(a)
                for side,color in [(-1,'#306148'),(1,'#477942')]:
                    edge=[p(0,16)]
                    for j in range(1,31):
                        width=(29+4*sin(j*1.92))*sin(j*tau/60)**.53
                        edge.append(p(side*width,16+(h-16)*j/30))
                    d.polygon(edge,color)
                    for j in range(4):
                        v=h*(.28+.12*j)
                        d.line([p(0,v),p(18*side,v+16)],'#aec780',2)
                d.line([p(0,0),p(0,.92*h)],'#d5db95',3)
        sheet.paste(tile,(1024*(i//3),512*(i%3)))
    if full:
        folder=lab/'prueba30'
        folder.mkdir(exist_ok=True)
        sheet.resize((1536,1152),Image.Resampling.LANCZOS).save(folder/'MiniHarvest.png')
    else:
        sheet.save(atlas)


def mount(full=False):
    import bpy,bmesh
    if full:
        assert Path(bpy.data.filepath).stem=='Jezero-Comedor-juego-v29'
        return build(True)
    path=lab/'Jezero-Comedor-juego-v29.blend'
    assert Path(bpy.data.filepath).stem=='Jezero-Comedor-juego-v28' and not path.exists()
    mesh=bpy.data.objects['Harvest'].data
    bm=bmesh.new()
    bm.from_mesh(mesh)
    old=[v for v in bm.verts if abs(v.co.x-11.07)<.33]
    assert len(old)==32*14+2*16*8
    bmesh.ops.delete(bm,geom=old,context='VERTS')
    assert all(e.is_manifold for e in bm.edges)
    bm.to_mesh(mesh)
    bm.free()
    build(False)
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(path))
    assert bpy.data.images[atlas.name].packed_file
    for name,count in [('Harvest',14),('Harvest_Shelf',3)]:
        verify(name,count)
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


def build(full):
    import bpy
    vertices,faces,regions=[],[],[]
    # Diámetro y hombro diferenciados, conservando el apoyo y el espacio de la balda.
    def container(idx,x,r,h,neck,y,z0,angle,n):
        start=len(vertices)
        rings=[(0,.91),(.005,.98),(.013,.99),(.017,.98),(h-.044,.98),
               (h-.026,neck*.96),(h-.024,neck),(h-.008,neck),(h-.004,neck*.97),
               (h-.004,neck*.88),(h-.008,neck*.86)]
        for z,s in rings:
            for k in range(n):
                a=tau*(k/n-.5)-angle
                vertices.append((x-r*s*sin(a),y+r*s*cos(a),z0+z))
        for j in range(len(rings)-1):
            for k in range(n):
                a,b=start+j*n+k,start+j*n+(k+1)%n
                faces.append((a,b,b+n,a+n))
                regions.append((idx,k,j,n))
        faces.extend([tuple(reversed(range(start,start+n))),tuple(range(len(vertices)-n,len(vertices)))])
        regions.extend([None,None])
    shelves=[(11.07,.665)] if not full else [(1.38,.665),(4.93,-.665),(11.07,.665),(14.62,-.665)]
    for center,angle in shelves:
        for idx,(r,h,neck) in enumerate([(.089,.204,.95),(.08,.258,1),(.068,.282,.81)]):
            container(idx,center+(idx-1)*.24,r,h,neck,-9.5,1.876,angle,24 if center==11.07 else 16)
    if full:
        for idx,x,r,h,neck in [(1,12.005,.11,.268,1),(3,12.285,.113,.235,.94),
                               (4,12.565,.099,.31,.86),(2,12.935,.096,.294,.81),
                               (5,13.235,.114,.224,.98)]:
            container(idx,x,r,h,neck,-9.515,.924,atan2(12.24-x,1.515),20)
    geo=bpy.data.meshes.new('Harvest Shelf')
    geo.from_pydata(vertices,[],faces)
    geo.update()
    mat=bpy.data.materials['Harvest paper'] if full else bpy.data.materials['Harvest print'].copy()
    mat.name='Harvest paper'
    tex=next(t for t in mat.node_tree.nodes if t.type=='TEX_IMAGE')
    tex.image=bpy.data.images.load(str(lab/'prueba30/MiniHarvest.png' if full else atlas))
    tex.image.pack()
    metal=bpy.data.materials['Satin cap'] if full else bpy.data.materials['Harvest tin'].copy()
    metal.name='Satin cap'
    metal.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.43
    geo.materials.append(mat)
    geo.materials.append(metal)
    uv=geo.uv_layers.new()
    for face,region in zip(geo.polygons,regions):
        if not region or region[2] not in (2,3,4):
            face.material_index=1
            continue
        idx,k,j,n=region
        face.use_smooth=True
        for corner,loop in enumerate(face.loop_indices):
            u=(k+int(corner in (1,2)))/n
            v=(.98,.965,.04,.02)[j-2+int(corner>=2)]
            uv.data[loop].uv=((idx//3+u)/(2 if full else 1),1-(idx%3+v)/3)
    if full:
        for name in ('Harvest','Harvest_Shelf'):
            bpy.data.objects.remove(bpy.data.objects[name],do_unlink=True)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new('Harvest_Shelf',geo))


def verify(name,count):
    import bpy,bmesh
    bm=bmesh.new()
    bm.from_mesh(bpy.data.objects[name].data)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    assert len(bm.verts)-len(bm.edges)+len(bm.faces)==2*count
    print('CHECK',name,count)
    bm.free()


if __name__=='__main__':
    mount() if 'bpy' in sys.modules else draw('v30' in sys.argv)
