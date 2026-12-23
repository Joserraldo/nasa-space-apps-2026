"""Atlas de envases y esmaltes. Generar con Python y aplicar en Blender desde motor24."""
from pathlib import Path

def atlas(out):
    from PIL import Image, ImageDraw
    out.mkdir(exist_ok=True)
    img=Image.new('RGB',(1024,512),'#ffefce')
    ink='#213449'
    cream='#fff1cf'
    for i,color in enumerate(['#08736d','#c44820','#45528c','#10818a','#fcc369','#21415a','#bb4625',cream]):
        tile=Image.new('RGB',(256,256),color)
        d=ImageDraw.Draw(tile)
        if i<4:
            d.rectangle((0,0,255,23),ink if i<3 else cream)
            d.rectangle((0,226,255,255),cream)
            for y in (35,214):
                d.line((0,y,255,y),cream,4)
            d.ellipse((51,49,205,203),cream)
            if i==0:
                for x,y in [(104,126),(148,116),(130,101)]:
                    d.ellipse((x-19,y-36,x+19,y+32),'#539041')
                    d.line((x,y-15,128,172),'#175a3c',6)
            if i==1:
                d.ellipse((76,85,180,179),'#e64c2b')
                d.polygon([(128,98),(89,83),(119,87),(132,62),(135,87),(167,83),(147,100),(155,114)],'#227456')
                d.arc((88,103,149,165),183,242,'#ffbe70',7)
            if i==2:
                d.line((128,73,128,180),'#ad5c19',6)
                for y in (94,120,146):
                    for s in (-1,1):
                        d.polygon([(128,y+15),(128+s*30,y-8),(128+s*32,y+9),(128+s*8,y+22)],'#db8623')
            if i==3:
                d.polygon([(128,69),(92,127),(164,127)],'#1386a4')
                d.ellipse((92,97,164,170),'#1386a4')
                d.arc((101,106,154,159),103,170,cream,6)
        img.paste(tile,(256*(i%4),256*(i//4)))
    img.resize((512,256),Image.Resampling.LANCZOS).save(out/'vajilla.png')

def aplicar(out):
    import bpy
    mat=bpy.data.materials.new('Vajilla esmaltada')
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.31
    tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(out/'vajilla.png'))
    tex.image.pack()
    mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])

    def pintar(name,selector):
        mesh=bpy.data.objects[name].data
        assert mesh.users==1
        slot=len(mesh.materials)
        mesh.materials.append(mat)
        layer=mesh.uv_layers.active or mesh.uv_layers.new()
        for face in mesh.polygons:
            region=selector(*face.center,face.material_index)
            if region is None:
                continue
            face.material_index=slot
            for idx in face.loop_indices:
                u=v=.5
                if isinstance(region,int):
                    tile=region
                else:
                    tile,cx,r,bottom,height=region
                    p=mesh.vertices[mesh.loops[idx].vertex_index].co
                    u=.5+.47*(p.x-cx)/r
                    v=.96-.92*(p.z-bottom)/height
                layer.data[idx].uv=((tile%4+u)/4,1-(tile//4+v)/2)
        assert any(f.material_index==slot for f in mesh.polygons),name
        if all(f.material_index==slot for f in mesh.polygons):
            mesh.materials.clear()
            mesh.materials.append(mat)
            for f in mesh.polygons:
                f.material_index=0
        mesh.update()

    centers=[x+s*1.775 for x in (3.155,12.845) for s in (-1,1)]
    def envase(x,y,z,m):
        group=min(centers,key=lambda c:abs(c-x))
        k=round((x-group)/.24)
        if m==3:return 5
        return (k+1,group+k*.24,.08,1.876,.211 if k else .265)

    pintar('Latas',envase)
    pintar('Conservas',lambda x,y,z,m: None if m==0 else (7 if m==1 else 6))
    pintar('Surtidor_Aluminio',lambda *args:(3,1.495,.087,.988,.181))
    pintar('Surtidor_Cobre',lambda *args:4)
    pintar('Cocina_Ceramica',lambda x,y,z,m: (5 if z<2.40 else 4 if z<2.46 else 7)
           if 2.32<z<2.56 and abs(y+9.512)<.105 and min(abs(x-c) for c in centers)<.35 else None)
    pintar('Servicio_Ceramica',lambda x,y,z,m: (3 if x<5 else 4)
           if x<4.7 or x>7.2 else (7 if z>.903 else 5))
    pintar('Servicio_Aluminio',lambda x,y,z,m: 5 if abs(x-5.84)<.1 else 4 if x<4.7 or x>7.18 else None)
    pintar('Servicio_Cobre',lambda x,y,z,m:6 if abs(x-5.84)<.1 else 4)
    pintar('Servicio_Goma',lambda *args:5)

if __name__=='__main__':
    atlas(Path(__file__).resolve().parents[2]/'docs/capturas/comedor/laboratorio/prueba26')
