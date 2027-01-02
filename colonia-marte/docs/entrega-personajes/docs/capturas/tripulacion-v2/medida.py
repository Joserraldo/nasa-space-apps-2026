"""Gives a garment, before it falls, the true lengths of its flat pattern. Blender 5.3 takes as the size of the cloth the shape it starts with: its 'Rest Shape Key' changes nothing (tried on a loose square, 1 Jan 2027), so a waist cut in the pattern was lost.
python medida.py <folder> <garment>      rewrites V0 in patron-<garment>.npz"""
import sys, numpy as np; from scipy.spatial import cKDTree
S, PR = sys.argv[1:3]; D = dict(np.load(f'{S}/patron-{PR}.npz')); X, VF, F, C, pin = D['V0'].astype(float), D['VF'], D['F'], D['C'], D['pin']; n = len(X); i = np.arange(n)
for _ in range(6): m = np.minimum(i[C[:, 0]], i[C[:, 1]]); np.minimum.at(i, C[:, 0], m); np.minimum.at(i, C[:, 1], m); i = i[i]
E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]], F[:, [0, 2]], F[:, [1, 3]]]); R = np.r_[np.ones(4*len(F)), np.full(2*len(F), .35)]; L0 = np.linalg.norm(VF[E[:, 0]]-VF[E[:, 1]], axis=1); G = i[E]; W = (pin < .99).astype(float); Wi = np.ones(n); np.minimum.at(Wi, i, W); W = Wi[i]; nu = np.zeros(n); np.add.at(nu, G[:, 0], R); np.add.at(nu, G[:, 1], R)
B = np.load(S+'/cuerpo.npz'); P, K = B['P'], B['F']; N = np.zeros_like(P); nf = np.cross(P[K[:, 2]]-P[K[:, 0]], P[K[:, 3]]-P[K[:, 1]]); [np.add.at(N, K[:, a], nf) for a in range(4)]; N /= np.linalg.norm(N, axis=1)[:, None]+1e-12; q = (np.abs(P[:, 0]) < .118) & (P[:, 2] > .85); P, N = P[q], N[q]; T = cKDTree(P); tor = D['brazo'] == 0 if 'brazo' in D else np.ones(n, bool); X = X[i]; ini = X.copy()
med = lambda: np.percentile((np.linalg.norm(X[G[:, 0]]-X[G[:, 1]], axis=1)/L0)[:4*len(F)], [2, 50, 98]).round(2); print('against the pattern, before', med())
for it in range(3000):
    d = X[G[:, 0]]-X[G[:, 1]]; l = np.linalg.norm(d, axis=1)+1e-12; c = (.5*(l-L0)/l*R)[:, None]*d; A = np.zeros_like(X); np.add.at(A, G[:, 0], -c); np.add.at(A, G[:, 1], c); X = X+(1.75*A/np.maximum(nu, 1)[:, None]*W[:, None]); X = X[i]
    if it % 3 == 0:
        r, j = T.query(X); h = ((X-P[j])*N[j]).sum(1); q = tor & (h < .005) & (r < .06) & (W > 0); X[q] += (.005-h[q])[:, None]*N[j[q]]; X = X[i]
print('after', med(), '| moved at most mm', round(float(np.linalg.norm(X-ini, axis=1).max())*1000)); D['V0'] = X; np.savez(f'{S}/patron-{PR}.npz', **D)
