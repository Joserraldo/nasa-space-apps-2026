"""The band of her lamp, her hair and her ears. Called at the end of termina.py: cabeza.rehace(cu).
The band is elastic: it goes round in one plane, over the top of the ears, touches the hair where it stands out and crosses its hollows straight. The hair gets locks that run the way it grows."""
import bpy, numpy as np; from math import *; from mathutils import Vector as V; from mathutils.bvhtree import BVHTree as BT
ob = bpy.data.objects; lin = lambda h: tuple((lambda x: x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4)(int(h[k:k+2], 16)/255) for k in (1, 3, 5))
def casco2(P):                                                                  # convex outline of points in a plane, as a radius for each angle
    Q = sorted(map(tuple, P)); cr = lambda o, a, b: (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]); L = []
    for S in (Q, Q[::-1]):
        H = []
        for p in S:
            while len(H) > 1 and cr(H[-2], H[-1], p) <= 0: H.pop()
            H.append(p)
        L += H[:-1]
    L = np.array(L); M = np.roll(L, -1, 0)
    def r(a):
        d = np.array([cos(a), sin(a)]); e = M-L; den = d[0]*e[:, 1]-d[1]*e[:, 0]; t = (L[:, 0]*e[:, 1]-L[:, 1]*e[:, 0])/np.where(np.abs(den) < 1e-12, 1e-12, den); s = (L[:, 0]*d[1]-L[:, 1]*d[0])/np.where(np.abs(den) < 1e-12, 1e-12, den); q = (t > 0) & (s >= -1e-6) & (s <= 1+1e-6); return t[q].min() if q.any() else np.nan
    return r
def banda(mallas, delante=(0, -.140, 1.604), detras=(0, .088, 1.484), ancho=.0200, grueso=.0024, n=112):
    A, B_ = V(delante), V(detras); O = (A+B_)/2; ey = (B_-A).normalized(); ex = V((1, 0, 0)); no = ex.cross(ey).normalized(); no = no if no.z > 0 else -no; W = np.linspace(-.5, .5, 5)*ancho; R = []; th = [2*pi*k/n for k in range(n)]
    for w in W:
        P = []
        for t in th:
            d = ex*cos(t)+ey*sin(t); o = O+no*w; h = [x[0] for x in (m.ray_cast(o+d*.25, -d, .25) for m in mallas) if x[0]]; r = max((x-o).length for x in h) if h else .09; P.append((cos(t)*r, sin(t)*r))
        f = casco2(P); r = np.array([f(t) for t in th]); r = np.where(np.isnan(r), np.nanmean(r), r)
        for _ in range(3): r = (np.roll(r, 1)+2*r+np.roll(r, -1))/4
        R.append(r+.0012)
    R = np.array(R); R = (R+np.maximum(R, R.mean(0)))/2; borde = .0019; v, F, mi = [], [], []; pto = lambda w, r, t: O+no*w+(ex*cos(t)+ey*sin(t))*r
    perfil = [(-.5, 0, -.0006), (-.5, -.0016, .0012), (-.5, -.0006, .0036), (-.5, .0026, .0042), (-.5, .0042, grueso), (0, 0, grueso+.0003), (.5, -.0042, grueso), (.5, -.0026, .0042), (.5, .0006, .0036), (.5, .0016, .0012), (.5, 0, -.0006)]; m = len(perfil)      # the two amber cords are the rolled edges of the band, not threads laid on it
    for i, t in enumerate(th):
        for a, dw, s in perfil: w = a*ancho+dw; v.append(pto(w, np.interp(w, W, R[:, i])+s, t))
    for i in range(n):
        for j in range(m-1): F.append((i*m+j, ((i+1) % n)*m+j, ((i+1) % n)*m+j+1, i*m+j+1)); mi.append(1 if j in (0, 1, 2, 3, 6, 7, 8, 9) else 0)
    me = bpy.data.meshes.new('Vincha'); me.from_pydata([tuple(x) for x in v], [], F); me.materials.append(bpy.data.materials['Oscuro']); me.materials.append(bpy.data.materials['Ambar']); me.polygons.foreach_set('material_index', np.array(mi, 'i4')); me.update()
    if sum(p.normal.dot(p.center-O) for p in me.polygons) < 0: me.flip_normals()
    me.shade_smooth(); o = ob.new('Vincha', me); bpy.context.scene.collection.objects.link(o); R_ = R.mean(0); return o, lambda a: pto(0, np.interp(a % (2*pi), th+[2*pi], [*R_, R_[0]])+grueso, a), (O, ex, ey, no)
def pelo():
    m = bpy.data.materials.new('Pelo de Tess'); m.use_nodes = True; t = m.node_tree; L = t.links.new; p = t.nodes['Principled BSDF']; p.inputs['Roughness'].default_value = .56; p.inputs['Specular IOR Level'].default_value = .40; u = t.nodes.new('ShaderNodeUVMap'); u.uv_map = 'UVMap'
    def ruido(sx, sy, det): a = t.nodes.new('ShaderNodeMapping'); a.inputs['Scale'].default_value = (sx, sy, 1); L(u.outputs[0], a.inputs[0]); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = det; L(a.outputs[0], n.inputs['Vector']); return n.outputs[0]
    def rampa(x, *c):
        r = t.nodes.new('ShaderNodeValToRGB'); L(x, r.inputs[0]); e = r.color_ramp.elements; e[0].position, e[0].color = c[0][0], (*lin(c[0][1]), 1); e[1].position, e[1].color = c[-1][0], (*lin(c[-1][1]), 1)
        for a, h in c[1:-1]: q = e.new(a); q.color = (*lin(h), 1)
        return r.outputs[0]
    a, b = ruido(38, 1.6, 2), ruido(130, 3.2, 3); mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'FLOAT'; mx.inputs[0].default_value = .42; L(a, mx.inputs[2]); L(b, mx.inputs[3]); h = mx.outputs[0]; col = rampa(h, (.30, '#35150d'), (.46, '#4b1f13'), (.60, '#602a19'), (.76, '#7b3e26')); g = t.nodes.new('ShaderNodeNewGeometry'); hu = rampa(g.outputs['Pointiness'], (.40, '#4a3a36'), (.50, '#ffffff')); mu = t.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = .8; L(col, mu.inputs[6]); L(hu, mu.inputs[7]); L(mu.outputs[2], p.inputs['Base Color']); bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = .0016; bu.inputs['Strength'].default_value = .85; L(h, bu.inputs['Height']); L(bu.outputs[0], p.inputs['Normal']); return m
def rehace(cu):
    dg = bpy.context.evaluated_depsgraph_get(); arb = []
    for n in ('Melena',):
        o = ob[n]; e = o.evaluated_get(dg); m = e.to_mesh(); arb.append(BT.FromPolygons([tuple(v.co) for v in m.vertices], [tuple(p.vertices) for p in m.polygons])); e.to_mesh_clear()
    arb.append(BT.FromPolygons([tuple(v.co) for v in cu.data.vertices], [tuple(p.vertices) for p in cu.data.polygons])); lam = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.name in ('Placa.005', 'Cinta.101', 'Cinta.102')]
    for n in ('Vincha', 'Cinta.099', 'Cinta.100'): ob.remove(ob[n])
    o, en, (O, ex, ey, no) = banda(arb); pl = ob['Placa.005']; c = sum((v.co for v in pl.data.vertices), V())/len(pl.data.vertices); a = atan2((c-O).dot(ey), (c-O).dot(ex)); q = en(a); f = (q-O); f = (f-no*f.dot(no)).normalized(); d = q+f*.0042-c; [setattr(v, 'co', v.co+d) for x in lam for v in x.data.vertices]
    pe = pelo()
    for x in bpy.context.scene.objects:
        if x.type == 'MESH' and x.name.split('.')[0] in ('Melena', 'R hair_strand', 'R hair_ponytail'): x.data.materials.clear(); x.data.materials.append(pe); [setattr(m, 'render_levels', 2) for m in x.modifiers if m.type == 'SUBSURF']; [setattr(m, 'levels', 2) for m in x.modifiers if m.type == 'SUBSURF']
    # what of her goes through the band
    B = BT.FromPolygons([tuple(v.co) for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons]); mal = 0
    for v in cu.data.vertices:
        if abs(v.co.x) > .09 and 1.40 < v.co.z < 1.52: w = (v.co-O).dot(no); mal += abs(w) < .0105 and B.find_nearest(v.co)[3] < .004
    print('BAND over the ears: points of the ear touched', mal, '| lamp moved mm', round(d.length*1000)); return o
