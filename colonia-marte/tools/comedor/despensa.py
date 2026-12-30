"""Atlas compartido y perfil basado en el envase aprobado de Jezero Harvest."""
from math import atan2, cos, sin, tau
from pathlib import Path

out = Path(__file__).resolve().parents[2]/'docs/capturas/comedor/laboratorio/prueba28'
products = ('Tomato','Peas','Carrot','Wheat','Berries','Kale')


def atlas():
    from PIL import Image
    from harvest import imprimir
    out.mkdir(exist_ok=True)
    image=Image.new('RGB',(1536,1152))
    for i,product in enumerate(products):
        tile=imprimir(product).resize((768,384),Image.Resampling.LANCZOS)
        image.paste(tile,(i%2*768,i//2*384))
    image.save(out/'Harvest.png')
    image.resize((768,576),Image.Resampling.LANCZOS).save(out/'coleccion.png')


def montar(out):
    import bpy,bmesh
    master=bpy.data.objects['Tomato_Harvest']
    # Leer las secciones de la referencia en vez de reconstruir los rebordes a ojo.
    rings=[]
    for v in list(master.data.vertices)[::32]:
        x,y,z=v.co
        rings.append((round(z-1.876,4),round(((x-11.07)**2+(y+9.5)**2)**.5,4)))
    assert len(rings)==14
    vertices,faces,attrs=[],[],[]

    def can(x,y,z,height,radius,angle,product,n):
        offset=len(vertices)
        # Conservar los engarces visibles; omitir dos ranuras de tapa fuera del piloto.
        profile=rings if n==32 else [rings[i] for i in (0,2,4,5,7,9,10,11)]
        for h,r in profile:
            for i in range(n):
                a=tau*(i/n-.5)-angle
                vertices.append((x-radius*r*sin(a)/.081,y+radius*r*cos(a)/.081,z+h*height/.291))
        for j in range(len(profile)-1):
            for i in range(n):
                a=offset+j*n+i
                b=offset+j*n+(i+1)%n
                faces.append((a,b,b+n,a+n))
                attrs.append((product,i,n) if profile[j]==rings[4] else None)
        faces.extend([tuple(reversed(range(offset,offset+n))),tuple(range(len(vertices)-n,len(vertices)))])
        attrs.extend([None,None])

    for center in (3.155,12.845):
        for side in (-1,1):
            for k,product in enumerate(('Kale','Tomato','Wheat'),-1):
                x=center+side*1.775+k*.24
                angle=-side*.665
                can(x,-9.5,1.876,.24 if k else .291,.081,angle,product,32 if abs(x-11.07)<.01 else 16)
    for x,h,product in zip((12.005,12.285,12.565,12.935,13.235),
                           (1.162,1.221,1.214,1.188,1.189),products):
        can(x,-9.515,.924,h+.03-.924,.116,atan2(12.24-x,1.515),product,20)
    geo=bpy.data.meshes.new('Jezero Harvest')
    geo.from_pydata(vertices,[],faces)
    geo.update()
    printed=bpy.data.materials['Harvest print']
    tex=next(node for node in printed.node_tree.nodes if node.type=='TEX_IMAGE')
    tex.image=bpy.data.images.load(str(out/'Harvest.png'))
    tex.image.pack()
    geo.materials.append(printed)
    geo.materials.append(bpy.data.materials['Harvest tin'])
    uv=geo.uv_layers.new()
    for face,attr in zip(geo.polygons,attrs):
        if not attr:
            face.material_index=1
            continue
        product,i,n=attr
        tile=products.index(product)
        face.use_smooth=True
        for k,idx in enumerate(face.loop_indices):
            u=(i+int(k in (1,2)))/n
            uv.data[idx].uv=((tile%2+.005+.99*u)/2,1-(tile//2+(.01 if k>=2 else .99))/3)
    bm=bmesh.new()
    bm.from_mesh(geo)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    assert len(bm.verts)-len(bm.edges)+len(bm.faces)==34
    bm.free()
    for name in ('Latas','Conservas','Tomato_Harvest'):
        bpy.data.objects.remove(bpy.data.objects[name],do_unlink=True)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new('Harvest',geo))
    print('HARVEST',sum(len(f.vertices)-2 for f in geo.polygons),'triangles')


if __name__=='__main__':
    atlas()
