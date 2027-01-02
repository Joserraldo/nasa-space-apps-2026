"""Layer 1. Each joint of the game against the middle of her own body there, and her proportions against Rain.   python huesos.py <folder of reposo.js>"""
import sys, json, numpy as np, pathlib
from leer import D
A = pathlib.Path(__file__).parent; z = np.load(A/'cuerpo-sin-ropa.npz'); P, F = z['P'], z['F']; d_ = D(sys.argv[1]); J = d_.J
def corte(a, d, solo=None, r=.12):                                     # the section of the body through a, square to d: its middle and its size
    d = d/np.linalg.norm(d); s = (P-a)@d; L = []
    for i, j in ((0, 1), (1, 2), (2, 3), (3, 0)):
        p, q = F[:, i], F[:, j]; m = (s[p]*s[q] < 0); t = s[p[m]]/(s[p[m]]-s[q[m]]); L.append(P[p[m]]+(P[q[m]]-P[p[m]])*t[:, None])
    L = np.concatenate(L); L = L[np.linalg.norm(L-a, axis=1) < r]; L = L if solo is None else L[solo(L)]; u = np.array((1., 0, 0)); u -= d*(u@d); u /= np.linalg.norm(u); v = np.cross(d, u); v *= np.sign(v[1]) or 1; x, y = (L-a)@u, (L-a)@v; return -(x.max()+x.min())/2, -(y.max()+y.min())/2, np.ptp(x), np.ptp(y)
if __name__ == '__main__':
    print('joint     away from the middle of her body there, cm: outwards, ahead | size of her body there'); M = {}
    for n, a, b, f in (('musloD', 'musloD', 'piernaD', lambda L: L[:, 0] > .004), ('piernaD', 'musloD', 'pieD', lambda L: L[:, 0] > .004), ('pieD', 'piernaD', 'pieD', lambda L: L[:, 0] > .004), ('brazoD', 'brazoD', 'anteD', None), ('anteD', 'brazoD', 'manoD', None), ('giroD', 'anteD', 'manoD', None), ('manoD', 'anteD', 'manoD', None)):
        x, y, w, h = M[n] = corte(J[n], J[b]-J[a], f, .065 if 'pie' not in n or n == 'pieD' else .07); print(f'{n:9s} {x*100:5.1f} {y*100:5.1f} | {w*100:4.1f} x {h*100:4.1f}')
    for n in ('cadera', 'cintura', 'pecho', 'cuello'): x, y, w, h = M[n] = corte(J[n], np.array([0, 0, 1.]), lambda L: np.abs(L[:, 0]) < .13, .16); print(f'{n:9s} {x*100:5.1f} {y*100:5.1f} | {w*100:4.1f} x {h*100:4.1f}')
    R = {k: np.array(v) for k, v in json.load(open(A/'../../tripulacion-v2/modelo/trabajo/esqueleto.json'))['juntas'].items()}; l = lambda Q, a, b: np.linalg.norm(Q[a]-Q[b])
    alto = {'nina': d_.p['NPiel'][0][0][:, 2].max(), 'rain': 1.665}; print('\nheights without hair', alto); print('share of the height, %: hers, Rain')
    for t, a, b in (('thigh', 'musloD', 'piernaD'), ('shin', 'piernaD', 'pieD'), ('upper arm', 'brazoD', 'anteD'), ('forearm', 'anteD', 'manoD'), ('between hips', 'musloI', 'musloD'), ('between shoulders', 'brazoI', 'brazoD'), ('clavicle', 'hombroD', 'brazoD'), ('hips to waist', 'cadera', 'cintura'), ('waist to chest', 'cintura', 'pecho'), ('chest to neck', 'pecho', 'cuello'), ('neck to head', 'cuello', 'cabeza')): print(f'{t:18s} {100*l(J, a, b)/alto["nina"]:5.1f} {100*l(R, a, b)/alto["rain"]:5.1f}   {100*l(J, a, b):5.1f} cm')
    for t, n in (('hip up', 'musloD'), ('knee up', 'piernaD'), ('ankle up', 'pieD'), ('shoulder up', 'brazoD')): print(f'{t:18s} {100*J[n][2]/alto["nina"]:5.1f} {100*R[n][2]/alto["rain"]:5.1f}')
    for q in (J, R): print('bend at rest, degrees: knee, elbow', *(round(float(np.degrees(np.arccos(np.clip((q[b]-q[a])@(q[c]-q[b])/l(q, a, b)/l(q, b, c), -1, 1)))), 1) for a, b, c in (('musloD', 'piernaD', 'pieD'), ('brazoD', 'anteD', 'manoD'))), '| upper arm from the vertical', round(float(np.degrees(np.arctan2(abs(q['anteD'][0]-q['brazoD'][0]), q['brazoD'][2]-q['anteD'][2]))), 1))
