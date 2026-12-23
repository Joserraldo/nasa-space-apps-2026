"""Cruces de superficies móviles contra el entorno en los 48 cuadros."""
from pathlib import Path
import sys
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector


def geometry(o,graph):
    evaluated=o.evaluated_get(graph)
    mesh=evaluated.to_mesh()
    points=[o.matrix_world@v.co for v in mesh.vertices]
    bounds=[(min(c),max(c)) for c in zip(*points)]
    tree=BVHTree.FromPolygons(points,[p.vertices[:] for p in mesh.polygons])
    evaluated.to_mesh_clear()
    return bounds,tree


def audit(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    scene=bpy.context.scene
    graph=bpy.context.evaluated_depsgraph_get()
    meshes=[o for o in scene.objects if o.type in {'MESH','CURVE'}]
    fixed={o:geometry(o,graph) for o in meshes if not o.parent}
    moving=[o for o in meshes if o.parent]
    hits=set()
    for f in range(1,49):
        scene.frame_set(f)
        others=fixed.copy()
        for o in moving:
            a,ta=geometry(o,graph)
            for other,(b,tb) in others.items():
                if other.parent==o.parent:
                    continue
                if all(min(r,t)-max(l,s)>.0001 for (l,r),(s,t) in zip(a,b)) and ta.overlap(tb):
                    hits.add(o.name.split('.')[0]+'/'+other.name.split('.')[0])
            others[o]=a,ta
    print('CONTACTOS',path.stem,len(moving),sorted(hits),flush=True)


directory=Path(__file__).resolve().parents[1]/'docs/capturas/escenarios'/('salas-v3b' if 'v3b' in sys.argv else 'salas-v3' if 'v3' in sys.argv else 'salas-v2')
for path in sorted(directory.glob('*.blend')):
    if '--' not in sys.argv or sys.argv[-1] in ('v3','v3b') or path.stem in sys.argv[sys.argv.index('--')+1:]:
        audit(path)
