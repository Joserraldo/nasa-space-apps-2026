"""Intersecciones de superficies evaluadas del pasaje, con piezas visibles."""
from collections import Counter
import bpy
from mathutils.bvhtree import BVHTree

s = bpy.context.scene
s.frame_set(1)
g = bpy.context.evaluated_depsgraph_get()
parts = [o for o in s.objects if not o.hide_render and o.type=='MESH']
trees = {}
def tree(o):
    if o not in trees:
        mesh = o.evaluated_get(g).data
        trees[o] = BVHTree.FromPolygons([o.matrix_world@v.co for v in mesh.vertices],
                                         [p.vertices[:] for p in mesh.polygons])
    return trees[o]

for prefix in ('Laminado panorámico','Pasamanos de nogal'):
    hits = Counter()
    for a in parts:
        if not a.name.startswith(prefix):
            continue
        for b in parts:
            if a!=b and tree(a).overlap(tree(b)):
                hits[b.name.split('.')[0]] += 1
    print('CRUCES',prefix,sum(hits.values()),dict(hits))
