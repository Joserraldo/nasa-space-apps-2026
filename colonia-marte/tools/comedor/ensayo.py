"""Verificación sobre la copia reabierta. Coordenadas mundiales."""
from mathutils.bvhtree import BVHTree
from collections import Counter
def tree(o):
    m=o.evaluated_get(g)
    return BVHTree.FromPolygons([m.matrix_world@v.co for v in m.data.vertices],[f.vertices[:] for f in m.data.polygons])
collection=bpy.data.collections['C03 | Guardia de la mañana']
vehicles=[o for o in collection.objects if o.get('rover') and o.type=='MESH']
def root(o):
    while o.parent:o=o.parent
    return o
fixed={o.name:tree(o) for o in vehicles if not o.parent}
moving=[o for o in vehicles if o.parent and root(o).animation_data]
hits=Counter()
for frame in range(1,73):
    s.frame_set(frame)
    live=[(o,root(o),tree(o)) for o in moving]
    for i,(o,parent,t) in enumerate(live):
        for n,b in fixed.items():
            if b.overlap(t):hits[(o.name.split('.')[0],n.split('.')[0])]+=1
        for other,part,b in live[:i]:
            if part!=parent and b.overlap(t):hits[(o.name.split('.')[0],other.name.split('.')[0])]+=1
print('CRUCES',hits,flush=True)
print('TRIS',sum(len(o.evaluated_get(g).data.loop_triangles) for o in collection.objects if o.type=='MESH'),flush=True)
for frame in (1,48):
    s.frame_set(frame)
    print('PASILLO',frame,sum(s.ray_cast(g,(2.80,-15.18+a*.095,.1*k),(-1,0,0),distance=17.42)[0] for a in range(-7,8) for k in range(1,21)),flush=True)
    start=Vector(p(0,0,0))
    world=Matrix.Translation(start)@Matrix.Rotation(A,4,'Z')
    print('PUERTA',frame,Counter(o.name.split('.')[0] for i in range(10) for k in range(13)
        if (o:=s.ray_cast(g,world@Vector((.385+.06*i,-.81,1.05+.068*k)),world.to_3x3()@Vector((0,1,0)),distance=.354)[4])),flush=True)
for name,file,frame in zip(names,['muelle','galeria','entrada','mirador','ventana','refugio'],[1,1,48,1,1,1]):
    s.frame_set(frame)
    s.camera=s.objects[name]
    s.render.filepath=str(out/(file+'.png'))
    bpy.ops.render.render(write_still=True)
