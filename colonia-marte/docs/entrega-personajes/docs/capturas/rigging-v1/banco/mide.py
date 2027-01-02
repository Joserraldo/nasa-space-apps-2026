"""Layer 4. What each joint is asked for, told as a doctor would: bend, sideways and twist of each limb on its own axis; and how much the whole body takes part.   python mide.py <juego.json> [case ...]"""
import sys, json, numpy as np
from scipy.spatial.transform import Rotation as R
G = json.load(open(sys.argv[1])); N = G['nombres']; I = {n: i for i, n in enumerate(N)}; X0 = np.array(G['reposo']); HIJO = dict(muslo='pierna', pierna='pie', brazo='ante', ante='mano', hombro='brazo')
def serie(c): F = G['casos'][c]; g = np.array([f['g'] for f in F]).reshape(len(F), -1, 4); l = np.array([f['l'] for f in F]).reshape(len(F), -1, 3); return F, g, l
rot = lambda g, n: R.from_quat(g[:, I[n]])
def tuerce(rel, u):                                                     # twist of a turn about the axis u, and the swing that is left
    q = rel.as_quat(); p = q[:, :3]@u; t = np.degrees(2*np.arctan2(p, q[:, 3])); t = (t+180) % 360-180; n = np.hypot(p, q[:, 3]); tw = R.from_quat(np.c_[np.outer(p/n, u), q[:, 3]/n]); return t, rel*tw.inv()
def angulos(c):
    F, g, l = serie(c); o = {}
    for s, k in (('I', -1), ('D', 1)):
        for h, padre in (('muslo', 'cadera'), ('pierna', 'muslo'+s), ('pie', 'pierna'+s), ('hombro', 'pecho'), ('brazo', 'pecho'), ('ante', 'brazo'+s), ('mano', 'ante'+s)):
            rel = rot(g, padre).inv()*rot(g, h+s); u = X0[I[dict(pie='punta', mano='d1' '0').get(h, HIJO.get(h, ''))+s]]-X0[I[h+s]]; u /= np.linalg.norm(u); u = np.array((0., -1, 0)) if h == 'pie' else u; t, sw = tuerce(rel, u); v = sw.apply(u); o[h+s+' giro'] = t; o[h+s+' abre'] = np.degrees(np.arccos(np.clip(v@u, -1, 1))); o[h+s+' lado'] = np.degrees(np.arcsin(np.clip(k*(v-u)[:, 0], -1, 1)))
    for h in ('cadera', 'cintura', 'pecho', 'cuello', 'cabeza'): e = rot(g, h).as_euler('YXZ', degrees=True); o[h+' rumbo'], o[h+' frente'], o[h+' costado'] = e.T
    o['cadera alto'] = l[:, I['cadera'], 1]*100
    for s in 'ID': o['pie'+s+' contra cuerpo'] = np.degrees((np.array([f['pies']['ID'.index(s)][0]-f['rumbo'] for f in F])+np.pi) % (2*np.pi)-np.pi)
    return F, o
if __name__ == '__main__':
    for c in sys.argv[2:] or G['casos']:
        if not isinstance(G['casos'][c], list): continue
        F, o = angulos(c); print(f'\n== {c}: {len(F)/60:.1f} s'); print('   ', ' | '.join(f'{k} {v.min():.0f} a {v.max():.0f} (paso {np.abs(np.diff(v)).max():.0f})' for k, v in o.items() if np.ptp(v) > 1 and not k.endswith('lado')))
