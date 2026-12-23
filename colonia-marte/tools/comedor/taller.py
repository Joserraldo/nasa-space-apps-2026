"""Secciones en metros (x, fondo, altura). El cambio de mano ocurre al emitir la malla."""
from math import pi, tau, sin, cos, sqrt
from mathutils import Vector
import bpy
import numpy as np

parts = {}
materials = {}
section = "Casco"
rng = np.random.default_rng(2045)


def image(name, pixels):
    h, w = pixels.shape[:2]
    img = bpy.data.images.new(name, width=w, height=h, alpha=False)
    img.colorspace_settings.name = 'sRGB' if name.endswith('Base Color') else 'Non-Color'
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = pixels.clip(.001, 1)
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


def paint(name, color, metal=0, rough=.55, pattern=None, emission=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = tree.nodes.get("Principled BSDF")
    rgb = np.array(color) ** 2.2
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = rough
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*rgb, 1)
        bsdf.inputs["Emission Strength"].default_value = emission
    if pattern:
        y, x = np.mgrid[:256, :256]
        if pattern in ('piso','fresno'):
            y,x=np.mgrid[:512,:1024]
        grain = rng.normal(0, .06, x.shape)
        if pattern == 'tejido':
            grain += .17*cosmap(x*2+y)*cosmap(y*1.55)+.1*cosmap(x*3.14)
        elif pattern == 'fresno':
            wave = y + 2*cosmap(x*.019)+6*cosmap(y*.073+x*.006)
            grain += .075*cosmap(wave*.65)+.045*cosmap(wave*2.5)
        elif pattern == 'metal':
            grain += rng.normal(0,.065,(256,1))
        elif pattern == 'arena':
            grain += rng.normal(0,.17,x.shape)+rng.normal(0,.054,(32,32)).repeat(8,0).repeat(8,1)
        # AO de contacto sobre las superficies receptoras, también en equipos sin SSAO.
        ao = np.ones(x.shape)
        if pattern in ('piso','fresno'):
            if pattern=='piso':
                X,D=x/64,10-y/51.2
                contacts=[(6,2.1,2.43,1.08,.65),(5.65,.88,2.67,.64,.93),(10,1.55,1.75,1.13,.92)]
                for cx in [5,7]:
                    contacts.extend([(cx,3.2,.52,.52,.62),(cx,3.2,.31,.31,.91),(cx,2.1,.41,.41,.94)])
            else:
                X,D=4+x/256,3.1-y/256
                contacts=[(5,2.36,.135,.135,.76),(6.96,2.32,.135,.135,.76),(6.4,1.87,.135,.135,.76),
                          (4.58,2.19,.074,.074,.89),(7.31,1.94,.074,.074,.89),(5.84,2.01,.092,.092,.89)]
            for cx,d,w,h,strength in contacts:
                ao *= 1-strength*np.exp(-(((X-cx)/w)**2+((D-d)/h)**2)**2)
        for i, (socket, pixels) in enumerate([
            ("Base Color", (rgb*((1+grain)*ao)[:,:,None]).clip(.0001,1)**(1/2.2)),
            ("Roughness", (rough-grain[:,:,None]*.52))
        ]):
            tex = tree.nodes.new("ShaderNodeTexImage")
            tex.location = (-620, 320-350*i)
            tex.image = image(name+socket, pixels)
            tree.links.new(tex.outputs[0], bsdf.inputs[socket])
    materials[name] = mat
    return name


cosmap, sinmap = np.cos, np.sin


def mesh(mat, points, faces, smooth=False):
    verts, polys, curved = parts.setdefault((section,mat), ([],[],[]))
    offset = len(verts)
    verts.extend((x,-d,h) for x,d,h in points)
    for face in faces:
        polys.append([offset+i for i in reversed(face)])
        curved.append(smooth and len(face) <= 4)


def loft(mat, rows, caps=True, smooth=True, closed=False):
    n = len(rows[0])
    faces = []
    for j in range(len(rows)-1+int(closed)):
        a, b = j*n, ((j+1)%len(rows))*n
        for i in range(n):
            k = (i+1)%n
            faces.append((a+i,a+k,b+k,b+i))
    if caps:
        faces.extend([tuple(reversed(range(n))),tuple(range((len(rows)-1)*n,len(rows)*n))])
    mesh(mat, [p for row in rows for p in row], faces, smooth)


def rect(w,d,r,n=4):
    r = min(r,w*.499,d*.499)
    return [(sx*(w/2-r)+r*cos(a),sy*(d/2-r)+r*sin(a))
            for j,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)])
            for i in range(n+1) for a in [(j+i/n)*pi/2]]


def slab(m,x,d,z,w,l,h,r=.015,front=False,n=3):
    bevel = min(r*.55,h*.32,l*.16,w*.16,.018)
    rows = []
    for dz,cut in [(-h/2,bevel),(-h/2+bevel,0),(h/2-bevel,0),(h/2,bevel)]:
        rows.append([(x+u,d-dz,z+v) if front else (x+u,d+v,z+dz)
                     for u,v in rect(w-2*cut,l-2*cut,r-cut,n)])
    loft(m, rows, smooth=False)


def panel(m,x,d,z,w,h,t,r=.025):
    slab(m,x,d,z,w,h,t,r,True)


def lathe(m,x,d,z,profile,n=24):
    loft(m,[[(x+r*cos(i*tau/n),d+r*sin(i*tau/n),z+h) for i in range(n)]
            for r,h in profile])


def pipe(m,path,r,n=8):
    points = list(map(Vector,path))
    rows = []
    for i,p in enumerate(points):
        axis = (points[min(i+1,len(points)-1)]-points[max(i-1,0)]).normalized()
        if not i:
            u = axis.orthogonal().normalized()
        v = axis.cross(u).normalized()
        u = v.cross(axis)
        rows.append([p+r*(u*cos(j*tau/n)+v*sin(j*tau/n)) for j in range(n)])
    loft(m,rows)


def flush(replace_group=None):
    collections = {}
    for (group,name),(verts,faces,smooth) in parts.items():
        if replace_group:
            assert group==replace_group
            collections[group]=bpy.data.collections[group]
        elif group not in collections:
            collections[group] = bpy.data.collections.new(group)
            bpy.context.scene.collection.children.link(collections[group])
        geo = bpy.data.meshes.new(group+'_'+name)
        geo.from_pydata(verts,[],faces)
        assert not geo.validate(), geo.name
        geo.materials.append(materials[name])
        geo.polygons.foreach_set('use_smooth',smooth)
        if replace_group:
            collections[group].objects[group+'_'+name].data=geo
        else:
            obj = bpy.data.objects.new(geo.name,geo)
            collections[group].objects.link(obj)
        if any(node.type=='TEX_IMAGE' for node in materials[name].node_tree.nodes):
            uv = geo.uv_layers.new()
            scale = {'Lona':4,'Regolito':.32}.get(name,1)
            coords = []
            for poly in geo.polygons:
                a,b,c = map(abs,poly.normal)
                for i in poly.vertices:
                    x,y,z = verts[i]
                    if name=='Fresno':
                        coords.extend(((x-4)/4,(3.1+y)/2))
                    elif name=='Cubierta':
                        coords.extend((x/16,1+y/10))
                    else:
                        coords.extend((scale*(y if a>max(b,c) else x),scale*(y if c>=max(a,b) else z)))
            uv.data.foreach_set('uv', coords)
        geo.update()
