"""Tess walking against docs/ERRORES-DE-MOVIMIENTO.md: the lane of each leg, knees and elbows as hinges, how upright she goes, her hands, and whether anything jumps or slides.
python paso.py <folder> [degrees the arms are opened]      reads esqueleto.json and camina.json"""
import sys, json, numpy as np
S = sys.argv[1]; AB = float(sys.argv[2]) if len(sys.argv) > 2 else 13.; E = json.load(open(S+'/esqueleto.json')); J, P = {k: np.array(v) for k, v in E['juntas'].items()}, E['padres']; D = json.load(open(S+'/camina.json')); F = D["cuadros"][int(sys.argv[3]) if len(sys.argv) > 3 else 20:]; fps = D['fps']; g = np.degrees
def R(q): w, x, y, z = q; return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
def lado(a): a = np.radians(a); return np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
orden = []; [(lambda f: f(f, n))(lambda f, n: n in orden or (P[n] and f(f, P[n]), orden.append(n))) for n in J]; L = {n: [] for n in orden}; G = {n: [] for n in orden}
for f in F:
    Q = {n: R(q) for n, q in f['Q'].items()}
    for l, s in (('I', -1), ('D', 1)):
        for n in orden:
            if n.endswith(l) and (n.startswith(('brazo', 'ante', 'mano')) or n[0] in 'dp' and n[1].isdigit()): Q[n] = lado(AB*s)@Q[n]
    X = {}
    for n in orden: X[n] = np.array(f['c'])+f['pos'] if not P[n] else X[P[n]]+Q[P[n]]@(J[n]-J[P[n]]); L[n].append(X[n]); G[n].append(Q[n])
L = {n: np.array(v) for n, v in L.items()}; G = {n: np.array(v) for n, v in G.items()}; u = lambda v: v/np.linalg.norm(v, axis=-1, keepdims=True); p = lambda n, v, t, ok: print(('PASA   ' if ok else 'NO PASA'), n, v, '| tope', t)
ta = np.abs(L['pieI'][:, 0]-L['pieD'][:, 0])*100; ro = np.abs(L['piernaI'][:, 0]-L['piernaD'][:, 0])*100; ca = abs(J['musloI'][0]-J['musloD'][0])*100; print('hips', round(ca, 1), 'cm; ankles at rest', round(abs(J['pieI'][0]-J['pieD'][0])*100, 1)); p('tobillos, lo menos / la mitad cm', (ta.min().round(1), np.median(ta).round(1)), f'{ca*.67:.0f} (la niña: 10 con caderas de 15)', ta.min() >= ca*.67); p('rodillas, lo menos cm', ro.min().round(1), 'mas que tobillos', ro.min() >= ta.min()-.5)
for l in 'ID':
    for a, b, c, n in (('muslo', 'pierna', 'pie', 'rodilla'), ('brazo', 'ante', 'mano', 'codo')):
        r = np.einsum('fji,fjk->fik', G[a+l], G[b+l]); d0 = u(J[c+l]-J[b+l]); d1 = np.einsum('fij,j->fi', r, d0); an = g(np.arccos(np.clip((d1*d0).sum(1), -1, 1))); ang = g(np.arccos(np.clip((np.trace(r, axis1=1, axis2=2)-1)/2, -1, 1))); ej = np.stack([r[:, 2, 1]-r[:, 1, 2], r[:, 0, 2]-r[:, 2, 0], r[:, 1, 0]-r[:, 0, 1]], 1); k = ang > 12; ej = u(ej[k]); m = u(np.median(ej, 0)); fu = ang[k]*np.sqrt(np.clip(1-(ej@m)**2, 0, 1)); p(f'{n} {l}: dobla de-a', (ang.min().round(), ang.max().round()), '', True); k.any() and p(f'{n} {l} fuera de su eje', fu.max().round(1), 5, fu.max() <= 5)
    a, b, c = L['muslo'+l][:, 0], L['pierna'+l][:, 0], L['pie'+l][:, 0]; f_ = np.maximum(0, np.maximum(b-np.maximum(a, c), np.minimum(a, c)-b))*100; p(f'rodilla {l} por fuera de cadera y pie cm', f_.max().round(1), '2.5 (the recorded person: 4.4 to 5)', f_.max() <= 2.5)
tr = G['pecho']@np.array([0, 0, 1.]); pi = g(np.arctan2(-tr[:, 1], tr[:, 2])); p('pecho hacia adelante, grados', (pi.min().round(1), np.median(pi).round(1), pi.max().round(1)), '1 a 2, hasta 5', abs(np.median(pi)) <= 3 and pi.max() <= 5); ca_ = G['cabeza']@np.array([0, -1., 0]); cz = g(np.arcsin(ca_[:, 2])); p('cara contra el horizonte', (cz.min().round(1), cz.max().round(1)), 5, np.abs(cz).max() <= 5); print('tronco, cuanto gira', np.ptp(g(np.arctan2(tr[:, 0], tr[:, 2]))).round(1), 'y adelante', np.ptp(pi).round(1))
for l, s in (('I', 1), ('D', -1)):
    d = np.linalg.norm(L['mano'+l]-L['musloI' if l == 'I' else 'musloD'], axis=1); lat = (L['mano'+l][:, 0]-L['cadera'][:, 0])*s*100; h = u(np.cross(J['d10'+l]-J['mano'+l], J['d30'+l]-J['d00'+l])*s); h = h if h[0]*s < 0 else -h; pa = np.einsum('fij,j->fi', G['mano'+l], h); p(f'palma {l} hacia el muslo (1 = derecho a el), media', (pa[:, 0]*-s).mean().round(2), 'mas de 0,6', (pa[:, 0]*-s).mean() > .6); print('   palma parada', (h[0]*-s).round(2), '| mira adelante', (-pa[:, 1]).mean().round(2), '| mano al costado cm', lat.min().round(1), 'a', lat.max().round(1), 'parada', round(abs(J['mano'+l][0])*100, 1))
rel = lambda n: L[n]-L['cadera']
for n in ('manoI', 'manoD', 'pieI', 'pieD'): v = np.linalg.norm(np.diff(rel(n), axis=0), axis=1)*100; ac = np.linalg.norm(np.diff(rel(n), 2, axis=0), axis=1)*100; p(f'{n} por cuadro / cambio cm', (v.max().round(1), ac.max().round(1)), '8 / 3', v.max() < 8 and ac.max() < 3)
gi = {n: g(np.arccos(np.clip((np.trace(np.einsum('fji,fjk->fik', G[n][:-1], G[n][1:]), axis1=1, axis2=2)-1)/2, -1, 1))) for n in orden}; w = max(gi, key=lambda n: np.abs(np.diff(gi[n])).max()); p('giro que cambia de golpe', (w, np.abs(np.diff(gi[w])).max().round(1)), 5, np.abs(np.diff(gi[w])).max() < 5)
for l in 'ID': z = L['punta'+l][:, 2]; q = z < np.percentile(z, 5)+.006; q = q[1:] & q[:-1]; de = np.linalg.norm(np.diff(L['punta'+l][:, :2], axis=0), axis=1)[q]*1000; p(f'punta {l} apoyada, resbala mm por cuadro', np.median(de).round(2), 1, np.median(de) < 1)
