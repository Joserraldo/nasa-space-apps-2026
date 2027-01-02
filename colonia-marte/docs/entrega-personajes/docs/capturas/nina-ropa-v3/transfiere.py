"""Transfer Weights as in the video Maria Paula sent (body to garment, Blender's own, nearest face interpolated), with no cloth on top: how many squares her body comes through in each pose.
blender -b --factory-startup -P transfiere.py -- <folder> <garment.npz>      writes <folder>/transfer.npz with the shares"""
import bpy, sys, os, numpy as np; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'nina-ropa-v2')); from poses import *; from mathutils import Vector as V3; from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--')+1:]; D = a[0]; N = Nina(D); C = np.load(D+'/cuerpo.npz'); X = np.load(a[1])['X'].astype(float); F = np.load(D+'/prenda.npz')['F']; sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
H = [str(h) for h in C['H']]; W = np.zeros((len(C['P']), len(N.H))); [W.__setitem__((slice(None), N.H.index(h)), C['W'][:, k]) for k, h in enumerate(H) if h in N.H]; W = cuatro(W)
br = W[:, [i for i, h in enumerate(N.H) if h[:-1] in ('brazo', 'ante', 'mano', 'giro') or h[0] in 'dp' and h[1].isdigit()]].sum(1) > .3; v = np.flatnonzero(~br); nu = np.full(len(W), -1); nu[v] = np.arange(len(v)); BF = [tuple(dict.fromkeys(f)) for f in nu[C['F']].tolist() if min(f) >= 0]; B, W = C['P'][v], W[v]
def ob(n, P, fs): m = bpy.data.meshes.new(n); m.from_pydata(P.tolist(), [], [list(f) for f in fs]); o = bpy.data.objects.new(n, m); sc.collection.objects.link(o); return o
cu, pa = ob('cuerpo', B, BF), ob('pantalon', X, F.tolist())
for j, h in enumerate(N.H):
    g = cu.vertex_groups.new(name=h); [g.add([int(i)], float(W[i, j]), 'REPLACE') for i in np.flatnonzero(W[:, j])]
bpy.ops.object.select_all(action='DESELECT'); pa.select_set(True); cu.select_set(True); bpy.context.view_layer.objects.active = cu
bpy.ops.object.data_transfer(data_type='VGROUP_WEIGHTS', use_create=True, vert_mapping='POLYINTERP_NEAREST', layers_select_src='ALL', layers_select_dst='NAME', mix_mode='REPLACE')
T = np.zeros((len(X), len(N.H)))
for q in pa.data.vertices:
    for g in q.groups: T[q.index, N.H.index(pa.vertex_groups[g.group].name)] = g.weight
print('TRANSFER groups', sum(T.max(0) > 0), 'points without bone', int((T.sum(1) < .5).sum())); T = cuatro(T); Fq = [tuple(f) for f in F.tolist()]
for n, p in [('parada', {}), *PIERNAS.items()]:
    G = N.pierna(**p); Y, Z = aplica(X, T, G, N), aplica(B, W, G, N); A, Q = BVHTree.FromPolygons([V3(q) for q in Y], Fq), BVHTree.FromPolygons([V3(q) for q in Z], BF); cu_ = {i for i, _ in A.overlap(Q)}; si = sum(1 for i, j in A.overlap(A) if i < j and not set(Fq[i]) & set(Fq[j])); E = np.linalg.norm(Y[F]-Y[np.roll(F, -1, 1)], axis=2)/np.linalg.norm(X[F]-X[np.roll(F, -1, 1)], axis=2); z = Y[[list(Fq[i]) for i in cu_]].mean(1) if cu_ else np.zeros((1, 3)); pegado = sum(1 for i, j in Q.overlap(Q) if i < j and not set(BF[i]) & set(BF[j]))
    print('POSE', f'{n:8s}', 'body through', len(cu_), '| cloth with itself', si, '| her body with itself', pegado, '| stretch 99 %', np.percentile(E, 99).round(2), 'squeeze 1 %', np.percentile(E, 1).round(2))
np.savez(D+'/transfer.npz', w=T)
