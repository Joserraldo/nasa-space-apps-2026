"""Does Transfer Weights cure it? The garment takes what her body has. Body and new trousers of Personajes with the weights transferred, thigh and arm turned on their own axis: as the skeleton is, and with one bone of twist more (the far half of the turn).
python transferidos.py <work folder of nina-ropa-v3>      only reads"""
import sys, numpy as np, pathlib; A = pathlib.Path(__file__).parent; sys.path.insert(0, str(A/'../../nina-ropa-v2')); from poses import *
D = sys.argv[1]; N = Nina(D); C = np.load(D+'/cuerpo.npz'); H0 = [str(h) for h in C['H']]
def en(W, H): o = np.zeros((len(W), len(N.H))); [o.__setitem__((slice(None), N.H.index(h)), W[:, k]) for k, h in enumerate(H) if h in N.H]; return cuatro(o)
def gira(h, hijo, g):                                                    # everything that hangs from h turned g degrees on the axis of h
    u = un(N.J[hijo]-N.J[h]); R = eje(u, gr(g)); baja = lambda n: n == h or (N.P[n] and baja(N.P[n])); return N.coloca({n: R for n in N.H if baja(n)}), u
def con_torsion(W, P, h, hijo, G, u, g):                                # the weight of h given to five steps of the turn along it: what one twist bone at each end does with dual quaternions
    a, L = N.J[h], np.linalg.norm(N.J[hijo]-N.J[h]); t = np.clip((P-a)@u/L, 0, 1); i = N.H.index(h); W2 = np.c_[W, W[:, i]*(1-t)]; W2[:, i] = W[:, i]*t; M = Nina.__new__(Nina); M.__dict__.update(N.__dict__); M.H = N.H+['x']; M.P = {**N.P, 'x': N.P[h]}; return W2, {**G, 'x': (np.eye(3), np.zeros(3))}, M
def estira(Y, X, F, c, r):
    e = np.unique(np.sort(np.concatenate([F[:, [i, (i+1) % F.shape[1]]] for i in range(F.shape[1])]), 1), axis=0); l = np.linalg.norm(X[e[:, 0]]-X[e[:, 1]], axis=1); k = (l > 5e-4) & (np.linalg.norm(X[e].mean(1)-c, axis=1) < r); s = np.linalg.norm(Y[e[k, 0]]-Y[e[k, 1]], axis=1)/l[k]; return np.percentile(s, 99).round(2), round(float((s > 1.3).mean()*100), 1)
cosas = [('her body', C['P'].astype(float), C['F'], en(C['W'], H0))]
try: X = np.load(D+'/vestida.npz')['X'].astype(float); cosas.append(('new trousers, Transfer Weights', X, np.load(D+'/prenda.npz')['F'], np.load(D+'/transfer.npz')['w']))
except Exception as x: print('trousers not read:', x)
for n, P, F, W in cosas:
    print(n, '| points without bone', int((W.sum(1) < .5).sum()), '| most that the shoulder blade carries', W[:, N.H.index('hombroD')].max().round(2))
    for h, hijo, gs in (('musloD', 'piernaD', (23, 42)), ('brazoD', 'anteD', (65, 90))):
        if 'trousers' in n and h[0] == 'b': continue
        for g in gs: G, u = gira(h, hijo, g); a = estira(aplica(P, W, G, N), P, F, N.J[h], .12); W2, G2, M = con_torsion(W, P, h, hijo, G, u, g); b = estira(aplica(P, W2, G2, M), P, F, N.J[h], .12); print(f'   {h} turned {g}: worst 1 % {a[0]} and {a[1]} % of it out of shape | with a twist bone {b[0]} and {b[1]} %')
