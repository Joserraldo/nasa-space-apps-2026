"""Looks for openings. Every building alone, closed by a lid of its own kind: what is seen from its back is painted magenta. If one sees the back of a wall or a roof from outside, there is a hole, or an edge that was not closed.
blender -b --factory-startup -P huecos.py -- <scene.blend> <out folder> <beginning of a cosa> ...   Counts, and a sheet of eight looks for each part."""
import bpy, sys, glob, numpy as np; from math import *; from mathutils import Vector as V
a = sys.argv[sys.argv.index('--')+1:]; sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(sc.objects)]; r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.use_denoising = False; r.resolution_x, r.resolution_y = 480, 360; sc.view_settings.view_transform = 'Standard'; r.film_transparent = False; r.filter_size = .01; r.image_settings.file_format = 'PNG'
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .05, .08, 1)
m = bpy.data.materials.new('Dos'); m.use_nodes = True; t = m.node_tree; L = t.links.new; g = t.nodes.new('ShaderNodeNewGeometry'); e1, e2, mx = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeMixShader'); d = t.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; L(g.outputs['Normal'], d.inputs[0]); L(g.outputs['Incoming'], d.inputs[1]); L(d.outputs['Value'], e1.inputs[1]); e1.inputs[0].default_value = (.8, .75, .65, 1); e2.inputs[0].default_value = (1, 0, 1, 1); L(g.outputs['Backfacing'], mx.inputs[0]); L(e1.outputs[0], mx.inputs[1]); L(e2.outputs[0], mx.inputs[2]); L(mx.outputs[0], t.nodes['Material Output'].inputs[0])
bpy.ops.mesh.primitive_plane_add(size=300, location=(0, 0, 0)); su = bpy.context.object; ms = bpy.data.materials.new('S'); ms.use_nodes = True; pb = ms.node_tree; q = pb.nodes.new('ShaderNodeEmission'); q.inputs[0].default_value = (.10, .14, .10, 1); pb.links.new(q.outputs[0], pb.nodes['Material Output'].inputs[0]); su.data.materials.append(ms)
c = bpy.data.objects.new('C', bpy.data.cameras.new('C')); sc.collection.objects.link(c); sc.camera = c; c.data.lens = 26
from mathutils.bvhtree import BVHTree
def orienta(co, caras, vistas):
    """Each loose piece looks outwards: if more eyes see its back than its front, it is turned. What is left in magenta is seen from both sides: a hole."""
    n = len(co); lab = np.arange(n); ed = np.concatenate([np.stack([c, np.roll(c, -1)], 1) for c in caras]) if not isinstance(caras, np.ndarray) else None
    while True:
        m0 = np.minimum(lab[ed[:, 0]], lab[ed[:, 1]]); nl = lab.copy(); np.minimum.at(nl, ed[:, 0], m0); np.minimum.at(nl, ed[:, 1], m0); nl = nl[nl]
        if (nl == lab).all(): break
        lab = nl
    b = BVHTree.FromPolygons(co.tolist(), [c.tolist() for c in caras]); pl = np.array([lab[c[0]] for c in caras]); vo = {}
    for p, mira in vistas:
        q_ = (mira-p).to_track_quat('-Z', 'Y')
        for i in range(150):
            for j in range(112): d_ = q_@V(((i-74.5)/108., (j-55.5)/108., -1)).normalized(); h = b.ray_cast(p, d_); (h[0] is not None) and vo.__setitem__(pl[h[2]], vo.get(pl[h[2]], 0)+(1 if h[1].dot(d_) < 0 else -1))
    return {k for k, x in vo.items() if x < 0}, pl
bpy.data.objects.remove(su); bpy.data.objects.remove(c)
with bpy.data.libraries.load(a[0]) as (x, y): y.objects = list(x.objects)
dg = None; gr = {}
for o in y.objects:
    if o is None or o.type != 'MESH' or not any((o.get('cosa') or '').startswith(k) for k in a[2:]): continue
    gr.setdefault((o.get('cosa') or ''), []).append(o)
if 'todos' in sys.argv: gr = {'todo': sum(gr.values(), [])}
c = bpy.data.objects.new('C', bpy.data.cameras.new('C')); sc.collection.objects.link(c); sc.camera = c; c.data.lens = 26; c.data.clip_end = 2000
VID = ('Real glass', 'Lit glass', 'Garden glass', 'Dark glass', 'Window', 'Line light', 'Warm lamp', 'Ice town')
for k, obs in gr.items():
    cs, fs, n0 = [], [], 0
    for o in obs:
        d = o.data; v = np.empty(len(d.vertices)*3, 'f4'); d.vertices.foreach_get('co', v); M = np.array(o.matrix_basis); cs.append(v.reshape(-1, 3)@M[:3, :3].T+M[:3, 3]); vi = np.empty(len(d.loops), 'i4'); d.loops.foreach_get('vertex_index', vi); ls = np.empty(len(d.polygons), 'i4'); d.polygons.foreach_get('loop_start', ls); fs += [x+n0 for x in np.split(vi, ls[1:])]; n0 += len(d.vertices)
    co = np.concatenate(cs); lo, hi = co.min(0), co.max(0); ce = V(((lo+hi)/2).tolist()); R = float(np.hypot(*(hi-lo)[:2])/2); H = float(hi[2]); vs = []
    for i in range(8): an = 2*pi*(i+.35)/8; lej = R*(1.15 if i % 2 else 1.35)+2; z = 1.3 if i < 6 and i % 2 == 0 else H*1.3; vs.append((V((ce.x+cos(an)*lej, ce.y+sin(an)*lej, z)), V((ce.x, ce.y, H*.42))))
    gira, pl = orienta(co, fs, vs); fs = [f[::-1] if p in gira else f for f, p in zip(fs, pl)]; d = bpy.data.meshes.new(k); d.from_pydata(co.tolist(), [], [f.tolist() for f in fs]); d.materials.append(m); o = bpy.data.objects.new(k, d); sc.collection.objects.link(o); tot, ims = [], []
    for p, mi in vs: c.location = p; c.rotation_euler = (mi-p).to_track_quat('-Z', 'Y').to_euler(); r.filepath = f'{a[1]}/_{a[2]}.png'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(r.filepath); px = np.array(im.pixels[:], 'f4').reshape(360, 480, 4); bpy.data.images.remove(im); mg = (px[..., 0] > .9) & (px[..., 2] > .9) & (px[..., 1] < .3); tot.append(int(mg.sum())); ims.append(px[::-1])
    hoja = np.concatenate([np.concatenate(ims[:4], 1), np.concatenate(ims[4:], 1)], 0); I = bpy.data.images.new('h', hoja.shape[1], hoja.shape[0]); I.pixels = hoja[::-1].reshape(-1).tolist(); I.filepath_raw = f"{a[1]}/hueco-{k.replace(' ', '-')}.png"; I.file_format = 'PNG'; I.save(); print('HUECOS', k, sum(tot), tot, flush=True); bpy.data.objects.remove(o)
