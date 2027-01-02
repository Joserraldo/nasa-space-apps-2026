"""What is done to a garment after it fell: the seams are closed (each pair of points becomes one) and the seat of the trousers, which buckled to one side, is evened left and right.
python asienta.py <folder>      reads caida-*.npy; writes pantalon-alto.npz and sueter-alto.npz: X points, F quads, UV of the flat pattern for each point, id of each point once sewn"""
import sys, numpy as np; from scipy.spatial import cKDTree
S = sys.argv[1]; ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1)); cu = np.load(S+'/cuerpo.npz'); PC, FC = cu['P'], cu['F']
nf = np.cross(PC[FC[:, 2]]-PC[FC[:, 0]], PC[FC[:, 3]]-PC[FC[:, 1]]); NC = np.zeros_like(PC); [np.add.at(NC, FC[:, i], nf) for i in range(4)]; NC /= np.linalg.norm(NC, axis=1)[:, None]+1e-12; arb = cKDTree(PC)
def cose(C, n):
    i = np.arange(n)
    for _ in range(6): m = np.minimum(i[C[:, 0]], i[C[:, 1]]); np.minimum.at(i, C[:, 0], m); np.minimum.at(i, C[:, 1], m); i = i[i]
    return i
def junta(X, i): s = np.zeros_like(X); w = np.zeros(len(X)); np.add.at(s, i, X); np.add.at(w, i, 1); return (s/np.maximum(w, 1)[:, None])[i]
def alisa(X, i, F, n, k, peso):                                                 # softens the net where `peso` says, along its threads
    e = np.concatenate([F[:, [a, (a+1) % 4]] for a in range(4)]); e = i[e]
    for _ in range(n): s = np.zeros_like(X); w = np.zeros(len(X)); [(np.add.at(s, a, X[b]), np.add.at(w, a, 1)) for a, b in ((e[:, 0], e[:, 1]), (e[:, 1], e[:, 0]))]; m = s/np.maximum(w, 1)[:, None]; X = np.where((w > 0)[:, None], X+(m-X)*k*peso[:, None], X)[i]
    return X
def fuera(X, d, i=None, F=None):                                                # never nearer to the skin than d. The push is evened along the cloth, or the net of the body shows through it
    tot = np.zeros(len(X), bool)
    for v in range(3):
        r, j = arb.query(X, k=3); h = ((X[:, None]-PC[j])*NC[j]).sum(2).min(1); n = NC[j[:, 0]]; q = (h < d) & (h > -.03) & (r[:, 0] < .05); tot |= q; E = np.zeros_like(X); E[q] = (d-h[q])[:, None]*n[q]; E = alisa(E, i, F, 12, .5, np.ones(len(X))) if v < 2 else E*(h < .0012)[:, None]; X = X+E
    return X, int(tot.sum())
for pr in ('pantalon', 'sueter'):
    D = np.load(f'{S}/patron-{pr}.npz'); X = np.load(f'{S}/caida-{pr}.npy')[-1].astype(float); n = len(X); i = cose(D['C'], n); X = junta(X, i)
    if pr == 'pantalon':
        NU, NZ = int(D['NU']), int(D['NZ']); m = (NU+1)*(NZ+1)                  # the pieces of one leg are the mirror of the other's, point by point
        for f in (0, 1): a, b = np.arange(f*m, (f+1)*m), np.arange((2+f)*m, (3+f)*m); E = X[b]*[-1, 1, 1]; k = (.5*ss(.66, .74, X[a, 2]))[:, None]; A = X[a].copy(); X[a] = A*(1-k)+E*k; X[b] = (E*(1-k)+A*k)*[-1, 1, 1]
        q = D['UV'][:, 1] > .9225; X[q, :2] = [0, -.018]+(X[q, :2]-[0, -.018])*.965                 # the waist goes in, behind the band that covers it
        X = junta(X, i); X = alisa(X, i, D['F'], 14, .5, ss(.70, .78, X[:, 2])*(1-ss(.90, .92, X[:, 2]))*.8+.06)
    else: X = alisa(X, i, D['F'], 3, .5, np.full(n, .5))
    if pr == 'sueter':
        import json; J = {k: np.array(v) for k, v in json.load(open(S+'/esqueleto.json'))['juntas'].items()}
        for l, lado in ((1, 'D'), (2, 'I')):                                    # the cuffs: an even band of elastic round the forearm, with the last of the sleeve gathered into it. Simulated, the cloth rode over itself and left a slit
            c0, c1 = J['ante'+lado], J['mano'+lado]; ax = (c1-c0)/np.linalg.norm(c1-c0); g0, g1 = D[f'g0{l}'], D[f'g1{l}']; nm = g0.shape[1]-1; NC_ = 5; s0 = np.mean([(X[g[:, nm-NC_]]-c0)@ax for g in (g0, g1)]); tp = X[g0[-1, nm-3]]-c0; tp = tp-ax*(tp@ax); tp /= np.linalg.norm(tp); ot = np.cross(ax, tp); ot *= np.sign(-ot[1])
            for g, sg in ((g0, 1), (g1, -1)):
                r = np.linspace(-1, 1, g.shape[0])*np.pi/2
                for q in range(nm-NC_-3, nm+1): t = (q-(nm-NC_))*.0060; rad = .0372+.0016*np.sin(np.clip((q-(nm-NC_))/NC_, 0, 1)*np.pi)-.0012*(q == nm); P_ = c0+ax*(s0+t)+rad*(np.sin(r)[:, None]*tp+sg*np.cos(r)[:, None]*ot); k_ = np.clip((q-(nm-NC_-3))/3, 0, 1); X[g[:, q]] = X[g[:, q]]*(1-k_)+P_*k_
        X = junta(X, i); B = np.load(S+'/cinturilla.npy'); ab, rb = np.arctan2(B[:, 1]+.018, B[:, 0]), np.hypot(B[:, 0], B[:, 1]+.018); zf = D['UV'][:, 1]; q = np.flatnonzero((D['brazo'] == 0) & (zf < zf[D['brazo'] == 0].min()+.046)); an, rr = np.arctan2(X[q, 1]+.018, X[q, 0]), np.hypot(X[q, 0], X[q, 1]+.018); r1 = np.array([rb[np.abs((ab-x+np.pi) % (2*np.pi)-np.pi) < .16].max() for x in an])+.0062; k_ = 1-ss(.026, .046, zf[q]-zf[q].min()); g = (rr+(np.maximum(rr, r1)-rr)*k_)/rr; X[q, 0] *= g; X[q, 1] = -.018+(X[q, 1]+.018)*g; X = junta(X, i)      # and the rib covers the band and its loops all round
    X, k = fuera(X, .0035, i, D['F']); X = junta(X, i); print(pr, 'pushed off the skin', k, '| seam closed, points', len(np.unique(i)), 'of', n); np.savez(f'{S}/{pr}-alto.npz', X=X, F=D['F'], UV=D['UV'], id=i)
import os
if os.path.exists(S+'/patron-franela.npz'):                                      # the shirt comes from camisa.py, already fallen
    D = np.load(S+'/patron-franela.npz'); X = D['V0'].astype(float); i = cose(D['C'], len(X)); X = junta(X, i); pz, fil = D['pieza'], D['fila']; KZ = float(D['KZ']); u = np.abs(D['UV'][:, 0]); A = np.load(S+'/pantalon-alto.npz')['X']
    X = alisa(X, i, D['F'], 12, .6, (pz >= 2)*(1-ss(2, 9, fil))*1.); X = alisa(X, i, D['F'], 2, .5, np.full(len(X), .5)); col = np.zeros(len(X), int); col[pz >= 2] = (np.arange(len(X))[pz >= 2]-np.flatnonzero(pz >= 2)[0]) % 40
    pol = lambda P: (np.arctan2(P[:, 0], -(P[:, 1]+.012)), np.hypot(P[:, 0], P[:, 1]+.012)); a, r = pol(X); aA, rA = pol(A); tP = cKDTree(np.c_[aA*.13, A[:, 2]])
    def pon_r(q, r1): g = r1/np.maximum(r[q], 1e-6); X[q, 0] *= g; X[q, 1] = -.012+(X[q, 1]+.012)*g; r[q] = r1
    def entre(q, de, modo, d=.011, k=12):                                       # the nearest (or farthest) cloth of `de` seen from the middle of her, in front of each point of q
        t = cKDTree(np.c_[a[de]*.14, X[de, 2]]); e, j = t.query(np.c_[a[q]*.14, X[q, 2]], k=k); return np.where(e < d, r[de][j], 9).min(1) if modo == 'min' else np.where(e < d, r[de][j], -9).max(1)
    lat = (X[:, 2] > KZ-.080) & (np.abs(a) > .45) & (fil < 52); cara = np.zeros(len(X), bool)                     # the two layers of each sleeve, flat on the hip: which one is outside
    for m in (0, 1):
        q = (pz == 2+m) & lat; mit = np.sin(2*np.pi*col/40) >= 0; cara[q] = mit[q] if np.median(r[q & mit]) > np.median(r[q & ~mit]) else ~mit[q]
    den, afu, so = np.flatnonzero((pz >= 2) & lat & ~cara), np.flatnonzero((pz >= 2) & lat & cara), np.flatnonzero((pz == 0) & (u > .200)); _, jp = tP.query(np.c_[a*.13, X[:, 2]], k=6); rp = rA[jp].max(1)
    r_so = np.maximum(rp[so]+.0022, np.minimum(r[so], entre(so, den, 'min')-.0026)); pon_r(so, r_so); k = entre(den, so, 'max'); pon_r(den, np.maximum(r[den], np.maximum(k, rp[den])+.0026)); k = entre(afu, den, 'max', .008, 6); pon_r(afu, np.where(fil[afu] < 4, np.maximum(k, rp[afu]+.0028)+.0005+.0022*fil[afu]/4, np.maximum(r[afu], k+.0026))); X = alisa(X, i, D['F'], 3, .5, lat*.8); a, r = pol(X)
    G = D['cuerpo']; U0 = D['UV'][G[0], 0]                                      # each front lies open on the hip, gathered in two soft folds under the sleeve that holds it
    for sg in (-1, 1):
        c0 = int(np.argmin(np.abs(U0-sg*.250))); co = np.flatnonzero(U0*sg > .250); du = np.abs(U0[co])-.250; k = ss(0, .030, du); z0_ = X[G[:, c0], 2]; z0_ = np.minimum.accumulate(z0_); a0_ = a[G[:, c0]]; a0_ = np.convolve(np.pad(a0_, 4, 'edge'), np.ones(9)/9, 'valid')
        for j in range(len(G)):
            v = G[j, co]; an = a0_[j]-np.sign(a0_[j])*du*.60/.150; z1 = z0_[j]+.045*ss(.10, .184, du)**2*(j/len(G))**3; _, jp = tP.query(np.c_[an*.13, z1], k=6); pl = ss(KZ-.055, KZ-.085, z0_[j]); r1 = rA[jp].max(1)+.0034+.0042*pl*(1-np.cos(2*np.pi*du/.062))*.5; A1 = a[v]*(1-k)+an*k; R1 = r[v]*(1-k)+r1*k; X[v] = np.stack([np.sin(A1)*R1, -.012-np.cos(A1)*R1, X[v, 2]*(1-k)+z1*k], -1)
    a, r = pol(X); r[so] = np.minimum(r[so], np.where((X[so, 2] > KZ-.050), entre(so, den, 'min')-.0026, 9)); pon_r(so, np.maximum(r[so], .01))
    q = np.flatnonzero((pz == 0)); _, jp = tP.query(np.c_[a[q]*.13, X[q, 2]], k=10); rq = rA[jp].max(1); g = np.maximum(r[q]-rq, .0028); cae = ss(.020, .060, KZ-X[q, 2]); pon_r(q, rq+np.maximum(.0028, g*(1-.78*cae*ss(.09, .20, u[q])-.30*cae))); X = alisa(X, i, D['F'], 10, .6, (pz == 0)*(1-lat*.6)*1.); a, r = pol(X)      # the fronts lie on the hip: held away they were two square ears
    q = np.flatnonzero(pz == 1); k = entre(q, np.flatnonzero(pz == 0), 'max', .012, 14); pon_r(q, np.maximum(r[q], k+.0030))
    B = np.load(S+'/cinturilla.npy'); aB, rB = pol(B); q = np.flatnonzero((np.abs(a) > .50) & (X[:, 2] > KZ-.060) & ((pz < 2) | (fil < 44))); rb = np.array([rB[np.abs((aB-x+np.pi) % (2*np.pi)-np.pi) < .10].max() for x in a[q]])+.0012; g = r[q]-rb; k = ss(KZ-.060, KZ-.020, X[q, 2])*ss(.50, .85, np.abs(a[q])); pon_r(q, np.where(g > 0, rb+g*(1-.62*k), r[q]))      # the knot pulls it tight round the waist: no corner stands out
    CT = np.load(S+'/cadera.npz'); RT, z0, dz = CT['R'], float(CT['z0']), float(CT['dz']); q = np.flatnonzero((pz >= 2) & (fil >= 44)); k = np.clip(np.round((z0-X[q, 2])/dz).astype(int), 0, 74); rs = RT[k, np.round((a[q] % (2*np.pi))/(2*np.pi)*180).astype(int) % 180]; h = r[q]-rs; baja = ss(0, .120, KZ-X[q, 2]); f = 1+((.48-.34*baja)-1)*ss(44, 54, fil[q]); pon_r(q, rs+np.maximum(h, 0)*f+np.minimum(h, 0)+.002*baja)      # the knot and the two ends lean on her, in one sweep, not out in the air
    X = junta(X, i); X = alisa(X, i, D['F'], 8, .6, ((pz == 0) & (u > .215) | (fil > 58))*1.); X = alisa(X, i, D['F'], 2, .5, np.full(len(X), .4)); r, _ = cKDTree(A).query(X)
    for m in (0, 1): q = (pz == 2+m) & (fil >= 90); print('TAIL', m, 'off the trousers mm: nearest', round(float(r[q].min())*1000, 1), 'middle', round(float(np.median(r[q]))*1000, 1), 'farthest', round(float(r[q].max())*1000, 1), 'limit 30')
    q = pz == 0; print('the whole shirt, farthest from the trousers mm', round(float(r.max())*1000)); np.savez(S+'/franela-alto.npz', X=X, F=D['F'], UV=D['UV'], id=i)
