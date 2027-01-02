"""Is the garment clean? Triangles, repeated points, loose points, folded squares, and every crossing: cloth with itself, with her body, with her boots.
blender -b --factory-startup -P control.py -- <prenda.npz> <cuerpo.npz> <file.npz ...>      each file: X (points), or X with one row per step; cuerpo and bota inside it if she is bent"""
import bpy, sys, numpy as np; from mathutils import Vector as V3; from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index('--')+1:]; G, C = np.load(a[0]), np.load(a[1])
def caras(F): return [tuple(dict.fromkeys(f)) for f in np.asarray(F).tolist()]
def cruza(P, F, Q=None, K=None):                                    # pairs of faces that cut each other and share no point
    A = BVHTree.FromPolygons([V3(p) for p in P], F); B = BVHTree.FromPolygons([V3(p) for p in Q], K) if Q is not None else A
    return [(i, j) for i, j in A.overlap(B) if Q is not None or (i < j and not set(F[i]) & set(F[j]))]
for f in a[2:]:
    Z = np.load(f); F = caras(Z['F'] if 'F' in Z.files else G['F']); XS = Z['X']; XS = XS if XS.ndim == 3 else XS[None]; X = XS[-1]; d, k = np.unique(X.round(5), axis=0, return_counts=True); E = np.sort(np.array([(q[i], q[i-1]) for q in F for i in range(len(q))]), 1); _, c = np.unique(E, axis=0, return_counts=True)
    n = [np.cross(X[q[2]]-X[q[0]], X[q[3]]-X[q[1]]) for q in F if len(q) == 4]; do = sum(float(np.cross(X[q[1]]-X[q[0]], X[q[3]]-X[q[0]])@m) <= 0 or float(np.cross(X[q[3]]-X[q[2]], X[q[1]]-X[q[2]])@m) <= 0 for q, m in zip([q for q in F if len(q) == 4], n)); BP = Z['cuerpo'] if 'cuerpo' in Z.files else C['P']; cae = np.load(a[0].replace('prenda', 'caida')); BF = caras(cae['BF']) if 'cuerpo' in Z.files else caras(C['F']); bo = Z['bota'] if 'bota' in Z.files else C['bota']
    s, cu, bt = cruza(X, F), cruza(X, F, BP, BF), cruza(X, F, bo, caras(C['botaF'])); z = lambda p: sorted({round(float(X[list(F[i])][:, 2].mean()), 2) for i, _ in p})[:8]
    print('CHECK', f.split('/')[-1], '| squares', sum(len(q) == 4 for q in F), 'triangles', sum(len(q) == 3 for q in F), 'repeated', int((k > 1).sum()), 'loose', len(X)-len(np.unique(E)), 'three faces on an edge', int((c > 2).sum()), 'folded', int(do), '| crossings: itself', len(s), z(s), 'body', len({i for i, _ in cu}), z(cu), 'boots', len({i for i, _ in bt}), z(bt))
