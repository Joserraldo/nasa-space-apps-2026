"""How much each point of a garment follows each bone, learned from what the cloth did in the simulation, not copied from the skin: for each point, the four bones and the shares that best repeat its path through every frame.
python ajusta.py <folder> <garment>      reads poses-<garment>.npy, matrices.npz and the copied weights (copia-<garment>.npz, from termina.py); writes pesos-<garment>.npz"""
import sys, numpy as np; from scipy.optimize import nnls
S, PR = sys.argv[1:3]; A = np.load(f'{S}/copia-{PR}.npz'); cr, W0, nom, E = A['crudo'], A['M'], list(A['nombres']), A['E']; P = np.load(f'{S}/poses-{PR}.npy').astype(float); D = np.load(f'{S}/patron-{PR}.npz'); MM = np.load(S+'/matrices.npz', allow_pickle=True); N = list(MM['nombres']); T = MM[PR].astype(float); n0 = len(P)-len(T); i = np.arange(P.shape[1]); C = D['C']
for _ in range(6): m = np.minimum(i[C[:, 0]], i[C[:, 1]]); np.minimum.at(i, C[:, 0], m); np.minimum.at(i, C[:, 1], m); i = i[i]
def cose(X): s = np.zeros_like(X); w = np.zeros(len(X)); np.add.at(s, i, X); np.add.at(w, i, 1); return (s/np.maximum(w, 1)[:, None])[i]
fr = np.arange(3, len(T), 5); R0 = cose(P[n0-1])[cr]; Y = np.stack([cose(P[n0+f])[cr] for f in fr]); H = np.c_[R0, np.ones(len(R0))]; cand = [n for n in N if n in nom]+[n for n in ('hombroI', 'hombroD', 'cintura', 'cadera') if n not in nom]; cand = list(dict.fromkeys(cand)); ix = [N.index(n) for n in cand]; Z = np.einsum('fbij,vj->vfbi', T[fr][:, ix][:, :, :3], H)         # where each bone alone would take each point
W = np.zeros((len(R0), len(cand))); B0 = np.zeros_like(W)
for n in nom: B0[:, cand.index(n)] = W0[:, nom.index(n)]
lado = np.sign(R0[:, 0])*(np.abs(R0[:, 0]) > .03); otro = np.array([[(l > 0 and n.endswith('D')) or (l < 0 and n.endswith('I')) for n in cand] for l in lado]); err = lambda W: np.linalg.norm(np.einsum('vfbi,vb->vfi', Z, W)-Y.transpose(1, 0, 2), axis=2)*1000
def resuelve(v, k): a = Z[v][:, k].transpose(0, 2, 1).reshape(-1, len(k)); y = Y[:, v].reshape(-1); g = .30; a = np.r_[a, np.full((1, len(k)), 30.), np.eye(len(k))*g]; y = np.r_[y, 30., B0[v, k]*g]; return nnls(a, y)[0]
for v in range(len(R0)):
    k = np.flatnonzero(~otro[v]); w = resuelve(v, k); q = k[np.argsort(-w)[:4]]; w = resuelve(v, q); W[v, q] = w/max(w.sum(), 1e-9)
def suave(W, n):
    c = np.zeros(len(W)); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1)
    for _ in range(n): s = np.zeros_like(W); np.add.at(s, E[:, 0], W[E[:, 1]]); np.add.at(s, E[:, 1], W[E[:, 0]]); W = .5*W+.5*s/np.maximum(c, 1)[:, None]
    return W
if 'cuello' in D:                                                               # the collar holds on to the neck, and the cloth beside it little by little lets go: it learns nothing from the shoulders
    from scipy.spatial import cKDTree; XL = A['X']; kc = np.clip((cKDTree(D['V0'][D['cuello']]*0+cose(P[n0-1])[D['cuello']]).query(XL)[0]-.006)/.040, 0, 1)*A['propio']; W = W*kc[:, None]+B0*(1-kc)[:, None]
a, b = err(B0), err(W); W2 = suave(W, 3); c = err(W2); [print('FIT', PR, n, 'mm: middle', np.median(e).round(1), '95 %', np.percentile(e, 95).round(1), 'worst', e.max().round(0)) for n, e in (('copied from the skin', a), ('learned', b), ('learned and evened', c))]; np.savez(f'{S}/pesos-{PR}.npz', M=W2, nombres=cand)
