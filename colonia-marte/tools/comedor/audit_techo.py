"""Auditoría del GLB ensamblado: área común proyectada y visibilidad desde el interior."""
from collections import defaultdict, Counter
from pathlib import Path
import sys
import bpy
from mathutils import Vector

assert bpy.app.background
folder=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
for name in ['canteen-habitat.glb','canteen-cosecha.glb']:
    bpy.ops.import_scene.gltf(filepath=str(folder/name))
bpy.context.view_layer.update()
deps=bpy.context.evaluated_depsgraph_get()
eps=.0021


def common(a,b,n):
    # Recorte Sutherland-Hodgman en el plano del triángulo b.
    # En las vigas largas el redondeo de float32 puede dar área positiva
    # en dos caras adyacentes. Comprobar los semiplanos de la arista común.
    shared=[p for p in a if p in b]
    if len(shared)==2:
        start,end=shared
        side=n.cross(end-start)
        if side.dot(next(p for p in a if p not in shared)-start)*side.dot(next(p for p in b if p not in shared)-start)<0:
            return 0,None
    points=a
    for i,start in enumerate(b):
        axis=n.cross(b[(i+1)%3]-start)
        if not points:
            break
        output=[]
        last=points[-1]
        prev=axis.dot(last-start)
        for p in points:
            val=axis.dot(p-start)
            if (val>=0)!=(prev>=0):
                output.append(last.lerp(p,prev/(prev-val)))
            if val>=0:
                output.append(p)
            prev,last=val,p
        points=output
    if len(points)<3:
        return 0,None
    area=sum(abs((points[i]-points[0]).cross(points[i+1]-points[0]).dot(n)) for i in range(1,len(points)-1))/2
    return area,sum(points,Vector())/len(points)


def exposed(p,tolerance):
    for eye in [(8.3,-1.78,1.53),(8.24,-5.85,1.5),(9.5,-4,1.5),(5.5,-8,1.5),(11,-8,1.5),
                (1,-7,1.5),(15,-5,1.5),(7.9,-8,1.5),(8.1,-8,1.5),(8.1,-6,1.5),(8,-7,1.5)]:
        hit,pos,*_=bpy.context.scene.ray_cast(deps,eye,(p-Vector(eye)).normalized())
        if hit and (pos-p).length<tolerance:
            return True
    return False


layers=defaultdict(list)
triangles=set()
duplicates=0
counts=Counter()
examples={}
for obj in bpy.context.scene.objects:
    if obj.type!='MESH' or obj.name.startswith(('Jezero','Sonda')):
        continue
    mesh=obj.data
    vs=[obj.matrix_world@v.co for v in mesh.vertices]
    for tri in mesh.loop_triangles:
        pts=[vs[i] for i in tri.vertices]
        if max(p.z for p in pts)<2.55:
            continue
        key=tuple(sorted(tuple(round(v,5) for v in p) for p in pts))
        if key in triangles:
            duplicates+=1
        triangles.add(key)
        norm=(pts[1]-pts[0]).cross(pts[2]-pts[0]).normalized()
        if norm.length<.9:
            continue
        axis=max(range(3),key=lambda i:abs(norm[i]))
        normal=norm if norm[axis]>0 else -norm
        orient=tuple(round(v,3) for v in normal)
        cell=round(normal.dot(pts[0])/eps)
        low=[min(p[i] for p in pts) for i in range(3)]
        high=[max(p[i] for p in pts) for i in range(3)]
        for k in (cell-1,cell,cell+1):
            for name,old,other,lo,hi in layers[orient,k]:
                if any(low[i]>hi[i]+eps or high[i]<lo[i]-eps for i in range(3)):
                    continue
                gap=max(abs(other.dot(p-old[0])) for p in pts)
                if gap>eps:
                    continue
                area,p=common(pts,old,other)
                if area<.000001:
                    continue
                bucket=('coplanar' if gap<.00001 else 'near',name,obj.name,
                        'exposed' if exposed(p,.00008) else 'inside',
                        'parallel' if other.dot(norm)>0 else 'opposite')
                counts[bucket]+=1
                if bucket not in examples or area>examples[bucket][0]:
                    examples[bucket]=(area,tuple(round(v,4) for v in p),round(gap*1000,4))
        layers[orient,cell].append((obj.name,pts,norm,low,high))
print('CEILING',len(triangles),'duplicate',duplicates,'coincident',sum(counts.values()))
for item,num in counts.most_common():
    print('AREA',item,num,examples[item])
# Pares distintos, orientación coincidente y exposición real. Las caras
# opuestas internas de contacto no constituyen z-fighting.
errors=sum(count for (kind,a,b,visible,orientation),count in counts.items()
           if a.startswith('Cuadernas_') and b.startswith('Cuadernas_')
           and a!=b and visible=='exposed' and orientation=='parallel')
print('CROSS_MATERIAL',errors,flush=True)
assert duplicates==0 and errors==0
