"""Cinco conservas de una pieza. Ejecutar primero con Python para pintar el atlas."""
from math import sin,cos,tau
from pathlib import Path


def etiquetas(out):
    from PIL import Image,ImageDraw
    out.mkdir(exist_ok=True)
    atlas=Image.new('RGB',(1024,640))
    for j,color in enumerate(['#bb4934','#428479','#d37b28','#597198','#8a5060']):
        tile=Image.new('RGB',(1024,128),color)
        d=ImageDraw.Draw(tile)
        crema='#fff4da'
        for y in (9,117):
            d.line((0,y,1024,y),crema,3)
        for x in range(0,1024,32):
            d.line((x,24,x+8,24),crema,2)
        d.ellipse((464,16,560,112),crema)
        for x in (405,619):
            for y,w in [(55,60),(65,43),(75,30)]:
                d.line((x-w/2,y,x+w/2,y),crema,3)
        if j==0:
            d.ellipse((483,43,541,96),'#d44e34')
            d.polygon([(492,37),(507,42),(514,29),(518,43),(534,37),(519,53),(505,51)],'#49744a')
        elif j==1:
            d.ellipse((478,46,546,87),color)
            for x in (492,512,532):
                d.ellipse((x-8,58,x+8,74),'#c3d56a')
        elif j==2:
            d.polygon([(512,98),(490,49),(532,49)],'#ec8023')
            for x in (496,512,528):
                d.line((512,49,x,29),'#468554',6)
        elif j==3:
            d.line((512,94,512,36),color,4)
            for y in (46,61,76):
                for side in (-1,1):
                    x=512+side*11
                    d.ellipse((x-9,y-7,x+9,y+6),'#c78c38')
        else:
            for x,y in [(500,57),(524,57),(512,79)]:
                d.ellipse((x-13,y-13,x+13,y+13),color)
            d.ellipse((511,31,533,44),'#437747')
        atlas.paste(tile,(0,j*128))
    atlas.save(out/'despensa.png')


def reconstruir(out):
    import bpy,bmesh
    # El límite cae en el espacio vacío entre la bandeja y la primera lata.
    for mat in ['Titanio','Salvia','Ceramica']:
        geo=bpy.data.objects['Reserva_'+mat].data
        assert geo.users==1
        bm=bmesh.new()
        bm.from_mesh(geo)
        corte=11.86
        remove=[v for v in bm.verts if v.co.x>corte]
        assert remove and all(all(v.co.x>corte for v in e.verts) for v in remove for e in v.link_edges)
        bmesh.ops.delete(bm,geom=remove,context='VERTS')
        assert bm.verts
        bm.to_mesh(geo)
        bm.free()
    for name in ['Reserva_Cobre','Arte_Control']:
        bpy.data.objects.remove(bpy.data.objects[name],do_unlink=True)
    label=bpy.data.materials.new('Despensa')
    label.use_nodes=True
    nodes=label.node_tree.nodes
    tex=nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(out/'despensa.png'))
    tex.image.pack()
    label.node_tree.links.new(tex.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
    geo=bpy.data.meshes.new('Conservas')
    for mat in (label,bpy.data.materials['Aluminio'],bpy.data.materials['Cobre']):
        geo.materials.append(mat)
    verts,faces,attrs=[],[],[]
    n=20
    for j,(x,h) in enumerate(zip((12.005,12.285,12.565,12.935,13.235),(1.162,1.221,1.214,1.188,1.189))):
        start=len(verts)
        rings=[(.924,.098),(.935,.11),(.952,.11),(h-.029,.11),(h-.014,.104),
               (h,.104),(h,.116),(h+.022,.116),(h+.03,.107)]
        for z,r in rings:
            for i in range(n):
                a=tau*i/n
                verts.append((x+r*sin(a),-9.515-r*cos(a),z))
        for k,mat in enumerate([1,1,0,1,1,2,2,2]):
            for i in range(n):
                a=start+k*n+i
                b=start+k*n+(i+1)%n
                faces.append((a,b,b+n,a+n))
                attrs.append((mat,i,j,k!=5))
        faces.extend([tuple(reversed(range(start,start+n))),tuple(range(len(verts)-n,len(verts)))])
        attrs.extend([(1,0,j,False),(2,0,j,False)])
    geo.from_pydata(verts,[],faces)
    geo.update()
    uv=geo.uv_layers.new(name='UVMap')
    for p,(mat,i,j,smooth) in zip(geo.polygons,attrs):
        p.material_index=mat
        p.use_smooth=smooth
        for k,idx in enumerate(p.loop_indices):
            uv.data[idx].uv=((i+int(k in (1,2)))/n,1-(j+(.03 if k>=2 else .97))/5)
    bm=bmesh.new()
    bm.from_mesh(geo)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    assert sum(f.material_index==0 for f in bm.faces)==5*n
    bm.free()
    bpy.context.scene.collection.objects.link(bpy.data.objects.new('Conservas',geo))


if __name__=='__main__':
    etiquetas(Path(__file__).resolve().parents[2]/'docs/capturas/comedor/laboratorio/prueba25')
