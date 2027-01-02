# The explorer: head, hair, eyes and shoes of "Space Adventure" (LowPolyBoy, CC BY 4.0), hands of the Blender Studio base meshes (CC0), clothes of our own.
# blender -b --disable-autoexec <SpaceAdventureKit.blend> -P exploradora.py -- <human_base_meshes_bundle.blend> <nina_juego.npz> <out folder>
import bpy, bmesh, sys, os, json, numpy as np
from math import sin, cos, pi, atan2, sqrt, hypot
from mathutils import Vector, Matrix, noise as mn
from mathutils.bvhtree import BVHTree
LIB, DAT, SAL, CUERPO = sys.argv[sys.argv.index('--')+1:][:4]; V3 = Vector; sc = bpy.context.scene; AQUI = os.path.dirname(os.path.abspath(__file__))
sm = lambda x: (lambda t: t*t*(3-2*t))(min(1, max(0, x))); lerp = lambda a, b, t: a+(b-a)*t; ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
def obj(n, vs, fs): m = bpy.data.meshes.new(n); m.from_pydata([tuple(v) for v in vs], [], [tuple(f) for f in fs]); o = bpy.data.objects.new(n, m); sc.collection.objects.link(o); return o
def baked(ob): bpy.context.view_layer.update(); m = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = m; return ob
def mod(ob, kind, **k): m = ob.modifiers.new(kind, kind); [setattr(m, a, b) for a, b in k.items()]; return ob
def neigh(n, fs): N_ = [set() for _ in range(n)]; [(N_[f[i]].add(f[i-1]), N_[f[i-1]].add(f[i])) for f in fs for i in range(len(f))]; return N_
def relax(co, fs, k, fix=None, a=.5):
    N_ = neigh(len(co), fs); I_ = np.array([i for i, n in enumerate(N_) for _ in n]); K_ = np.array([j for n in N_ for j in n]); C_ = np.array([max(1, len(n)) for n in N_])[:, None]
    for _ in range(k): s_ = np.zeros_like(co); np.add.at(s_, I_, co[K_]); co2 = co+(s_/C_-co)*a; co = co2 if fix is None else np.where(fix[:, None], co, co2)
    return co
def normals(co, fs): m = bpy.data.meshes.new('n'); m.from_pydata([tuple(c) for c in co], [], fs); q_ = bmesh.new(); q_.from_mesh(m); bmesh.ops.recalc_face_normals(q_, faces=q_.faces); q_.normal_update(); n = np.array([v.normal for v in q_.verts]); fs2 = [tuple(v.index for v in f.verts) for f in q_.faces]; q_.free(); bpy.data.meshes.remove(m); return n, fs2
Z = dict(np.load(DAT, allow_pickle=True)); H = [str(x) for x in Z['H']]; J = {h: V3(p) for h, p in zip(H, Z['J'])}; PAR = {h: str(p) or None for h, p in zip(H, Z['par'])}
NUEVOS = {'giroI': 'anteI', 'giroD': 'anteD', 'mochila': 'pecho', 'mandibula': 'cabeza', 'comiI': 'cabeza', 'comiD': 'cabeza', 'cejaI': 'cabeza', 'cejaD': 'cabeza'}  # the forearm turns little by little from elbow to wrist; the pack hangs from its straps
for h, q in NUEVOS.items(): H.append(h); PAR[h] = q; J[h] = V3((0, 0, 0))
ancho_ = lambda W: np.pad(W, ((0, 0), (0, len(H)-W.shape[1])))
for k in list(Z):
    if k.endswith('|w'): Z[k] = ancho_(Z[k])
IX = {h: i for i, h in enumerate(H)}; KIT = {k: bpy.data.objects[str(Z[k+'|o'])] for k in ('piel', 'blusa', 'falda', 'zapatos', 'pelo1', 'pelo2', 'ojos', 'cuero')}
PARTS = []                                                         # name, points, faces, material, weights (n x bones), uv per corner or None, tone
def part(n, co, fs, m, W, uv=None, tono=None, nor=None):
    W = np.array(W, float); co = np.array(co, float)
    for q in 'ID':                                                 # share of the wrist's turn along the forearm
        if W[:, IX['ante'+q]].any(): e_, w_ = np.array(J['ante'+q]), np.array(J['mano'+q]); t = np.clip((co-e_)@(w_-e_)/((w_-e_)@(w_-e_)), 0, 1); mv = W[:, IX['ante'+q]]*t; W[:, IX['ante'+q]] -= mv; W[:, IX['giro'+q]] += mv
    if tono is None and m in ('Campera', 'Cargo'): tono = np.tile((-9., -9., 9.), (len(co), 1))
    PARTS.append(dict(n=n, co=np.array(co, float), fs=[list(f) for f in fs], m=m, W=np.array(W, float), uv=uv, tono=tono, nor=nor))
def bones(**k): return k
# ---- her body under the clothes: a real child's (cuerpo_nino.py, MakeHuman CC0, taped against children of seven). The artist hid hers under a skirt and never meant it to be seen.
BD = np.load(CUERPO); BN_ = [str(x) for x in BD['names']]; SUBE = np.array([0, -.030, .014]); W_B = np.zeros((len(BD['P']), len(H)))
for j, n in enumerate(BN_): W_B[:, IX[n]] += BD['W'][:, j]
for n, p in zip(BN_, BD['joints']):
    if n != 'cabeza': J[n] = V3(p+SUBE)
P_B = BD['P']+SUBE; F_B = [[int(i) for i in f if i >= 0] for f in BD['body']]
# ---- the arm hangs a little open; skin and sleeve go with it ---------------------------------------------------------------------------------------------------
J0 = {h: np.array(J[h]) for h in H}; GIRO = {}
def lleva(a, b): a, b = V3(a).normalized(), V3(b).normalized(); return np.array(a.rotation_difference(b).to_matrix())
for s, q in ((-1, 'I'), (1, 'D')):
    c0 = J0['hombro'+q]; R0 = np.array(Matrix.Rotation(s*.20, 3, 'Y')); GIRO['hombro'+q] = (R0, c0-R0@c0); a0, e, w = (J0[n+q] for n in ('brazo', 'ante', 'mano')); a = c0+R0@(a0-c0); J['brazo'+q] = V3(a); e, w = e+a-a0, w+a-a0; u1 = V3((s*.52, -.02, -.85)).normalized(); u2 = V3((s*.42, .15, -.89)).normalized(); e2 = a+np.array(u1)*np.linalg.norm(e-a); w2 = e2+np.array(u2)*np.linalg.norm(w-e); J['ante'+q], J['mano'+q] = V3(e2), V3(w2)
    R1, R2 = lleva(e-a, u1), lleva(w-e, u2); GIRO['brazo'+q] = (R1, a-R1@a0); GIRO['ante'+q] = (R2, e2-R2@(e-a+a0)); GIRO['mano'+q] = (R2, w2-R2@(w-a+a0))
    for h in H:
        if h[-1] == q and h[0] in 'dp' and h[1].isdigit(): GIRO[h] = GIRO['mano'+q]
def posa(P, W):
    o = np.zeros_like(P); k = np.zeros(len(P))
    for h, (R_, t_) in GIRO.items(): w = W[:, IX[h]]; o += w[:, None]*(P@R_.T+t_); k += w
    return o+(1-k)[:, None]*P
def zapato(P):                                                     # the shaft leaned forward over a bent leg: it turns upright about the ankle, and the shoe goes under hers
    g = np.radians(14)*ss(.050, .110, P[:, 2]); y, z = P[:, 1]-.005, P[:, 2]-.060; Q = P.copy(); Q[:, 1] = y*np.cos(g)-z*np.sin(g)+J['pieD'].y; Q[:, 2] = y*np.sin(g)+z*np.cos(g)+.060; Q[:, 0] += np.sign(P[:, 0])*(J['pieD'].x-.053); return Q
for q in 'ID': J['giro'+q] = (J['ante'+q]+J['mano'+q])*.5
J['mochila'] = V3((0, -.088, .775))
# ---- hands ----------------------------------------------------------------------------------------------------------------------------------------------------
exec(compile(open(os.path.join(AQUI, '..', 'personaje-v3', 'manos.py'), encoding='utf8').read(), 'manos.py', 'exec')); HKR = .108/.186
for s, q in ((-1, 'I'), (1, 'D')):
    F1 = (J['mano'+q]-J['ante'+q]).normalized(); F1 = (F1+V3((-s*.05, .02, 0))).normalized(); L1 = V3((-s*.30, -1, 0)); st = seat(q, s, F1, L1, J['mano'+q])                   # palms to the body, a little back
    for n in [f'd{i}{j}' for i in range(4) for j in range(3)]+['p0', 'p1', 'p2']: J[n+q] = st(HJ[n])
    keep = [i for i in range(len(Hc)) if Hc[i, 2] < .042]; mp = {v: i for i, v in enumerate(keep)}; W = np.zeros((len(keep), len(H)))
    for j, n in enumerate(BN): W[:, IX[n+q]] = HW[keep, j]
    # the turn of a joint is shared along the skin round it. It changed bone from one row of points to the next, and a closed hand cracked at the knuckles
    Fm = [[mp[i] for i in f] for f in Hf if all(i in mp for i in f)]; Pm = np.array([Hc[i] for i in keep]); W1 = relax(W.copy(), Fm, 9, None, .5); un_ = np.array([np.mean([tuple(p) for p in gv], 0) for gv, _, _ in NAILS]); fijo_ = 1-ss(.0065/HKR*.62, .0115/HKR*.62, np.sqrt(((Pm[:, None]-un_[None])**2).sum(2)).min(1)); W = W1+(W-W1)*fijo_[:, None]; W /= W.sum(1, keepdims=True)
    part('Mano'+q, [st(Hc[i]) for i in keep], Fm, 'Mano', W, tono=TH_[keep]); print('HAND', q, 'points kept rigid under the nails', int((fijo_ > .5).sum()), 'of', len(keep), 'size', np.ptp(Pm, 0).round(3), 'scale', round(HKR, 3))
    for gv, gf, bn in NAILS: W = np.zeros((len(gv), len(H))); W[:, IX[bn+q]] = 1; part('Una', (lambda g_, n_: [st(V3(a)) for a in g_+n_*np.sign((n_*(g_-np.array(HJ[bn]))).sum() or 1)*.0010])(np.array([tuple(p) for p in gv]), normals(np.array([tuple(p) for p in gv]), gf)[0]), gf, 'Mano', W, tono=np.tile((0., -1., 0.), (len(gv), 1)))
# ---- what stays from the artist: head and neck, curls, eyes, shoes -----------------------------------------------------------------------------------------------------------
NOM = dict(piel='NPiel', blusa='NTela', falda='NTela', zapatos='NZapato', pelo1='NPelo', pelo2='NPelo', ojos='NOjo', cuero='NCuero'); MU = [IX[h] for h in H if h[:-1] == 'mano' or (h[0] in 'dp' and h[1].isdigit())]; X_, Y_ = V3((1, 0, 0)), V3((0, 1, 0)); BRAZO = {}
# ---- her clothes: jacket and trousers from tela_real.py (real cloth over a real body). Every piece has a job: see VESTUARIO.md ------------------------------------------------
CUE = .846; R_ = {k: ancho_(v) if k.endswith('|w') else v for k, v in np.load(SAL+'/ropa.npz').items()}; W0 = W_B; PJ, PC_ = R_['pantalon|r'], R_['campera|r']; FJ, FC = [tuple(int(i) for i in f) for f in R_['pantalon|f']], [tuple(int(i) for i in f) for f in R_['campera|f']]; bj, bc = R_['pantalon|b'], R_['campera|b']; l_, a_ = R_['campera|l'], R_['campera|a']
C, WB, C0 = np.vstack([PJ, PC_]), np.vstack([R_['pantalon|w'], R_['campera|w']]), np.vstack([bj, bc])
arbol = lambda P, F: BVHTree.FromPolygons([V3(v) for v in P], F); JT, CT = arbol(PJ, FJ), arbol(PC_, FC); TT = arbol(PC_, [f for f in FC if max(a_[i] for i in f) < .45]); MT = CT
RX = lambda t_, o, d: t_.ray_cast(V3(o), V3(d))
ZM, AM, HM, FM = .708, .060, .088, .030; yb = min((RX(TT, (x, -.4, zz), (0, 1, 0))[0] or V3((0, -.09, 0))).y for x in (-.04, 0, .04) for zz in (.64, .70, .76)); YM = yb-FM*.80
def suave(x, n):
    x = np.array(x, float)
    for _ in range(n): x[1:-1] = (x[:-2]+2*x[1:-1]+x[2:])/4
    return x
def camino(s):                                                     # from under the lid of the pack, over the shoulder, then under the arm and back to the pack
    th = np.radians(np.linspace(140, -26, 50)); D1 = [V3((0, cos(t), sin(t))) for t in th]; CC = [V3((s*(.052+.031*max(0, sin(t))**1.5 if t < pi/2 else .036+.047*sin(t)**5), -.030, .716)) for t in th]; h2_ = [RX(CT, c_+d*.3, -d) for c_, d in zip(CC, D1)]; hs = [h[0] for h in h2_]; NS = [(lambda n: n if n.dot(d) > 0 else -n)(h[1]) if h[0] else d for h, d in zip(h2_, D1)]; NS = [n if n.dot(d) > .45 else d for n, d in zip(NS, D1)]; NS = np.stack([suave([n[k] for n in NS], 30) for k in range(3)], 1); R1 = np.array([(h-c_).length if h else np.nan for c_, h in zip(CC, hs)]); ok = ~np.isnan(R1); R1 = np.interp(np.arange(50), np.nonzero(ok)[0], R1[ok])
    for _ in range(3): R1 = np.maximum(suave(R1, 8), R1-.004)      # only the length of each ray is smoothed: the strap keeps the roundness of the shoulder
    pts = [c_+d*float(k) for c_, d, k in zip(CC, D1, suave(R1, 4))]; nor = [V3(n).normalized() for n in NS]; p0 = pts[-1].copy(); a0 = atan2(p0.y+.030, p0.x*s); R2, D2, C2 = [hypot(p0.x, p0.y+.030)], [None], [None]
    for t in np.linspace(.06, 1, 22): a_x = a0+(-1.05-a0)*t; d = V3((s*cos(a_x), sin(a_x), 0)); k_ = V3((0, -.030, p0.z-.020*t)); h = RX(TT, k_+d*.3, -d)[0]; R2.append((h-k_).length if h else R2[-1]); D2.append(d); C2.append(k_)
    R2 = suave(R2, 8); pts += [k_+d*float(q) for d, k_, q in zip(D2[1:], C2[1:], R2[1:])]; nor += D2[1:]
    P_, N_ = np.array(pts), np.array(nor); P_, N_ = np.stack([suave(P_[:, k], 2) for k in range(3)], 1), np.stack([suave(N_[:, k], 6) for k in range(3)], 1); return P_, N_/np.linalg.norm(N_, axis=1, keepdims=True)
CORREAS = [(*camino(s), .0105) for s in (-1, 1)]; xs = np.linspace(-.050, .050, 21); pe_ = np.array([RX(TT, (x, .4, .716), (0, -1, 0))[0] for x in xs]); pe_[:, 1] = suave(pe_[:, 1], 20); CORREAS.append((pe_, np.tile((0., 1., 0.), (21, 1)), .0065)); HUN = .0030
CORREAS = [(a-n_*HUN, n_, w) for a, n_, w in CORREAS]; cerca_c = np.full(len(PC_), 9.); manga = (a_ > .5) & (l_ > .10)        # the sleeve hangs beside the straps and is not under them
for _ in range(2):
    for a, n_, w in CORREAS:
        q = np.vstack([a]+[a[:-1]+(a[1:]-a[:-1])*k for k in (.33, .66)]); nq = np.vstack([n_]+[n_[:-1]]*2); D_ = PC_[:, None]-q[None]; k = (D_**2).sum(2).argmin(1); e = D_[np.arange(len(PC_)), k]; h = (e*nq[k]).sum(1); lat_ = np.linalg.norm(e-h[:, None]*nq[k], axis=1); v_ = (np.abs(h) < .035) & ~manga; borde_ = np.maximum(0, lat_-(w+.004)); tope_ = -.0015+.010*np.clip(borde_/.020, 0, 1)**1.3
        m = v_ & (borde_ < .020) & (h > tope_); PC_[m] += (tope_[m]-h[m])[:, None]*nq[k][m]; cerca_c = np.where(v_, np.minimum(cerca_c, lat_-w), cerca_c)
f_ = np.maximum(np.maximum((np.abs(PC_[:, 0])-AM-.006)/.02, (np.abs(PC_[:, 2]-ZM)-HM-.004)/.02), 0); m = (PC_[:, 1] < -.03) & (f_ < 1) & (a_ < .6) & ~manga; lim = YM+FM+.0015-.012*f_; PC_[m, 1] = np.maximum(PC_[m, 1], lim[m]); cerca_c = np.where(m, np.minimum(cerca_c, f_*.02), cerca_c)
m = (PC_[:, 2] > .825) & (np.hypot(PC_[:, 0]/.0672, (PC_[:, 1]+.0215)/.0572) < 1.09); PC_[m, 2] = np.minimum(PC_[m, 2], .829)          # the cloth ends inside the collar
# what is strapped down does not follow the arm
WC = R_['campera|w'].copy(); t = 1-ss(.004, .030, cerca_c)
for h in ('brazo', 'ante', 'hombro'):
    for q in 'ID': mv = WC[:, IX[h+q]]*t; WC[:, IX[h+q]] -= mv; WC[:, IX['pecho']] += mv
WC = relax(WC, FC, 4); WC /= WC.sum(1, keepdims=True)
C, WB = np.vstack([PJ, PC_]), np.vstack([R_['pantalon|w'], WC]); CT = arbol(PC_, FC); TT = arbol(PC_, [f for f in FC if max(a_[i] for i in f) < .45]); MT = CT
def cerca(X, co): o = np.empty(len(co), int); d = np.empty(len(co)); [(lambda D: (o.__setitem__(slice(a, a+800), D.argmin(1)), d.__setitem__(slice(a, a+800), D.min(1))))(np.sqrt(((co[a:a+800, None]-X[None])**2).sum(2))) for a in range(0, len(co), 800)]; return d, o
def piel_de(co, k=6, s=.010):
    o = np.empty((len(co), len(H)))
    for a in range(0, len(co), 600): D_ = np.sqrt(((co[a:a+600, None]-C[None])**2).sum(2)); q = np.argpartition(D_, k, 1)[:, :k]; w = np.exp(-(np.take_along_axis(D_, q, 1)-D_.min(1, keepdims=True))/s); w /= w.sum(1, keepdims=True); o[a:a+600] = np.einsum('vk,vkj->vj', w, WB[q])
    return o
def eje_de(q, a, b): return np.array(J[a+q]), np.array(J[b+q])
# seams are lines of the pattern: signed distances in centimetres, cut sharp by the shader
z = bc[:, 2]; can = np.where(a_ > .5, (.02-l_)*24, (z-.762-.012*np.cos(bc[:, 0]*28))*100); can = np.where(a_ > .5, np.maximum(can, -9), can); cue_ = l_ < .16; banda = np.where((a_ > .3) & ~cue_, (l_-.36)*24, (1.27-np.sqrt((bc[:, 0]/.066)**2+((bc[:, 1]+.0215)/.0560)**2+((bc[:, 2]-.846)/.055)**2))*6)        # on the trunk, the neck piece
can = relax(np.clip(can, -3, 3)[:, None], FC, 10)[:, 0]
part('Campera', PC_, FC, 'Campera', WC, tono=np.c_[can, np.where(cue_, -1., np.where(a_ > .3, 1., -1.)), banda])
z = bj[:, 2]; cos_ = np.zeros(len(z)); yc = np.interp(z, [.17, .30, .45, .60], [J['pieD'].y-.006, J['piernaD'].y, J['musloD'].y-.002, J['musloD'].y]); fuera_ = np.abs(bj[:, 0]) > np.interp(z, [.17, .30, .45, .60], [J['pieD'].x, J['piernaD'].x, .055, .05]); lat = (bj[:, 1]-yc)*100; fu = np.minimum((np.abs(bj[:, 0])-np.interp(z, [.17, .30, .45, .60], [J['pieD'].x, J['piernaD'].x, .055, .05]))*100, (z-.288)*100)
part('Pantalon', PJ, FJ, 'Cargo', R_['pantalon|w'], tono=np.c_[np.full(len(z), -9.), fu, lat])
def pesos_en(co, tronco=False):
    w = piel_de(np.array(co)); 
    if tronco:
        for h in ('brazo', 'ante'):
            for q in 'ID': w[:, IX['pecho']] += w[:, IX[h+q]]; w[:, IX[h+q]] = 0
        for q in 'ID': w[:, IX['cadera']] += .72*w[:, IX['muslo'+q]]; w[:, IX['muslo'+q]] *= .28
    return w/w.sum(1, keepdims=True)
def parche(n, c, d, up, a, b, m, alto=.004, arbol=None, forma=4., N=18, tronco=False, borde=.18, rigido=None, dib=None, filo=-.0020, canto=False):           # `canto`: an upright edge that goes into the cloth, so a fold cannot bite it; a padded piece laid on the cloth: c centre, d outward, a x b half sizes
    borde = .02 if canto else borde; d = V3(d).normalized(); up = V3(up); up = (up-d*up.dot(d)).normalized(); s = up.cross(d); ar = arbol or MT; vs = []; ok = True; prof = []
    for i in range(N+1):
        for j in range(N+1):
            x, y = 2*i/N-1, 2*j/N-1; r = max(abs(x), abs(y)); r = min(.985, r*N/(N-2)*.985) if canto and r < .999 else r
            if r > 1e-9: t = atan2(y, x); k = (abs(cos(t))**forma+abs(sin(t))**forma)**(-1/forma); x2, y2 = cos(t)*k*r, sin(t)*k*r
            else: x2 = y2 = 0
            o = V3(c)+s*(x2*a)+up*(y2*b); h = ar.ray_cast(o+d*.12, -d)[0]; vs.append((h, r, o)); prof.append(h is not None)
    pl = [(v[0]-V3(c)).dot(d) if v[0] is not None else None for v in vs]; md = float(np.median([p for p in pl if p is not None])); pl = np.array([md if p is None or abs(p-md) > .035 else p for p in pl]).reshape(N+1, N+1)
    for _ in range(3): g = pl.copy(); g[1:-1, 1:-1] = (pl[1:-1, 1:-1]*2+pl[:-2, 1:-1]+pl[2:, 1:-1]+pl[1:-1, :-2]+pl[1:-1, 2:])/6; pl = np.maximum(g, pl-.0015)
    pts = [V3(v[2])+d*(pl.ravel()[k]-(V3(v[2])-V3(c)).dot(d)+(filo if v[1] > .999 else .0006+alto*(1-max(0, (v[1]-(1-borde))/borde)**2.2)))+(d*dib((v[2]-V3(c)).dot(s)/a, (v[2]-V3(c)).dot(up)/b) if dib else V3((0, 0, 0))) for k, v in enumerate(vs)]; M_ = N+1
    WW = pesos_en([p for p in pts], tronco)
    if rigido: WW = np.zeros_like(WW); [WW.__setitem__((slice(None), IX[h]), x) for h, x in rigido.items()]
    part(n, pts, [(i*M_+j, (i+1)*M_+j, (i+1)*M_+j+1, i*M_+j+1) for i in range(N) for j in range(N)], m, WW); return s, up, d, V3(c)+d*md
def tubito(n, pts, r, m, WW, cer=False, k=8):
    pts = [V3(p) for p in pts]; vs = []; L_ = len(pts); u = None
    for i, p in enumerate(pts): tg = (pts[(i+1) % L_ if cer else min(L_-1, i+1)]-pts[(i-1) % L_ if cer else max(0, i-1)]).normalized(); u = tg.orthogonal().normalized() if u is None else (u-tg*u.dot(tg)).normalized(); w = tg.cross(u); vs += [p+(u*cos(2*pi*j/k)+w*sin(2*pi*j/k))*r for j in range(k)]
    part(n, vs, [(i*k+j, i*k+(j+1) % k, ((i+1) % L_)*k+(j+1) % k, ((i+1) % L_)*k+j) for i in range(L_ if cer else L_-1) for j in range(k)], m, WW(np.array(vs)) if callable(WW) else np.tile(WW, (len(vs), 1)))
def aro(n, c, u, v, ru, rv, prof, m, Wf, ribs=0, amp=.0011, seg=72):
    w = u.cross(v); vs = [V3(c)+u*(cos(2*pi*i/seg)*(ru+e+amp*sin(ribs*2*pi*i/seg)*(e > .001)))+v*(sin(2*pi*i/seg)*(rv+e+amp*sin(ribs*2*pi*i/seg)*(e > .001)))+w*l for e, l in prof for i in range(seg)]; k = len(prof); WW = np.zeros((len(vs), len(H))); [WW.__setitem__((slice(None), IX[a]), b) for a, b in Wf.items()]
    part(n, vs, [(a*seg+i, a*seg+(i+1) % seg, (a+1)*seg+(i+1) % seg, (a+1)*seg+i) for a in range(k-1) for i in range(seg)], m, WW)
X_, Y_ = V3((1, 0, 0)), V3((0, 1, 0))
# neck: a soft collar and, on it, the ring where the helmet locks
PC = {'pecho': .8, 'cuello': .2}
Cr = V3((0, -.023, .846)); cu = V3((0, .10, 1)).normalized(); vv = (Y_-cu*Y_.dot(cu)).normalized()
vs = []; SEG = 80; PF = [(.0650, .0555, .8525), (.0590, .0505, .8580), (.0575, .0490, .8655), (.0545, .0465, .8690), (.0505, .0440, .8670), (.0495, .0430, .8520)]
pie_ = np.array([(lambda h: hypot(h.x, h.y+.0215) if h else np.nan)(TT.ray_cast(V3((cos(a)*.3, -.0215+sin(a)*.3, .814)), V3((-cos(a), -sin(a), 0)))[0]) for a in np.linspace(0, 2*pi, SEG, endpoint=False)]); pie_ = np.where(np.isfinite(pie_), pie_, np.nanmedian(pie_)); pie_ = np.minimum(pie_, .078)
for _ in range(6): pie_ = (np.roll(pie_, 1)+2*pie_+np.roll(pie_, -1))/4
TRAMO = [(0, .813, -.004), (.12, .8170, .0), (.32, .8245, .0012), (.55, .8330, .0018), (.78, .8425, .0014)]      # share of the way to the ring, height, and a soft fullness
for q, zz, e in TRAMO: vs += [((k+(1/hypot(cos(a)/PF[0][0], sin(a)/PF[0][1])-k)*q+e)*cos(a), -.0215+(k+(1/hypot(cos(a)/PF[0][0], sin(a)/PF[0][1])-k)*q+e)*sin(a), zz) for a, k in zip(np.linspace(0, 2*pi, SEG, endpoint=False), pie_)]
for ru, rv, zz in PF: vs += [(ru*(1+.010*sin(44*a)*(zz > .857))*cos(a), -.0215-.0035*ss(.848, .866, zz)+rv*(1+.010*sin(44*a)*(zz > .857))*sin(a), zz) for a in np.linspace(0, 2*pi, SEG, endpoint=False)]
WW = np.zeros((len(vs), len(H))); WW[:, IX['pecho']] = .85; WW[:, IX['cuello']] = .15; part('Cuello', vs, [(i*SEG+j, i*SEG+(j+1) % SEG, (i+1)*SEG+(j+1) % SEG, (i+1)*SEG+j) for i in range(len(PF)+len(TRAMO)-1) for j in range(SEG)], 'Cano', WW)
Cr = V3((0, -.0215, .8630)); cu = V3((0, 0, 1)); vv = Y_
aro('Aro', Cr, X_, vv, .0640, .0550, [(.0014+.0084*cos(2*pi*k/20), -.0046+.0080*sin(2*pi*k/20)) for k in range(21)], 'Aro', PC, seg=144)      # round: with nine corners its ends showed facets
for a in (pi/2-.70, pi/2+.70, -pi/2-.70, -pi/2+.70): c_ = Cr+X_*(cos(a)*.0725)+vv*(sin(a)*.0635)-cu*.004; o_ = (X_*cos(a)+vv*sin(a)).normalized(); t_ = cu.cross(o_); vs = [c_+t_*x+cu*z+o_*y for x, y, z in [(sx*.0066, h, sz*.0056) for h in (-.004, .0036) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]]; WW = np.zeros((8, len(H))); WW[:, IX['pecho']] = .8; WW[:, IX['cuello']] = .2; part('Traba', vs, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'Refuerzo', WW)
def banda(n, z0, z1, arb, sale, m, ribs, W_, c=(0, -.030), seg=96, amp=.0009, tuerce=0.):              # a ribbed band around her, as wide as the cloth under it
    zs = np.linspace(z0, z1, 7); an = np.linspace(0, 2*pi, seg, endpoint=False); r = np.array([max((lambda h: (h-V3((c[0], c[1], zz))).length if h else 0)(t_.ray_cast(V3((c[0]+cos(a)*.3, c[1]+sin(a)*.3, zz)), V3((-cos(a), -sin(a), 0)))[0]) for t_, zz in [(arb, k) for k in np.linspace(z0+.018, z1, 5)]+[(JT, k) for k in np.linspace(z0-.004, z0+.02, 4)]) for a in an]); ok_ = r > 0; r = np.interp(np.arange(seg), np.nonzero(ok_)[0], r[ok_]); r = np.max([np.roll(r, k) for k in range(-3, 4)], 0)      # clear of every fold nearby
    for _ in range(6): r = (np.roll(r, 1)+2*r+np.roll(r, -1))/4
    vs = []
    for k, zz in enumerate([zs[0], *zs, zs[-1]]): b = -.004 if k in (0, 8) else sale*(1-.55*(2*(k-1)/6-1)**4); vs += [(c[0]+cos(a)*(q+b+amp*sin(ribs*a)*(b > 0)), c[1]+sin(a)*(q+b+amp*sin(ribs*a)*(b > 0)), zz) for a, q in zip(an, r)]
    part(n, vs, [(i*seg+j, i*seg+(j+1) % seg, (i+1)*seg+(j+1) % seg, (i+1)*seg+j) for i in range(8) for j in range(seg)], m, W_(np.array(vs)))
PUNO = {}
banda('Cintura', .566, .604, TT, .0030, 'Cano', 34, lambda c: pesos_en(c, True))
for s, q in ((-1, 'I'), (1, 'D')):
    e, w = eje_de(q, 'ante', 'mano'); d = V3(w-e).normalized(); v = (Y_-d*Y_.dot(d)).normalized(); u = v.cross(d)       # closed cuff: dust stays out
    hv = next(p for p in PARTS if p['n'] == 'Mano'+q)['co']; sv = (np.array(w)-hv)@np.array(d); k_ = (sv > 0) & (sv < .020); rl = hv[k_]-np.array(w); a_u, a_v = rl@np.array(u), rl@np.array(v); cu_, cv_ = (a_u.max()+a_u.min())/2, (a_v.max()+a_v.min())/2; RU_, RV_ = np.ptp(a_u)/2+.0036, np.ptp(a_v)/2+.0036
    PUNO[q] = (np.array(u)*cu_+np.array(v)*cv_, np.array(u), np.array(v), RU_, RV_); print('CUFF', q, 'wrist', round(RU_-.0036, 4), round(RV_-.0036, 4))
    aro('Puno', V3(w)-d*.014+V3(PUNO[q][0]), u, v, RU_, RV_, [(-.0034, -.0120), (.0020, -.0140), (.0044, -.0118), (.0052, -.0060), (.0054, .0010), (.0050, .0090), (.0034, .0142), (.0008, .0164), (-.0018, .0158), (-.0028, .0100)], 'Cano', {'ante'+q: .92, 'mano'+q: .08}, 26, .0006)
    a = np.array(J['pie'+q]); ej = V3((a[0]+s*.004, a[1]-.004, .172)); aro('Tobillo', ej, X_, Y_, .0300, .0300, [(-.006, -.016), (.0030, -.015), (.0046, -.008), (.0046, .004), (.0024, .012), (-.004, .013)], 'Cano', {'pierna'+q: 1.}, 26)
    k = np.array(J['pierna'+q]); parche('Rodilla', V3((k[0], k[1], k[2]+.004)), (s*.06, 1, .04), (0, 0, 1), .0300, .0370, 'Refuerzo', .0072, JT, forma=3.2, borde=.09, dib=lambda x, y: -.0020*max(0, 1-abs(abs(y)-.36)/.07))
    mu = np.array(J['muslo'+q]); Pq = V3((mu[0]+s*.012, mu[1], mu[2]-.112)); D_ = (s*1, .30, .05)
    if s > 0: parche('Bolsillo', Pq, D_, (0, 0, 1), .0300, .0350, 'Cargo', .0085, JT, forma=5, borde=.28); parche('Tapa', Pq+V3((0, 0, .0245)), D_, (0, 0, 1), .0325, .0125, 'Refuerzo', .0125, JT, forma=5, borde=.30)
# ---- life support on her back: air, water and a lamp, so the hands stay free
RP = {'mochila': 1.}; zm, am, hm, fm_ = ZM, AM, HM, FM; ym = YM
def bulto(n, c, r, m, e1=.35, e2=.30, NU=36, NV=20):               # rounded box
    f = lambda x, e: np.sign(x)*abs(x)**e; vs = [(c[0]+r[0]*f(cos(v), e1)*f(cos(u), e2), c[1]+r[1]*f(cos(v), e1)*f(sin(u), e2), c[2]+r[2]*f(sin(v), e1)) for v in np.linspace(-pi/2, pi/2, NV) for u in np.linspace(0, 2*pi, NU, endpoint=False)]; WW = np.zeros((len(vs), len(H))); WW[:, IX['pecho' if n in ('Broche', 'Hebilla') else 'mochila']] = 1; part(n, vs, [(i*NU+j, i*NU+(j+1) % NU, (i+1)*NU+(j+1) % NU, (i+1)*NU+j) for i in range(NV-1) for j in range(NU)], m, WW); return arbol(PARTS[-1]['co'], PARTS[-1]['fs'])
WP = np.zeros(len(H)); WP[IX['mochila']] = 1; VT = bulto('Mochila', (0, ym, zm), (am, fm_, hm), 'Mochila'); bulto('MochilaTapa', (0, ym-.002, zm+hm*.70), (am*1.05, fm_*1.12, hm*.34), 'Refuerzo'); bulto('MochilaBase', (0, ym-.001, zm-hm*.80), (am*1.03, fm_*1.08, hm*.22), 'Cano')
for s in (-1, 1): bulto('Tanque', (s*(am+.013), ym+.002, zm-.016), (.0150, .0165, .054), 'Aro', .45, 1.); bulto('TanqueTapa', (s*(am+.013), ym+.002, zm+.040), (.0090, .0100, .012), 'Refuerzo', .5, 1.)
bulto('Lampara', (0, ym-fm_*1.12-.002, zm+hm*.72), (.030, .0035, .0055), 'Luz', .4, .5)
def correa(n, pts, nor, a, g, m, WW):
    pts, nor = [V3(p) for p in pts], [V3(p) for p in nor]
    vs = []; SC = [(-1, -.2), (-.96, .7), (-.6, 1), (0, 1.05), (.6, 1), (.96, .7), (1, -.2)]; k = len(SC)
    for i, p in enumerate(pts): t = (pts[min(len(pts)-1, i+1)]-pts[max(0, i-1)]).normalized(); o = (nor[i]-t*nor[i].dot(t)).normalized(); l = t.cross(o); vs += [p+l*(x*a)+o*(y*g+.0006) for x, y in SC]
    part(n, vs, [(i*k+j, i*k+j+1, (i+1)*k+j+1, (i+1)*k+j) for i in range(len(pts)-1) for j in range(k-1)], m, WW(np.array(vs)))
for (a, n_, w), n in zip(CORREAS, ('Correa', 'Correa', 'Pecho')): correa(n, a, n_, w, .0030, 'Correa', lambda c: pesos_en(c, True))
bulto('Broche', tuple(CORREAS[2][0][10]+np.array([0, .0030, 0])), (.0130, .0045, .0095), 'Refuerzo', .4, .4)
# zip of the jacket
fr = lambda x, zz: (lambda h: h.y if h else -9)(TT.ray_cast(V3((x, .4, zz)), V3((0, -1, 0)))[0]); zs = np.linspace(.600, .806, 60); y1 = np.array([max(fr(x, zz+dz) for x in (-.005, 0, .005) for dz in (-.010, -.005, 0, .005, .010)) for zz in zs])
for _ in range(24): y1[1:-1] = (y1[:-2]+2*y1[1:-1]+y1[2:])/4
PZ = [(-.0055, -.0010), (-.0045, .0010), (-.0012, .0014), (0, .0024), (.0012, .0014), (.0045, .0010), (.0055, -.0010)]; vs = [V3((x, y+.0010+e, zz)) for y, zz in zip(y1, zs) for x, e in PZ]; part('Cierre', vs, [(i*7+j, i*7+j+1, (i+1)*7+j+1, (i+1)*7+j) for i in range(len(zs)-1) for j in range(6)], 'Cano', pesos_en(vs, True))
def luna(c, d, R, arbol, alto=.0024, rig=False, brazo=False):
    PW = (lambda v: np.tile(WP, (len(v), 1))) if rig else (lambda v: pesos_en(v, not brazo))                              # disc, crescent and star
    s, up, d, o = parche('Disco', c, d, (0, 0, 1), R*1.32, R*1.32, 'Punto', .0034, arbol, forma=2, tronco=not brazo, borde=.10, rigido=RP if rig else None, filo=-.0040, canto=True); pts = []
    DT = BVHTree.FromPolygons([V3(v) for v in PARTS[-1]['co']], PARTS[-1]['fs']); sob = lambda x, y, e: (lambda h: (h if h else o+s*x+up*y)+d*e)(DT.ray_cast(o+s*x+up*y+d*.05, -d)[0]); K = 40; Q = 5; vs = []
    for i in range(K): a, b = pi*.27+(pi*1.46)*i/(K-1), pi*.365+(pi*1.27)*i/(K-1); A = (R*cos(a), R*sin(a)); B_ = (R*.40+R*.775*cos(b), R*.775*sin(b)); vs += [sob(-(A[0]*(1-t)+B_[0]*t)-0, A[1]*(1-t)+B_[1]*t, alto*sin(pi*t)**.5-.0004) for t in np.linspace(0, 1, Q)]
    part('Luna', vs, [(i*Q+j, i*Q+j+1, (i+1)*Q+j+1, (i+1)*Q+j) for i in range(K-1) for j in range(Q-1)], 'Luna', PW(vs)); st = [sob(-R*.42, R*.10, .0022)]+[sob(-R*.42+R*.24*(1 if i % 2 == 0 else .42)*sin(i*pi/5), R*.10+R*.24*(1 if i % 2 == 0 else .42)*cos(i*pi/5), .0006) for i in range(10)]; part('Estrella', st, [(0, 1+i, 1+(i+1) % 10) for i in range(10)], 'Refuerzo', PW(st))
luna(V3((0, ym, zm-.012)), (0, -1, 0), .036, VT, rig=True)
ab_, ae_ = eje_de('I', 'brazo', 'ante'); np0_ = len(PARTS); luna(V3(ab_+(ae_-ab_)*.36), (-1, .12, .35), .0150, CT, .0014, brazo=True)
# where each point of the patch is on the flat patch, to sew it round the arm on the finished cloth (costura.py)
d_ = V3((-1, .12, .35)).normalized(); up_ = V3((0, 0, 1)); up_ = (up_-d_*up_.dot(d_)).normalized(); s_ = up_.cross(d_); PLANO = {p['n']: np.c_[(p['co']-(ab_+(ae_-ab_)*.36))@np.array(s_), (p['co']-(ab_+(ae_-ab_)*.36))@np.array(up_)] for p in PARTS[np0_:]}; EJE_P = (ab_, ae_, np.array(d_), np.array(s_), np.array(up_), .0150*1.32)
# ---- what stays from the artist: head and neck, curls, eyes, shoes -------------------------------------------------------------------------------------------------------
def suelto(me, n):                                                 # points of the piece of the mesh that has n points
    p = list(range(len(me.vertices)))
    def g(i):
        while p[i] != i: p[i] = p[p[i]]; i = p[i]
        return i
    for e in me.edges: p[g(e.vertices[0])] = g(e.vertices[1])
    q = np.array([g(i) for i in range(len(p))]); c = np.bincount(q); assert (c == n).sum() == 1; return q == int(np.nonzero(c == n)[0][0])
img = {i.name: i for i in bpy.data.images}
def px(n): i = img[n]; a = np.empty(i.size[0]*i.size[1]*4, 'f'); i.pixels.foreach_get(a); return a.reshape(i.size[1], i.size[0], 4)
for k in ('piel', 'zapatos', 'pelo1', 'pelo2', 'ojos'):
    me = KIT[k].data; W0k = Z[k+'|w']; Pk = posa(Z[k+'|r'], W0k);
    if k == 'zapatos': Pk = zapato(Pk)
    f = Z[k+'|f']; keep = set(f.tolist()) if len(f) else None; u = next((u for u in me.uv_layers if u.active_render), me.uv_layers.active); uv = np.empty(len(me.loops)*2); u.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); F_, L = [], []
    fuera = suelto(me, 2462) if k == 'piel' else np.zeros(len(Pk), bool)
    for p in me.polygons:
        if (keep is None or p.index in keep) and not any(fuera[i] for i in p.vertices): F_.append(list(p.vertices)); L += list(p.loop_indices)
    ids = sorted({i for q in F_ for i in q}); mp = {v: i for i, v in enumerate(ids)}; Ck = Pk[ids]; Fk = [[mp[i] for i in q] for q in F_]; nor = None
    if k.startswith('pelo'):                                       # curls take the light as one round mass
        n0 = np.empty(len(Ck)*3); t = bpy.data.meshes.new('t'); t.from_pydata(Ck.tolist(), [], Fk); t.vertices.foreach_get('normal', n0); n0 = n0.reshape(-1, 3); rd = Ck-[0, -.026, 1.00]; rd /= np.linalg.norm(rd, axis=1, keepdims=True); n0 *= np.sign((n0*rd).sum(1, keepdims=True)+1e-6); nor = n0*.45+rd*.8; nor /= np.linalg.norm(nor, axis=1, keepdims=True)
    if k == 'piel':
        HR = np.load(DAT.replace('nina_juego', 'nina_vestida'))['HRh']; cn = np.empty(len(me.loops)*3); me.corner_normals.foreach_get('vector', cn); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); nv_ = np.zeros((len(me.vertices), 3)); np.add.at(nv_, vi, cn.reshape(-1, 3)); nor = (nv_@HR.T)[ids]; nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
    if k == 'zapatos':                                             # the shaft of the boot goes with the shin; only the foot turns at the ankle
        W0k = W0k.copy(); t = ss(J['pieD'].z+.012, J['pieD'].z+.072, Pk[:, 2])
        for q in 'ID': mv = W0k[:, IX['pie'+q]]*t; W0k[:, IX['pie'+q]] -= mv; W0k[:, IX['pierna'+q]] += mv
    part(k, Ck, Fk, NOM[k], W0k[ids], uv[L], nor=nor)
# the second layer of curls (pelo.py)
Q = np.load(DAT.replace('nina_juego', 'nina_pelo')); rd = Q['P']-[0, -.026, 1.00]; rd /= np.linalg.norm(rd, axis=1, keepdims=True); t = bpy.data.meshes.new('t'); t.from_pydata(Q['P'].tolist(), [], Q['F'].tolist()); n0 = np.empty(len(rd)*3); t.vertices.foreach_get('normal', n0); n0 = n0.reshape(-1, 3); n0 *= np.sign((n0*rd).sum(1, keepdims=True)+1e-6); nor = n0*.45+rd*.8; nor /= np.linalg.norm(nor, axis=1, keepdims=True); part('pelo3', Q['P'], Q['F'].tolist(), 'NPelo', ancho_(Q['W']), Q['U'], nor=nor)
# ---- on the wrist, the meter that counts radiation ------------------------------------------------------------------------------------------------------------------------
w, e = np.array(J['manoI']), np.array(J['anteI']); d = V3(w-e).normalized(); o_ = (V3((-1, .25, 0))-d*V3((-1, .25, 0)).dot(d)).normalized(); s1, s2 = d, o_.cross(d); pc_ = PUNO['I']; oa = np.array(o_); re_ = 1/hypot(oa@pc_[1]/pc_[3], oa@pc_[2]/pc_[4]); c = V3(w)-d*.013+V3(pc_[0])+o_*(re_+.0066); WR = {'anteI': .92, 'manoI': .08}
def caja(n, a, b, h0, h1, m, red=.35, K=28): vs = []; [vs.extend([c+s1*(a*k_*cos(t)*q_)+s2*(b*k_*sin(t)*q_)+o_*h for t in np.linspace(0, 2*pi, K, endpoint=False) for q_ in [(abs(cos(t))**4+abs(sin(t))**4)**-.25]]) for k_, h in ((1, h0), (1.04, h0+(h1-h0)*.5), (.96, h1-.0006), (.86, h1), (.01, h1+.0003))]; WW = np.zeros((len(vs), len(H))); [WW.__setitem__((slice(None), IX[x]), y) for x, y in WR.items()]; part(n, vs, [(i*K+j, i*K+(j+1) % K, (i+1)*K+(j+1) % K, (i+1)*K+j) for i in range(4) for j in range(K)], m, WW)
caja('Medidor', .0128, .0112, -.004, .0056, 'Refuerzo'); caja('Pantalla', .0096, .0081, .0048, .0062, 'Luz')
exec(compile(open(AQUI+'/cabeza_cuello.py', encoding='utf8').read(), 'cabeza_cuello.py', 'exec'))
# ---- one mesh ------------------------------------------------------------------------------------------------------------------------------------------------------------------
img = {i.name: i for i in bpy.data.images}
def px(n): i = img[n]; a = np.empty(i.size[0]*i.size[1]*4, 'f'); i.pixels.foreach_get(a); return a.reshape(i.size[1], i.size[0], 4)
hc = px('hair_color2.jpg').copy(); hc[..., 3] = px('hair_alpha.jpg')[..., 0]; pe = bpy.data.images.new('pelo', hc.shape[1], hc.shape[0], alpha=True); pe.pixels.foreach_set(hc.ravel()); pe.filepath_raw = SAL+'/pelo.png'; pe.file_format = 'PNG'; pe.save()
NRM = img['Character2_DefaultMaterial_Normal.png']; TEX = {'NPiel': img['Character2_DefaultMaterial_BaseColor.png'], 'NZapato': img['shoe_DefaultMaterial_BaseColor.png'], 'NOjo': img['eye.jpg'], 'NPelo': pe}
bi = px('Character2_DefaultMaterial_BaseColor.png'); q = next(p for p in PARTS if p['n'] == 'piel'); ce = np.array([q['uv'][sum(len(f) for f in q['fs'][:0])]]); lp = np.concatenate([[i]*len(f) for i, f in enumerate(q['fs'])]); zc = np.array([q['co'][f][:, 2].mean() for f in q['fs']])[lp]; u_ = q['uv'][zc < .90]; s_ = bi[np.clip((u_[:, 1] % 1*bi.shape[0]).astype(int), 0, bi.shape[0]-1), np.clip((u_[:, 0] % 1*bi.shape[1]).astype(int), 0, bi.shape[1]-1), :3]; print('NECK colour srgb', np.median(s_, 0).round(3))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
VS, FS, MI, MS, UV, NO, TO, WG = [], [], [], [], [], [], [], []
for p in PARTS:
    if np.abs(p['co'][:, 0]).max() > .33 or np.abs(p['co'][:, 1]).max() > .26: print('OUT OF PLACE', p['n'], p['co'].min(0), p['co'].max(0))
    b = sum(len(x) for x in VS); q_ = bmesh.new(); m = bpy.data.meshes.new('t'); m.from_pydata(p['co'].tolist(), [], p['fs'])
    if p['uv'] is None:                                            # our own pieces: outside is outside
        n, fs = normals(p['co'], p['fs']); c = p['co'].mean(0); d = p['co']-c
        if p['n'] in ('Campera', 'Pantalon'): d = p['co']-(bc if p['n'] == 'Campera' else bj)
        elif p['n'] in ('Codo', 'Rodilla', 'Bolsillo', 'Tapa', 'Velcro', 'Disco', 'Luna', 'Estrella', 'Nombre', 'Cierre', 'Correa', 'Pecho', 'Hebilla', 'Broche'): d = p['co']-C0[cerca(C0, p['co'])[1]]
        if (n*d).sum() < 0: fs = [tuple(f)[::-1] for f in fs]
        p['fs'] = [list(f) for f in fs]
    MS.append(p['m']) if p['m'] not in MS else 0; VS.append(p['co']); FS += [[i+b for i in f] for f in p['fs']]; MI += [MS.index(p['m'])]*len(p['fs']); nl = sum(len(f) for f in p['fs']); UV.append(p['uv'] if p['uv'] is not None else np.zeros((nl, 2))); TO.append(p['tono'] if p['tono'] is not None else np.zeros((len(p['co']), 3))); NO.append(p['nor'] if p['nor'] is not None else np.zeros((len(p['co']), 3))); WG.append(p['W'])
    print('PART', p['n'], p['m'], len(p['co']), len(p['fs']))
VS, UV, TO, NO, WG = (np.concatenate(x) for x in (VS, UV, TO, NO, WG)); d = bpy.data.meshes.new('Exploradora'); d.from_pydata(VS.tolist(), [], FS); d.uv_layers.new(name='UVMap').data.foreach_set('uv', UV.ravel()); d.polygons.foreach_set('material_index', np.array(MI)); d.polygons.foreach_set('use_smooth', np.ones(len(FS), bool)); d.update()
for m_ in MS:
    m = bpy.data.materials.new(m_); m.use_nodes = True; d.materials.append(m); b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    if m_ in TEX: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = TEX[m_]; m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color']); m_ == 'NPelo' and m.node_tree.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    if m_ == 'NPiel': t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = NRM; nm = m.node_tree.nodes.new('ShaderNodeNormalMap'); m.node_tree.links.new(t.outputs['Color'], nm.inputs['Color']); m.node_tree.links.new(nm.outputs['Normal'], b.inputs['Normal'])
d.polygons.foreach_set('material_index', np.array(MI)); ob = bpy.data.objects.new('Exploradora', d); sc.collection.objects.link(ob); n0 = np.empty(len(VS)*3); d.vertices.foreach_get('normal', n0); n0 = n0.reshape(-1, 3); nn = np.where((np.abs(NO).sum(1) > .1)[:, None], NO, n0)
tri = BVHTree.FromPolygons([V3(v) for v in VS], FS); esp = np.zeros(len(VS), bool); pel = {MS.index('NPelo')} if 'NPelo' in MS else set(); u = (np.arange(26)+.5)/26; ph = pi*(1+5**.5)*np.arange(26); hemi = np.c_[np.sqrt(u)*np.cos(ph), np.sqrt(u)*np.sin(ph), np.sqrt(1-u)]; ao = np.ones(len(VS)); vm = np.zeros(len(VS), int); [vm.__setitem__(f, k) for f, k in zip(FS, MI)]
for i, v in enumerate(VS):
    if vm[i] in pel: ao[i] = min(1, max(.62, (np.linalg.norm(v-(P0C+(np.array([0, -.026, 1.02])-P0C)*K_CAB))/K_CAB-.085)/.075)); continue
    N = V3(n0[i]); t = N.orthogonal().normalized(); b = N.cross(t); s = 0.; o = V3(v)+N*.003
    for h in hemi:
        q = tri.ray_cast(o, t*h[0]+b*h[1]+N*h[2], .22); s += 1 if q[0] is None else .8*q[3]/.22+(.35*(1-q[3]/.22) if MI[q[2]] in pel else 0)
    ao[i] = min(1, s/26*1.12)
E_ = np.array([(f[i], f[i-1]) for f, k in zip(FS, MI) if k not in pel for i in range(len(f))]); gr = np.maximum(1, np.bincount(E_.ravel(), minlength=len(VS)))
for _ in range(5): ac = np.bincount(E_[:, 0], ao[E_[:, 1]], len(VS))+np.bincount(E_[:, 1], ao[E_[:, 0]], len(VS)); ao = np.where(np.bincount(E_.ravel(), minlength=len(VS)) > 0, .4*ao+.6*ac/gr, ao)
zc, zj = PC_[:, 2], PJ[:, 2]; su = np.r_[ss(.188, .235, zj)*(1-ss(.50, .58, zj))*(.55+.45*ss(.34, .24, zj)), ss(.604, .640, zc)*(1-ss(.80, .93, l_))*ss(.0, .025, cerca_c)*np.where(a_ > .5, -1, 1)]; DP = np.zeros((len(C), 6, 3))
for n_, ps, a0, b0 in (('pantalon', ('rodilla', 'cadera'), 0, len(PJ)), ('campera', ('arriba', 'delante', 'codo'), len(PJ), len(C))):
    f_ = SAL+'/pose_'+n_+'.npz'
    if os.path.exists(f_):
        q = np.load(f_)
        if len(q['base']) == b0-a0 and np.abs(q['base']-C[a0:b0]).max() < 1e-4: [(DP.__setitem__((slice(a0, b0), i), q[k+'|d']), DP.__setitem__((slice(a0, b0), 3+i), q[k+'|n'])) for i, k in enumerate(ps)]
        else: print('OUT OF DATE', f_)
    else: print('OUT OF folds', f_)
fijo = np.r_[ss(.186, .245, zj)*(1-ss(.565, .59, zj)), (1-ss(.80, .92, l_))*ss(.592, .625, zc)]; DP *= fijo[:, None, None]; TG = [tuple(f) for f in FJ]+[tuple(i+len(PJ) for i in f) for f in FC]          # folds die out before cuffs, boots and waist
for i in range(3): DP[:, i] = relax(DP[:, i], TG, 2)
DV, SV = np.zeros((len(VS), 6, 3)), np.zeros(len(VS)); PENA, PENA2, PENA3 = (np.zeros((len(VS), 3)) for _ in range(3)); b = 0; SOBRE = {'Campera', 'Pantalon', 'Correa', 'Pecho', 'Broche', 'Cierre', 'Rodilla', 'Bolsillo', 'Tapa', 'Disco', 'Luna', 'Estrella', 'Codo'}
for p in PARTS:
    n = len(p['co']); enc = p['n'] in SOBRE and p['W'][:, IX['mochila']].max() < .5
    if 'cierra' in p: DV[b:b+n, 0], DV[b:b+n, 3], SV[b:b+n] = p['cierra']          # the skin over the eye takes its closed place in the same slots the cloth uses for its folds
    if 'vias' in p: DV[b:b+n, 0], DV[b:b+n, 1], DV[b:b+n, 2] = p['vias']          # the ways of the brows
    if 'pena' in p: PENA[b:b+n] = p['pena']
    if 'tomada' in p: PENA2[b:b+n], PENA3[b:b+n] = p['tomada']          # the surprise, taken from Rain (pasa.py)
    if 'formas' in p: DV[b:b+n, 1], DV[b:b+n, 2], DV[b:b+n, 4], DV[b:b+n, 5] = p['formas']          # and the smile and the `o` of her mouth
    if enc: D_, k = cerca(C, p['co']); D2 = C if n < 3000 else None; DV[b:b+n], SV[b:b+n] = DP[k], su[k]
    if enc and n < 3000:                                           # pieces laid on the cloth take the mean of the cloth under them
        for a in range(0, n, 400): q = np.sqrt(((p['co'][a:a+400, None]-C[None])**2).sum(2)); w = np.exp(-(q-q.min(1, keepdims=True))/.006); w /= w.sum(1, keepdims=True); DV[b+a:b+a+len(w)] = np.einsum('vk,kij->vij', w, DP); SV[b+a:b+a+len(w)] = w@su
    b += n
exec(compile(open(AQUI+'/costura.py', encoding='utf8').read(), 'costura.py', 'exec'))
yy_ = lambda v: np.c_[v[:, 0], v[:, 2], -v[:, 1]].astype('f').ravel()
for i, n in enumerate(('_da', '_db', '_dc', '_na', '_nb', '_nc')): d.attributes.new(n, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', yy_(DV[:, i]))
[d.attributes.new(n_a, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', yy_(v_a)) for n_a, v_a in (('_pena', PENA), ('_sor', PENA2), ('_nsor', PENA3))]; d.attributes.new('_suelto', 'FLOAT', 'POINT').data.foreach_set('value', SV.astype('f'))
at_ = d.attributes.new('_tono', 'FLOAT_COLOR', 'POINT'); at_.data.foreach_set('color', np.c_[TO, ao].astype('f').ravel()); d.normals_split_custom_set_from_vertices(nn.tolist())
q = np.argsort(-WG, 1)[:, :4]; ww = np.take_along_axis(WG, q, 1); ww /= ww.sum(1, keepdims=True); G = [ob.vertex_groups.new(name=h) for h in H]; [G[a].add([i], float(b), 'REPLACE') for i in range(len(VS)) for a, b in zip(q[i], ww[i]) if b > .004]
arm = bpy.data.armatures.new('Esqueleto'); ar = bpy.data.objects.new('Esqueleto', arm); sc.collection.objects.link(ar); bpy.context.view_layer.objects.active = ar; bpy.ops.object.mode_set(mode='EDIT')
for h in H: e = arm.edit_bones.new(h); e.head = J[h]; e.tail = J[h]+V3((0, 0, .03))
for h in H:
    if PAR[h]: arm.edit_bones[h].parent = arm.edit_bones[PAR[h]]
bpy.ops.object.mode_set(mode='OBJECT'); mo = ob.modifiers.new('Esqueleto', 'ARMATURE'); mo.object = ar; ob.parent = ar; d.calc_loop_triangles(); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); ar.select_set(True)
bpy.ops.export_scene.gltf(filepath=SAL+'/exploradora.glb', export_format='GLB', use_selection=True, export_attributes=True, export_animations=False, export_normals=True, export_texcoords=True, export_materials='EXPORT', export_skins=True, export_all_influences=False, export_influence_nb=4, export_yup=True, export_rest_position_armature=True)
yy = lambda p: [round(v, 5) for v in (p.x, p.z, -p.y)]; json.dump({'padres': PAR, 'juntas': {h: yy(J[h]) for h in H}}, open(SAL+'/exploradora.json', 'w')); print('DONE', len(d.loop_triangles), 'tris', os.path.getsize(SAL+'/exploradora.glb')//1024, 'KB')
if 'rig' in sys.argv: exec(compile(open(AQUI+'/rig.py', encoding='utf8').read(), 'rig.py', 'exec'))
