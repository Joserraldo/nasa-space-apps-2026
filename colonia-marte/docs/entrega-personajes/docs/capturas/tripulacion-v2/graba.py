"""Tess walks as a recorded person walks: one whole take, never averaged, never made wider. It replaces camina.mjs, whose walk is made for the body of the girl.
python graba.py <folder> <100STYLE Neutral_FW.bvh> <100STYLE Neutral_ID.bvh> [first frame] [last frame] [how much slower]
Writes camina.json (what mueve.py reads) and persona.json (the same person, same rhythm, to be drawn beside her). Order of docs/ERRORES-DE-MOVIMIENTO.md, section 6.
The 100STYLE Dataset, Ian Mason, CC BY 4.0, https://www.ianxmason.com/100style/"""
import sys, json, numpy as np; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent.parent/'pruebas-de-movimiento/de-persona-a-ella'))
from bvhlee import lee; from scipy.spatial.transform import Rotation as Ro; from scipy.ndimage import gaussian_filter1d as sv
S, FW, ID, *m = sys.argv[1:]; a0, a1 = int(m[0]) if m else 3765, int(m[1]) if len(m) > 1 else 4095; LENTO = float(m[2]) if len(m) > 2 else 1.15; E = json.load(open(S+'/esqueleto.json')); padre = E['padres']
e = {k: np.array([-v[0], v[2], v[1]]) for k, v in E['juntas'].items()}                      # Blender to the frame of the recording: x to her right, y up, she looks to -z
TALON, PUNTA = .050, -.180                                                      # where the sole of her boot ends, from the ankle (measured on the mesh)
MAPA = {'cadera': 'Hips', 'cintura': 'Chest2', 'pecho': 'Chest4', 'cuello': 'Neck', 'cabeza': 'Head'}
for l, L_ in (('D', 'Right'), ('I', 'Left')): MAPA.update({k+l: L_+v for k, v in {'hombro': 'Collar', 'brazo': 'Shoulder', 'ante': 'Elbow', 'mano': 'Wrist', 'muslo': 'Hip', 'pierna': 'Knee', 'pie': 'Ankle', 'punta': 'Toe'}.items()})
HIJO = {'brazo': 'ante', 'ante': 'mano', 'muslo': 'pierna', 'pierna': 'pie'}; no = lambda v: v/np.linalg.norm(v, axis=-1, keepdims=True)
def une(u, v): u, v = no(np.atleast_2d(u)), no(np.atleast_2d(v)); u = np.broadcast_to(u, v.shape); return Ro.from_quat(np.c_[np.cross(u, v), 1+(u*v).sum(1)])
def base(lat): r = lat*[1, 0, 1]; r = no(r); up = np.broadcast_to([0, 1., 0], r.shape); return np.stack([r, up, np.cross(r, up)], -2)
def quita_saltos(R, nom):                                                       # 6.1 the raw take: a frame where a joint turns far more than its neighbours is made again from them
    q = Ro.from_matrix(R); v = np.degrees((q[:-1].inv()*q[1:]).magnitude()); j = np.abs(np.diff(v)); return j.max()
# 6.2 the neutral pose is the same person standing, and hers is her own standing pose
n, _, P, R, fps = lee(FW); nI, _, PI, RI, _ = lee(ID); m = {k: n.index(v) for k, v in MAPA.items()}; f0 = 1000; Bi = base((PI[:, m['musloD']]-PI[:, m['musloI']])[f0-15:f0+15].mean(0)); ref = {k: Bi@RI[f0, j] for k, j in m.items()}; Lp = np.linalg.norm(P[a0, m['piernaD']]-P[a0, m['musloD']])+np.linalg.norm(P[a0, m['pieD']]-P[a0, m['piernaD']]); L = np.linalg.norm(e['piernaD']-e['musloD'])+np.linalg.norm(e['pieD']-e['piernaD'])
AL = {k: np.eye(3) for k in m}
for h, s in HIJO.items():
    for l in 'DI': AL[h+l] = une(e[s+l]-e[h+l], Bi@(PI[f0, m[s+l]]-PI[f0, m[h+l]]))[0].as_matrix()
for l in 'DI': AL['mano'+l] = AL['ante'+l]
t = np.arange(a0, a1-1, fps/60/LENTO); N = len(t); i = t.astype(int); u = (t-i)[:, None]; lat = sv(P[:, m['musloD']]-P[:, m['musloI']], fps*.55, axis=0); B = base(lat); peor = {}
Q = {}
for k, j in m.items():
    M = np.einsum('tij,tjk,kl->til', B[a0-20:a1+20], R[a0-20:a1+20, j], ref[k].T@AL[k]); peor[k] = quita_saltos(M, k); q = Ro.from_matrix(M).as_quat()
    for a in range(1, len(q)): q[a] *= -1 if q[a]@q[a-1] < 0 else 1
    q = no(sv(q, 1.5, axis=0)); i_ = i-a0+20; Q[k] = Ro.from_quat(no(q[i_]*(1-u)+q[i_+1]*u))
print('take', a0, a1, '| frames', N, 'seconds', round(N/60, 1), '| legs: person', round(Lp, 1), 'her', round(L, 3), '| raw, worst sudden turn', max(peor.items(), key=lambda x: x[1]), 'usual', round(float(np.median(list(peor.values()))), 1))
loc = lambda j: np.einsum('tij,tj->ti', B, P[:, j]-(P[:, m['musloD']]+P[:, m['musloI']])/2)/Lp*L                 # each joint seen from her hips, at her size
H = (P[:, m['musloD']]+P[:, m['musloI']])/2; v = np.einsum('tij,tj->ti', B, np.gradient(H, axis=0))*[1, 0, 1]; w = np.cumsum(v, 0); w[:, 1] = H[:, 1]; w = w/Lp*L; en = lambda A: A[i]*(1-u)+A[i+1]*u; h = en(w); h -= h[0]*[1, 0, 1]; PER = {k: en(loc(j))+h for k, j in m.items()}
x_ = sv((PER['pieD'][:, 0]+PER['pieI'][:, 0])/2, 50, mode='nearest'); h[:, 0] -= x_; lento = sv(h[:, 0], 40, mode='nearest'); h[:, 0] -= lento; x_ = x_+lento; PER = {k: v-np.c_[x_, np.zeros(N), np.zeros(N)] for k, v in PER.items()}; suelo = np.percentile(np.minimum(PER['puntaD'][:, 1], PER['puntaI'][:, 1]), 3); print('speed of the person at her size m/s', round(float((h[0, 2]-h[-1, 2])/(N/60)), 2), '| hips rise and fall cm', round(np.ptp(sv(h[:, 1], 2))*100, 1), '| sway cm', round(np.ptp(h[:, 0])*100, 1))
med = (e['musloD']+e['musloI'])/2
# the head looks ahead: less than half of its nods stay, around the horizon
f = Q['cabeza'].apply([0, 0, -1.]); al = np.degrees(np.arcsin(f[:, 1])); ej = no(np.cross(f, [0, 1., 0])); Q['cabeza'] = Ro.from_rotvec(ej*np.radians((1.5+.4*(al-np.median(al)))-al)[:, None])*Q['cabeza']; print('face against the horizon: person', al.min().round(1), al.max().round(1))
Q['pecho'] = Ro.from_euler('x', .6, degrees=True)*Q['pecho']
def lugar(hu, bs):
    c = [hu]
    while padre[c[-1]]: c.append(padre[c[-1]])
    c = c[::-1]; p = np.repeat(e[c[0]][None], N, 0)+bs
    for a, b in zip(c[:-1], c[1:]): p = p+(Q[a] if a in Q else Q['cabeza']).apply(e[b]-e[a])
    return p
bs = h-med; bs[:, 1] = h[:, 1]-med[1]; bs -= Q['cadera'].apply(med-e['cadera'])-(med-e['cadera'])
def suela(l, pie=None):
    p = lugar('pie'+l, bs) if pie is None else pie; b = p+Q['pie'+l].apply(e['punta'+l]-e['pie'+l]); return np.stack([p+Q['pie'+l].apply([0, -e['pie'+l][1], TALON]), b+Q['pie'+l].apply([0, -e['punta'+l][1], 0]), b+Q['punta'+l].apply([0, -e['punta'+l][1], PUNTA-(e['punta'+l][2]-e['pie'+l][2])])], 1)
# when each foot bears: the recorded toe and heel are still
apoya = {}
for l in 'DI':
    vp = np.minimum(*[np.linalg.norm(np.gradient(sv(PER[k+l], 1.5, axis=0), axis=0), axis=1)*60 for k in ('pie', 'punta')]); q = vp < .30*np.percentile(vp, 92); d = np.flatnonzero(np.diff(np.r_[0, q.astype(int), 0])); apoya[l] = [(a, b) for a, b in zip(d[::2], d[1::2]) if b-a > 12]
print('steps', {l: len(v) for l, v in apoya.items()}, 'time on the ground', {l: [round((b-a)/60, 2) for a, b in v] for l, v in apoya.items()}); bajo = np.concatenate([suela(l)[a+3:b-3].min(1)[:, 1] for l in 'DI' for a, b in apoya[l] if b-a > 8]); bs[:, 1] -= np.median(bajo)
a_, b_ = np.linalg.norm(e['piernaD']-e['musloD']), np.linalg.norm(e['pieD']-e['piernaD']); ALINEA = .92
def junta(l, meta):                                                             # the foot goes to its place and the whole leg with it: the knee stays between hip and foot
    Hh, K, P0 = (lugar(x+l, bs) for x in ('muslo', 'pierna', 'pie')); d = meta-Hh; D = np.linalg.norm(d, axis=1); D2 = np.minimum(D, (a_+b_)*.9985); d = d/D[:, None]; x = (a_*a_-b_*b_+D2**2)/(2*D2); pr = lambda z: z-d*(z*d).sum(1)[:, None]; ad = no(pr(Q['cadera'].apply([0, 0, -1.]))); la = pr(K-Hh); mg = np.linalg.norm(la, axis=1)[:, None]; la = np.where(mg > .02, la/np.maximum(mg, 1e-6), ad); la = no(ALINEA*ad+(1-ALINEA)*la)
    K1 = Hh+d*x[:, None]+la*np.sqrt(np.maximum(0, a_*a_-x*x))[:, None]; M = Hh+d*D2[:, None]; Q['muslo'+l] = une(K-Hh, K1-Hh)*Q['muslo'+l]; Q['pierna'+l] = une(P0-K, M-K1)*Q['pierna'+l]; return (D-D2).max()*100
# 6.4 each leg in its lane, from the width of her own hips
ca = abs(e['musloD'][0]); CARRIL = ca*.70; VAIVEN = .35; MIN = ca*.69; recta = np.zeros(N); h_ = sv(bs[:, 0], 1)
for l, s in (('D', 1), ('I', -1)):
    p = lugar('pie'+l, bs); x = s*(p[:, 0]-recta); md = np.median(x); print('ankle', l, 'from the middle line: person at her size', (md*100).round(1), 'cm, hers now', round(CARRIL*100, 1)); junta(l, p+np.c_[s*(CARRIL+VAIVEN*(x-md)-x), np.zeros(N), np.zeros(N)])
# 6.6 the sole that bears neither slides nor sinks
for vuelta in range(5):
    for l in 'DI':
        S_ = suela(l); c = np.zeros((N, 3)); T_, V_ = [], []
        for a, b in apoya[l]:
            if b-a < 9: continue
            q = S_[a+2:b-2, 1].mean(0) if vuelta == 0 else ancla[l, a]
            if vuelta == 0: ancla = globals().get('ancla', {}); ak = lugar('pie'+l, bs)[a+1:b-1, 0]+q[0]-S_[a+1:b-1, 1, 0]; sg = 1 if l == 'D' else -1; ancla[l, a] = q = q+[sg*max(0, MIN-(sg*ak).min()), 0, 0]
            for k in range(a+1, b-1): T_.append(k); V_.append(q-S_[k, 1])
        V_ = np.array(V_)
        for ax in (0, 2): c[:, ax] = np.interp(np.arange(N), T_, V_[:, ax])
        pis = S_[:, :, 1].min(1); enpie = np.zeros(N); [enpie.__setitem__(slice(a+1, b-1), 1) for a, b in apoya[l]]; w = np.clip(sv(enpie, 3)*1.0, 0, 1); c[:, 1] = np.maximum(-pis*np.where(enpie > 0, 1, w), -pis*(pis < 0)) if vuelta else -pis*w; c = sv(c, [2.5, 1.5, 1, .01, .01][vuelta], axis=0) if vuelta < 3 else c; sg = 1 if l == 'D' else -1; fal = np.maximum(0, MIN-sg*(lugar('pie'+l, bs)+c)[:, 0])*(1-np.clip(sv(enpie, 1), 0, 1)); c[:, 0] += sg*sv(np.maximum.reduce([np.roll(fal, r) for r in range(-5, 6)]), 3)*(1-enpie); corto = junta(l, lugar('pie'+l, bs)+c)
    print('pass', vuelta, 'moved cm', (np.abs(c).max(0)*100).round(2), 'leg too short cm', round(corto, 2))
# 6.3 knees are hinges
def bisagra(l):
    Hh, K, P0 = (lugar(x+l, bs) for x in ('muslo', 'pierna', 'pie')); u1, v1 = no(K-Hh), no(P0-K); c = np.cross(u1, v1); s = np.linalg.norm(c, axis=1); d = Q['cadera'].apply([1., 0, 0]); x = -c/np.maximum(s, 1e-6)[:, None]; x *= np.sign((x*d).sum(1))[:, None]; w = np.clip((np.degrees(np.arcsin(np.clip(s, 0, 1)))-12)/28, 0, 1); w = sv(w*w*(3-2*w), 2)[:, None]; x = no(sv(no(d*(1-w)+x*w), 1.5, axis=0))
    def pon(hu, hi, dr):
        r = no(e[hi+l]-e[hu+l]); X0 = no(np.array([1., 0, 0])-r*r[0]); A0 = np.stack([X0, r, np.cross(X0, r)], 1); X1 = no(x-dr*(x*dr).sum(1)[:, None]); Q[hu+l] = Ro.from_matrix(np.stack([X1, dr, np.cross(X1, dr)], 2)@A0.T)
    pon('muslo', 'pierna', u1); pon('pierna', 'pie', v1)
for l in 'DI': bisagra(l)
# 6.5 the arms start from her own standing pose, not from the person's; the elbow bends on its own axis
ABRE = -1.
for l, s in (('D', 1), ('I', -1)):
    d0b, d0a = e['ante'+l]-e['brazo'+l], e['mano'+l]-e['ante'+l]; pr = ref['pecho'].T@AL['pecho']; pe = Q['pecho'].inv(); sb = pe.apply(Q['brazo'+l].apply(d0b)); b0 = Bi@(PI[f0, m['ante'+l]]-PI[f0, m['brazo'+l]]); K = une(b0, d0b)[0]; q_ = Ro.from_rotvec([0, 0, np.radians(ABRE)*s]); db = Q['pecho'].apply(q_.apply(K.apply(sb))); tr = Q['pecho']; nb = tr*Ro.identity(); Q['brazo'+l] = une(nb.apply(d0b), db)*nb if False else Ro.concatenate([une(nb[k].apply(d0b), db[k])*nb[k] for k in range(N)])
    dobla = np.arccos(np.clip((no(PER['ante'+l]-PER['brazo'+l])*no(PER['mano'+l]-PER['ante'+l])).sum(1), -1, 1)); dobla0 = np.arccos(np.clip(no(b0)@no(Bi@(PI[f0, m['mano'+l]]-PI[f0, m['ante'+l]])), -1, 1)); c0 = no(d0b); eje = no(np.array([1., 0, 0])-c0*c0[0]); g = np.maximum(dobla-dobla0, np.radians(-2)); Q['ante'+l] = Q['brazo'+l]*Ro.from_rotvec(eje*sv(g, 1.5)[:, None]); Q['mano'+l] = Q['ante'+l]; print('elbow', l, 'bends beyond its rest', np.degrees(g).min().round(1), np.degrees(g).max().round(1), '| the person at rest', np.degrees(dobla0).round(1))
# what she writes: the same frame format as camina.mjs; fingers as they hung in the game
C0 = json.load(open(S+'/camina-motor.json'))['cuadros'][130]['Q']; cj = lambda q: Ro.from_quat([-q[1], q[3], q[2], q[0]]); ded = {k: cj(C0['mano'+k[-1]]).inv()*cj(q) for k, q in C0.items() if k not in Q and k[-1] in 'DI'}
for k, r in ded.items(): Q[k] = Q['mano'+k[-1]]*r
for k in C0:
    if k not in Q: Q[k] = Q['cabeza']
ce = e['cadera']+bs; A = {k: r.as_quat() for k, r in Q.items()}
for q in A.values():
    for a in range(1, N): q[a] *= -1 if q[a]@q[a-1] < 0 else 1
F = [dict(Q={k: [round(float(z), 5) for z in (q[a, 3], -q[a, 0], q[a, 2], q[a, 1])] for k, q in A.items()}, c=[round(float(z), 5) for z in (-ce[a, 0], 0, ce[a, 1])], pos=[0, round(float(ce[a, 2]), 5), 0]) for a in range(N)]
json.dump(dict(fps=60, v=0, abre=0, fuente='100STYLE Neutral_FW', cuadros=F), open(S+'/camina.json', 'w')); json.dump({k: np.c_[-v[:, 0], v[:, 2], v[:, 1]-suelo].round(4).tolist() for k, v in PER.items()}, open(S+'/persona.json', 'w')); print('SAVED', N)
