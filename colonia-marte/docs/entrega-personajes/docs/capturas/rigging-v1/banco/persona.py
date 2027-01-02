"""Layer 4 against a person: The 100STYLE Dataset, Ian Mason, CC BY 4.0 (Neutral, on this computer since Tess). The same sums over the joints of both.   python persona.py <juego.json>"""
import sys, numpy as np, pathlib; A = pathlib.Path(__file__).parent; sys.path.insert(0, str(A/'../../pruebas-de-movimiento/de-persona-a-ella')); from bvhlee import lee
import mide as M
def rango(x): return np.percentile(x, 98)-np.percentile(x, 2)
gr = lambda a: np.degrees(np.unwrap(a))
def cuenta(P, hz):                                                       # P: dict of places (frames, 3), y up, in the world
    ca, ho = P['musloD']-P['musloI'], P['brazoD']-P['brazoI']; yc, yh = gr(np.arctan2(ca[:, 2], ca[:, 0])), gr(np.arctan2(ho[:, 2], ho[:, 0])); n = int(hz*1.2); base = np.convolve(np.pad(yc, n, 'edge'), np.ones(2*n+1)/(2*n+1), 'valid'); f = np.c_[np.cos(np.radians(base)), 0*base, np.sin(np.radians(base))]; f = np.cross(np.array([0, 1., 0]), f)     # ahead, or behind: only ranges are told
    sag = lambda a, b: np.degrees(np.arctan2(((P[b]-P[a])*f).sum(1), P[a][:, 1]-P[b][:, 1])); dob = lambda a, b, c: np.degrees(np.arccos(np.clip(((P[b]-P[a])*(P[c]-P[b])).sum(1)/np.linalg.norm(P[b]-P[a], axis=1)/np.linalg.norm(P[c]-P[b], axis=1), -1, 1))); pierna = np.linalg.norm(P['musloD'][0]-P['piernaD'][0])+np.linalg.norm(P['piernaD'][0]-P['pieD'][0]); m = (P['musloD']+P['musloI'])/2
    return {'hips turn': rango(yc-base), 'shoulders turn': rango(yh-base), 'shoulders against hips': rango(yh-yc), 'hips drop to a side': rango(np.degrees(np.arcsin(ca[:, 1]/np.linalg.norm(ca, axis=1)))), 'shoulders drop': rango(np.degrees(np.arcsin(ho[:, 1]/np.linalg.norm(ho, axis=1)))), 'trunk ahead and back': rango(sag('cuello', 'cadera')), 'thigh': rango(sag('musloD', 'piernaD')), 'knee': rango(dob('musloD', 'piernaD', 'pieD')), 'upper arm': (rango(sag('brazoD', 'anteD'))+rango(sag('brazoI', 'anteI')))/2, 'elbow': (rango(dob('brazoD', 'anteD', 'manoD'))+rango(dob('brazoI', 'anteI', 'manoI')))/2, 'hips up and down, % of leg': 100*rango(m[:, 1])/pierna}
n, par, P, R, hz = lee(A/'../../tripulacion-v2/modelo/grabacion/Neutral_FW.bvh'); print(n[:30], round(hz), len(P)); I = {k: i for i, k in enumerate(n)}
K = dict(cadera='Hips', cuello='Neck', musloD='RightHip', piernaD='RightKnee', pieD='RightAnkle', musloI='LeftHip', piernaI='LeftKnee', pieI='LeftAnkle', brazoD='RightShoulder', anteD='RightElbow', manoD='RightWrist', brazoI='LeftShoulder', anteI='LeftElbow', manoI='LeftWrist')
per = {k: P[:, I[v]] for k, v in K.items()}; a = cuenta({k: v[3765:4095] for k, v in per.items()}, hz)
F, g, l = M.serie('camina'); ell = {k: l[:, M.I[k]] for k in K}; b = cuenta(ell, 60)
print('walking, how much each part moves (degrees): a person | her'); [print(f'  {k:26s} {a[k]:5.1f} | {b[k]:5.1f}') for k in a]
# turning: how far the thigh turns in its hip, and which part goes first
ya = lambda u, v: gr(np.arctan2((per[v]-per[u])[:, 2], (per[v]-per[u])[:, 0])); yc, yh = ya('musloI', 'musloD'), ya('brazoI', 'brazoD'); w = np.gradient(yc)*hz; su = np.convolve(w, np.ones(31)/31, 'same')
T = []
for s in ('Left', 'Right'):
    rel = np.einsum('tji,tjk->tik', R[:, I['Hips']], R[:, I[s+'Hip']]); from scipy.spatial.transform import Rotation as Ro; q = Ro.from_matrix(rel); u = np.array((0., -1, 0)); t, _ = M.tuerce(q, u); T.append(t-np.median(t))
T = np.abs(np.array(T)); print('speed of turning of her hips, deg/s: p95, p99, max', np.percentile(np.abs(su), [95, 99, 100]).round())
for lo, hi in ((0, 20), (20, 60), (60, 100), (100, 400)): k = (np.abs(su) >= lo) & (np.abs(su) < hi); k.sum() > 30 and print(f'  turning at {lo} to {hi} deg/s ({k.sum()/hz:.0f} s): thigh turned in the hip p50 {np.percentile(T[:, k], 50):.0f}, p95 {np.percentile(T[:, k], 95):.0f}, max {T[:, k].max():.0f}')
