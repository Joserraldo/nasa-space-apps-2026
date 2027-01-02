"""The two nets of each garment: the fine one that fell (alto) and the light one for the game (bajo), which takes one thread of every two or three of the same pattern. So the light net has only squares, its rings go round knees, elbows and hips, and both share the same flat map.
python liviana.py <folder> [pantalon sueter franela]      reads <garment>-alto.npz and patron-*.npz; writes <garment>-juego.npz"""
import sys, numpy as np; from scipy.spatial import cKDTree
S = sys.argv[1]; PR = sys.argv[2:] or ['pantalon', 'sueter', 'franela']; ATLAS = {'pantalon': (-.030, .145, 1522, 2048, 1280), 'sueter': (-.480, .864, 2040, 2048, 2048), 'franela': (-.006, -.006, 2024, 2048, 1216)}      # where the flat map starts, pixels for each metre, size of the picture
def elige(n, paso, fijos=()):                                                   # which threads stay: both edges, those that are asked for, and one of each `paso`
    f = sorted({0, n-1, *fijos}); o = []
    for a, b in zip(f[:-1], f[1:]): k = max(1, round((b-a)/paso)); o += [round(a+(b-a)*i/k) for i in range(k)]
    return np.array(o+[n-1])
class Malla:
    def __init__(s, X, UV, id_): s.X, s.UV, s.id, s.F, s.FA = list(map(np.asarray, X)), list(map(np.asarray, UV)), list(id_), [], []; s.extra = {}; s.zona = [0]*len(s.X)
    def punto(s, p, uv, clave=None, zona=0):
        s.X.append(np.asarray(p)); s.UV.append(np.asarray(uv)); s.id.append(len(s.X)-1 if clave is None else s.extra.setdefault(clave, len(s.X)-1)); s.zona.append(zona); return len(s.X)-1
    def red(s, g, fina=False): a = np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 4); (s.FA if fina else s.F).extend(a.tolist())
    def guarda(s, n, **k):
        X = np.array([x for x in s.X], float); UV = np.array(s.UV, float); i = np.array(s.id); i = i[i]; F, FA = np.array(s.F), np.array(s.FA); q = lambda F: F[[len(set(i[f])) > 2 for f in F]]; F, FA = q(F), q(FA); Nn = dict(X=X, N=s.N); F, FA = orienta(F, i, Nn), orienta(FA, i, Nn); tri = sum(len(set(i[f]))-2 for f in F); np.savez(f'{S}/{n}-juego.npz', X=X, UV=UV, id=i, F=F, FA=FA, zona=np.array(s.zona), **k); print(n, '| light: squares', len(F), 'triangles', tri, '| fine: triangles', 2*len(FA))
def normales(X, i, F):
    f = i[F]; n = np.cross(X[f[:, 2]]-X[f[:, 0]], X[f[:, 3]]-X[f[:, 1]]); N = np.zeros_like(X); [np.add.at(N, f[:, k], n) for k in range(4)]; N = N[i]; return N/(np.linalg.norm(N, axis=1)[:, None]+1e-12)
def orienta(F, i, N):                                                           # every square looks outwards: one is read from the cloth and the rest follow along the edges
    f = i[F]; E = {}
    for k, q in enumerate(f.tolist()):
        for a in range(4):
            x, y = q[a], q[(a+1) % 4]
            if x != y: E.setdefault((min(x, y), max(x, y)), []).append((k, x < y))
    ve = np.zeros(len(F), bool); gira = np.zeros(len(F), bool); G = F.copy()
    for s0 in range(len(F)):
        if ve[s0]: continue
        pila, comp = [s0], []; ve[s0] = True
        while pila:
            k = pila.pop(); comp.append(k); q = f[k].tolist()
            for a in range(4):
                x, y = q[a], q[(a+1) % 4]
                for o, d in E.get((min(x, y), max(x, y)), ()):
                    if o != k and not ve[o]: ve[o] = True; gira[o] = gira[k] ^ (d == (x < y)); pila.append(o)
        comp = np.array(comp); fc = f[comp]; n = np.cross(N['X'][fc[:, 2]]-N['X'][fc[:, 0]], N['X'][fc[:, 3]]-N['X'][fc[:, 1]])*np.where(gira[comp], -1, 1)[:, None]; v = (n*N['N'][np.minimum(fc[:, 0], len(N['N'])-1)]*(fc[:, 0] < len(N['N']))[:, None]).sum()
        if v < 0: gira[comp] = ~gira[comp]
    G[gira] = G[gira][:, ::-1]; return G
def dobladillo(M, g, dentro, cols, N, uvd):                                     # an edge folded in, along the inner side of its own cloth: going straight up it came out through a cloth that opens, like a tray round the waist
    f = [g]
    for k, (v_, h) in enumerate(((g, .0016), (dentro, .0026))): f.append(np.array([M.punto(M.X[a]-N[a]*h, M.UV[b]+np.array(uvd)*(k+1)*.45, ('dob', k, int(M.id[b]))) for a, b in zip(v_, g)]))
    f = np.array(f); M.red(f, True); M.red(f[:, cols])
if 'pantalon' in PR:
    D, A = np.load(S+'/patron-pantalon.npz'), np.load(S+'/pantalon-alto.npz'); NU, NZ = int(D['NU']), int(D['NZ']); JC = int(D['JC']); m = (NU+1)*(NZ+1); M = Malla(A['X'], A['UV'], A['id']); M.N = N = normales(A['X'], A['id'], A['F']); cj = elige(NU+1, 2); rj = elige(NZ+1, 3, (JC, NZ-4))
    for k in range(4): g = (k*m+np.arange(m)).reshape(NZ+1, NU+1); M.red(g, True); M.red(g[np.ix_(rj, cj)]); dobladillo(M, g[-1], g[-3], cj, N, (0, -.012))
    M.guarda('pantalon', lados=np.sign(A['X'][:, 0]))
if 'sueter' in PR:
    D, A = np.load(S+'/patron-sueter.npz'), np.load(S+'/sueter-alto.npz'); UV = A['UV'].copy(); UV[:, 1] += 0; fr = UV[:, 0] > .55; UV[fr] -= [1.1, 0]; UV[:, 1] = np.where(fr, UV[:, 1]-.0, UV[:, 1]+.475); M = Malla(A['X'], UV, A['id']); M.N = N = normales(A['X'], A['id'], A['F']); J = X_ = None; NA, NB = int(D['NA']), int(D['NB']); rt = np.r_[elige(NB+1, 2.4), NB+elige(NA+1, 2)[1:]]; ra = elige(NA+1, 2)
    for f in (0, 1):
        g = D[f'g{f}0']; M.red(g, True); M.red(g[np.ix_(rt, elige(g.shape[1], 2))]); dobladillo(M, g[0], g[2], elige(g.shape[1], 2), N, (0, -.010))
        for l in (1, 2): g = D[f'g{f}{l}']; M.red(g, True); M.red(g[np.ix_(ra, elige(g.shape[1], 2))]); d = UV[g[:, -1]].mean(0)-UV[g[:, -2]].mean(0); dobladillo(M, g[:, -1], g[:, -3], ra, N, d/np.linalg.norm(d)*.010)
    # the collar: a band of ribs, sewn to the neck of the sweater and turned over on itself
    X, i = A['X'], A['id']; c = D['cuello']; n2 = len(c)//2; fr_, de = c[:n2], c[n2:]; lazo = np.r_[fr_, de[::-1][1:-1]] if i[fr_[0]] == i[de[0]] else np.r_[fr_, de[::-1]]; P = X[lazo]; eje = np.array([0, -.014]); V = np.load(S+'/cuerpo-visto.npy'); V = V[(V[:, 2] > 1.28) & (V[:, 2] < 1.40) & (np.hypot(V[:, 0], V[:, 1]) < .09)]; an = np.arctan2(P[:, 1]-eje[1], P[:, 0]-eje[0])
    def cuello_r(a, z): d = V[np.abs(V[:, 2]-z) < .009]; b = np.arctan2(d[:, 1]-eje[1], d[:, 0]-eje[0]); r = np.hypot(d[:, 0]-eje[0], d[:, 1]-eje[1]); w = np.exp(-(((b-a+np.pi) % (2*np.pi)-np.pi)/.25)**2); return (r*w).sum()/w.sum()
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[P, P[:1]], axis=0), axis=1))]; perfil = [(0, .0006, 0), (.006, .0042, .18), (.016, .0050, .55), (.026, .0046, .85), (.0320, .0026, 1.), (.0325, -.0004, 1.), (.027, -.0024, .9), (.012, -.0024, .5)]; filas = []
    alt = P[:, 2].copy(); alt = np.array([np.mean(alt[[(k+d) % len(alt) for d in (-2, -1, 0, 1, 2)]]) for k in range(len(alt))]); rT = np.array([cuello_r(a, z+.032)+.0065 for a, z in zip(an, alt)]); rT = np.mean([np.roll(rT, d) for d in (-2, -1, 0, 1, 2)], 0); r0 = np.hypot(P[:, 0]-eje[0], P[:, 1]-eje[1])
    for h, sal, t in perfil:
        fila = []
        for k in range(len(lazo)+1): q = k % len(lazo); r = r0[q]*(1-t)+min(rT[q], r0[q])*t+sal; z = (P[q, 2] if h < .001 else alt[q]*min(1, h/.008)+P[q, 2]*(1-min(1, h/.008)))+h; fila.append(M.punto([eje[0]+np.cos(an[q])*r, eje[1]+np.sin(an[q])*r, z], [-.40+L[k], 1.803+len(filas)*.008], ('cue', len(filas), q), 3))
        filas.append(np.array(fila))
    g = np.array(filas); luz = {int(M.id[v]) for f in M.F for v in f}; ck = [k for k in range(len(lazo)) if int(i[lazo[k]]) in luz]; [(M.id.__setitem__(g[0, k], M.id[lazo[k % len(lazo)]]), M.X.__setitem__(g[0, k], M.X[lazo[k % len(lazo)]])) for k in range(len(lazo)+1)]; M.red(g, True); M.red(g[:, ck+[len(lazo)]] if ck[0] == 0 else g[:, ck+[ck[0]]]); M.guarda('sueter')      # the light collar is sewn only where the light sweater has a point: otherwise there is a crack
if 'franela' in PR:
    D, A = np.load(S+'/patron-franela.npz'), np.load(S+'/franela-alto.npz'); UV = A['UV'].copy(); pz = D['pieza']; UV[pz == 0] = UV[pz == 0]*[1, 1]+[.445, .012]; UV[pz == 1] = UV[pz == 1]*[1, 1]; q = pz == 1; UV[q] += [.20-UV[q, 0].min(), .285-UV[q, 1].min()]
    for m in (0, 1): q = pz == 2+m; UV[q] = np.stack([UV[q, 1]+.505*m, UV[q, 0]+.385], -1)
    M = Malla(A['X'], UV, A['id']); M.N = normales(A['X'], A['id'], A['F']); g = D['cuerpo']; M.red(g, True); M.red(g[np.ix_(elige(39, 2.5), elige(138, 2.5))]); g = D['solapa']; M.red(g, True); M.red(g[np.ix_(elige(9, 2), elige(53, 2.5))])
    for m in (0, 1):
        g = D[f'manga{m}']; w = .200; ult = np.array([M.punto(A['X'][v], UV[v]+[0, w], ('man', m, v)) for v in g[:, 0]])
        for a, b in zip(ult, g[:, 0]): M.id[a] = M.id[b]
        g = np.c_[g, ult]; M.red(g, True); M.red(g[np.ix_(elige(len(g), 2), elige(41, 2.5))])
    M.guarda('franela', pieza=pz)
