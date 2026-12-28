"""Measures the meshes of a character the same way whatever studio it comes from. Prints one json line for each object and one for the whole.
blender -b --disable-autoexec <file.blend | nothing> -P revisar_malla.py -- <label> [file.glb]
Of each mesh: quads, triangles, n-gons; edges shared by three faces or by none; islands; loose points; doubled points; folded faces; poles; how even the quads are; faces that cross other faces; UV, stretch; bones by point."""
import bpy, bmesh, sys, json, re; from math import *; from mathutils.bvhtree import BVHTree as BT
a = sys.argv[sys.argv.index('--')+1:]; et = a[0]; glb = a[1] if len(a) > 1 else None; sc = bpy.context.scene
if glb: bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=glb)
vis = [o for o in sc.objects if o.type == 'MESH' and (glb or o.visible_get()) and len(o.data.polygons) > 11 and not o.name.startswith(('WGT', 'Fondo', 'LTC', 'Icosphere', 'HLP', 'CTR'))]
tot = dict(obj=0, caras=0, tri_juego=0, malos=0)
def mide(o):
    d = o.data; bm = bmesh.new(); bm.from_mesh(d); bm.transform(o.matrix_world); r = dict(p=et, o=o.name[:34], caras=len(bm.faces), tri=sum(len(f.verts)-2 for f in bm.faces)); nv0 = len(bm.verts)
    if glb: bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)                                      # a file for games splits the points at each seam: join them to read the mesh
    r['vert'] = len(bm.verts); r['vert_archivo'] = nv0; F = bm.faces; n = max(1, len(F)); r['quads%'] = round(100*sum(len(f.verts) == 4 for f in F)/n); r['ngons'] = sum(len(f.verts) > 4 for f in F); r['3caras'] = sum(len(e.link_faces) > 2 for e in bm.edges); r['sueltos'] = sum(not v.link_faces for v in bm.verts)+sum(not e.link_faces for e in bm.edges)
    bo = {e for e in bm.edges if len(e.link_faces) == 1}; lazos = 0; q = set(bo)
    while q:
        pi = [q.pop()]; lazos += 1
        while pi:
            e = pi.pop()
            for v in e.verts:
                for x in v.link_edges:
                    if x in q: q.discard(x); pi.append(x)
    r['bordes'] = lazos; vi = set(); isl = 0
    for v in bm.verts:
        if v in vi: continue
        isl += 1; pi = [v]; vi.add(v)
        while pi:
            for e in pi.pop().link_edges:
                for x in e.verts:
                    if x not in vi: vi.add(x); pi.append(x)
    r['islas'] = isl; r['polos6+'] = sum(len(v.link_edges) > 5 for v in bm.verts); r['al_reves'] = sum(1 for e in bm.edges if len(e.link_faces) == 2 and not e.is_contiguous); L = sorted(e.calc_length() for e in bm.edges); r['arista_mm'] = [round(1000*L[int(len(L)*k)], 1) for k in (.05, .5, .95)]
    ar = [f.calc_area() for f in F]; r['nulas'] = sum(x < 1e-10 for x in ar); al = sorted(max(e.calc_length() for e in f.edges)/max(1e-7, min(e.calc_length() for e in f.edges)) for f in F); r['alargadas%'] = round(100*sum(x > 4 for x in al)/n)
    r['dobladas'] = sum(1 for e in bm.edges if len(e.link_faces) == 2 and e.calc_length() > 1e-5 and e.link_faces[0].normal.length and e.link_faces[1].normal.length and e.link_faces[0].normal.angle(e.link_faces[1].normal, 0) > radians(150))
    bv = BT.FromBMesh(bm); bm.faces.ensure_lookup_table(); cr = 0
    if n < 60000:
        for i, j in bv.overlap(bv):
            if i < j and not set(bm.faces[i].verts) & set(bm.faces[j].verts): cr += 1
    r['se_cruza'] = cr if n < 60000 else 'no medido'; uv = bm.loops.layers.uv.active; r['uv'] = bool(uv)
    if uv:
        es = []
        for f in F:
            p = [l[uv].uv for l in f.loops]; s = abs(sum(p[i].x*p[(i+1) % len(p)].y-p[(i+1) % len(p)].x*p[i].y for i in range(len(p))))/2; s > 1e-12 and f.calc_area() > 1e-10 and es.append(sqrt(f.calc_area()/s))
        es.sort(); r['estira_uv'] = round(es[int(len(es)*.95)]/es[int(len(es)*.05)], 1) if es else None
    ar_ = next((m.object for m in o.modifiers if m.type == 'ARMATURE'), None); r['mods'] = [m.type[:9] for m in o.modifiers]
    if ar_ or d.vertices and any(v.groups for v in d.vertices):
        hu = {g.index for g in o.vertex_groups if not ar_ or g.name in ar_.data.bones and ar_.data.bones[g.name].use_deform}; c = [sorted((g.weight for g in v.groups if g.group in hu and g.weight > .001), reverse=True) for v in d.vertices]; r['huesos_max'] = max(map(len, c)); r['mas_de_4%'] = round(100*sum(len(x) > 4 for x in c)/len(c)); r['sin_hueso'] = sum(not x for x in c); r['huesos_usados'] = len({g.group for v in d.vertices for g in v.groups if g.group in hu and g.weight > .001})
    r['claves'] = len(d.shape_keys.key_blocks) if d.shape_keys else 0; bm.free(); return r
for o in sorted(vis, key=lambda o: -len(o.data.polygons)):
    r = mide(o); print('MALLA', json.dumps(r, ensure_ascii=False)); tot['obj'] += 1; tot['caras'] += r['caras']; tot['tri_juego'] += r['tri']
im = [i for i in bpy.data.images if i.size[0] > 8]; print('TOTAL', json.dumps(dict(p=et, **tot, imagenes=len(im), huesos=sum(len(x.data.bones) for x in bpy.data.objects if x.type == 'ARMATURE'), deforman=sum(b.use_deform for x in bpy.data.objects if x.type == 'ARMATURE' for b in x.data.bones))))
