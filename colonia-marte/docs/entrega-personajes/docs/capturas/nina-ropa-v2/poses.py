"""What the other scripts share, with numpy alone: her joints, the movements the cloth learns from, the way the game bends a point (dual quaternions, src/scenes/personas/cuerpo.ts) and how much of each fold it calls for.
Frame of Blender: x to her right, y ahead, z up. Metres, radians."""
import json, numpy as np
def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def eje(u, a): u = np.asarray(u, float)/np.linalg.norm(u); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def lleva(a, b): a, b = np.asarray(a, float)/np.linalg.norm(a), np.asarray(b, float)/np.linalg.norm(b); c = np.cross(a, b); n = np.linalg.norm(c); return eje(c, np.arctan2(n, a@b)) if n > 1e-9 else np.eye(3)
su = lambda x: (lambda t: t*t*(3-2*t))(np.clip(x, 0, 1)); un = lambda v: v/np.linalg.norm(v); ang = lambda a, b: np.arccos(np.clip(un(a)@un(b), -1, 1)); gr = np.radians
class Nina:
    def __init__(s, D):
        E = json.load(open(D+'/exploradora.json')); s.J = {k: np.array([v[0], -v[2], v[1]]) for k, v in E['juntas'].items()}; s.P = E['padres']; s.H = list(E['juntas']); s.orden = []
        def baja(n):
            if n in s.orden: return
            s.P[n] and baja(s.P[n]); s.orden.append(n)
        [baja(n) for n in s.H]
    def coloca(s, R, base=None):                                                # global turn of each bone that moves; the rest go with their parent. Gives turn and place: point -> R p + t
        G = {}
        for n in s.orden:
            p = s.P[n]; r = R[n] if n in R else (G[p][0] if p else np.eye(3)); o = (s.J[n] if base is None else base) if not p else G[p][0]@s.J[n]+G[p][1]; G[n] = (r, o-r@s.J[n])
        return G
    def pierna(s, **a):                                                         # caderaI, caderaD: thigh ahead; rodillaI, rodillaD: knee bent; degrees
        R = {}
        for l in 'ID': h, k = gr(a.get('cadera'+l, 0)), gr(a.get('rodilla'+l, 0)); R['muslo'+l] = rx(h); R['pierna'+l] = rx(h-k); R['pie'+l] = rx(h-k+gr(a.get('pie'+l, 0)))
        return s.coloca(R)
    def brazo(s, k, arriba=0, delante=0, codo=0):                              # both arms at once, as shares of the poses of the game; codo in degrees
        R = {}
        for l, g in (('I', -1), ('D', 1)):
            u, f = s.J['ante'+l]-s.J['brazo'+l], s.J['mano'+l]-s.J['ante'+l]; d = (g*.60, .30, .74) if arriba else (g*.16, .98, .08); A = lleva(u, d); w = np.array([A[2, 1]-A[1, 2], A[0, 2]-A[2, 0], A[1, 0]-A[0, 1]]); an = np.arccos(np.clip((np.trace(A)-1)/2, -1, 1)); A = eje(w, an*k*max(arriba, delante)) if max(arriba, delante) > 0 else np.eye(3); c = eje(np.cross(f, (0, 1, .25)), gr(codo*k)); R['brazo'+l] = A; R['ante'+l] = A@c; R['mano'+l] = A@c; R['giro'+l] = A@c
        return s.coloca(R)
    def pide_pierna(s, G, l):                                                   # Ropa.pliegues of the game: share of the bent knee, share of the raised thigh
        c, m, p = (G[n][0] for n in ('cadera', 'muslo'+l, 'pierna'+l)); m0 = un(s.J['pierna'+l]-s.J['muslo'+l]); k0 = s.J['pie'+l]-s.J['pierna'+l]; mm = m@m0; r = ang(p@k0, mm); mm = c.T@mm; return np.array([su(r/gr(100)), su(ang(mm, m0)/gr(80)) if mm[1] > m0[1] else 0.])
    def pide_brazo(s, G, l, g):
        pe = G['pecho'][0]; u0 = un(s.J['ante'+l]-s.J['brazo'+l]); f0 = un(s.J['mano'+l]-s.J['ante'+l]); u = G['brazo'+l][0]@u0; f = G['ante'+l][0]@f0; c0 = ang(f0, u0); co = ang(f, u); u = pe.T@u; cerca = lambda d: su(1-ang(u, d)/max(.2, ang(u0, d))); x, y = cerca((g*.60, .30, .74)), cerca((g*.16, .98, .08)); t = max(1, x+y); return np.array([x/t, y/t, su((co-c0)/(gr(95)-c0))])
ss = lambda a, b, x: su((x-a)/(b-a))
PASOS = (.15, .3, .45, .6, .72, .84, .93, 1.)
PIERNAS = {'rodilla': dict(rodillaI=112, rodillaD=112), 'cadera': dict(caderaI=85, caderaD=85, rodillaI=10, rodillaD=10), 'junto': dict(caderaI=92, caderaD=92, rodillaI=110, rodillaD=110), 'sube': dict(caderaI=60, caderaD=60, rodillaI=85, rodillaD=85), 'pasoI': dict(caderaI=52, rodillaI=40, caderaD=-20, rodillaD=34), 'pasoD': dict(caderaD=52, rodillaD=40, caderaI=-20, rodillaI=34)}
BRAZOS = {'arriba': dict(arriba=1), 'delante': dict(delante=1), 'codo': dict(codo=100), 'junto': dict(delante=.55, codo=85), 'medio': dict(arriba=.5, codo=45)}
MOVIMIENTOS = dict(pantalon=PIERNAS, campera=BRAZOS)
def cuadros(N, prenda):                                                         # every step of every movement
    for n, a in MOVIMIENTOS[prenda].items():
        for i, k in enumerate(PASOS): yield n, i, (N.pierna(**{q: v*k for q, v in a.items()}) if prenda == 'pantalon' else N.brazo(k, **a))
def quat(R):
    K = np.array([[R[0, 0]-R[1, 1]-R[2, 2], 0, 0, 0], [R[0, 1]+R[1, 0], R[1, 1]-R[0, 0]-R[2, 2], 0, 0], [R[0, 2]+R[2, 0], R[1, 2]+R[2, 1], R[2, 2]-R[0, 0]-R[1, 1], 0], [R[2, 1]-R[1, 2], R[0, 2]-R[2, 0], R[1, 0]-R[0, 1], np.trace(R)]])/3; w, v = np.linalg.eigh(K); q = v[[3, 0, 1, 2], -1]; return q if q[0] >= 0 else -q
def qm(a, b): w1, x1, y1, z1 = a.T; w2, x2, y2, z2 = b.T; return np.stack([w1*w2-x1*x2-y1*y2-z1*z2, w1*x2+x1*w2+y1*z2-z1*y2, w1*y2-x1*z2+y1*w2+z1*x2, w1*z2+x1*y2-y1*x2+z1*w2], 1)
def rigido(W, G, H, P):                                                         # the turn and place the game gives each point
    q = np.array([quat(G[h][0]) for h in H]); t = np.array([G[h][1] for h in H]); ix = {h: i for i, h in enumerate(H)}
    for h in sorted(H, key=lambda h: prof(h, P)): p = P[h]; (p and q[ix[h]]@q[ix[p]] < 0) and q.__setitem__(ix[h], -q[ix[h]])
    dq = .5*qm(np.c_[np.zeros(len(H)), t], q); a, b = W@q, W@dq; l = np.linalg.norm(a, axis=1, keepdims=True); a, b = a/l, b/l; tr = 2*qm(b, a*[1, -1, -1, -1])[:, 1:]; w_, x, y, z = a.T; tr -= 0
    return np.stack([np.stack([1-2*(y*y+z*z), 2*(x*y-z*w_), 2*(x*z+y*w_)], 1), np.stack([2*(x*y+z*w_), 1-2*(x*x+z*z), 2*(y*z-x*w_)], 1), np.stack([2*(x*z-y*w_), 2*(y*z+x*w_), 1-2*(x*x+y*y)], 1)], 1), tr
def prof(h, P): n = 0; return n if not P[h] else 1+prof(P[h], P)
def cuatro(W): W = W.copy(); q = np.argsort(-W, 1)[:, 4:]; np.put_along_axis(W, q, 0, 1); W[W < .004] = 0; return W/W.sum(1, keepdims=True)
def aplica(P, W, G, N): R, t = rigido(W, G, N.H, N.P); return np.einsum('vij,vj->vi', R, P)+t
def normales(X, F): n = np.zeros_like(X); F = np.asarray(F); c = np.cross(X[F[:, 2]]-X[F[:, 0]], X[F[:, 3]]-X[F[:, 1]]); [np.add.at(n, F[:, k], c) for k in range(4)]; return n/np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def rodajas(X0, N, l, hueso, hijo, tramo, n, solo):                             # rings of cloth round a limb, chosen once, standing
    a, b = N.J[hueso+l], N.J[hijo+l]; m = b-a; L = np.linalg.norm(m); t = (X0-a)@m/L/L; r = np.linalg.norm((X0-a)-np.outer((X0-a)@m/L, m/L), axis=1); c = np.linspace(*tramo, n+1); return [np.flatnonzero((t >= c[i]) & (t < c[i+1]) & (r < .095) & solo) for i in range(n)]
def anillo(X, G, N, l, hueso, hijo, q):                                         # the ring as the limb sees it: width, depth, area
    from scipy.spatial import ConvexHull; R, t = G[hueso+l]; Y = (X[q]-t)@R; e = un(N.J[hijo+l]-N.J[hueso+l]); la = un(np.array([1., 0, 0])-e*e[0]); fr = np.cross(la, e); P = np.c_[Y@la, Y@fr]; return np.array([np.ptp(P[:, 0]), np.ptp(P[:, 1]), ConvexHull(P).volume**.5])
def prenda(D, pr, H):                                                            # a garment as the builder leaves it: the jacket lies under the straps of the pack
    R = dict(np.load(D+'/ropa.npz'))
    if pr == 'campera': q = np.load(D+'/campera-puesta.npz'); R['campera|r'], R['campera|w'] = q['r'], q['w']
    w = R[pr+'|w']; R[pr+'|w'] = cuatro(np.pad(w, ((0, 0), (0, len(H)-w.shape[1])))); return R
