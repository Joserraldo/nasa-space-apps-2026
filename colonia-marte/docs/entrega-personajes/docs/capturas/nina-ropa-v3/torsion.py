"""Own check of what Animaciones measured: how much her bare body, and the trousers, stretch when thigh or upper arm turn about themselves, with the bones she has and with one more that takes the turn little by little; and where the share of the shoulder is lost.
python torsion.py <folder with cuerpo.npz, exploradora.json, transfer.npz>"""
import sys, os, numpy as np; A = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, A+'/../nina-ropa-v2'); from poses import *
D = sys.argv[1]; N = Nina(D); H = N.H; C = np.load(D+'/cuerpo.npz'); HC = [str(h) for h in C['H']]; W = np.zeros((len(C['P']), len(H))); [W.__setitem__((slice(None), H.index(h)), C['W'][:, k]) for k, h in enumerate(HC) if h in H]; P, F = C['P'], C['F']
def estira(X, Y, F, q): a = F.ravel(); b = np.roll(F, -1, 1).ravel(); E = np.unique(np.sort(np.c_[a, b], 1), axis=0); E = E[(E[:, 0] != E[:, 1]) & q[E[:, 0]] & q[E[:, 1]]]; l = np.linalg.norm(X[E[:, 0]]-X[E[:, 1]], axis=1); ok = l > 2e-4; r = (np.linalg.norm(Y[E[:, 0]]-Y[E[:, 1]], axis=1)/np.maximum(l, 1e-9))[ok]; return np.percentile(r, [95, 99, 100]).round(2)
def prueba(nom, P, F, W, hueso, hijo, g, zona, padre_de_hijo=None):
    u = un(N.J[hijo]-N.J[hueso]); R = eje(u, np.radians(g)); sub = {hueso: R}; fuera = [h for h in H if h == hueso or cuelga(h, hueso)]; G = N.coloca({h: R for h in fuera}); Y0 = aplica(P, W, G, N)
    i = H.index(hueso); t = np.clip((P-N.J[hueso])@u/np.linalg.norm(N.J[hijo]-N.J[hueso]), 0, 1); W2 = np.c_[W, W[:, i]*t]; W2[:, i] *= 1-t; H.append('GIRO'); N.P['GIRO'] = hueso; N.J['GIRO'] = N.J[hueso]; G2 = dict(G); G2['GIRO'] = G[hueso]; G2[hueso] = (np.eye(3), np.zeros(3)); Y1 = aplica(P, W2, G2, N); H.pop(); N.P.pop('GIRO'); N.J.pop('GIRO')
    print(f'TURN {nom:26s} {g:3d} degrees | stretch 95, 99 %, worst: as it is', estira(P, Y0, F, zona), '| with a bone for the turn', estira(P, Y1, F, zona))
def cuelga(h, a):
    while h: h = N.P[h]; \
        # up the tree
    return False
def cuelga(h, a):
    while N.P.get(h):
        h = N.P[h]
        if h == a: return True
    return False
c4 = cuatro(W); z = lambda X, W_, hs: W_[:, [H.index(h) for h in hs]].sum(1) > .02
for g in (20, 34, 42): prueba('thigh, body', P, F, c4, 'musloD', 'piernaD', g, z(P, c4, ['musloD']))
X = np.load(A+'/telas/caida.npz')['X'].astype(float); FP = np.load(A+'/telas/prenda.npz')['F']; T = np.load(D+'/transfer.npz')['w']
for g in (20, 34, 42): prueba('thigh, trousers v3', X, FP, T, 'musloD', 'piernaD', g, z(X, T, ['musloD']))
for g in (45, 65, 90): prueba('upper arm, body', P, F, c4, 'brazoD', 'anteD', g, z(P, c4, ['brazoD']))
# the shoulder
B = np.load(A+'/../nina-ropa-v2/fuentes/cuerpo_nina.npz'); n = [str(x) for x in B['names']]; WB = B['W']; ti = np.unique([i for f in B['tights'].tolist() for i in f if i >= 0])
for s in 'ID':
    k = n.index('hombro'+s); v = int(WB[:, k].argmax()); enF = np.zeros(len(WB), bool); enF[np.unique([i for f in B['body'].tolist() for i in f if i >= 0])] = True
    print('SHOULDER', s, '| source, any point', WB[:, k].max().round(2), 'at', B['P'][v].round(3), 'on the body surface', bool(enF[v]), '| surface', WB[enF, k].max().round(2), '| the part used for clothes', WB[ti, k].max().round(2), '| divided once (cuerpo.npz)', C['W'][:, HC.index('hombro'+s)].max().round(2), '| trousers', T[:, H.index('hombro'+s)].max().round(3), '| points', int(len(WB)), int(enF.sum()), len(ti))
